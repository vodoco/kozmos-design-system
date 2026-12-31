import XCTest
import SwiftUI
#if os(iOS)
import UIKit
#endif
@testable import Kozmos

/// Decision 239 (GAP-342): a Tag is 24 tall on every platform and in Figma,
/// removable or not. Its remove is a 16 box 4 from the end (decision 238), so
/// a removable Tag was 24 already; one without drew the caption's own line,
/// about 14, inside 4 above and below.
final class KozmosTagHeightTests: XCTestCase {
    #if os(iOS)
    @MainActor func testATagIs24TallRemovableOrNot() {
        for (name, tag) in [
            ("plain", KozmosTag("Vegan")),
            ("outline", KozmosTag("Vegan", variant: .outline)),
            ("removable", KozmosTag("Vegan", onRemove: {})),
            ("outline removable", KozmosTag("Vegan", variant: .outline, onRemove: {})),
        ] {
            let drawn = UIHostingController(rootView: tag.fixedSize())
                .sizeThatFits(in: CGSize(width: 400, height: 400))
            XCTAssertEqual(drawn.height, 24, accuracy: 0.5, name)
        }
    }
    #endif

    /// 11 at each side, the web's and Figma's line and 10 of padding; a remove
    /// keeps its 4 (decision 238).
    @MainActor func testATagsWordsStandElevenFromItsEnds() throws {
        let words = try DrawnPixels.draw(Text("Vegan").kozmosFont(.caption, weight: .semibold)).width
        for variant in [KozmosTag.KozmosTagVariant.secondary, .outline] {
            XCTAssertEqual(try DrawnPixels.draw(KozmosTag("Vegan", variant: variant)).width - words, 2 * (11 + 11), "\(variant)")
            XCTAssertEqual(try DrawnPixels.draw(KozmosTag("Vegan", variant: variant, onRemove: {})).width - words, 2 * (11 + 4 + 16 + 4), "\(variant), removable")
        }
    }

    /// Round ends at any height, as the web's: a taller Tag's corner is as
    /// empty as a capsule's, not a radius of 12's.
    @MainActor func testATagsEndsStayRoundWhenItsTextGrows() throws {
        let tag = try DrawnPixels.draw(KozmosTag("Vegan").environment(\.dynamicTypeSize, .accessibility3).fixedSize())
        let (width, height) = (CGFloat(tag.width) / 2, CGFloat(tag.height) / 2)
        try XCTSkipIf(height < 30, "text does not grow here")
        let capsule = try DrawnPixels.draw(Capsule(style: .circular).fill(Color.red).frame(width: width, height: height))
        for x in stride(from: CGFloat(0.5), to: height / 2, by: 1) {
            for y in stride(from: CGFloat(0.5), to: height / 2, by: 1) {
                let at = CGPoint(x: x, y: y)
                XCTAssertEqual(Double(tag.pixel(at: at).a), Double(capsule.pixel(at: at).a), accuracy: 12, "\(at)")
            }
        }
    }
}
