#if os(iOS)
import SwiftUI
import UIKit
import XCTest

@testable import Kozmos

/// GAP-410: React's BreadcrumbSeparator, a mark of the product's own between
/// the titles.
final class KozmosBreadcrumbSeparatorTests: XCTestCase {
    private let page = ["Home", "Maps", "Terminal 2"]

    @MainActor func testItStandsBetweenTheTitlesInTheMutedColour() throws {
        for scheme in [ColorScheme.light, .dark] {
            let crumbs = KozmosBreadcrumb(items: page, onSelect: { _ in }) { KozmosWholeIcon(side: 12) }
            let drawn = try DrawnPixels.draw(crumbs.environment(\.colorScheme, scheme))
            let want = DrawnPixels.matches(try DrawnPixels.resolved(KozmosColors.primitivesColorsForeground400, in: scheme), tolerance: 2)
            // No line of a letter is as wide as the mark.
            var marks = 0
            let y = drawn.size.height / 2
            var x: CGFloat = 0
            while x < drawn.size.width - 12 {
                if (0..<23).allSatisfy({ let p = drawn.pixel(at: CGPoint(x: x + CGFloat($0) / 2 + 0.25, y: y)); return want(p.r, p.g, p.b, p.a) }) { marks += 1; x += 12 } else { x += 0.5 }
            }
            XCTAssertEqual(marks, 2, "\(scheme)")
        }
    }

    /// Whatever size it was asked for, as the web's CSS holds it: the chevron
    /// given by name is the chevron.
    @MainActor func testAKozmosIconTakesTheChevronsSize() throws {
        for text in [DynamicTypeSize.large, .accessibility3] {
            let given = KozmosBreadcrumb(items: page, onSelect: { _ in }) { KozmosIcon("chevron-right", size: .lg) }
            let drawn = try DrawnPixels.draw(given.environment(\.dynamicTypeSize, text))
            let plain = try DrawnPixels.draw(KozmosBreadcrumb(items: page, onSelect: { _ in }).environment(\.dynamicTypeSize, text))
            XCTAssertEqual(drawn.size, plain.size, "\(text)")
            XCTAssertEqual(drawn.largestDifference(from: plain), 0, "\(text)")
        }
    }

    @MainActor func testWordsAreDrawnMutedAndNoneIsHeard() async throws {
        let crumbs = KozmosBreadcrumb(items: page, onSelect: { _ in }) { Text("/") }
        let texts = DrawnTexts.read(crumbs, width: 390, height: 60).map(\.words)
        XCTAssertEqual(texts.filter { $0 == "/" }.count, 2, "\(texts)")
        try await inspectAccessibility(crumbs) { window in
            XCTAssertEqual(accessibilityElements(window).compactMap(\.accessibilityLabel), self.page, describeAccessibility(window))
        }
    }

    @MainActor func testWithNoneItIsTheChevron() async throws {
        var chosen: [Int] = []
        let crumbs = KozmosBreadcrumb(items: page) { chosen.append($0) }
        XCTAssertEqual(DrawnTexts.read(crumbs, width: 390, height: 60).map(\.words), page)
        XCTAssertGreaterThan(try XCTUnwrap(try DrawnPixels.draw(crumbs).largestDifference(from: DrawnPixels.draw(
            KozmosBreadcrumb(items: page, onSelect: { _ in }) { Color.clear.frame(width: 14, height: 14) }))), 60, "a chevron is drawn")
        try await inspectAccessibility(crumbs) { XCTAssertTrue(try accessibilityElement(named: "Maps", in: $0).accessibilityActivate()) }
        XCTAssertEqual(chosen, [1])
    }
}
#endif
