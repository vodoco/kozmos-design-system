import XCTest
@testable import Kozmos

/// A finger that has stopped throws nothing, whatever speed UIKit remembers.
final class KozmosFingerPanTests: XCTestCase {
    private let fast = CGPoint(x: 900, y: -40)

    func testAFingerThatStoppedHasNoSpeed() {
        var rest = KozmosFingerRest()
        rest.moved(to: CGPoint(x: 10, y: 0), at: 5)
        rest.moved(to: CGPoint(x: 70, y: 0), at: 5.1)
        XCTAssertEqual(rest.speed(fast, liftedAt: 5.1), fast, "lifted as it moved")
        XCTAssertEqual(rest.speed(fast, liftedAt: 5.19), fast, "a frame or two late is still a fling")
        XCTAssertEqual(rest.speed(fast, liftedAt: 5.21), .zero)
        XCTAssertEqual(rest.speed(fast, liftedAt: 5.4), .zero)
    }

    /// A touch is heard of again as its force changes, where it is.
    func testATouchHeardOfAgainWhereItIsHasNotMoved() {
        var rest = KozmosFingerRest()
        rest.moved(to: CGPoint(x: 70, y: 0), at: 5)
        rest.moved(to: CGPoint(x: 70, y: 0), at: 5.3)
        XCTAssertEqual(rest.speed(fast, liftedAt: 5.3), .zero)
        rest.moved(to: CGPoint(x: 71, y: 0), at: 5.35)
        XCTAssertEqual(rest.speed(fast, liftedAt: 5.36), fast, "it set off again")
    }

    /// From where it came down, however it went, and none before it has.
    func testItsWayIsFromWhereItCameDown() {
        var rest = KozmosFingerRest()
        XCTAssertNil(rest.way)
        rest.moved(to: CGPoint(x: 10, y: 4), at: 5)
        XCTAssertEqual(rest.way?.from, rest.way?.to)
        rest.moved(to: CGPoint(x: 15, y: 9), at: 5.1)
        rest.moved(to: CGPoint(x: 20, y: 5), at: 5.2)
        XCTAssertEqual(rest.way?.from, CGPoint(x: 10, y: 4))
        XCTAssertEqual(rest.way?.to, CGPoint(x: 20, y: 5))
    }

    func testTheNextDragStartsAfresh() {
        var rest = KozmosFingerRest()
        rest.moved(to: CGPoint(x: 70, y: 0), at: 5)
        rest.reset()
        XCTAssertNil(rest.way)
        rest.moved(to: CGPoint(x: 70, y: 0), at: 9)
        XCTAssertEqual(rest.speed(fast, liftedAt: 9.01), fast)
    }
}
