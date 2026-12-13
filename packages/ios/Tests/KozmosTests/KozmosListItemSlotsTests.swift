import XCTest
import SwiftUI
#if os(iOS)
import UIKit
#endif
@testable import Kozmos

/// `KozmosListItem`'s slots (GAP-195, decision 135) and `KozmosSettingsRow`
/// (GAP-040): the checklist row is a ListItem filled in, VoiceOver hears a
/// tour's status with its name, and a settings row's control is read by the
/// row's name with its description, its state and why it is disabled.
final class KozmosListItemSlotsTests: XCTestCase {
    func testEachStatusIsReadInEnglishOrTheProductsWords() {
        XCTAssertEqual(KozmosListItemStatus(.todo).spokenLabel, "Not started")
        XCTAssertEqual(KozmosListItemStatus(.inProgress).spokenLabel, "In progress")
        XCTAssertEqual(KozmosListItemStatus(.done).spokenLabel, "Done")
        XCTAssertEqual(KozmosListItemStatus(.done, label: "Terminé").spokenLabel, "Terminé")
    }

    /// Decision 244 (GAP-357): one step status for Pointr Cloud's publish
    /// steps and MapScale's processing, six values, each with its words.
    func testTheStepStatusesAreReadInEnglishOrTheProductsWords() {
        XCTAssertEqual(KozmosListItemStatus(.running).spokenLabel, "Running")
        XCTAssertEqual(KozmosListItemStatus(.failed).spokenLabel, "Failed")
        XCTAssertEqual(KozmosListItemStatus(.skipped).spokenLabel, "Skipped")
        XCTAssertEqual(KozmosListItemStatus(.failed, label: "Échec").spokenLabel, "Échec")
        XCTAssertEqual(
            KozmosListItemStatusValue.allCases,
            [.todo, .inProgress, .running, .done, .failed, .skipped]
        )
    }

    /// A running status tells its row, which sets its title semibold; one
    /// running mark among others is enough.
    func testARunningStatusTellsItsRow() {
        var value = KozmosListItemStatusRunningKey.defaultValue
        XCTAssertFalse(value)
        KozmosListItemStatusRunningKey.reduce(value: &value) { false }
        XCTAssertFalse(value)
        KozmosListItemStatusRunningKey.reduce(value: &value) { true }
        XCTAssertTrue(value)
        KozmosListItemStatusRunningKey.reduce(value: &value) { false }
        XCTAssertTrue(value)
    }

    /// End to end: a row whose leading status is running draws its title
    /// semibold, heavier than the same title beside a to-do or done mark.
    /// Read off the title's ink, right of the 20 mark and its 12 gap, so
    /// removing the row's `.onPreferenceChange` or the mark's preference
    /// fails it, where `testARunningStatusTellsItsRow` reads only the key.
    /// (The row reads the mark from its leading slot alone, so a sub-step's
    /// mark elsewhere in it cannot reach its title.)
    @MainActor func testARunningRowDrawsItsTitleSemibold() throws {
        func ink<V: View>(_ row: V) throws -> Int {
            let drawn = try DrawnPixels.draw(
                row.frame(width: 320).background(Color.white).environment(\.colorScheme, .light),
                scale: 2
            )
            // The title's 20 line, right of the mark and its 12 gap (a row
            // alone has no padding: its List gives it).
            let title = CGRect(x: 20 + 12, y: 0, width: 320 - 32, height: 20)
            return drawn.count(in: title) { r, g, b, a in a > 200 && Int(r) + Int(g) + Int(b) < 300 }
        }
        let todo = try ink(KozmosListItem("Matching floors").leading { KozmosListItemStatus(.todo) })
        let running = try ink(KozmosListItem("Matching floors").leading { KozmosListItemStatus(.running) })
        let done = try ink(KozmosListItem("Matching floors").leading { KozmosListItemStatus(.done) })
        XCTAssertGreaterThan(todo, 100, "no title drawn")
        XCTAssertEqual(Double(done), Double(todo), accuracy: Double(todo) * 0.02, "a done row's title is medium, as a to-do's")
        XCTAssertGreaterThan(Double(running), Double(todo) * 1.06, "a running row's title is not semibold: \(running) dark pixels, \(todo) on a to-do row")
    }

