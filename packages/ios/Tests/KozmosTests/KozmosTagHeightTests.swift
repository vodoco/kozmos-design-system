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
}
