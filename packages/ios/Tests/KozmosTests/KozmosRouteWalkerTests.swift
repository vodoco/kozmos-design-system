import XCTest
import SwiftUI
@testable import Kozmos

/// Decision 237 (3 Dec 2026), as React's RouteProgressRail.walker.test.tsx
/// holds it: the next waypoint with its symbol, the rest ahead as points,
/// none passed, nothing at the bar's ends, and the visitor as a marker over
/// them: a walking figure whose walk cycle turns only while they move, or
/// the wheelchair, still.
final class KozmosRouteWalkerTests: XCTestCase {
    private let escalator = KozmosRouteProgressWaypoint(id: "escalator", position: 0.3, type: .escalatorUp, label: "Escalator to Level 1")
    private let lift = KozmosRouteProgressWaypoint(id: "lift", position: 0.6, type: .liftUp, label: "Lift to Level 2")
    private let ramp = KozmosRouteProgressWaypoint(id: "ramp", position: 0.8, type: .rampUp, label: "Ramp up")
    private let arrive = KozmosRouteProgressWaypoint(id: "arrive", position: 1, type: .destination, label: "Gate 12")
    private var route: [KozmosRouteProgressWaypoint] { [escalator, lift, ramp, arrive] }

    private func drawn(_ points: [KozmosRouteProgressWaypoint], _ progress: Double?, active: String? = nil) -> (next: String?, rest: [String]) {
        let drawn = KozmosRouteProgressRail.railWaypoints(points, progress: progress, activeWaypointId: active)
        return (drawn.next?.id, drawn.rest.map(\.id))
    }

    // MARK: The waypoint rule

    func testTheNextWaypointCarriesItsSymbolAndTheRestAheadArePoints() {
        let result = drawn(route, 0.1)
        XCTAssertEqual(result.next, "escalator")
        // The destination, at the bar's end, is not drawn: the bar ends in its plain dot.
        XCTAssertEqual(result.rest, ["lift", "ramp"])
    }

    func testAPassedWaypointIsGoneAndTheNextTakesTheSymbol() {
        let result = drawn(route, 0.45)
        XCTAssertEqual(result.next, "lift")
        XCTAssertEqual(result.rest, ["ramp"])
    }

    func testTheWaypointTheVisitorIsAtIsStillAhead() {
        XCTAssertEqual(drawn(route, 0.3).next, "escalator")
    }

    func testNothingIsDrawnAtTheBarsEnds() {
        let start = KozmosRouteProgressWaypoint(id: "start", position: 0, type: .straight, label: "Entrance")
        let result = drawn([start, lift, arrive], 0)
        XCTAssertEqual(result.next, "lift")
        XCTAssertEqual(result.rest, [])
    }

    func testTheHostsActiveWaypointIsTheNextWhileItIsAhead() {
        XCTAssertEqual(drawn([escalator, lift], 0.1, active: "lift").next, "lift")
        XCTAssertEqual(drawn([escalator, lift], 0.1, active: "lift").rest, ["escalator"])
        // Passed, the active one gives way to the first ahead.
        XCTAssertEqual(drawn([escalator, lift], 0.4, active: "escalator").next, "lift")
        // With no position, every waypoint is ahead.
        XCTAssertEqual(drawn([escalator, lift], nil).next, "escalator")
    }

    // MARK: The walk cycle

    private let t0 = Date(timeIntervalSinceReferenceDate: 1_000)

    private func walking(from: Double? = 0.1, to: Double? = 0.12, mode: KozmosProgressPositionMode = .live,
                         motion: KozmosProgressMotion = .directional) -> KozmosRouteWalkClock {
        var clock = KozmosRouteWalkClock(position: from)
        clock.observe(to, positionMode: mode, motion: motion, at: t0)
        return clock
    }

    func testWalkingStepsThroughItsEightFramesIn088Seconds() {
        let clock = walking()
        let frames = (0..<8).map { clock.glyph(traveller: .walking, reduceMotion: false, at: t0 + 0.055 + Double($0) * 0.11) }
        XCTAssertEqual(Set(frames), Set((1...8).map { "wf-walk-cycle-\($0)" }), "every frame, 110 ms each")
        XCTAssertEqual(clock.glyph(traveller: .walking, reduceMotion: false, at: t0 + 0.055 + 0.88), frames[0], "the cycle loops every 0.88 s")
    }

    func testTheWheelchairStaysStill() {
        let clock = walking()
        for step in 0..<12 {
            XCTAssertEqual(clock.glyph(traveller: .wheelchair, reduceMotion: false, at: t0 + Double(step) * 0.11), "wheelchair-accessible")
        }
        XCTAssertEqual(KozmosRouteWalkClock(position: 0.1).glyph(traveller: .wheelchair, reduceMotion: false, at: t0), "wheelchair-accessible")
    }

