import SwiftUI
import XCTest

@testable import Kozmos

/// Decision 343: what stops a toast's time, what is left of it after, and when
/// a finger's drag is a swipe that sends the toast away.
final class KozmosToastTimeTests: XCTestCase {
    func testAnythingOnAToastStopsItsTime() {
        XCTAssertFalse(KozmosToastPause().paused)
        XCTAssertTrue(KozmosToastPause(held: true).paused)
        XCTAssertTrue(KozmosToastPause(hovered: true).paused)
        XCTAssertTrue(KozmosToastPause(focused: true).paused)
        XCTAssertTrue(KozmosToastPause(away: true).paused)
    }

    func testWhatIsLeftOfItsTimeRunsOnAfter() {
        var time = KozmosToastTime(3)
        XCTAssertEqual(time.left, 3)
        time.stop(at: 90)
        XCTAssertEqual(time.left, 3, "it had not begun")
        time.run(at: 100)
        time.stop(at: 102)
        XCTAssertEqual(time.left, 1)
        time.stop(at: 150)
        XCTAssertEqual(time.left, 1, "it stood still")
        time.run(at: 200)
        XCTAssertEqual(time.left, 1, "it does not start again")
        time.run(at: 200.25)
        XCTAssertEqual(time.left, 0.75, "told twice that it runs")
        time.stop(at: 300)
        XCTAssertEqual(time.left, 0, "over, and no less")
    }

    /// Seconds are the machine's, so each wait here is far from the time it
    /// proves.
    @MainActor func testATimerRunsOutOnceAndStandsStillBetween() async throws {
        func wait(_ seconds: Double) async throws { try await Task.sleep(nanoseconds: UInt64(seconds * 1_000_000_000)) }
        let timer = KozmosToastTimer()
        var over: [String] = []
        timer.start(0.2) { over.append("first") }
        timer.pause(true)
        try await wait(0.6)
        XCTAssertEqual(over, [], "it stands still")
        timer.pause(false)
        try await wait(1)
        XCTAssertEqual(over, ["first"])
        timer.pause(true)
        timer.start(0.2) { over.append("second") }
        try await wait(0.6)
        XCTAssertEqual(over, ["first"], "one shown while the time stands still waits too")
        timer.start(0.3) { over.append("third") }
        timer.pause(false)
        try await wait(1)
        XCTAssertEqual(over, ["first", "third"], "the one before it is forgotten")
        timer.start(0.2) { over.append("fourth") }
        timer.stop()
        for endless in [nil, TimeInterval.infinity, .greatestFiniteMagnitude, .nan] { timer.start(endless) { over.append("endless") } }
        timer.pause(true)
        timer.pause(false)
        try await wait(0.6)
        XCTAssertEqual(over, ["first", "third"])
        timer.start(0) { over.append("at once") }
        try await wait(0.5)
        XCTAssertEqual(over.last, "at once")
    }

    func testASwipeIsToTheInlineEnd() {
        for end in [CGFloat(1), -1] {
            func begins(_ width: CGFloat, _ height: CGFloat) -> Bool { KozmosToastSwipe.begins(CGSize(width: width * end, height: height), end: end) }
            XCTAssertTrue(begins(10, 3), "\(end)")
            XCTAssertTrue(begins(10, -9), "\(end)")
            XCTAssertFalse(begins(10, 11), "\(end): down")
            XCTAssertFalse(begins(4, -40), "\(end): up")
            XCTAssertFalse(begins(-10, 0), "\(end): the other way")
            XCTAssertFalse(begins(0, 0), "\(end)")
        }
        XCTAssertEqual(KozmosToastSwipe(120, width: 370).gone, 120)
        XCTAssertEqual(KozmosToastSwipe(-120, width: 370).gone, 0, "it does not follow the other way")
    }

    func testPastHalfItsWidthOrFlungItLeaves() {
        XCTAssertFalse(KozmosToastSwipe(185, width: 370).leaves(at: 0))
        XCTAssertTrue(KozmosToastSwipe(186, width: 370).leaves(at: 0))
        XCTAssertFalse(KozmosToastSwipe(40, width: 370).leaves(at: 400))
        XCTAssertTrue(KozmosToastSwipe(40, width: 370).leaves(at: 401))
        XCTAssertFalse(KozmosToastSwipe(40, width: 370).leaves(at: -900), "flung back")
    }

    /// One held stops them all, until it is let go or has gone.
    @MainActor func testOneToastHeldHoldsThemAll() {
        let shown = KozmosShownToasts(), older = UUID(), newer = UUID()
        shown.hold(older, true)
        XCTAssertFalse(shown.isHeld, "it is not there")
        for id in [older, newer] { shown.join(id) }
        shown.hold(older, true)
        XCTAssertTrue(shown.isHeld)
        shown.hold(newer, true)
        shown.hold(older, false)
        XCTAssertTrue(shown.isHeld, "the other one still is")
        shown.leave(newer)
        XCTAssertFalse(shown.isHeld)
    }
}
