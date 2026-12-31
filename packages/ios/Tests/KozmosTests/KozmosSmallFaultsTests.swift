#if os(iOS)
import SwiftUI
import UIKit
import XCTest

@testable import Kozmos

/// GAP-627: small faults, each measured before it was mended.
final class KozmosSmallFaultsTests: XCTestCase {
    /// A chip with a remove and no action of its own still says it is selected.
    @MainActor func testAChipWithARemoveAloneSaysItIsSelected() async throws {
        let chips = VStack {
            KozmosChip(text: "Cafes", selected: true, onRemove: {})
            KozmosChip(text: "Shops", selected: false, onRemove: {})
            KozmosChip(text: "Gates", selected: true)
        }
        try await inspectAccessibility(chips) { window in
            for (name, selected) in [("Cafes", true), ("Shops", false), ("Gates", true)] {
                let chip = try self.accessibilityElement(named: name, in: window)
                XCTAssertEqual(chip.accessibilityTraits.contains(.selected), selected, name)
                XCTAssertFalse(chip.accessibilityTraits.contains(.button), "\(name): a press does nothing")
            }
        }
    }

    /// The words of a row's state are the app's, and English where it gives none.
    /// That a tree hands them to its rows: `testATreesStateWordsAreTheApps` in
    /// the interaction tests, as a hosted tree gives a unit test no row.
    @MainActor func testATreesStateWordsAreTheApps() async throws {
        let nodes = [KozmosTreeNode(id: "a", value: "Alpha", children: [KozmosTreeNode(id: "a1", value: "Inner")]),
                     KozmosTreeNode(id: "b", value: "Bravo", isCheckDisabled: true)]
        let turkish = KozmosTreeStateLabels(checked: "İşaretli", unchecked: "İşaretsiz", mixed: "Karışık", checkDisabled: "Değiştirilemez",
                                            expanded: "Açık", collapsed: "Kapalı", expand: "Aç", collapse: "Kapat")
        for (words, alpha, bravo, action) in [(turkish, "İşaretli, Kapalı", "İşaretsiz, Değiştirilemez", "Aç"),
                                              (KozmosTreeStateLabels(), "Checked, Collapsed", "Unchecked, Cannot be changed", "Expand")] {
            let rows = VStack(spacing: 0) {
                KozmosTreeDividedRow(node: nodes[0], depth: 0, isParent: true, open: false, density: .default, bleed: 0, divided: false,
                                     checked: .checked, stateLabels: words, onDisclosure: {}) {}
                KozmosTreeDividedRow(node: nodes[1], depth: 0, isParent: false, open: false, density: .default, bleed: 0, divided: false,
                                     checked: .unchecked, stateLabels: words) {}
            }
            try await inspectAccessibility(rows, size: CGSize(width: 400, height: 200)) { window in
                let parent = try self.accessibilityElement(named: "Alpha", in: window)
                XCTAssertEqual(parent.accessibilityValue, alpha)
                XCTAssertEqual(parent.accessibilityCustomActions?.map(\.name), [action])
                XCTAssertEqual(try self.accessibilityElement(named: "Bravo", in: window).accessibilityValue, bravo)
            }
        }
        XCTAssertEqual(KozmosTreeChecks.spokenValue(checked: .indeterminate, isParent: true, open: true, labels: turkish), "Karışık, Açık")
    }

    /// The pill's badge is heard after the item's name, as a rail's count is:
    /// one button of the item's own size, selected or disabled as it is.
    @MainActor func testANavigationItemsPillIsHeardAfterItsName() async throws {
        for placement in [KozmosNavigationItemPlacement.side, .top] {
            for (selected, disabled) in [(false, false), (true, false), (false, true)] {
                var pressed = 0
                let item = KozmosNavigationItem(label: "Alerts", placement: placement, selected: selected, disabled: disabled, action: { pressed += 1 }) {
                    KozmosIcon("bell-01")
                } badge: {
                    Text("12")
                }
                try await inspectAccessibility(item.frame(width: 240)) { window in
                    let name = "\(placement), selected \(selected), disabled \(disabled)", all = self.accessibilityElements(window)
                    XCTAssertEqual(all.map { $0.accessibilityLabel ?? "" }, ["Alerts, 12"], name)
                    let button = try XCTUnwrap(all.first)
                    XCTAssertTrue(button.accessibilityTraits.contains(.button), name)
                    XCTAssertEqual(button.accessibilityTraits.contains(.selected), selected, name)
                    XCTAssertEqual(button.accessibilityTraits.contains(.notEnabled), disabled, name)
                    XCTAssertGreaterThanOrEqual(button.accessibilityFrame.height, 44, name)
                    _ = button.accessibilityActivate()
                    XCTAssertEqual(pressed, disabled ? 0 : 1, name)
                }
            }
        }
    }

    /// At the largest text a long note stays in its row, either way it is read,
    /// and one with room is whole, as it was.
    @MainActor func testATreeRowsLongNoteStaysInItsRow() async throws {
        let red: (UInt8, UInt8, UInt8, UInt8) -> Bool = { r, g, b, _ in Int(r) + Int(g) + Int(b) < 600 }
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            // The row alone: a tree's scroller cuts off what runs out of it.
            let tree = KozmosTreeDividedRow(node: KozmosTreeNode(value: "Main building", meta: "Changes awaiting publish"), depth: 0, isParent: false,
                                            open: false, density: .default, bleed: 0, divided: false) {}
                .frame(width: 300, height: 120)
                .padding(.horizontal, 60)
                .environment(\.layoutDirection, direction)
                .environment(\.dynamicTypeSize, .accessibility5)
                .background(Color.white).environment(\.colorScheme, .light)
            let drawn = try await RenderedPixels.render(tree, size: CGSize(width: 420, height: 120))
            let ink = try XCTUnwrap(DrawnPixels(XCTUnwrap(drawn.image.cgImage), scale: drawn.scale).boundingBox(where: red), "nothing drawn")
            XCTAssertGreaterThanOrEqual(ink.minX, 60, "\(direction): off the row's left, \(ink)")
            XCTAssertLessThanOrEqual(ink.maxX, 360, "\(direction): off the row's right, \(ink)")
        }
    }
}
#endif
