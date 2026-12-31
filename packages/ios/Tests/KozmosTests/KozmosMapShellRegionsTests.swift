import SwiftUI
import XCTest
@testable import Kozmos

/// GAP-404: how the shell is divided before anything is laid out in it, by the
/// web's rules, and the web's own cases (`adaptive-map-layout.test.ts`).
final class KozmosMapShellRegionsTests: XCTestCase {
    private func regions(
        _ size: CGSize, safeArea: EdgeInsets = EdgeInsets(), direction: LayoutDirection = .leftToRight,
        strip: KozmosMapCollisionInsets = .zero, usable: [CGRect]? = nil, separates: Bool = true, atEnd: Bool = false
    ) -> KozmosMapShellRegions {
        KozmosMapShellRegions(size: size, safeArea: safeArea, layoutDirection: direction, keepingOutOf: strip,
                              usable: usable, separates: separates, panelAtEnd: atEnd)
    }

    private let left = CGRect(x: 0, y: 0, width: 390, height: 700)
    private let right = CGRect(x: 410, y: 0, width: 390, height: 700)
    private let unfolded = CGSize(width: 800, height: 700)

    func testWithNeitherTheMapHasAllOfTheShell() {
        let safe = EdgeInsets(top: 59, leading: 5, bottom: 34, trailing: 7)
        let all = regions(CGSize(width: 390, height: 844), safeArea: safe)
        XCTAssertEqual(all.map, CGRect(x: 0, y: 0, width: 390, height: 844))
        XCTAssertNil(all.panel)
        XCTAssertEqual(all.mapSafeArea, safe)
    }

    func testEitherSideOfAHingeThePanelIsAtItsOwnSide() {
        for (direction, atEnd, panelLeft) in [
            (LayoutDirection.leftToRight, false, true), (.leftToRight, true, false),
            (.rightToLeft, false, false), (.rightToLeft, true, true),
        ] {
            for usable in [[left, right], [right, left]] {
                let two = regions(unfolded, direction: direction, usable: usable, atEnd: atEnd)
                XCTAssertEqual(two.panel, panelLeft ? left : right, "\(direction), end \(atEnd)")
                XCTAssertEqual(two.map, panelLeft ? right : left, "\(direction), end \(atEnd)")
            }
        }
    }

    func testOneAboveTheOtherTheMapIsAbove() {
        let above = CGRect(x: 0, y: 0, width: 700, height: 300), below = CGRect(x: 0, y: 320, width: 700, height: 400)
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            for atEnd in [false, true] {
                let two = regions(CGSize(width: 700, height: 720), direction: direction, usable: [below, above], atEnd: atEnd)
                XCTAssertEqual(two.map, above)
                XCTAssertEqual(two.panel, below)
            }
        }
    }

    /// Both need 240 by 120, and not to meet; else all of it is in the largest.
    func testARegionTooSmallOrThatMeetsTheFirstIsNoPanels() {
        for other in [
            CGRect(x: 410, y: 0, width: 239, height: 700), CGRect(x: 410, y: 0, width: 390, height: 119),
            CGRect(x: 380, y: 0, width: 389, height: 700), CGRect(x: 410, y: 0, width: CGFloat.nan, height: 700),
            CGRect(x: 900, y: 0, width: 300, height: 700),
        ] {
            let one = regions(unfolded, usable: [other, left])
            XCTAssertEqual(one.map, left, "\(other)")
            XCTAssertNil(one.panel, "\(other)")
        }
        XCTAssertNil(regions(unfolded, usable: [left, right], separates: false).panel, "a shell with no panel, or one told how to place it, is not divided")
    }

    /// Regions that share an edge do not meet.
    func testRegionsThatTouchAreTwo() {
        let one = CGRect(x: 0, y: 0, width: 400, height: 700), other = CGRect(x: 400, y: 0, width: 400, height: 700)
        XCTAssertEqual(regions(unfolded, usable: [one, other]).panel, one)
    }

    func testAStripAlongAnEdgeIsNobodysAndTheDevicesSafeAreasAreKeptInsideIt() {
        let safe = EdgeInsets(top: 59, leading: 0, bottom: 34, trailing: 0)
        let cut = regions(CGSize(width: 390, height: 844), safeArea: safe,
                          strip: KozmosMapCollisionInsets(top: 60, right: 10, bottom: 20, left: 30))
        XCTAssertEqual(cut.map, CGRect(x: 30, y: 60, width: 350, height: 764))
        XCTAssertEqual(cut.mapSafeArea, safe)
        // Physical edges: the same right to left.
        XCTAssertEqual(regions(CGSize(width: 390, height: 844), direction: .rightToLeft,
                               strip: KozmosMapCollisionInsets(top: 0, right: 10, bottom: 0, left: 30)).map.minX, 30)
        // Regions are cut to what the strip leaves.
        XCTAssertEqual(regions(unfolded, strip: KozmosMapCollisionInsets(top: 60, right: 0, bottom: 0, left: 0), usable: [left, right], atEnd: true).map,
                       CGRect(x: 0, y: 60, width: 390, height: 640))
    }

    func testAStripThatIsNoLengthIsNone() {
        let whole = CGRect(x: 0, y: 0, width: 390, height: 844)
        XCTAssertEqual(regions(whole.size, strip: KozmosMapCollisionInsets(top: -5, right: .nan, bottom: -.infinity, left: 0)).map, whole)
        XCTAssertTrue(regions(whole.size, strip: KozmosMapCollisionInsets(top: 500, right: 0, bottom: 500, left: 0)).isEmpty)
    }

    /// The device's safe areas follow the reading direction and the regions do
    /// not: each region keeps as much of one as it meets.
    func testARegionKeepsTheSafeAreaItMeets() {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let ltr = direction == .leftToRight
            // A notch at the left: 50 there, and nothing at the right.
            let safe = EdgeInsets(top: 24, leading: ltr ? 50 : 0, bottom: 20, trailing: ltr ? 0 : 50)
            let two = regions(unfolded, safeArea: safe, direction: direction, usable: [left, right], atEnd: ltr)
            XCTAssertEqual(two.map, left, "\(direction)")
            XCTAssertEqual(two.mapSafeArea, safe, "\(direction)")
            XCTAssertEqual(two.panelSafeArea, EdgeInsets(top: 24, leading: 0, bottom: 20, trailing: 0), "\(direction)")
        }
    }

    func testAnEmptyListLeavesNothing() {
        let none = regions(unfolded, usable: [])
        XCTAssertTrue(none.isEmpty)
        XCTAssertNil(none.panel)
        XCTAssertFalse(regions(unfolded).isEmpty)
    }

    /// GAP-548: a column fits up to its room and half a point; one that fills
    /// its room fits the next one too, before it is measured in it.
    func testAColumnThatFillsItsRoomFitsTheNext() {
        let fixed = KozmosMapShellControlsMeasure(size: CGSize(width: 44, height: 200), room: 300)
        XCTAssertTrue(fixed.fits(in: 300))
        XCTAssertTrue(fixed.fits(in: 199.6))
        XCTAssertFalse(fixed.fits(in: 199))
        XCTAssertFalse(fixed.fits(in: 0))
        let filling = KozmosMapShellControlsMeasure(size: CGSize(width: 44, height: 300), room: 300)
        XCTAssertTrue(filling.fits(in: 120))
        XCTAssertFalse(KozmosMapShellControlsMeasure(size: CGSize(width: 44, height: 300), room: 120).fits(in: 120))
    }
}