    func testItWalksOnlyWhileMovingAndStandsStill12SecondsAfter() {
        let still = KozmosRouteWalkClock(position: 0.1)
        XCTAssertFalse(still.isMoving(at: t0))
        XCTAssertEqual(still.glyph(traveller: .walking, reduceMotion: false, at: t0), "wf-walk-cycle-3", "frame 3 at rest")
        var clock = walking()
        XCTAssertTrue(clock.isMoving(at: t0 + 1.19))
        XCTAssertFalse(clock.isMoving(at: t0 + 1.21))
        XCTAssertEqual(clock.glyph(traveller: .walking, reduceMotion: false, at: t0 + 1.21), "wf-walk-cycle-3")
        // Another change keeps it walking for 1.2 s from that change.
        clock.observe(0.14, positionMode: .live, motion: .directional, at: t0 + 1)
        XCTAssertTrue(clock.isMoving(at: t0 + 2.19))
        XCTAssertFalse(clock.isMoving(at: t0 + 2.21))
        // The same position again is no move.
        var same = KozmosRouteWalkClock(position: 0.1)
        same.observe(0.1, positionMode: .live, motion: .directional, at: t0)
        XCTAssertFalse(same.isMoving(at: t0 + 0.1))
    }

    func testItNeverWalksWhenPausedStaticOrWithoutAPosition() {
        for clock in [walking(motion: .none), walking(mode: .static), walking(from: nil), walking(to: nil)] {
            XCTAssertFalse(clock.isMoving(at: t0 + 0.1))
            for step in 0..<8 {
                XCTAssertEqual(clock.glyph(traveller: .walking, reduceMotion: false, at: t0 + Double(step) * 0.11), "wf-walk-cycle-3")
            }
        }
    }

    func testReduceMotionShowsFrame3Still() {
        let clock = walking()
        for step in 0..<8 {
            XCTAssertEqual(clock.glyph(traveller: .walking, reduceMotion: true, at: t0 + Double(step) * 0.11), "wf-walk-cycle-3")
        }
    }

    // MARK: Drawn

    /// The rail's axis runs from 14 to 286 in a 300 rail, at 24 in its 48.
    private func along(_ position: Double, _ direction: LayoutDirection = .leftToRight) -> CGFloat {
        14 + 272 * (direction == .rightToLeft ? 1 - position : position)
    }

    @MainActor private func rail(progress: Double?, waypoints: [KozmosRouteProgressWaypoint] = [], leg: KozmosProgressRange,
                                 mode: KozmosProgressPositionMode = .live, traveller: KozmosRouteTraveller = .walking,
                                 direction: LayoutDirection = .leftToRight, backdrop: Color = .white) throws -> DrawnPixels {
        try DrawnPixels.draw(KozmosRouteProgressRail(progress: progress, type: .walking, label: "Journey", waypoints: waypoints,
                                                     activeLeg: leg, positionMode: mode, traveller: traveller)
            .frame(width: 300, height: 48)
            .background(backdrop)
            .environment(\.layoutDirection, direction)
            .environment(\.colorScheme, .light))
    }

    @MainActor func testTheBarIsFourTallCentredInTheRail() throws {
        let fill = try DrawnPixels.resolved(KozmosColors.primitivesColorsTheme600, in: .light)
        let pixels = try rail(progress: nil, leg: KozmosProgressRange(start: 0, end: 0.4), mode: .static)
        let bar = try XCTUnwrap(pixels.boundingBox(in: CGRect(x: 40, y: 0, width: 20, height: 48), where: DrawnPixels.matches(fill)), "no bar drawn")
        XCTAssertEqual(bar.height, 4, accuracy: 0.75)
        XCTAssertEqual(bar.midY, 24, accuracy: 0.5)
    }

