import XCTest
import SwiftUI
@testable import Kozmos

/// The route preview's Start has a mark, as on the web and Compose (decision 299).
final class KozmosRouteSummaryStartMarkTests: XCTestCase {
    /// The route preview's Start button has the web's and Compose's mark,
    /// navigation-pointer-01 at 20, before its label. Named by a space, the
    /// button draws its mark alone.
    @MainActor func testStartHasTheNavigationMark() throws {
        let white: (UInt8, UInt8, UInt8, UInt8) -> Bool = { r, g, b, a in a > 200 && min(r, g, b) > 200 }
        let summary = try DrawnPixels.draw(
            KozmosRouteSummary(etaText: "", distanceText: "", state: .preview, onEndRoute: {}, onStartNavigation: {}, startNavigationLabel: "\u{00A0}")
                .frame(width: 320).environment(\.colorScheme, .light), scale: 3)
        let mark = try DrawnPixels.draw(
            KozmosIcon("navigation-pointer-01").environment(\.kozmosIconHostInk, .white).background(Color.black), scale: 3)
        let expected = try XCTUnwrap(mark.boundingBox(where: white))
        // The button, in the card's 16: its fill is the theme's, so what is white in it is the mark.
        let button = CGRect(x: 100, y: summary.size.height - 16 - 40, width: 120, height: 36)
        let fill = summary.pixel(at: CGPoint(x: 160, y: button.minY - 1))
        XCTAssertFalse(white(fill.r, fill.g, fill.b, fill.a), "the button was not found: \(fill)")
        let found = try XCTUnwrap(summary.boundingBox(in: insideFill(summary, button, not: white), where: white), "Start has no mark")
        XCTAssertEqual(found.width, expected.width, accuracy: 0.7)
        XCTAssertEqual(found.height, expected.height, accuracy: 0.7)
    }

    /// The part of `region` within the button's fill, on the row through its middle.
    private func insideFill(_ drawn: DrawnPixels, _ region: CGRect, not white: (UInt8, UInt8, UInt8, UInt8) -> Bool) -> CGRect {
        let row = region.minY - 1
        var left = drawn.size.width / 2, right = left
        func filled(_ x: CGFloat) -> Bool { let p = drawn.pixel(at: CGPoint(x: x, y: row)); return p.a > 200 && !white(p.r, p.g, p.b, p.a) }
        while left > 0, filled(left - 1) { left -= 1 }
        while right < drawn.size.width, filled(right + 1) { right += 1 }
        return CGRect(x: left + 4, y: region.minY, width: right - left - 8, height: region.height)
    }
}
