import SwiftUI
import XCTest
@testable import Kozmos

/// Decision 241 (the owner's ruling of 9 Dec 2026, GAP-348 with GAP-349): a
/// place's live status is drawn in words with its emotion, Available green,
/// Busy red, Status unknown orange, and grey with its time when out of date,
/// on a result and under `KozmosRouteSummary`'s destination. Expired, the
/// product leaves it out and nothing is drawn. The tone is the web's
/// `liveStatusTone`, tested against the same nine cases
/// (packages/product-contracts/tests/live-status.test.ts).
final class KozmosLiveStatusTests: XCTestCase {
    private let available = KozmosLiveStatusPresentation(state: .available, label: "Available")
    private let busy = KozmosLiveStatusPresentation(state: .busy, label: "Busy")
    private let unknown = KozmosLiveStatusPresentation(state: .unknown, label: "Status unknown")
    private let stale = KozmosLiveStatusPresentation(state: .busy, label: "Busy", staleLabel: "As of 09:36")

    // MARK: The contract

    func testACurrentStatusTakesItsStatesTone() {
        XCTAssertEqual(
            KozmosLiveStatusState.allCases.map { KozmosLiveStatusPresentation(state: $0, label: "x").tone },
            [.success, .danger, .warning]
        )
        XCTAssertEqual(
            KozmosLiveStatusState.allCases.map { KozmosLiveStatusPresentation(state: $0, label: "x", staleLabel: "").tone },
            [.success, .danger, .warning],
            "an empty stale label is no stale label"
        )
    }

    func testAnOutOfDateStatusIsNeutralWhateverItsState() {
        XCTAssertEqual(
            KozmosLiveStatusState.allCases.map {
                KozmosLiveStatusPresentation(state: $0, label: "x", staleLabel: "As of 09:36").tone
            },
            [.neutral, .neutral, .neutral]
        )
    }

    func testTheWordsAreTheLabelAndOutOfDateItsTime() {
        XCTAssertEqual(busy.text, "Busy")
        XCTAssertEqual(stale.text, "Busy · As of 09:36")
        XCTAssertNil(KozmosLiveStatusPresentation(state: .busy, label: "").text)
    }

    // MARK: The result card

    private let room = KozmosPOIPresentation(id: "room-3b", name: "Meeting Room 3B", floorLabel: "Level 3",
                                             availability: .open, availabilityLabel: "Open")

    private func card(result status: KozmosLiveStatusPresentation?, place: KozmosLiveStatusPresentation? = nil)
        -> KozmosPOIResultCard {
        let poi = KozmosPOIPresentation(id: room.id, name: room.name, floorLabel: room.floorLabel,
                                        availability: room.availability, availabilityLabel: room.availabilityLabel,
                                        liveStatus: place)
        return KozmosPOIResultCard(
            poi: poi,
            result: KozmosPOIResultPresentation(poiId: room.id, resultIndex: 1, liveStatus: status),
            onSelect: { _ in }
        )
    }

    func testTheCardSaysTheStatusAfterTheOpeningHoursAndOutOfDateItsTime() {
        for (status, words) in [(available, "Available"), (busy, "Busy"), (unknown, "Status unknown"),
                                (stale, "Busy · As of 09:36")] {
            let said = card(result: status).accessibilityDescription
            XCTAssertTrue(said.contains("Open, \(words)"), said)
        }
    }

    func testTheCardTakesThePlacesStatusUnlessTheResultCarriesItsOwn() {
        XCTAssertEqual(card(result: nil, place: available).liveStatus, available)
        XCTAssertEqual(card(result: busy, place: available).liveStatus, busy)
        XCTAssertNil(card(result: nil).liveStatus)
        XCTAssertFalse(card(result: nil).accessibilityDescription.contains("Busy"))
    }

    // MARK: The result card, drawn

    /// A card with no opening hours, so the one emotion it draws is its
    /// status's, on the page's white, or inside a glass panel when `glass`.
    private func drawnCard(_ status: KozmosLiveStatusPresentation?, glass: Bool = false) -> some View {
        KozmosPOIResultCard(
            poi: KozmosPOIPresentation(id: room.id, name: room.name, floorLabel: room.floorLabel),
            result: KozmosPOIResultPresentation(poiId: room.id, resultIndex: 1, liveStatus: status),
            onSelect: { _ in }
        )
        .frame(width: 320)
        .padding(16)
        .background(KozmosColors.primitivesColorsBackground0)
        .environment(\.kozmosSurfaceStyle, glass ? .glass : nil)
        .environment(\.colorScheme, .light)
    }

    private func inks(_ drawn: DrawnPixels, _ ink: (r: UInt8, g: UInt8, b: UInt8, a: UInt8)) -> Int {
        drawn.count(in: CGRect(origin: .zero, size: drawn.size), where: DrawnPixels.matches(ink, tolerance: 24))
    }

