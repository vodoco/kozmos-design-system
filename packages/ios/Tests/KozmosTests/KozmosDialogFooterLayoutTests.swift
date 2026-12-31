#if os(iOS)
import SwiftUI
import XCTest

@testable import Kozmos

/// GAP-422: React's `DialogFooter layout`. Stacked is a column at every width,
/// each button as wide as the contents, 8 apart, the main one first.
final class KozmosDialogFooterLayoutTests: XCTestCase {
    /// Each button's name and its frame, in the order they are read. A nil
    /// layout is a call that names none.
    @MainActor private func buttons(_ width: CGFloat, _ layout: KozmosDialogFooterLayout?, primary: String = "Save") async throws -> [(name: String, frame: CGRect)] {
        let dialog: KozmosDialog<EmptyView>
        if let layout {
            dialog = KozmosDialog(isPresented: .constant(true), title: "Keep the change?", primaryActionTitle: primary, secondaryActionTitle: "Cancel",
                                  onPrimaryAction: {}, onSecondaryAction: {}, footerLayout: layout)
        } else {
            dialog = KozmosDialog(isPresented: .constant(true), title: "Keep the change?", primaryActionTitle: primary, secondaryActionTitle: "Cancel",
                                  onPrimaryAction: {}, onSecondaryAction: {})
        }
        var found: [(name: String, frame: CGRect)] = []
        try await inspectAccessibility(dialog, size: CGSize(width: width, height: 844)) { window in
            for element in accessibilityElements(window) {
                if let name = element.accessibilityLabel, [primary, "Cancel"].contains(name) { found.append((name, element.accessibilityFrame)) }
            }
        }
        XCTAssertEqual(found.count, 2)
        return found
    }

    @MainActor func testStackedIsAColumnFromEdgeToEdgeWithTheMainActionFirst() async throws {
        // 16 beside the dialog and 17 in it, each side; at most 512 wide.
        for (width, contents) in [(CGFloat(390), CGFloat(324)), (800, 478)] {
            let found = try await buttons(width, .stacked)
            XCTAssertEqual(found.map(\.name), ["Save", "Cancel"], "read in that order")
            for button in found { XCTAssertEqual(button.frame.width, contents, accuracy: 1, "\(width): \(button.name)") }
            XCTAssertEqual(found[1].frame.minY - found[0].frame.maxY, 8, accuracy: 1, "\(width): the main one on top, 8 over the other")
            XCTAssertEqual(found[0].frame.minX, found[1].frame.minX, accuracy: 1)
            for button in found { XCTAssertGreaterThanOrEqual(button.frame.height, 44) }
        }
    }

    /// Without it, and with `.responsive`, the footer is the row it was, and
    /// the column at the end where the row does not fit.
    @MainActor func testResponsiveIsTheRowItWas() async throws {
        for layout in [nil, .responsive] as [KozmosDialogFooterLayout?] {
            let row = try await buttons(390, layout)
            XCTAssertEqual(row.map(\.name), ["Cancel", "Save"])
            XCTAssertEqual(row[0].frame.minY, row[1].frame.minY, accuracy: 1)
            XCTAssertEqual(row[1].frame.maxX, 390 - 33, accuracy: 1, "at the contents' end")
            XCTAssertEqual(row[1].frame.minX - row[0].frame.maxX, 8, accuracy: 1)
            let long = "Save it as a new version of the map"
            let column = try await buttons(390, layout, primary: long)
            XCTAssertEqual(column.map(\.name), [long, "Cancel"])
            XCTAssertEqual(column[1].frame.minY - column[0].frame.maxY, 8, accuracy: 1)
            XCTAssertLessThan(column[1].frame.width, 120, "no wider than its word")
        }
    }
}
#endif