    @MainActor func testTheNextWaypointIsASymbolAndTheRestArePoints() throws {
        let ring = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground400, in: .light)
        let point = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground500, in: .light)
        let pixels = try rail(progress: 0.1, waypoints: route, leg: KozmosProgressRange(start: 0, end: 0.3))
        let symbol = try XCTUnwrap(pixels.boundingBox(in: CGRect(x: along(0.3) - 16, y: 0, width: 32, height: 48),
            where: DrawnPixels.matches(ring, tolerance: 10)), "no symbol drawn")
        XCTAssertEqual(symbol.width, 24, accuracy: 1.5)
        XCTAssertEqual(symbol.midY, 24, accuracy: 1)
        for position in [0.6, 0.8] {
            let region = CGRect(x: along(position) - 16, y: 0, width: 32, height: 48)
            // A symbol's ring would span 24; a point's edge may blend to its colour.
            XCTAssertLessThan(pixels.boundingBox(in: region, where: DrawnPixels.matches(ring, tolerance: 10))?.width ?? 0, 12, "a point at \(position), not a symbol")
            let dot = try XCTUnwrap(pixels.boundingBox(in: region, where: DrawnPixels.matches(point, tolerance: 10)), "no point at \(position)")
            XCTAssertEqual(dot.width, 6, accuracy: 1)
            XCTAssertEqual(dot.height, 6, accuracy: 1)
            XCTAssertEqual(dot.midY, 24, accuracy: 1)
        }
    }

    @MainActor func testTheMarkerIsDrawnOverTheWaypointItStandsOn() throws {
        let disc = try DrawnPixels.resolved(KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle, in: .light)
        let surface = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground0, in: .light)
        let ring = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground400, in: .light)
        let pixels = try rail(progress: 0.25, waypoints: [KozmosRouteProgressWaypoint(id: "escalator", position: 0.25, type: .escalatorUp, label: "Escalator")],
                              leg: KozmosProgressRange(start: 0, end: 0.5), backdrop: Color(white: 0.5))
        let marker = try XCTUnwrap(pixels.boundingBox(where: DrawnPixels.matches(disc, tolerance: 3)), "no marker drawn")
        XCTAssertEqual(marker.width, 28, accuracy: 1.5)
        XCTAssertEqual(marker.height, 28, accuracy: 1.5)
        XCTAssertEqual(marker.midX, along(0.25), accuracy: 1)
        XCTAssertEqual(marker.midY, 24, accuracy: 1)
        // The waypoint's 24 disc lies wholly under the marker and its ring.
        XCTAssertEqual(pixels.count(in: CGRect(x: along(0.25) - 16, y: 8, width: 32, height: 32), where: DrawnPixels.matches(ring, tolerance: 10)), 0)
        // The 2 ring of the surface, on the bar and off it.
        for spot in [CGPoint(x: along(0.25) - 15, y: 24), CGPoint(x: along(0.25), y: 24 - 15)] {
            XCTAssertGreaterThan(pixels.count(in: CGRect(x: spot.x - 0.25, y: spot.y - 0.25, width: 0.5, height: 0.5),
                                              where: DrawnPixels.matches(surface, tolerance: 3)), 0, "no ring at \(spot)")
        }
    }

    /// The marker's figure, drawn apart from the rail at the same place: the
    /// disc and the glyph, mirrored as the rail should mirror it.
    @MainActor private func figure(_ kind: String, mirrored: Bool) throws -> DrawnPixels {
        let glyph = try XCTUnwrap(KozmosPointrGlyph.wayfinding(kind))
        return try DrawnPixels.draw(ZStack {
            Circle().fill(KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle)
            glyph.painted(size: 20).frame(width: 20, height: 20)
                .foregroundColor(KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle)
                .scaleEffect(x: mirrored ? -1 : 1, y: 1)
        }
        .environment(\.layoutDirection, .leftToRight)
        .frame(width: 28, height: 28).position(x: 150, y: 24)
        .frame(width: 300, height: 48).background(Color(white: 0.5)).environment(\.colorScheme, .light))
    }

    /// The figure's 20 square, inside the disc, for a marker at 0.5.
    private let figureBox = CGRect(x: 140, y: 14, width: 20, height: 20)

    @MainActor func testTheMarkerShowsWalkCycle3AtRestAndTheWheelchairInStepFree() throws {
        let leg = KozmosProgressRange(start: 0, end: 1)
        let walker = try rail(progress: 0.5, leg: leg, backdrop: Color(white: 0.5)).cropped(to: figureBox)
        let still = try figure("wf-walk-cycle-3", mirrored: false).cropped(to: figureBox)
        let together = try figure("wf-walk-cycle-1", mirrored: false).cropped(to: figureBox)
        XCTAssertLessThanOrEqual(try XCTUnwrap(walker.largestDifference(from: still)), 24, "frame 3 at rest")
        XCTAssertGreaterThan(try XCTUnwrap(walker.largestDifference(from: together)), 100, "not frame 1")
        let wheelchair = try rail(progress: 0.5, leg: leg, traveller: .wheelchair, backdrop: Color(white: 0.5)).cropped(to: figureBox)
        XCTAssertLessThanOrEqual(try XCTUnwrap(wheelchair.largestDifference(from: figure("wheelchair-accessible", mirrored: false).cropped(to: figureBox))), 24)
        XCTAssertGreaterThan(try XCTUnwrap(wheelchair.largestDifference(from: still)), 100)
    }

    @MainActor func testTheFigureFacesTheWayTheRouteRunsInRightToLeft() throws {
        let leg = KozmosProgressRange(start: 0, end: 1)
        for traveller in [KozmosRouteTraveller.walking, .wheelchair] {
            let kind = traveller == .walking ? "wf-walk-cycle-3" : "wheelchair-accessible"
            let drawn = try rail(progress: 0.5, leg: leg, traveller: traveller, direction: .rightToLeft, backdrop: Color(white: 0.5)).cropped(to: figureBox)
            XCTAssertLessThanOrEqual(try XCTUnwrap(drawn.largestDifference(from: figure(kind, mirrored: true).cropped(to: figureBox))), 24, "\(traveller) mirrored")
            XCTAssertGreaterThan(try XCTUnwrap(drawn.largestDifference(from: figure(kind, mirrored: false).cropped(to: figureBox))), 100, "\(traveller) not as left to right")
        }
    }
}
