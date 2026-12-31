#if os(iOS)
import SwiftUI
import UIKit
import XCTest

@testable import Kozmos

/// GAP-450: React's SegmentedControl `items`, a value and a `disabled` behind
/// each option's words. As Compose's `KozmosSegmentedControlItemsTest`.
final class KozmosSegmentedControlItemsTests: XCTestCase {
    private final class App: ObservableObject {
        @Published var value: String? { didSet { written.append(value) } }
        var written: [String?] = []
        init(_ value: String?) { self.value = value; written = [] }
    }
    private struct Screen: View {
        @ObservedObject var app: App
        var disabled = false
        var body: some View {
            KozmosSegmentedControl(value: $app.value, items: [
                .init(value: "list", label: "Places"), .init(value: "map", label: "Map"), .init(value: "saved", label: "Places", disabled: true),
            ], disabled: disabled, label: "View")
        }
    }

    /// Each option as VoiceOver has it: its words, and whether it is chosen
    /// and dimmed.
    @MainActor private func options(_ window: UIWindow) -> [String] {
        accessibilityElements(window).filter { $0.accessibilityTraits.contains(.button) }.map {
            ($0.accessibilityLabel ?? "") + ($0.accessibilityTraits.contains(.selected) ? " chosen" : "") + ($0.accessibilityTraits.contains(.notEnabled) ? " dimmed" : "")
        }
    }
    @MainActor private func press(_ index: Int, _ window: UIWindow) async throws {
        _ = accessibilityElements(window).filter { $0.accessibilityTraits.contains(.button) }[index].accessibilityActivate()
        try await Task.sleep(nanoseconds: 300_000_000)
    }

    @MainActor func testTheAppIsGivenTheValueAndNotTheWords() async throws {
        let app = App("list")
        try await inspectAccessibility(Screen(app: app)) { window in
            XCTAssertEqual(self.options(window), ["Places chosen", "Map", "Places dimmed"], "two with the same words")
            try await self.press(1, window)
            XCTAssertEqual(self.options(window), ["Places", "Map chosen", "Places dimmed"])
            try await self.press(2, window)
            XCTAssertEqual(self.options(window), ["Places", "Map chosen", "Places dimmed"], "a disabled one is not chosen")
        }
        XCTAssertEqual(app.written, ["map"])
    }

    /// None, one it does not have, and one that is disabled: the app's to say.
    @MainActor func testTheAppsValueIsShownWhateverItIs() async throws {
        for (value, expected) in [(nil, ["Places", "Map", "Places dimmed"]), ("gone", ["Places", "Map", "Places dimmed"]), ("saved", ["Places", "Map", "Places chosen dimmed"])] as [(String?, [String])] {
            try await inspectAccessibility(Screen(app: App(value))) { XCTAssertEqual(self.options($0), expected, value ?? "none") }
        }
    }

    /// One disabled alone is a step lighter than the rest, which are the
    /// disabled grey already.
    @MainActor func testOneDisabledAloneIsLighterThanTheRest() throws {
        for scheme in [ColorScheme.light, .dark] {
            func count(_ colour: Color, _ items: [KozmosSegmentedControlItem], disabled: Bool = false) throws -> Int {
                let drawn = try DrawnPixels.draw(KozmosSegmentedControl(value: .constant("a"), items: items, disabled: disabled, fullWidth: true).frame(width: 240)
                    .environment(\.colorScheme, scheme))
                return drawn.count(in: CGRect(x: 124, y: 8, width: 110, height: 36), where: DrawnPixels.matches(try DrawnPixels.resolved(colour, in: scheme), tolerance: 6))
            }
            let one = [KozmosSegmentedControlItem(value: "a", label: "List"), .init(value: "b", label: "Map", disabled: true)]
            XCTAssertGreaterThan(try count(KozmosDisabledLook.quietInk, one), 30, "\(scheme)")
            XCTAssertEqual(try count(KozmosColors.primitivesColorsForeground400, one), 0, "\(scheme)")
            XCTAssertGreaterThan(try count(KozmosDisabledLook.ink, one, disabled: true), 30, "\(scheme): with the whole of it disabled it is as the rest")
        }
    }

    /// VoiceOver goes back to the chosen option after a reset, or, where that
    /// cannot be chosen, to the first that can.
    @MainActor func testAResetGoesBackToOneThatCanBeChosen() {
        func option(_ value: String?, _ disabled: Set<String>) -> Int? {
            KozmosSegmentedControl(value: .constant(value), items: ["a", "b", "c"].map { .init(value: $0, label: $0, disabled: disabled.contains($0)) }).resetOption
        }
        XCTAssertEqual(option("b", []), 1)
        XCTAssertEqual(option("b", ["b"]), 0)
        XCTAssertEqual(option(nil, ["a"]), 1)
        XCTAssertNil(option("a", ["a", "b", "c"]))
    }

    /// The words alone, as they were, by their place.
    @MainActor func testWordsAloneAreAsTheyWere() async throws {
        var chosen = 0
        let old = KozmosSegmentedControl(selection: Binding(get: { chosen }, set: { chosen = $0 }), items: ["List", "Map"])
        try await inspectAccessibility(old) { window in
            XCTAssertEqual(self.options(window), ["List chosen", "Map"])
            try await self.press(1, window)
        }
        XCTAssertEqual(chosen, 1)
        let new = KozmosSegmentedControl(value: .constant("l"), items: [.init(value: "l", label: "List"), .init(value: "m", label: "Map")])
        XCTAssertLessThanOrEqual(try XCTUnwrap(DrawnPixels.draw(new).largestDifference(from: DrawnPixels.draw(KozmosSegmentedControl(selection: .constant(0), items: ["List", "Map"])))), 2)
    }
}
#endif