    @MainActor func testTheCardDrawsTheStatusInItsTone() throws {
        let without = try DrawnPixels.draw(drawnCard(nil))
        for status in [available, busy, unknown] {
            let drawn = try DrawnPixels.draw(drawnCard(status))
            let ink = try DrawnPixels.resolved(status.tone.color, in: .light)
            // The line fits the card's 80: what it adds is its ink.
            XCTAssertGreaterThan(inks(drawn, ink) - inks(without, ink), 10, "\(status.label) is not drawn in its tone")
        }
    }

    @MainActor func testOutOfDateTheCardDrawsItsGreyAndNoEmotion() throws {
        let without = try DrawnPixels.draw(drawnCard(nil))
        let drawn = try DrawnPixels.draw(drawnCard(stale))
        let danger = try DrawnPixels.resolved(KozmosColors.semanticsEmotionDangerText, in: .light)
        let grey = try DrawnPixels.resolved(KozmosColors.primitivesColorsForeground400, in: .light)
        XCTAssertEqual(inks(drawn, danger), 0, "an out-of-date Busy is drawn red")
        XCTAssertGreaterThan(inks(drawn, grey) - inks(without, grey), 10, "an out-of-date Busy is not drawn grey")
    }

    /// Finding of 12 Dec: in a glass panel an out-of-date status read the
    /// glass's ink, the foreground colour, darker than the card's own grey
    /// lines. The card is a solid surface of its own, as React's is.
    @MainActor func testInAGlassPanelTheCardKeepsItsOwnGreyForAnOutOfDateStatus() throws {
        let without = try DrawnPixels.draw(drawnCard(nil, glass: true))
        let drawn = try DrawnPixels.draw(drawnCard(stale, glass: true))
        let ink = try DrawnPixels.resolved(KozmosColors.primitivesColorsForeground100, in: .light)
        let grey = try DrawnPixels.resolved(KozmosColors.primitivesColorsForeground400, in: .light)
        XCTAssertLessThan(inks(drawn, ink) - inks(without, ink), 10, "the status is drawn in the glass's ink")
        XCTAssertGreaterThan(inks(drawn, grey) - inks(without, grey), 10, "the status is not the card's grey")
        // And a current one keeps its Text role, measured on the card.
        let busyOnGlass = try DrawnPixels.draw(drawnCard(busy, glass: true))
        let role = try DrawnPixels.resolved(KozmosColors.semanticsEmotionDangerText, in: .light)
        XCTAssertGreaterThan(inks(busyOnGlass, role), 10, "Busy on the card in a glass panel is not its Text role")
    }

    func testSelectingAResultKeepsItsStatus() {
        let result = KozmosPOIResultPresentation(poiId: room.id, resultIndex: 1, liveStatus: busy)
        XCTAssertEqual(result.selecting(room.id).liveStatus, busy)
    }

    // MARK: The route summary, drawn

    private func summary(_ status: KozmosLiveStatusPresentation?) -> some View {
        // No End: its danger outline would be the red these read for.
        KozmosRouteSummary(destination: "Meeting Room 3B", destinationStatus: status,
                           durationText: "2 min", distanceText: "120 m", presentation: .hosted) { EmptyView() }
            .frame(width: 320)
            .background(KozmosColors.primitivesColorsBackground0)
            .environment(\.colorScheme, .light)
    }

    @MainActor func testTheSummaryDrawsTheStatusUnderTheNameInItsTone() throws {
        let without = try DrawnPixels.draw(summary(nil))
        for status in [available, busy, unknown] {
            let drawn = try DrawnPixels.draw(summary(status))
            XCTAssertGreaterThan(drawn.size.height, without.size.height, "\(status.label) adds no line")
            let ink = try DrawnPixels.resolved(status.tone.color, in: .light)
            let region = CGRect(origin: .zero, size: drawn.size)
            XCTAssertGreaterThan(drawn.count(in: region, where: DrawnPixels.matches(ink, tolerance: 24)), 10,
                                 "\(status.label) is not drawn in its tone")
        }
    }

    /// Finding of 12 Dec: the status comes first under the name, then the
    /// place's line, as React's and Compose's do.
    @MainActor func testTheSummaryDrawsTheStatusBeforeThePlacesLine() throws {
        let drawn = try DrawnPixels.draw(
            KozmosRouteSummary(destination: "Meeting Room 3B", locationText: "Meeting room · Level 3",
                               destinationStatus: busy, durationText: "2 min", distanceText: "120 m",
                               presentation: .hosted) { EmptyView() }
                .frame(width: 320)
                .background(KozmosColors.primitivesColorsBackground0)
                .environment(\.colorScheme, .light)
        )
        let red = DrawnPixels.matches(try DrawnPixels.resolved(KozmosColors.semanticsEmotionDangerText, in: .light),
                                      tolerance: 24)
        // The lines of text, top to bottom: anything drawn on the white.
        let lines = drawn.bands(where: { r, g, b, a in a > 240 && min(r, g, b) < 200 })
        XCTAssertGreaterThanOrEqual(lines.count, 3, "not the name, its two lines and the estimate: \(lines)")
        guard lines.count >= 3 else { return }
        XCTAssertGreaterThan(drawn.count(in: lines[1], where: red), 10,
                             "the line under the name is not the status: \(lines)")
        XCTAssertEqual(drawn.count(in: lines[2], where: red), 0, "the status is not first: \(lines)")
    }

