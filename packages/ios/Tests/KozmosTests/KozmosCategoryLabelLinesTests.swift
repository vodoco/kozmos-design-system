import SwiftUI
import XCTest
@testable import Kozmos

/// Decision 78 (GAP-010): a category name in Han, kana or Hangul gets a third
/// line, so a long word shows whole; other scripts keep two.
final class KozmosCategoryLabelLinesTests: XCTestCase {
    func testACjkNameGetsThreeLines() {
        for label in ["カスタマーサービス", "ヴィーガン・ベジタリアン", "고객 서비스", "客户服务"] {
            XCTAssertEqual(kozmosCategoryLabelLineLimit(label), 3, label)
        }
    }

    func testOtherScriptsKeepTwo() {
        for label in ["Customer service", "خدمة العملاء", "Сервис"] {
            XCTAssertEqual(kozmosCategoryLabelLineLimit(label), 2, label)
        }
    }

    #if os(iOS)
    /// A name has its tile's whole width and 3 past it at each side before it
    /// breaks, as the web's: "Accessibility", 66 wide, in the 62 a phone's
    /// narrowest panels leave a tile.
    @MainActor func testANameHasItsTilesWholeWidth() throws {
        let drawn = DrawnTexts.read(
            KozmosCategoryTile(category: .init(id: "a", label: "Accessibility"), onSelect: { _ in }) { KozmosIcon("bus") }.frame(width: 62).padding(40))
        XCTAssertEqual(drawn.map(\.words), ["Accessibility"])
        XCTAssertEqual(drawn.first?.baselines.count, 1, "the word is broken: \(drawn)")
    }
    #endif
}
