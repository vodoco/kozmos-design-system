import XCTest
import SwiftUI
@testable import Kozmos

final class KozmosRouteTrackTests: XCTestCase {
    func testMotionPolicyHonoursReducedMotionPauseAndUnavailableSection() {
        XCTAssertTrue(KozmosProgressMotion.directional.isEnabled(reduceMotion: false, isActive: true, hasRange: true))
        XCTAssertFalse(KozmosProgressMotion.directional.isEnabled(reduceMotion: true, isActive: true, hasRange: true))
        XCTAssertFalse(KozmosProgressMotion.directional.isEnabled(reduceMotion: false, isActive: false, hasRange: true))
        XCTAssertFalse(KozmosProgressMotion.directional.isEnabled(reduceMotion: false, isActive: true, hasRange: false))
        XCTAssertFalse(KozmosProgressMotion.none.isEnabled(reduceMotion: false, isActive: true, hasRange: true))
    }
    func testStaticSectionAndCumulativeLiveFillHaveDifferentMeaning() {
        let range = KozmosProgressRange(start: 0.4, end: 1)
        XCTAssertEqual(range.fill(0.6, mode: .live), KozmosProgressRange(start: 0, end: 0.6))
        XCTAssertEqual(range.fill(nil, mode: .static), range)
        XCTAssertNil(range.fill(nil, mode: .live))
        XCTAssertNil(range.fill(0.2, mode: .live))
        XCTAssertEqual(range.flow(0.6, mode: .live), KozmosProgressRange(start: 0.6, end: 1))
        XCTAssertEqual(range.flow(nil, mode: .static), range)
        XCTAssertNil(range.flow(1, mode: .live))
    }
    func testActiveRangeIsIndependentOfProgressAndRejectsInvalidSnapshots() {
        let range = KozmosProgressRange(start: 0, end: 0.4)
        XCTAssertTrue(range.isValid)
        XCTAssertEqual(range.position(0), 0)
        XCTAssertEqual(range.position(0.4), 0.4)
        for value in [Double.nan, Double.infinity, -0.1, 0.8] { XCTAssertNil(range.position(value)) }
        XCTAssertNil(range.position(nil))
        XCTAssertFalse(KozmosProgressRange(start: 0.6, end: 0.2).isValid)
        XCTAssertFalse(KozmosProgressRange(start: 0.4, end: 0.4).isValid)
    }
    /// The marker, the waypoint and the fill share one axis in both reading
    /// directions. SwiftUI mirrors `.position` itself in right-to-left, so a
    /// position flipped by hand as well landed back at its left-to-right place,
    /// away from the fill the track draws.
    ///
    /// This ran on iOS only, because on macOS the fill was drawn from the end
    /// ("ImageRenderer mirrors drawn paths"). That was not macOS: a shape or a
    /// path mirrors itself in a right-to-left layout when the app deploys to
    /// iOS 17 or macOS 14 or later, and not when it deploys to iOS 16, and
    /// `swift test`'s host deploys to macOS 14. Xcode 27's simulator host
    /// deploys to iOS 17, and drew it so too. The track places its line for
    /// the direction itself, so in such an app the line was mirrored twice;
    /// it now tells SwiftUI not to mirror it, and this runs everywhere.
    @MainActor func testDotAndWaypointFollowTheFillInBothDirections() throws {
        let marker = try DrawnPixels.resolved(KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle, in: .light)
        let ring = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground400, in: .light)
        let fill = try DrawnPixels.resolved(KozmosColors.primitivesColorsTheme600, in: .light)
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let view = KozmosRouteProgressRail(progress: 0.2, type: .walking, label: "Journey",
                waypoints: [KozmosRouteProgressWaypoint(id: "lift", position: 0.4, type: .liftUp, label: "Elevator")],
                activeLeg: KozmosProgressRange(start: 0, end: 0.4))
                .frame(width: 300, height: 48)
                .background(Color.white)
                .environment(\.layoutDirection, direction)
                .environment(\.colorScheme, .light)
            let pixels = try DrawnPixels.draw(view)
            // The rail's axis runs from 14 to 286, at 24; 0.2 and 0.4 along it.
            let along: (Double) -> CGFloat = { 14 + 272 * (direction == .rightToLeft ? 1 - $0 : $0) }
            let dot = try XCTUnwrap(pixels.boundingBox(in: CGRect(x: 0, y: 0, width: 300, height: 48),
                where: DrawnPixels.matches(marker, tolerance: 3)), "no marker drawn \(direction)")
            XCTAssertEqual(dot.midX, along(0.2), accuracy: 1.5, "marker \(direction)")
            // The waypoint's ring, read across its top, above the bar and the
            // marker, where nothing else blends to its colour.
            let disc = try XCTUnwrap(pixels.boundingBox(in: CGRect(x: 0, y: 12, width: 300, height: 2),
                where: DrawnPixels.matches(ring, tolerance: 10)), "no waypoint drawn \(direction)")
            XCTAssertEqual(disc.midX, along(0.4), accuracy: 1.5, "waypoint \(direction)")
            // The fill runs from the start to the marker, on the marker's side.
            let start = CGRect(x: along(0.05) - 4, y: 22, width: 8, height: 4)
            let ahead = CGRect(x: along(0.8) - 4, y: 22, width: 8, height: 4)
            XCTAssertGreaterThan(pixels.count(in: start, where: DrawnPixels.matches(fill)), 20, "fill \(direction)")
            XCTAssertEqual(pixels.count(in: ahead, where: DrawnPixels.matches(fill)), 0, "fill \(direction)")
        }
    }
    /// The gradient starts in the theme's colour and ends in success's, from
    /// the side the reader starts at. macOS 27 turns a `LinearGradient` round
    /// in a right-to-left layout, its points too, and iOS 26 does not: the
    /// track, which turns it itself, had it backwards on a Mac.
    @MainActor func testTheGradientStartsWhereTheReaderDoes() throws {
        let theme = try DrawnPixels.resolved(KozmosColors.primitivesColorsTheme600, in: .light)
        let success = try DrawnPixels.resolved(KozmosColors.primitivesColorsEmotionalSuccess600, in: .light)
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let pixels = try DrawnPixels.draw(KozmosProgressTrack(activeRange: .init(start: 0, end: 1), value: 1, appearance: .gradient)
                .frame(width: 300).background(Color.white)
                .environment(\.layoutDirection, direction).environment(\.colorScheme, .light))
            let ends = [CGRect(x: 6, y: 3, width: 4, height: 4), CGRect(x: 290, y: 3, width: 4, height: 4)]
            let (first, last) = direction == .leftToRight ? (ends[0], ends[1]) : (ends[1], ends[0])
            XCTAssertGreaterThan(pixels.count(in: first, where: DrawnPixels.matches(theme, tolerance: 12)), 10, "start, \(direction)")
            XCTAssertGreaterThan(pixels.count(in: last, where: DrawnPixels.matches(success, tolerance: 12)), 10, "end, \(direction)")
        }
    }
    #if os(iOS)
    @MainActor func testBackgroundKeepsDirectionalCueStationary() async throws {
        for phase in [ScenePhase.inactive, .background] {
            let view = KozmosProgressTrack(activeRange: .init(start: 0, end: 0.8), value: 0.2,
                appearance: .gradient, motion: .directional)
                .environment(\.scenePhase, phase)
                .background(Color.white)
            let first = try await RenderedPixels.render(view, size: CGSize(width: 300, height: 10))
            try await Task.sleep(nanoseconds: 150_000_000)
            let second = try await RenderedPixels.render(view, size: CGSize(width: 300, height: 10))
            XCTAssertEqual(first.image.pngData(), second.image.pngData(), "Background flow must not run a clock")
            let plain = try await RenderedPixels.render(KozmosProgressTrack(activeRange: .init(start: 0, end: 0.8), value: 0.2,
                appearance: .gradient).background(Color.white), size: CGSize(width: 300, height: 10))
            XCTAssertNotEqual(first.image.pngData(), plain.image.pngData(), "A stationary directional cue remains, without changing distance")
        }
    }
    @MainActor func testLiveFillEndsAtDotAndDoesNotResetAfterTransition() async throws {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let view = KozmosProgressTrack(activeRange: .init(start: 0.4, end: 1), value: 0.6, appearance: .gradient)
                .environment(\.layoutDirection, direction).background(Color.white)
            let pixels = try await RenderedPixels.render(view, size: CGSize(width: 300, height: 10))
            let themeRegion = CGRect(x: direction == .leftToRight ? 8 : 270, y: 2, width: 20, height: 6)
            let futureRegion = CGRect(x: direction == .leftToRight ? 220 : 20, y: 2, width: 30, height: 6)
            XCTAssertGreaterThan(pixels.count(in: themeRegion, where: RenderedPixels.isTheme), 30)
            XCTAssertEqual(pixels.count(in: futureRegion, where: RenderedPixels.isTheme), 0)
        }
    }
    @MainActor func testStaticSectionDrawsAheadWithoutLocation() async throws {
        let view = KozmosRouteProgressRail(progress: 0, type: .walking, label: "Journey",
            waypoints: [KozmosRouteProgressWaypoint(id: "lift", position: 0.4, type: .liftUp, label: "Elevator")],
            activeLeg: KozmosProgressRange(start: 0, end: 0.4), appearance: .gradient, positionMode: .static)
            .environment(\.colorScheme, .light).background(Color.white)
        let pixels = try await RenderedPixels.render(view, size: CGSize(width: 300, height: 48))
        XCTAssertGreaterThan(pixels.count(in: CGRect(x: 30, y: 22, width: 30, height: 4), where: RenderedPixels.isTheme), 30)
        // The waypoint, 0.4 along the axis from 14 to 286, centred on the bar.
        XCTAssertGreaterThan(pixels.count(in: CGRect(x: 111, y: 12, width: 24, height: 24), where: RenderedPixels.isDarkText), 10)
    }
    #endif
}
