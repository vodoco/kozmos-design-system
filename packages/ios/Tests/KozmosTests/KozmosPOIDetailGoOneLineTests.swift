import XCTest
import SwiftUI
@testable import Kozmos

/// Decision 242, GAP-353: Go keeps its label and its travel estimate on one
/// line, "Go · 1 min · 45 m", as tall as Share beside it; it stacked the
/// estimate under its label and stood 56 tall. An estimate that arrives grows
/// Go on the standard motion, at once under reduced motion. Where the strip
/// shows too little for Go on one line with its estimate, the estimate gives
/// way rather than run Go past the strip, and VoiceOver still hears it, as
/// the web and Compose say it.
final class KozmosPOIDetailGoOneLineTests: XCTestCase {
    func testGoSaysItsEstimateAsPhrasesWhetherOrNotItIsDrawn() {
        XCTAssertEqual(
            POIDetailActionButton(label: "Go", systemImage: nil, estimate: "1 min · 45 m", action: {}).spokenEstimate,
            "1 min, 45 m"
        )
        // The value does not depend on the room the strip leaves.
        XCTAssertEqual(
            POIDetailActionButton(label: "Go", systemImage: nil, estimate: "12 Min. · 850 m", room: 40,
                                  action: {}).spokenEstimate,
            "12 Min., 850 m"
        )
    }

    func testAnArrivingEstimateGrowsGoOnTheStandardMotionAndAtOnceUnderReducedMotion() {
        XCTAssertEqual(POIDetailActionButton.estimateMotion(reduceMotion: false), KozmosMotion.standard)
        XCTAssertNil(POIDetailActionButton.estimateMotion(reduceMotion: true))
    }

    #if os(iOS)
    private let english: [KozmosPOIAction: String] = [.navigate: "Go", .share: "Share"]
    private let german: [KozmosPOIAction: String] = [.navigate: "Wegbeschreibung starten", .share: "Mit Freunden teilen"]

    /// Go, the only theme fill on a card with no quick buttons, and Share,
    /// the outline beside it. Share is looked for short of the card's own
    /// border at its right edge: where the strip runs Share under that edge,
    /// Share's outline meets the border, and the two read as one shape as
    /// tall as the whole search. It is looked for well above and below Go,
    /// so a Share taller than Go reads taller.
    @MainActor private func strip(
        _ labels: [KozmosPOIAction: String], estimate: KozmosTravelEstimatePresentation?,
        width: CGFloat, type: DynamicTypeSize = .large, name: String
    ) async throws -> (go: CGRect, share: CGRect) {
        let poi = KozmosPOIPresentation(id: "harbour-coffee", name: "Harbour Coffee Co.", floorId: "2",
                                        floorLabel: "Level 2", actions: [.navigate, .share])
        let pixels = try await RenderedPixels.render(
            KozmosPOIDetailPanel(poi: poi, actionLabels: labels, onAction: { _, _ in },
                                 details: .init(travelEstimate: estimate))
                .environment(\.dynamicTypeSize, type),
            size: CGSize(width: width, height: 500))
        let attachment = XCTAttachment(image: pixels.image)
        attachment.name = "poi-go-\(name)"
        attachment.lifetime = .keepAlways
        add(attachment)
        let go = try XCTUnwrap(pixels.boundingBox(in: CGRect(x: 0, y: 0, width: width, height: 500),
                                                  where: RenderedPixels.isTheme), "\(name): no Go")
        let beside = CGRect(x: go.maxX + 2, y: go.minY - 16, width: width - 3 - go.maxX - 2, height: go.height + 32)
        let share = try XCTUnwrap(pixels.shapes(in: beside, where: RenderedPixels.isInk)
            .max { $0.width * $0.height < $1.width * $1.height }, "\(name): no Share")
        return (go, share)
    }

    @MainActor func testGoDrawsItsEstimateOnItsLineAsTallAsShare() async throws {
        let walk = KozmosTravelEstimatePresentation(durationSeconds: 60, durationLabel: "1 min", distanceLabel: "45 m")
        let bare = try await strip(english, estimate: nil, width: 375, name: "bare")
        let walking = try await strip(english, estimate: walk, width: 375, name: "estimate")
        XCTAssertEqual(walking.go.height, 44, accuracy: 1, "Go is not one line: \(walking.go)")
        XCTAssertEqual(walking.go.height, walking.share.height, accuracy: 1.5,
                       "Go \(walking.go) and Share \(walking.share) are not one height")
        XCTAssertEqual(walking.go.height, bare.go.height, accuracy: 1, "the estimate made Go taller")
        XCTAssertGreaterThan(walking.go.width, bare.go.width + 30, "the estimate is not drawn beside the label")
    }

    @MainActor func testInGermanAt320TheEstimateGivesWayBeforeGoRunsPastTheStrip() async throws {
        let walk = KozmosTravelEstimatePresentation(durationSeconds: 720, durationLabel: "12 Min.", distanceLabel: "850 m")
        let bare = try await strip(german, estimate: nil, width: 320, name: "de-bare")
        let walking = try await strip(german, estimate: walk, width: 320, name: "de-estimate")
        XCTAssertLessThanOrEqual(walking.go.maxX, 320 - 16 + 1, "Go runs past the strip: \(walking.go)")
        XCTAssertEqual(walking.go.width, bare.go.width, accuracy: 1, "the estimate did not give way")
        XCTAssertEqual(walking.go.height, 44, accuracy: 1, "Go is not one line: \(walking.go)")
        XCTAssertEqual(walking.go.height, walking.share.height, accuracy: 1.5)
        // With the room, it is drawn.
        let wide = try await strip(german, estimate: walk, width: 600, name: "de-wide")
        XCTAssertGreaterThan(wide.go.width, bare.go.width + 30, "the estimate did not come back with the room")
    }

    /// At the largest text sizes Go's callout and Share's subheadline differ;
    /// the strip keeps its buttons one height. Wide enough that Share is
    /// drawn whole.
    @MainActor func testTheStripKeepsOneHeightAtLargeText() async throws {
        let walk = KozmosTravelEstimatePresentation(durationSeconds: 60, durationLabel: "1 min", distanceLabel: "45 m")
        let large = try await strip(english, estimate: walk, width: 600, type: .accessibility2, name: "ax2")
        XCTAssertEqual(large.go.height, large.share.height, accuracy: 1.5,
                       "Go \(large.go) and Share \(large.share) are not one height")
    }

    /// A neighbour taller than Go makes Go as tall: Share's words on two
    /// lines (a line break in its label), with Go's estimate on its line.
    @MainActor func testGoTakesTheHeightOfATallerNeighbour() async throws {
        let walk = KozmosTravelEstimatePresentation(durationSeconds: 60, durationLabel: "1 min", distanceLabel: "45 m")
        let tall = try await strip([.navigate: "Go", .share: "Share\nwith friends"], estimate: walk,
                                   width: 600, name: "tall-share")
        XCTAssertGreaterThan(tall.share.height, 44 + 8, "Share is not two lines: \(tall.share)")
        XCTAssertEqual(tall.go.height, tall.share.height, accuracy: 1.5,
                       "Go \(tall.go) did not take Share's height \(tall.share)")
    }
    #endif
}
