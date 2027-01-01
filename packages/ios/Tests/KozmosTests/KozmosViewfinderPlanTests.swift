import SwiftUI
import XCTest
@testable import Kozmos

/// Where the viewfinders' header, square and foot stand, in the numbers the
/// web's flexbox gives the same boxes. Plain arithmetic, so it runs on a Mac.
final class KozmosViewfinderPlanTests: XCTestCase {
    private func plan(_ size: CGFloat, _ width: CGFloat, _ height: CGFloat, header: CGFloat = 44, foot: CGFloat) -> KozmosViewfinderPlan {
        // The web's box, its paddings of 16 taken off.
        KozmosViewfinderPlan(size: size, room: CGSize(width: width - 32, height: height - 32), header: header, foot: foot)
    }

    /// On a phone of 390 by 844 the square is whole, a little above the
    /// middle, and what the card says never moves it.
    func testWhereThereIsRoomTheSquareStaysWhateverTheCardSays() {
        for (size, top) in [(250.0, 218.8), (326, 180.8)] {
            for foot in [80.0, 108, 190] {
                let plan = plan(size, 390, 844, foot: foot)
                XCTAssertEqual(plan.side, size)
                XCTAssertEqual(plan.squareTop, top, accuracy: 0.01, "\(size), a foot of \(foot)")
                XCTAssertEqual(plan.footTop, 812 - foot, accuracy: 0.01)
                XCTAssertEqual(plan.height, 812)
            }
        }
    }

    /// Less room: first it moves up, no higher than 16 under the header.
    func testWhereThereIsLessRoomItMovesUpToTheHeaderFirst() {
        let whole = plan(250, 320, 568, foot: 108)
        // 40 % of 536 less half the square is 89.4, and all of it is there. Of
        // 448 it is 54.2, and 2.2 too much.
        XCTAssertEqual(whole.side, 250)
        XCTAssertEqual(whole.squareTop, 89.4 + 19, accuracy: 0.01)
        let tight = plan(250, 320, 480, foot: 108)
        XCTAssertEqual(tight.side, 250)
        XCTAssertEqual(tight.squareTop, 52 + 19, accuracy: 0.01)
        XCTAssertEqual(tight.footTop, tight.squareTop + 250 + 19, accuracy: 0.01)
    }

    /// Then it grows smaller, 16 clear of the header and the foot, and never
    /// wider than its room less its edge.
    func testThenItGrowsSmaller() {
        let low = plan(250, 390, 420, foot: 108)
        XCTAssertEqual(low.side, 388 - 44 - 108 - 32 - 6, accuracy: 0.01)
        XCTAssertEqual(low.squareTop, 44 + 19, accuracy: 0.01)
        XCTAssertEqual(low.height, 388)
        let narrow = plan(326, 320, 844, foot: 108)
        XCTAssertEqual(narrow.side, 282)
        XCTAssertEqual(narrow.squareTop + narrow.side / 2, 161.8 + 16 + 166, accuracy: 0.01, "its centre moved")
    }

    /// When even 96 is too much they keep their sizes and are taller than the
    /// room, to scroll.
    func testWhenEven96IsTooMuchItIsTallerThanItsRoom() {
        let plan = plan(326, 390, 300, header: 120, foot: 200)
        XCTAssertEqual(plan.side, 90)
        XCTAssertEqual(plan.height, 120 + 96 + 200 + 32)
        XCTAssertEqual(plan.squareTop, 120 + 19)
        XCTAssertEqual(plan.footTop, plan.height - 200)
    }

    /// Clear of the status bar and the home indicator: 8 and 16 past them.
    func testItsPaddingsStandClearOfTheSafeAreas() {
        XCTAssertEqual(KozmosViewfinderPlan.padding(EdgeInsets()), EdgeInsets(top: 16, leading: 16, bottom: 16, trailing: 16))
        XCTAssertEqual(KozmosViewfinderPlan.padding(EdgeInsets(top: 62, leading: 0, bottom: 34, trailing: 0)),
                       EdgeInsets(top: 70, leading: 16, bottom: 50, trailing: 16))
        XCTAssertEqual(KozmosViewfinderPlan.padding(EdgeInsets(top: 0, leading: 62, bottom: 20, trailing: 62)),
                       EdgeInsets(top: 16, leading: 78, bottom: 36, trailing: 78))
    }
}
