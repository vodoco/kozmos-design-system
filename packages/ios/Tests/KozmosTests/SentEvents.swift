import SwiftUI
import XCTest

@testable import Kozmos

/// The analytics events parts send, as a test reads them: each one's
/// component, its name and its properties by name,
/// `Rating rating_changed max=5 value=4 variant=stars`. A word is as it is
/// sent, a number and a yes or no bare, and none is `null`.
final class SentEvents {
    private(set) var all: [KozmosAnalyticsEvent] = []

    var tracker: KozmosAnalyticsTracker { { [weak self] in self?.all.append($0) } }

    /// The events since the last time it was asked.
    func take() -> [String] {
        defer { all = [] }
        return all.map(Self.line)
    }

    static func line(_ event: KozmosAnalyticsEvent) -> String {
        let properties = (event.properties ?? [:]).sorted { $0.key < $1.key }.map { "\($0.key)=\(value($0.value))" }
        return ([event.component, event.eventName] + properties).joined(separator: " ")
    }

    private static func value(_ value: KozmosAnyCodable) -> String {
        switch value {
        case .string(let words): return words
        case .int(let number): return "\(number)"
        case .double(let number): return "\(number)d"
        case .bool(let yes): return "\(yes)"
        case .null: return "null"
        }
    }

    static func button(_ variant: String, _ emotion: String = "null") -> String {
        "Button button_clicked disabled=false emotion=\(emotion) variant=\(variant)"
    }
}

#if os(iOS)
extension XCTestCase {
    /// Hosts `view`, presses what each name names, in order, as VoiceOver
    /// does, and gives the events each press sent. A press the part's own
    /// element does not take, or a name no element has, is `nil`.
    @MainActor func eventsSent<V: View>(
        by view: V, size: CGSize = CGSize(width: 390, height: 844), pressing names: [String]
    ) async throws -> [[String]?] {
        let sent = SentEvents()
        var found: [[String]?] = []
        try await inspectAccessibility(
            view.environment(\.kozmosAnalytics, sent.tracker).environment(\._accessibilityReduceMotion, true), size: size
        ) { window in
            _ = sent.take()
            for name in names {
                let element = accessibilityElements(window).first { $0.accessibilityLabel == name }
                guard let element, element.accessibilityActivate() else {
                    found.append(nil)
                    continue
                }
                try await Task.sleep(nanoseconds: 120_000_000)
                found.append(sent.take())
            }
        }
        return found
    }
}
#endif
