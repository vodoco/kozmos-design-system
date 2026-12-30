#if os(iOS)
import SwiftUI
import UIKit
import XCTest

@testable import Kozmos

/// GAP-405: React's Alert `live` and AlertTitle `level`.
final class KozmosAlertLiveTests: XCTestCase {
    private struct Said: Equatable { let words: String; let queued: Bool }
    private final class App: ObservableObject {
        @Published var title = "Gate changed"
        @Published var shown = true
        @Published var redrawn = 0
    }
    private struct Screen: View {
        @ObservedObject var app: App
        let live: KozmosAlertLive?

        @ViewBuilder private var words: some View {
            KozmosAlertContent { KozmosAlertTitle(app.title); KozmosAlertDescription("Now boarding at B14") }
        }

        var body: some View {
            VStack {
                Text("\(app.redrawn)")
                if app.shown {
                    if let live { KozmosAlert(live: live) { words } } else { KozmosAlert { words } }
                }
            }
        }
    }

    /// What VoiceOver is given to say while `script` runs.
    @MainActor private func said(_ live: KozmosAlertLive?, _ script: (App, UIWindow) async throws -> Void) async throws -> [Said] {
        var said: [Said] = []
        let speaks = KozmosVoiceOver.say
        KozmosVoiceOver.say = { said.append(Said(words: $0, queued: $1)) }
        defer { KozmosVoiceOver.say = speaks }
        let app = App()
        try await inspectAccessibility(Screen(app: app, live: live)) { try await script(app, $0) }
        return said
    }

    private let pause: UInt64 = 200_000_000

    @MainActor func testItIsSaidOnceAsItAppearsAndOnceAsItsWordsChange() async throws {
        for (live, queued) in [(KozmosAlertLive.polite, true), (.assertive, false)] {
            let said = try await said(live) { app, _ in
                app.redrawn += 1
                try await Task.sleep(nanoseconds: self.pause)
                app.title = "Gate changed again"
                try await Task.sleep(nanoseconds: self.pause)
            }
            XCTAssertEqual(said, [Said(words: "Gate changed\nNow boarding at B14", queued: queued),
                                  Said(words: "Gate changed again\nNow boarding at B14", queued: queued)], "\(live)")
        }
    }

    @MainActor func testOneThatComesBackIsSaidAgain() async throws {
        let said = try await said(.polite) { app, _ in
            app.shown = false
            try await Task.sleep(nanoseconds: self.pause)
            app.shown = true
            try await Task.sleep(nanoseconds: self.pause)
        }
        XCTAssertEqual(said.count, 2)
    }

    @MainActor func testAnAlertSaysNothingUnlessItIsAsked() async throws {
        for live in [nil, KozmosAlertLive.off] {
            let said = try await said(live) { app, window in
                app.title = "Gate changed again"
                try await Task.sleep(nanoseconds: self.pause)
                XCTAssertEqual(self.accessibilityElements(window).compactMap(\.accessibilityLabel).suffix(2), ["Gate changed again", "Now boarding at B14"],
                               "its lines are stops of their own, as they were")
            }
            XCTAssertEqual(said, [])
        }
    }

    @MainActor func testATitleIsAHeadingOnlyAtALevel() async throws {
        try await inspectAccessibility(KozmosAlert { KozmosAlertContent { KozmosAlertTitle("Lift out", level: .h2) } }) { window in
            XCTAssertEqual(accessibilityHeadings(window), ["Lift out h2"], describeAccessibility(window))
        }
        try await inspectAccessibility(KozmosAlert { KozmosAlertContent { KozmosAlertTitle("Lift out") } }) { window in
            XCTAssertEqual(accessibilityHeadings(window), [], "none, as it was")
        }
    }
}
#endif
