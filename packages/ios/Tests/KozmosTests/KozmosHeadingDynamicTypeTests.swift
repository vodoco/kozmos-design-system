import SwiftUI
import XCTest
#if os(iOS)
import UIKit
#endif
@testable import Kozmos

/// React's heading is sized in rem, so it grows with the reader's text size,
/// and Compose's in sp. SwiftUI's was `.system(size:)` at a fixed point size,
/// which Dynamic Type never touches: at the largest text sizes the page's
/// body grew around headings that stayed as they were. Each level now grows
/// with Dynamic Type as the text styles nearest its size do, and at the
/// default text size it is React's size on React's line (decision 300).
final class KozmosHeadingDynamicTypeTests: XCTestCase {
    #if os(iOS)
    /// The height a view needs on a 390pt-wide screen at a text size.
    @MainActor private func height<V: View>(_ view: V, at size: DynamicTypeSize) -> CGFloat {
        let host = UIHostingController(rootView: view.environment(\.dynamicTypeSize, size))
        return host.sizeThatFits(in: CGSize(width: 390, height: 10_000)).height
    }

    @MainActor func testEveryLevelGrowsWithTheReadersTextSize() {
        var unchanged: [String] = []
        for level in KozmosHeadingLevel.allCases {
            let heading = KozmosHeading("Gate", level: level)
            let normal = height(heading, at: .large)
            let large = height(heading, at: .accessibility3)
            if large < normal * 1.3 { unchanged.append("h\(level.rawValue): \(normal) → \(large)") }
        }
        XCTAssertEqual(unchanged, [], "levels that do not grow by a third from the default text size to accessibility 3")
    }

    /// React's sizes and lines, `HEADING_LEVEL_CLASSES`.
    private static let react: [KozmosHeadingLevel: (size: CGFloat, line: CGFloat)] = [
        .h1: (36, 40), .h2: (30, 36), .h3: (24, 32), .h4: (20, 28), .h5: (18, 28), .h6: (16, 24)
    ]

    /// At the default text size each level is React's size, bold, and takes
    /// the room of React's line.
    @MainActor func testAtTheDefaultTextSizeEachLevelIsReactsSizeOnItsLine() throws {
        for level in KozmosHeadingLevel.allCases {
            let expected = try XCTUnwrap(Self.react[level])
            let heading = KozmosHeading("Gate", level: level)
            XCTAssertEqual(height(heading, at: .large), expected.line, accuracy: 0.4, "h\(level.rawValue)'s line")
            let drawn = try XCTUnwrap(DrawnTexts.read(heading, at: .large).first, "h\(level.rawValue)")
            XCTAssertEqual(drawn.size, expected.size, accuracy: 0.1, "h\(level.rawValue)")
            XCTAssertEqual(drawn.weight, 700, "h\(level.rawValue)")
        }
    }

    /// Each level's line grows as the line of the text style nearest its size
    /// does: h1 as the large title's, h2 the title's, h3 title 2's, h4 title
    /// 3's, h5 the headline's and h6 the body's, as UIKit scales them.
    @MainActor func testEachLevelsLineGrowsAlongItsTextStyle() throws {
        let styles: [KozmosHeadingLevel: UIFont.TextStyle] = [
            .h1: .largeTitle, .h2: .title1, .h3: .title2, .h4: .title3, .h5: .headline, .h6: .body
        ]
        let traits = UITraitCollection(preferredContentSizeCategory: .accessibilityExtraLarge)
        for level in KozmosHeadingLevel.allCases {
            let style = try XCTUnwrap(styles[level])
            let line = UIFontMetrics(forTextStyle: style).scaledValue(for: try XCTUnwrap(Self.react[level]).line, compatibleWith: traits)
            XCTAssertEqual(height(KozmosHeading("Gate", level: level), at: .accessibility3), line, accuracy: 0.5,
                           "h\(level.rawValue) at accessibility 3, its line scaled as \(style.rawValue)")
        }
    }

    /// The levels stay in order at every text size: a larger rank's letters are
    /// never smaller. Their lines need not be: at the largest sizes 24 and 18
    /// are drawn almost alike, and 18 has the looser line.
    @MainActor func testTheLevelsKeepTheirOrderAtEveryTextSize() throws {
        for size in DynamicTypeSize.allCases {
            let sizes = try KozmosHeadingLevel.allCases.map {
                try XCTUnwrap(DrawnTexts.read(KozmosHeading("Gate", level: $0), at: size).first).size
            }
            XCTAssertEqual(sizes, sizes.sorted(by: >), "\(size): \(sizes)")
        }
    }
    #endif
}
