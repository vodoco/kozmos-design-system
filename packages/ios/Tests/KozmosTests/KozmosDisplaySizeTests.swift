import SwiftUI
import XCTest
#if os(iOS)
import UIKit
#endif
@testable import Kozmos

/// Decision 203 (GAP-272) on SwiftUI: one display size, 48pt bold from the
/// display type tokens, as `KozmosText(style: .display)` and
/// `KozmosHeading(size: .display)`, which keeps its level as its rank. It
/// grows with Dynamic Type along the large title's curve, as Heading 1 does.
final class KozmosDisplaySizeTests: XCTestCase {
    func testTheDisplaySizeComesFromTheTokens() {
        XCTAssertEqual(KozmosTypography.displaySize, 48)
        XCTAssertEqual(KozmosTypography.displayLineHeight, 54)
        XCTAssertEqual(KozmosDimensions.semanticsTypographyDisplaySize, 48)
        XCTAssertEqual(KozmosDimensions.semanticsTypographyDisplayLineheight, 54)
        XCTAssertEqual(KozmosDimensions.semanticsTypographyDisplayLetterspacing, 0)
        XCTAssertTrue(KozmosTextStyle.allCases.contains(.display))
        XCTAssertEqual(KozmosHeadingSize.allCases, [.display])
    }

    #if os(iOS)
    /// The height a view needs on a 390pt-wide screen at a text size.
    @MainActor private func height<V: View>(_ view: V, at size: DynamicTypeSize = .large) -> CGFloat {
        let host = UIHostingController(rootView: view.environment(\.dynamicTypeSize, size))
        return host.sizeThatFits(in: CGSize(width: 390, height: 10_000)).height
    }

    /// At the default text size, one line is 48pt bold in a box of React's
    /// 54; Text and Heading draw it alike, and Heading 1 is smaller.
    @MainActor func testTextAndHeadingDrawTheDisplaySizeAt48ptBold() throws {
        for view in [AnyView(KozmosText("Gate", style: .display)), AnyView(KozmosHeading("Gate", level: .h2, size: .display))] {
            XCTAssertEqual(height(view), 54, accuracy: 0.5)
            let drawn = try XCTUnwrap(DrawnTexts.read(view).first)
            XCTAssertEqual(drawn.size, 48, accuracy: 0.1)
            XCTAssertEqual(drawn.weight, 700)
        }
        XCTAssertLessThan(height(KozmosHeading("Gate", level: .h1)), 54 - 8)
    }

    /// Wrapped, its lines are SF Pro's own at 48pt bold: SwiftUI sets no
    /// line tighter than the font's (React's and Compose's are 54).
    @MainActor func testTheDisplaySizesLinesAreTheFontsOwn() {
        let font = UIFont.systemFont(ofSize: 48, weight: .bold)
        let one = height(KozmosText("Gate", style: .display))
        let two = height(KozmosText("Gate\nGate", style: .display))
        XCTAssertEqual(two - one, font.lineHeight, accuracy: 0.5, "one line \(one), two \(two)")
        let headingOne = height(KozmosHeading("Gate", size: .display))
        let headingTwo = height(KozmosHeading("Gate\nGate", size: .display))
        XCTAssertEqual(headingTwo - headingOne, font.lineHeight, accuracy: 0.5, "heading: one line \(headingOne), two \(headingTwo)")
    }

    /// It grows with the reader's text size, as Heading 1 does.
    @MainActor func testTheDisplaySizeGrowsWithTheReadersTextSize() {
        for view in [AnyView(KozmosText("Gate", style: .display)), AnyView(KozmosHeading("Gate", size: .display))] {
            let normal = height(view)
            let large = height(view, at: .accessibility3)
            XCTAssertGreaterThan(large, normal * 1.3, "from \(normal) to \(large)")
        }
    }
    #endif
}
