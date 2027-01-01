#if os(iOS)
import SwiftUI
import UIKit
import XCTest

@testable import Kozmos

/// GAP-413: React's ChipGroup `selectionMode="single"`. As Compose's
/// `KozmosChipGroupChoiceTest`.
final class KozmosChipGroupChoiceTests: XCTestCase {
    private final class App: ObservableObject {
        @Published var value: String? { didSet { written.append(value) } }
        var written: [String?] = []
        var pressed: [String] = []
        init(_ value: String?) { self.value = value; written = [] }
    }
    private struct Floors: View {
        @ObservedObject var app: App
        var mode: KozmosChipGroupSelectionMode? = .single
        var body: some View {
            let chips = Group {
                KozmosChip(text: "Ground", value: "G") { app.pressed.append("G") }
                // What it says of itself is the group's to say, and it has no remove.
                KozmosChip(text: "First", value: "1", selected: true, onRemove: { app.pressed.append("remove") }, icon: { EmptyView() })
                KozmosChip(text: "Roof", value: "R", disabled: true) { app.pressed.append("R") }
            }
            if let mode {
                KozmosChipGroup(selectionMode: mode, value: $app.value) { chips }.accessibilityLabel("Floor")
            } else {
                KozmosChipGroup { chips }
            }
        }
    }

    @MainActor private func press(_ name: String, _ window: UIWindow) async throws {
        _ = try accessibilityElement(named: name, in: window).accessibilityActivate()
        try await Task.sleep(nanoseconds: 150_000_000)
    }
    @MainActor private func chosen(_ window: UIWindow) -> [String] {
        accessibilityElements(window).filter { $0.accessibilityTraits.contains(.selected) }.compactMap(\.accessibilityLabel)
    }

    @MainActor func testOneIsChosenAndAPressMovesIt() async throws {
        let app = App(nil)
        try await inspectAccessibility(Floors(app: app)) { window in
            XCTAssertEqual(self.chosen(window), [], "none yet, whatever a chip says")
            try await self.press("First", window)
            XCTAssertEqual(self.chosen(window), ["First"])
            try await self.press("Ground", window)
            XCTAssertEqual(self.chosen(window), ["Ground"])
            try await self.press("Ground", window)
            XCTAssertEqual(self.chosen(window), ["Ground"], "a second press keeps it")
            try await self.press("Roof", window)
            XCTAssertEqual(self.chosen(window), ["Ground"], "a disabled one is not chosen")
        }
        XCTAssertEqual(app.written, ["1", "G"], "each choice asked for once")
        XCTAssertEqual(app.pressed, ["G", "G"], "a chip's own action runs at each press")
    }

    @MainActor func testTheGroupIsNamedAndItsChipsHaveNoRemove() async throws {
        try await inspectAccessibility(Floors(app: App("1"))) { window in
            XCTAssertEqual(accessibilityElements(window).compactMap(\.accessibilityLabel), ["Ground", "First", "Roof"], describeAccessibility(window))
            let group = accessibilityNodes(window).filter { $0.accessibilityLabel == "Floor" }
            XCTAssertEqual(group.count, 1, describeAccessibility(window))
            XCTAssertEqual(group.first.map { accessibilityElements($0).count }, 3)
        }
    }

    /// The chosen one is drawn as a chip that is on.
    @MainActor func testTheChosenOneIsDrawnOn() throws {
        func group(_ value: String?) -> some View {
            KozmosChipGroup(selectionMode: .single, value: .constant(value)) { KozmosChip(text: "Ground", value: "G") {} }
        }
        for (value, on) in [("G" as String?, true), (nil, false)] {
            let alone = try DrawnPixels.draw(KozmosChip(text: "Ground", selected: on) {})
            XCTAssertLessThanOrEqual(try XCTUnwrap(try DrawnPixels.draw(group(value)).largestDifference(from: alone)), 2, "\(value ?? "none")")
        }
    }

    /// Any other group is as it was: each chip on or off by itself, with its remove.
    @MainActor func testChipsAreTheirOwnInAnyOtherGroup() async throws {
        for mode in [nil, KozmosChipGroupSelectionMode.multiple] {
            let app = App("G")
            try await inspectAccessibility(Floors(app: app, mode: mode)) { window in
                XCTAssertEqual(self.chosen(window), ["First"], "its own state, the group chooses none: \(describeAccessibility(window))")
                XCTAssertEqual(accessibilityElements(window).compactMap(\.accessibilityLabel).count, 4, "the remove too")
                try await self.press("Ground", window)
                XCTAssertEqual(app.pressed, ["G"])
                XCTAssertEqual(app.written, [])
            }
        }
    }
}
#endif
