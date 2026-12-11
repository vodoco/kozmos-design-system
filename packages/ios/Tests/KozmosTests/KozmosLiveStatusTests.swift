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