    func testARowWithoutSlotsIsItsTextAndAnyFilledSlotDrawsTheSlots() {
        XCTAssertFalse(KozmosListItem("Reception").isSlotted)
        XCTAssertTrue(KozmosListItem("Explore the map", meta: "2 min").isSlotted)
        XCTAssertTrue(KozmosListItem("Visitor", selected: true).isSlotted)
        XCTAssertTrue(KozmosListItem("Visitor").trailing { Text("x") }.isSlotted)
        XCTAssertTrue(KozmosListItem("Visitor").leading { Text("x") }.isSlotted)
    }

    func testTheSettingsRowsStateResetAndReason() {
        let inherited = KozmosSettingsRow("Analytics", description: "Usage events.", state: .inherited, onReset: {}) { EmptyView() }
        XCTAssertEqual(inherited.stateLabel, "Inherited")
        XCTAssertFalse(inherited.showsReset, "an inherited row offers no reset")
        XCTAssertEqual(inherited.controlHint, "Usage events., Inherited")

        let overridden = KozmosSettingsRow("Banner", state: .overridden, overriddenLabel: "Geändert", onReset: {}) { EmptyView() }
        XCTAssertEqual(overridden.stateLabel, "Geändert")
        XCTAssertTrue(overridden.showsReset)

        let disabled = KozmosSettingsRow(
            "Geofencing", state: .overridden, disabled: true,
            disabledReason: "Turn on Positioning first.", onReset: {}
        ) { EmptyView() }
        XCTAssertFalse(disabled.showsReset, "a disabled row offers no reset")
        XCTAssertEqual(disabled.controlHint, "Overridden, Turn on Positioning first.")

        let enabledWithReason = KozmosSettingsRow("Geofencing", disabledReason: "Not shown.") { EmptyView() }
        XCTAssertNil(enabledWithReason.shownReason, "the reason shows only while disabled")
        XCTAssertNil(enabledWithReason.stateLabel)
    }

    #if os(iOS)
    /// VoiceOver walks the checklist row in its order: the status, then the
    /// title, its tag, the description and the meta.
    @MainActor func testTheChecklistRowReadsItsStatusThenItsName() async throws {
        let row = KozmosListItem("Explore the map", description: "Pan, zoom and change levels.", meta: "2 min")
            .leading { KozmosListItemStatus(.done) }
            .titleAddon { KozmosTag("Viewer", variant: .secondary) }
        try await MenusAXTree.inspect(VStack { row }) { window in
            XCTAssertEqual(
                MenusAXTree.elements(window).map { $0.accessibilityLabel ?? "-" },
                ["Done", "Explore the map", "Viewer", "Pan, zoom and change levels.", "2 min"],
                "the tree:\n\(MenusAXTree.describe(window))"
            )
        }
    }

    /// Each step status is one element, read by its words before the step's
    /// name: the running arc's own "Loading" is never heard.
    @MainActor func testTheStepStatusesReadTheirWordsThenTheName() async throws {
        let rows = VStack {
            KozmosListItem("Match the records").leading { KozmosListItemStatus(.running) }
            KozmosListItem("Save the source").leading { KozmosListItemStatus(.failed) }
            KozmosListItem("Publish").leading { KozmosListItemStatus(.skipped) }
        }
        try await MenusAXTree.inspect(rows) { window in
            XCTAssertEqual(
                MenusAXTree.elements(window).map { $0.accessibilityLabel ?? "-" },
                ["Running", "Match the records", "Failed", "Save the source", "Skipped", "Publish"],
                "the tree:\n\(MenusAXTree.describe(window))"
            )
        }
    }

    /// The control is named by the row and hinted with its description and
    /// state; overridden, Reset to default is a button after it.
    @MainActor func testTheSettingsRowsControlIsNamedByTheRow() async throws {
        let row = KozmosSettingsRow("Show the banner", description: "Above the map.", state: .overridden, onReset: {}) {
            KozmosSwitch(checked: .constant(true))
        }
        try await MenusAXTree.inspect(VStack { row }) { window in
            let found = MenusAXTree.elements(window)
            let toggle = found.first { $0.accessibilityLabel == "Show the banner" && $0.accessibilityHint != nil }
            XCTAssertEqual(toggle?.accessibilityHint, "Above the map., Overridden", "the tree:\n\(MenusAXTree.describe(window))")
            XCTAssertTrue(found.contains { $0.accessibilityLabel == "Reset to default" }, "the tree:\n\(MenusAXTree.describe(window))")
        }
    }
    #endif
}
