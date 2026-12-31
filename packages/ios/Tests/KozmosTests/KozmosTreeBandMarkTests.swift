import SwiftUI
import XCTest
@testable import Kozmos

/// GAP-329: a divided tree's selected band has a mark at its start, as a rail
/// item's bar: its fill alone stands 1.13:1 from an open row's surface.
final class KozmosTreeBandMarkTests: XCTestCase {
    private let bleed: CGFloat = 16

    /// A row 200 wide, its bleed past it on both sides.
    @MainActor private func draw(divided: Bool = true, selected: Bool = true, fill: KozmosTreeRowFill = .band, open: Bool = false,
                                 actions: Bool = false, scheme: ColorScheme = .light, direction: LayoutDirection = .leftToRight) throws -> DrawnPixels {
        let row = KozmosTreeDividedRow(node: KozmosTreeNode(value: "Level 1"), depth: 1, isParent: true, open: open, density: .default, bleed: bleed,
                                       divided: divided, selected: selected, rowFill: fill, actions: actions ? AnyView(Text("Edit")) : nil, action: {})
        return try DrawnPixels.draw(row.frame(width: 200 + 2 * bleed).environment(\.colorScheme, scheme).environment(\.layoutDirection, direction))
    }

    @MainActor private func mark(_ drawn: DrawnPixels, _ scheme: ColorScheme = .light) throws -> CGRect? {
        let theme = try DrawnPixels.resolved(KozmosColors.primitivesColorsTheme600, in: scheme)
        return drawn.boundingBox(where: DrawnPixels.matches(theme, tolerance: 2))
    }

    @MainActor func testTheMarkIsTwoWideAndTheRowsHeightAtTheBleedsEdge() throws {
        for scheme in [ColorScheme.light, .dark] {
            for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                for actions in [false, true] {
                    let on = "\(scheme) \(direction) \(actions)"
                    let drawn = try draw(actions: actions, scheme: scheme, direction: direction)
                    let mark = try XCTUnwrap(mark(drawn, scheme), "\(on): no mark")
                    // The row's 44, and not the 1 under it.
                    XCTAssertEqual(drawn.size.height, 45, accuracy: 0.5, on)
                    XCTAssertEqual(mark, CGRect(x: direction == .leftToRight ? 0 : drawn.size.width - 2, y: 0, width: 2, height: 44), on)
                }
            }
        }
    }

    /// The band's own fill is what it was, right up to the mark.
    @MainActor func testTheFillIsUnchanged() throws {
        for scheme in [ColorScheme.light, .dark] {
            let marked = try draw(scheme: scheme), plain = try draw(divided: false, scheme: scheme)
            let row = CGRect(x: 2, y: 0, width: 230, height: 44)
            XCTAssertEqual(marked.cropped(to: row).largestDifference(from: plain.cropped(to: row)), 0, "\(scheme)")
        }
    }

    @MainActor func testNoOtherRowHasOne() throws {
        for (divided, selected, fill) in [(true, false, KozmosTreeRowFill.band), (true, true, .inset), (false, true, .band), (false, true, .inset)] {
            for open in [false, true] {
                XCTAssertNil(try mark(draw(divided: divided, selected: selected, fill: fill, open: open)), "\(divided) \(selected) \(fill) \(open)")
            }
        }
    }
}