    /// Finding of 12 Dec: on the glass itself, a current status takes the
    /// step of its emotion that reads at 4.5:1 over a saturated map, as the
    /// web measured: success 1000 and danger 800. Alert's Text role reads
    /// there and stays; out of date, the glass's ink.
    @MainActor func testOnGlassTheSummaryDrawsTheStepThatReadsThere() throws {
        func onGlass(_ status: KozmosLiveStatusPresentation) throws -> DrawnPixels {
            try DrawnPixels.draw(
                KozmosRouteSummary(destination: "Meeting Room 3B", destinationStatus: status,
                                   durationText: "2 min", distanceText: "120 m", presentation: .hosted) { EmptyView() }
                    .frame(width: 320)
                    .background(KozmosColors.primitivesColorsBackground0)
                    .environment(\.kozmosSurfaceStyle, .glass)
                    .environment(\.colorScheme, .light)
            )
        }
        for (status, step, role) in [
            (available, KozmosColors.primitivesColorsEmotionalSuccess1000, KozmosColors.semanticsEmotionSuccessText),
            (busy, KozmosColors.primitivesColorsEmotionalDanger800, KozmosColors.semanticsEmotionDangerText),
        ] {
            let drawn = try onGlass(status)
            // Read close, 8 a channel: a darker step's edges blend through
            // the lighter one's colour on the way to white.
            let inStep = drawn.count(in: CGRect(origin: .zero, size: drawn.size),
                                     where: DrawnPixels.matches(try DrawnPixels.resolved(step, in: .light), tolerance: 8))
            let inRole = drawn.count(in: CGRect(origin: .zero, size: drawn.size),
                                     where: DrawnPixels.matches(try DrawnPixels.resolved(role, in: .light), tolerance: 8))
            XCTAssertGreaterThan(inStep, 10, "\(status.label) on glass is not its step that reads there")
            XCTAssertLessThan(inRole, inStep / 2, "\(status.label) on glass is drawn in its Text role (\(inRole) to \(inStep))")
        }
        XCTAssertGreaterThan(inks(try onGlass(unknown), try DrawnPixels.resolved(KozmosColors.semanticsEmotionAlertText, in: .light)), 10,
                             "Status unknown on glass is not its Text role")
    }

    /// Decision 250 (the owner's ruling of 13 Dec 2026, GAP-373): in dark,
    /// on the glass itself, Available takes its Text role, success 600, a
    /// green, as the web's glass does: success 1000 read near-white there,
    /// like the old Text roles beside Busy's pink. Status unknown is its
    /// Text role, alert 500, an amber. Light keeps success 1000 (above).
    @MainActor func testInDarkOnGlassTheSummaryDrawsTheTextRoles() throws {
        func onGlass(_ status: KozmosLiveStatusPresentation?) throws -> DrawnPixels {
            try DrawnPixels.draw(
                KozmosRouteSummary(destination: "Meeting Room 3B", destinationStatus: status,
                                   durationText: "2 min", distanceText: "120 m", presentation: .hosted) { EmptyView() }
                    .frame(width: 320)
                    .background(KozmosColors.primitivesColorsBackground0)
                    .environment(\.kozmosSurfaceStyle, .glass)
                    .environment(\.colorScheme, .dark)
            )
        }
        let without = try onGlass(nil)
        for (status, role, words) in [
            (available, KozmosColors.primitivesColorsEmotionalSuccess600, "success 600"),
            (unknown, KozmosColors.primitivesColorsEmotionalAlert500, "alert 500"),
        ] {
            let ink = try DrawnPixels.resolved(role, in: .dark)
            let added = inks(try onGlass(status), ink) - inks(without, ink)
            XCTAssertGreaterThan(added, 10, "\(status.label) on glass in dark is not \(words), its Text role (\(added) pixels)")
        }
    }

    @MainActor func testOutOfDateTheSummaryDrawsNoEmotionAndAnExpiredStatusNothing() throws {
        let drawn = try DrawnPixels.draw(summary(stale))
        let danger = try DrawnPixels.resolved(KozmosColors.semanticsEmotionDangerText, in: .light)
        let region = CGRect(origin: .zero, size: drawn.size)
        XCTAssertEqual(drawn.count(in: region, where: DrawnPixels.matches(danger, tolerance: 24)), 0,
                       "an out-of-date Busy is drawn red")
        let without = try DrawnPixels.draw(summary(nil))
        let empty = try DrawnPixels.draw(summary(KozmosLiveStatusPresentation(state: .busy, label: "")))
        XCTAssertEqual(empty.size, without.size, "a status with no words takes a line")
    }
}
