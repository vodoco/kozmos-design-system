import UIKit
import XCTest

/// Public XCUI queries and real input. These test the accessibility tree and
/// callbacks, not a claim that a person has reviewed VoiceOver speech/order.
@MainActor
final class InteractionTests: XCTestCase {
    private var app: XCUIApplication!

    override func setUpWithError() throws { continueAfterFailure = false }
    override func tearDownWithError() throws {
        if hasTurned {
            // Turned back while the app is there to turn with it, or the next
            // test starts on its side.
            XCUIDevice.shared.orientation = .portrait
            afterTouch { app.frame.width < app.frame.height }
        }
        app?.terminate()
        if hasPasted { UIPasteboard.general.items = [] }
    }

    /// Whether the test left words on the pasteboard, for its end to clear.
    private var hasPasted = false
    /// Whether the test turned the screen, for its end to turn back.
    private var hasTurned = false

    func testSavedLocationActionsKeepSeparateCallbacksAndTelemetry() {
        launch("save-location-unsaved")
        let save = app.buttons["Save Location"]
        assertTouchTarget(save)
        XCTAssertFalse(app.buttons["Guide Me"].exists)
        XCTAssertFalse(app.buttons["Edit location note"].exists)
        save.tap()
        received("save_toggled true|toggle")
        app.terminate()
        for scenario in ["save-location-saved", "save-location-large-rtl"] {
            launch(scenario)
            let remove = app.buttons["Remove Location"]
            let guide = app.buttons["Guide Me"]
            for button in [remove, guide] {
                assertTouchTarget(button)
                XCTAssertGreaterThanOrEqual(button.frame.minX, 0)
                XCTAssertLessThanOrEqual(button.frame.maxX, app.frame.maxX)
                XCTAssertTrue(button.isHittable)
            }
            guide.tap()
            received("route_requested|route")
            remove.tap()
            received("route_requested|route|save_toggled false|toggle")
            // The pencil is a target at least 44pt square, all of it hittable, as
            // React's icon Button (44px) and Compose's IconButton (48dp) are. The tap
            // lands 18pt left of and above its centre, inside the target. At the
            // default text size that is well off the 13.7pt glyph, so a pencil with no
            // content shape misses it (seen to fail). At accessibility3 the glyph grows
            // to about 31pt and the tap can land on it, so there the size check is
            // what proves the target.
            let edit = app.buttons["Edit location note"]
            assertTouchTarget(edit)
            XCTAssertGreaterThanOrEqual(edit.frame.minX, 0)
            XCTAssertLessThanOrEqual(edit.frame.maxX, app.frame.maxX)
            edit.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).withOffset(CGVector(dx: -18, dy: -18)).tap()
            received("route_requested|route|save_toggled false|toggle|edit")
            app.terminate()
        }
    }

    func testLegacyRouteSummaryKeepsEndAndStartAsSeparateCoreActions() {
        launch("legacy-route-active")
        let end = app.buttons["End route"]
        assertTouchTarget(end)
        XCTAssertFalse(app.buttons["Start navigation"].exists)
        end.tap()
        received("end")
        app.terminate()
        launch("legacy-route-preview")
        XCTAssertFalse(app.buttons["End route"].exists)
        app.buttons["Start navigation"].tap()
        received("start")
    }

    func testComposedJourneyRequiresConfirmedArrivalAndRetainsDestination() {
        launch("navigation-journey")
        app.buttons["Continue"].tap()
        app.buttons["Deliver no route"].tap()
        afterTouch { app.staticTexts["Route unavailable"].exists }
        XCTAssertTrue(app.staticTexts["Route unavailable"].exists)
        app.buttons["Back to route setup"].tap()
        afterTouch { app.staticTexts["Lobby"].exists }
        XCTAssertTrue(app.staticTexts["Lobby"].exists)
        app.buttons["Continue"].tap()
        app.buttons["Deliver calculated route"].tap()
        app.buttons["Start navigation"].tap()
        app.buttons["Report 100 percent"].tap()
        XCTAssertFalse(app.staticTexts["You've arrived"].exists)
        app.buttons["Confirm arrival"].tap()
        afterTouch { app.staticTexts["You've arrived"].exists }
        XCTAssertTrue(app.staticTexts["You've arrived"].exists)
        XCTAssertFalse(app.staticTexts["Journey time"].exists)
        app.buttons["Done"].tap()
        afterTouch { app.staticTexts["Selected destination: Gallery"].exists }
        XCTAssertTrue(app.staticTexts["Selected destination: Gallery"].exists)
        XCTAssertTrue(app.staticTexts["Done handled: 1"].exists)
    }

    func testRouteSetupBlocksUnresolvedAndPendingButAllowsCancellation() {
        for scenario in ["route-setup-pending", "route-setup-unresolved"] {
            launch(scenario)
            XCTAssertFalse(app.buttons["Weiter"].isEnabled)
            app.buttons["Schließen"].tap()
            received("close")
            app.terminate()
        }
    }

    func testRouteSetupValidContinuationIsExplicitAndFullWidth() {
        launch("route-setup-ready")
        XCTAssertTrue(app.staticTexts["Lobby → Gallery"].exists)
        let button = app.buttons["Weiter"]
        XCTAssertGreaterThan(button.frame.width, 300)
        assertTouchTarget(button)
        button.tap()
        received("continue")
    }

    func testPopulatedComboboxKeepsItsFieldName() {
        launch("combobox-location")
        XCTAssertEqual(app.textFields["From"].value as? String, "Lobby")
        for name in ["Close options", "Clear selection"] {
            assertTouchTarget(app.buttons[name])
        }
    }

    func testComboboxCaptionIsHeardOnceAsTheFieldsName() {
        launch("combobox-caption")
        XCTAssertEqual(app.textFields["From"].value as? String, "Lobby")
        // VoiceOver said "From", then "From, text field": the caption is the field's name, not an element.
        XCTAssertEqual(inspectedField(), ["Lobby"])
    }

    func testComboboxSelectionCallsTheBindingOnce() {
        launch("combobox-location")
        app.buttons["Lobby, North Terminal · Ground floor"].tap()
        received("select lobby")
        XCTAssertFalse(app.buttons["Close options"].exists)
    }

    func testPickerCommandClosesBeforeCallbackWithoutWritingQueryOrSelection() {
        launch("combobox-action")
        app.buttons["Map"].tap()
        received("open false|map false")
        XCTAssertFalse(app.buttons["Map"].exists)
        XCTAssertEqual(app.textFields["From"].value as? String, "unmatched")
    }

    func testPickerCommandOpenedFromTheChevronLeavesTheKeyboardDown() {
        launch("combobox-action-closed")
        let field = app.textFields["From"]
        XCTAssertFalse(hasKeyboardFocus(field))
        app.buttons["Open options"].tap()
        app.buttons["Map"].tap()
        received("map")
        XCTAssertFalse(app.buttons["Map"].exists)
        XCTAssertFalse(hasKeyboardFocus(field), "A command must not focus a field the visitor had not focused")
        XCTAssertFalse(app.keyboards.firstMatch.waitForExistence(timeout: 1), "No keyboard over the map the host shows next")
        XCTAssertEqual(app.keyboards.count, 0)
    }

    func testPickerCommandHandsFocusBackToAFieldThatHadIt() {
        launch("combobox-action-closed")
        let field = app.textFields["From"]
        field.tap()
        field.typeText("x")
        XCTAssertTrue(hasKeyboardFocus(field))
        app.buttons["Map"].tap()
        received("map")
        XCTAssertFalse(app.buttons["Map"].exists)
        XCTAssertTrue(within(3) { self.hasKeyboardFocus(field) }, "The visitor was typing: the field keeps its focus")
    }

    // MARK: GAP-417: Combobox's list over the page

    /// Typed in with its list over the page, the field keeps the focus and
    /// the keyboard; a row over the page's own button takes its press.
    func testAnOverlaidListLeavesTheFieldItsKeyboard() {
        launch("combobox-overlay")
        let field = app.textFields["From"], under = app.buttons["Under"]
        let at = under.frame
        field.tap()
        XCTAssertTrue(app.buttons["Lobby"].waitForExistence(timeout: 3), "a tap on the field opens it")
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 3))
        field.typeText("ga")
        XCTAssertTrue(gone(app.buttons["Lobby"]), "the list narrows as it is typed")
        XCTAssertTrue(within(3) { field.value as? String == "ga" }, "\(field.value ?? "")")
        XCTAssertTrue(hasKeyboardFocus(field))
        XCTAssertEqual(under.frame, at, "the page is where it was")
        let gate = app.buttons["Gate 12"]
        XCTAssertTrue(gate.frame.intersects(at), "over the page's own: \(gate.frame), \(at)")
        gate.tap()
        received("select gate 12")
        XCTAssertTrue(gone(gate))
        XCTAssertEqual(field.value as? String, "Gate 12")
        XCTAssertTrue(hasKeyboardFocus(field), "choosing leaves the field its focus")
        XCTAssertTrue(app.keyboards.firstMatch.exists)
    }

    /// The list keeps off the keyboard, as tall as that leaves it.
    func testAnOverlaidListIsAboveTheKeyboardAndScrolls() {
        launch("combobox-overlay-low")
        let field = app.textFields["From"]
        field.tap()
        let keyboard = app.keyboards.firstMatch
        XCTAssertTrue(keyboard.waitForExistence(timeout: 3))
        let last = app.buttons["Toilets"], first = app.buttons["Lobby"]
        XCTAssertTrue(first.waitForExistence(timeout: 3))
        XCTAssertTrue(within(3) { first.frame.maxY < keyboard.frame.minY && first.isHittable }, "\(first.frame), the keyboard \(keyboard.frame)")
        XCTAssertFalse(first.frame.intersects(field.frame), "nor on its field")
        for _ in 0..<4 where !last.isHittable { app.buttons["Gate 12"].swipeUp() }
        XCTAssertTrue(within(3) { last.isHittable }, "it scrolls to its end")
        XCTAssertLessThan(last.frame.maxY, keyboard.frame.minY)
        last.tap()
        received("select toilets")
        XCTAssertTrue(hasKeyboardFocus(field))
    }

    /// A press on the page closes the list and is the page's; one on the
    /// field's button closes it and does not open it again.
    func testAPressOutsideAnOverlaidListClosesItAndIsThePages() {
        launch("combobox-overlay")
        app.buttons["Open options"].tap()
        XCTAssertTrue(app.buttons["Lobby"].waitForExistence(timeout: 3))
        XCTAssertFalse(app.keyboards.firstMatch.exists, "its button raises no keyboard")
        app.buttons["Elsewhere"].tap()
        received("elsewhere")
        XCTAssertTrue(gone(app.buttons["Lobby"]))
        app.buttons["Open options"].tap()
        XCTAssertTrue(app.buttons["Lobby"].waitForExistence(timeout: 3))
        app.buttons["Close options"].tap()
        XCTAssertTrue(gone(app.buttons["Lobby"]))
        XCTAssertTrue(app.buttons["Open options"].waitForExistence(timeout: 3))
        received("elsewhere")
    }

    /// Another field that takes the focus closes it.
    func testAnotherFieldClosesAnOverlaidList() {
        launch("combobox-overlay")
        let field = app.textFields["From"]
        field.tap()
        field.typeText("zz")
        XCTAssertTrue(app.staticTexts["No results found"].waitForExistence(timeout: 3))
        app.textFields["Note"].tap()
        XCTAssertTrue(gone(app.staticTexts["No results found"]))
        XCTAssertTrue(within(3) { self.hasKeyboardFocus(self.app.textFields["Note"]) })
    }

    /// In a sheet the list is the sheet's: over it, pressed, and typed for.
    func testAnOverlaidListInASheet() {
        launch("combobox-overlay-sheet")
        app.buttons["Open"].tap()
        let field = app.textFields["From"]
        XCTAssertTrue(field.waitForExistence(timeout: 3))
        field.tap()
        field.typeText("sec")
        let row = app.buttons["Security"]
        XCTAssertTrue(row.waitForExistence(timeout: 3))
        row.tap()
        XCTAssertTrue(within(3) { self.app.staticTexts["sheet-events"].label == "select security" }, app.staticTexts["sheet-events"].label)
        XCTAssertTrue(hasKeyboardFocus(field), "in the sheet still")
    }

    /// A hardware keyboard's arrows go through the rows, past a disabled one,
    /// with the focus in the field; Escape closes. XCUITest's Return never
    /// reaches the app (see the calendar's), so it is not pressed here.
    func testAKeyboardGoesThroughAnOverlaidList() {
        launch("combobox-overlay-keys")
        let field = app.textFields["From"]
        field.tap()
        XCTAssertTrue(app.buttons["Lobby"].waitForExistence(timeout: 3))
        let last = app.buttons["Toilets"]
        XCTAssertFalse(last.exists && last.isHittable, "the seventh of seven is out of sight")
        for _ in 0..<5 { app.typeKey(XCUIKeyboardKey.downArrow, modifierFlags: []) }
        XCTAssertTrue(within(3) { last.isHittable }, "from the first of six, five arrows go to it, and it comes into sight")
        XCTAssertTrue(hasKeyboardFocus(field))
        escape()
        XCTAssertTrue(gone(app.buttons["Lobby"]), "Escape closes it")
        XCTAssertTrue(hasKeyboardFocus(field))
        app.typeKey(XCUIKeyboardKey.downArrow, modifierFlags: [])
        XCTAssertTrue(app.buttons["Lobby"].waitForExistence(timeout: 3), "the arrow opens it again")
    }

    /// GAP-598: closed, the first press of an arrow opens the list and goes on
    /// from the row it is on already, the first, as on the web: five downs
    /// reach the sixth that can be chosen, and one up the last, past the
    /// options to a command.
    func testOneArrowOpensAnOverlaidListAndGoesOnToARow() {
        launch("combobox-overlay-keys")
        app.textFields["From"].tap()
        XCTAssertTrue(app.buttons["Lobby"].waitForExistence(timeout: 3))
        escape()
        XCTAssertTrue(gone(app.buttons["Lobby"]))
        for _ in 0..<5 { app.typeKey(XCUIKeyboardKey.downArrow, modifierFlags: []) }
        let last = app.buttons["Toilets"]
        XCTAssertTrue(within(3) { last.exists && last.isHittable }, "the first of the five opened it and went on a row")

        launch("combobox-overlay-commands")
        app.textFields["From"].tap()
        XCTAssertTrue(app.buttons["Lobby"].waitForExistence(timeout: 3))
        escape()
        XCTAssertTrue(gone(app.buttons["Lobby"]))
        app.typeKey(XCUIKeyboardKey.upArrow, modifierFlags: [])
        let command = app.buttons["Choose on the map"]
        XCTAssertTrue(within(3) { command.exists && command.isHittable }, "one up opens it at its foot, on the command")
        XCTAssertTrue(hasKeyboardFocus(app.textFields["From"]))
    }

    /// Which row the first arrow goes to is the web's: an open list is on its
    /// first option, or on the choice while the field shows its name, and an
    /// arrow goes on from there; a closed one on a choice opens on the choice
    /// itself, whichever arrow opens it. The row it is on is drawn, as the
    /// web draws it, and the choice keeps its own fill.
    func testTheFirstArrowGoesOnFromTheRowTheListIsOn() {
        continueAfterFailure = true
        let down = XCUIKeyboardKey.downArrow, up = XCUIKeyboardKey.upArrow
        func open(_ scenario: String, closed: Bool = false) {
            launch(scenario)
            app.textFields["From"].tap()
            XCTAssertTrue(app.buttons["Lobby"].waitForExistence(timeout: 3), scenario)
            guard closed else { return }
            escape()
            XCTAssertTrue(gone(app.buttons["Lobby"]), scenario)
        }
        func press(_ keys: [XCUIKeyboardKey], _ rows: [String], _ what: String, line: UInt = #line) {
            for key in keys { app.typeKey(key, modifierFlags: []) }
            XCTAssertTrue(within(3) { self.filledRows() == rows }, "\(what): \(filledRows())", line: line)
        }
        let none = "combobox-overlay-keys", choice = "combobox-overlay-choice"
        open(none)
        press([], ["Lobby"], "open, on its first option")
        press([down], ["Gate 12"], "down from it")
        press([down], ["Security"], "past a disabled one")
        escape()
        XCTAssertTrue(gone(app.buttons["Lobby"]))
        press([down], ["Lost property"], "opened again, it goes on")
        app.textFields["From"].typeText("o")
        XCTAssertTrue(gone(app.buttons["Gate 12"]))
        press([], ["Lobby"], "typed, on the first that matches")
        press([down], ["Lost property"], "and down from it")
        open(none, closed: true)
        press([down], ["Gate 12"], "closed, with no choice")

        open(choice)
        press([], ["Security"], "open, on the choice")
        press([down], ["Security", "Lost property"], "down from the choice")
        open(choice)
        press([up], ["Gate 12", "Security"], "up from the choice")
        for key in [down, up] {
            open(choice, closed: true)
            press([key], ["Security"], "closed on a choice")
        }
        press([down], ["Security", "Lost property"], "and then on from it")
    }

    /// The rows of the list under "From" that wear a fill, by their names, in
    /// order: at a row's start, before its words, against the panel beside it.
    private func filledRows() -> [String] {
        let names = ["Lobby", "Gate 12", "Security", "Lost property", "Prayer room", "Toilets"]
        // A row cut by the list's foot may have its middle past it.
        let rows = names.map { app.buttons[$0] }.filter { row in
            row.exists && row.isHittable && scroller(of: row).insetBy(dx: 0, dy: 4).contains(CGPoint(x: row.frame.midX, y: row.frame.midY))
        }.map { ($0.label, $0.frame) }
        let screen = app.screenshot().image
        let colour = { (x: CGFloat, y: CGFloat) in Self.colour(screen, at: CGPoint(x: x, y: y), pointsWide: self.app.frame.width) }
        return rows.filter { colour($0.1.minX + 6, $0.1.midY) != colour($0.1.minX - 6, $0.1.midY) }.map(\.0)
    }

    /// GAP-599: a row the keys bring into view keeps the list's room, 12,
    /// from the panel's edge, as it has at its sides: the last and the first
    /// of a field's list, and the time list's last, where they stood on it.
    func testARowTheKeysReachKeepsTheListsRoom() {
        launch("combobox-overlay-commands")
        app.textFields["From"].tap()
        XCTAssertTrue(app.buttons["Lobby"].waitForExistence(timeout: 3))
        app.typeKey(XCUIKeyboardKey.upArrow, modifierFlags: [])
        let last = app.buttons["Choose on the map"]
        XCTAssertTrue(within(3) { last.exists && last.isHittable })
        XCTAssertTrue(within(3) { self.room(under: last) == 12 }, "\(room(under: last)) under the last")
        app.typeKey(XCUIKeyboardKey.downArrow, modifierFlags: [])
        let first = app.buttons["Lobby"]
        XCTAssertTrue(within(3) { first.exists && self.room(over: first) == 12 }, "\(room(over: first)) over the first")

        launch("time-picker")
        app.buttons["Opens at"].tap()
        let chosen = app.buttons["21:00"], final = app.buttons["23:30"]
        XCTAssertTrue(chosen.waitForExistence(timeout: 3))
        XCTAssertTrue(within(3) { self.room(under: chosen) == 12 }, "\(room(under: chosen)) under the chosen time as it opens")
        for _ in 0..<5 { app.typeKey(XCUIKeyboardKey.downArrow, modifierFlags: []) }
        XCTAssertTrue(within(3) { final.isHittable && self.room(under: final) == 12 }, "\(room(under: final)) under the last time")
    }

    /// From a row to the foot, or the head, of the list that scrolls it: the
    /// shortest scroller that has it, inside the page's own.
    private func room(under row: XCUIElement) -> CGFloat { (scroller(of: row).maxY - row.frame.maxY).rounded() }
    private func room(over row: XCUIElement) -> CGFloat { (row.frame.minY - scroller(of: row).minY).rounded() }
    private func scroller(of row: XCUIElement) -> CGRect {
        app.scrollViews.containing(.button, identifier: row.label).allElementsBoundByIndex.map(\.frame).min { $0.height < $1.height } ?? .null
    }

    // MARK: A press on a field with a list in the page

    /// A press anywhere in the field's box, on its words, over them or under
    /// them, opens the list in the page and gives the field the keyboard.
    func testAPressOnAComboboxOpensItsListInThePage() {
        // Each case its own launch, so one that fails does not stop the rest.
        continueAfterFailure = true
        for at in [CGFloat(0), -19, 19] {
            launch("combobox-action-closed")
            let field = app.textFields["From"], map = app.buttons["Map"]
            tap(field, dx: 0, dy: at)
            XCTAssertTrue(map.waitForExistence(timeout: 3), "\(at) from the middle: the list is closed")
            XCTAssertTrue(within(3) { self.hasKeyboardFocus(field) }, "\(at) from the middle: no focus")
            app.typeText("ga")
            XCTAssertTrue(within(3) { field.value as? String == "Lobbyga" }, "\(at) from the middle: no keyboard: \(field.value ?? "")")
            // Closed again with the focus still in it, a press on what was typed opens it.
            app.buttons["Close options"].tap()
            XCTAssertTrue(gone(map))
            field.coordinate(withNormalizedOffset: CGVector(dx: 0, dy: 0.5)).withOffset(CGVector(dx: 8, dy: 0)).tap()
            XCTAssertTrue(map.waitForExistence(timeout: 3), "\(at) from the middle: a press on its words, the focus in it")
            received("none")
            app.terminate()
        }
    }

    /// The same of MultiSelect: the typing line, the chips' words and the room
    /// round them, as a click there does on the web. A chip's remove only
    /// removes, and the chevron raises no keyboard.
    func testAPressOnAMultiSelectOpensItsListInThePage() {
        continueAfterFailure = true
        let press: [(String, String, (CGRect, CGRect) -> CGPoint)] = [
            ("multiselect", "the typing line", { _, field in CGPoint(x: field.midX, y: field.midY) }),
            ("multiselect", "over the typing line", { _, field in CGPoint(x: field.midX, y: field.midY - 19) }),
            ("multiselect", "under the typing line", { _, field in CGPoint(x: field.midX, y: field.midY + 19) }),
            ("multiselect", "a chip's words", { chip, _ in CGPoint(x: chip.midX, y: chip.midY) }),
            ("multiselect", "over a chip", { chip, _ in CGPoint(x: chip.midX, y: chip.midY - 19) }),
            ("multiselect-rows", "beside a chip, over the next row", { chip, _ in CGPoint(x: chip.maxX + 100, y: chip.midY) }),
        ]
        for (scenario, place, point) in press {
            launch(scenario)
            let field = app.textFields.firstMatch, ramp = app.buttons["Ramp"]
            let at = point(app.staticTexts["Lift"].firstMatch.frame, field.frame)
            tap(atX: at.x, y: at.y)
            XCTAssertTrue(ramp.waitForExistence(timeout: 3), "\(place): the list is closed")
            let focused = within(3) { self.hasKeyboardFocus(field) }
            XCTAssertTrue(focused, "\(place): no focus")
            if focused {
                app.typeText("lif")
                XCTAssertTrue(gone(ramp), "\(place): what is typed does not narrow the list")
            }
            received("none")
            app.terminate()
        }

        launch("multiselect")
        app.buttons["Remove Lift"].tap()
        received("values none")
        XCTAssertFalse(app.buttons["Ramp"].exists, "the remove opened the list")
        XCTAssertFalse(hasKeyboardFocus(app.textFields.firstMatch), "the remove took the focus")
        app.buttons["Open options"].tap()
        XCTAssertTrue(app.buttons["Ramp"].waitForExistence(timeout: 3))
        XCTAssertFalse(hasKeyboardFocus(app.textFields.firstMatch), "the chevron raised the keyboard")
        app.terminate()

        for scenario in ["multiselect-readonly", "multiselect-disabled"] {
            launch(scenario)
            let chip = app.staticTexts["Lift"].firstMatch.frame
            for x in [chip.midX, chip.maxX + 60] { tap(atX: x, y: chip.midY) }
            XCTAssertFalse(app.buttons["Ramp"].waitForExistence(timeout: 1), "\(scenario): a press opened the list")
            XCTAssertEqual(app.keyboards.count, 0, scenario)
            app.terminate()
        }
    }

    /// GAP-439: at the limit an option not chosen takes no press, until one
    /// that is is let go.
    func testAMultiSelectAtItsLimitTakesNoOther() {
        launch("multiselect-limit")
        let chosen = app.staticTexts["chosen"]
        func choose(_ option: String) { app.buttons.matching(identifier: option).element(boundBy: 0).tap() }
        choose("Lift")
        choose("Ramp")
        XCTAssertTrue(within(3) { chosen.label == "lift,ramp" }, chosen.label)
        XCTAssertFalse(app.buttons["Desk"].isEnabled)
        XCTAssertTrue(app.buttons["Lift"].isEnabled)
        choose("Desk")
        choose("Lift")
        XCTAssertTrue(within(3) { chosen.label == "ramp" }, chosen.label)
        XCTAssertTrue(within(3) { self.app.buttons["Desk"].isEnabled })
        choose("Desk")
        XCTAssertTrue(within(3) { chosen.label == "ramp,desk" }, chosen.label)
    }

    /// The reset under a field takes a press round its words, and none that is
    /// the control's over it or the next one's under it.
    func testAFieldsResetTakesAPressRoundItsWords() {
        launch("mixed-reset")
        let reset = app.buttons["Reset to multiple values"]
        XCTAssertTrue(reset.waitForExistence(timeout: 3))
        // Its words are 6 under the control, 20 tall, and 12 over the next.
        let control = app.buttons["Control"].frame.maxY
        XCTAssertEqual(app.buttons["Next"].frame.minY - control, 38, accuracy: 1)
        func press(_ under: CGFloat) {
            app.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: reset.frame.midX, dy: control + under)).tap()
        }
        press(35)
        received("reset")
        press(3)
        received("reset|reset")
        press(41)
        received("reset|reset|next")
        press(-3)
        received("reset|reset|next|control")
        assertTouchTarget(reset)
    }

    /// XCUI's own snapshot attribute; XCUIElement has no public accessor for it.
    private func hasKeyboardFocus(_ element: XCUIElement) -> Bool {
        (element.value(forKey: "hasKeyboardFocus") as? Bool) ?? false
    }

    func testPickerCommandDoesNotReopenWhenHostUpdatesItsQuery() {
        launch("combobox-action-updates-query")
        app.buttons["Map"].tap()
        received("open false|map false")
        XCTAssertEqual(app.textFields["From"].value as? String, "Host draft")
        XCTAssertFalse(app.buttons["Map"].exists)
    }

    func testPickerActionUsesButtonNotSelectedOptionAndHonoursDisabled() {
        launch("picker-action-disabled")
        let command = app.buttons["Map"]
        XCTAssertTrue(command.exists)
        XCTAssertFalse(command.isEnabled)
        XCTAssertFalse(command.isSelected)
        XCTAssertTrue(app.staticTexts["No matches"].exists)
        XCTAssertLessThan(app.scrollViews.firstMatch.frame.height, 256, "Short content must not fill the height cap")
        XCTAssertLessThan(app.scrollViews.firstMatch.frame.maxY - command.frame.maxY, 16, "No unused popup area after the command")
        received("none")
    }

    func testLongPickerScrollsToCommandsAndShrinksWhenResultsAreReplaced() {
        launch("picker-long")
        let popup = app.scrollViews.firstMatch
        XCTAssertTrue(popup.exists)
        XCTAssertLessThanOrEqual(popup.frame.height, 256)
        let command = app.buttons["Map"]
        for _ in 0..<12 {
            if command.isHittable { break }
            popup.swipeUp()
        }
        XCTAssertTrue(command.isHittable)
        command.tap()
        received("map")
        // Replacing a long list updates the measured ScrollView height on a
        // later layout pass. Wait for the command's actual hit area to settle,
        // independently of the synchronous callback report above.
        XCTAssertTrue(command.wait(for: \.isHittable, toEqual: true, timeout: 3))
        XCTAssertLessThan(popup.frame.height, 256)
        XCTAssertTrue(app.staticTexts["No matches"].exists)
    }

    func testReadOnlyAndDisabledPickerCannotExposeActionsEvenWhenForcedOpen() {
        for scenario in ["combobox-locked-readonly", "combobox-locked-disabled"] {
            launch(scenario)
            if scenario == "combobox-locked-readonly" {
                // Read only (decision 222), the field is its value drawn read
                // only, not a disabled text field: nothing there to type in.
                XCTAssertFalse(app.textFields["From"].exists)
                XCTAssertTrue(app.descendants(matching: .any)["From"].exists)
            } else {
                XCTAssertTrue(app.textFields["From"].exists)
                XCTAssertFalse(app.textFields["From"].isEnabled)
            }
            XCTAssertTrue(app.buttons["Open options"].exists)
            XCTAssertFalse(app.buttons["Open options"].isEnabled)
            XCTAssertFalse(app.buttons["Map"].exists)
            XCTAssertFalse(app.buttons["Lobby"].exists)
            received("none")
            app.terminate()
        }
    }

    func testCurrentPositionRequiresUsableHostIdentityAndSurvivesSuggestionError() {
        for scenario in ["route-current", "route-current-large-rtl", "route-current-missing", "route-current-disabled", "route-current-blank"] {
            launch(scenario)
            XCTAssertFalse(app.buttons["Current position"].exists)
            app.buttons["Open options"].tap()
            afterTouch { app.staticTexts["Locations are unavailable"].exists }
            XCTAssertEqual(app.staticTexts.matching(identifier: "Locations are unavailable").count, 1)
            if scenario == "route-current-large-rtl" {
                XCTAssertGreaterThan(app.staticTexts["Locations are unavailable"].frame.height,
                    app.textFields["From"].frame.height, "The long large-type status must wrap, not truncate to one line")
            }
            if scenario == "route-current" || scenario == "route-current-large-rtl" {
                let action = app.buttons["Current position"]
                assertEndpointAccessibilityHeight(action)
                XCTAssertGreaterThanOrEqual(action.frame.minX, 0)
                XCTAssertLessThanOrEqual(action.frame.maxX, app.frame.width)
                let preview = XCTAttachment(screenshot: app.screenshot())
                preview.name = "native-route-picker-\(scenario)"
                preview.lifetime = .keepAlways
                add(preview)
                action.tap()
                received("select blue-dot")
                XCTAssertTrue(app.staticTexts["Host position"].exists)
            } else {
                XCTAssertFalse(app.buttons["Current position"].exists)
                received("none")
            }
            app.terminate()
        }
    }

    func testRouteLocationResolvesAndClearsIdentitySeparatelyFromQuery() {
        launch("route-location")
        let field = app.textFields["From"]
        XCTAssertEqual(field.value as? String, "Lobby")
        received("none")
        field.tap()
        field.typeText(" ")
        received("none")
        app.buttons["Lobby, North Terminal · Ground floor"].tap()
        received("select lobby")
        XCTAssertFalse(field.exists)
        XCTAssertTrue(app.staticTexts["North Terminal · Ground floor"].exists)
        let clear = app.buttons["Clear origin"]
        XCTAssertGreaterThanOrEqual(clear.frame.width, 44)
        assertEndpointAccessibilityHeight(clear)
        XCTAssertEqual(clear.frame.midY, app.staticTexts["From"].frame.midY, accuracy: 1, "Clear is at the end of the label's line")
        XCTAssertLessThanOrEqual(clear.frame.maxY, app.staticTexts["Lobby"].frame.minY, "Clear is over the place's name")
        clear.tap()
        received("select lobby|clear")
        XCTAssertTrue(field.exists)
        XCTAssertFalse(app.buttons["Choose on map"].exists)
        app.buttons["Open options"].tap()
        app.buttons["Choose on map"].tap()
        received("select lobby|clear|map")
    }

    /// Drawn on the label's line, Clear search and Cancel take a press in 44
    /// by 44 (decision 321): from 16 over the line to the field's edge, and not
    /// on the field.
    func testALabelsButtonsTakeAPressToTheirEdges() {
        launch("route-location")
        let field = app.textFields["From"], clear = app.buttons["Clear search"]
        XCTAssertFalse(app.buttons["Clear origin"].exists, "the words for a chosen place")
        assertEndpointAccessibilityHeight(clear)
        XCTAssertGreaterThanOrEqual(clear.frame.width, 44)
        func press(_ button: XCUIElement, down: CGFloat) { button.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0)).withOffset(CGVector(dx: 0, dy: down)).tap() }
        press(clear, down: 1)
        received("clear")
        afterTouch { !clear.exists }
        field.tap()
        field.typeText("g")
        XCTAssertTrue(clear.waitForExistence(timeout: 3))
        let tall = clear.frame.height
        press(clear, down: tall - 1)
        received("clear|clear")
        app.terminate()

        // Just under that edge is the field, over its words: a press there
        // goes to it. iOS gave it to the nearest button, up to 10 away.
        for under in [CGFloat(2), 9] {
            launch("route-location")
            press(clear, down: tall + under)
            XCTAssertTrue(app.buttons["Close options"].waitForExistence(timeout: 3), "\(under) under the edge: the field did not open")
            app.typeText("s")
            received("none")
            XCTAssertTrue(within(3) { (field.value as? String)?.contains("s") == true }, "\(under) under the edge: the field has no keyboard")
            app.terminate()
        }

        launch("route-location-edit")
        for (down, events) in [(CGFloat(1), "edit|cancel"), (nil, "edit|cancel|edit|cancel")] as [(CGFloat?, String)] {
            app.buttons["Ändern From"].tap()
            let cancel = app.buttons["Abbrechen"]
            XCTAssertTrue(cancel.waitForExistence(timeout: 3))
            assertEndpointAccessibilityHeight(cancel)
            press(cancel, down: down ?? cancel.frame.height - 1)
            received(events)
            XCTAssertTrue(app.buttons["Ändern From"].waitForExistence(timeout: 3))
        }
    }

    func testRouteLocationLoadingDoesNotOfferStaleSuggestions() {
        launch("route-location-loading")
        app.buttons["Open options"].tap()
        XCTAssertFalse(app.buttons["Lobby"].exists)
        XCTAssertTrue(app.textFields["From"].isEnabled)
        app.buttons["Choose on map"].tap()
        received("map")
    }

    func testRouteLocationChangeAndCancelPreserveIdentityWithoutClear() {
        for scenario in ["route-location-edit", "route-location-edit-rtl", "route-location-edit-large"] {
            launch(scenario)
            let change = app.buttons["Ändern From"]
            assertEndpointAccessibilityHeight(change)
            XCTAssertGreaterThanOrEqual(change.frame.minX, 0)
            XCTAssertLessThanOrEqual(change.frame.maxX, app.frame.width)
            XCTAssertEqual(change.frame.midY,
                (app.staticTexts["From"].frame.minY + app.staticTexts["North Terminal · Ground floor"].frame.maxY) / 2,
                accuracy: 1)
            change.tap()
            received("edit")
            XCTAssertTrue(app.textFields["From"].exists)
            app.buttons["Abbrechen"].tap()
            received("edit|cancel")
            XCTAssertTrue(app.staticTexts["North Terminal · Ground floor"].exists)
            app.terminate()
        }
        launch("route-location-edit-disabled")
        XCTAssertFalse(app.buttons["Ändern From"].isEnabled)
        received("none")
    }

    private func assertEndpointAccessibilityHeight(_ button: XCUIElement) {
        // AX rounds a centered frame's edges to physical pixels (e.g. 43 2/3pt
        // for a 44pt allocated button on the pinned 3x simulator). The separate
        // KozmosButtonContentTests layout probe requires >=44pt with NO tolerance.
        let screenshot = app.screenshot().image
        let pixelsPerPoint = screenshot.size.width * screenshot.scale / app.frame.width
        XCTAssertGreaterThanOrEqual(button.frame.height + 1 / pixelsPerPoint, 44)
    }

    /// At least 44 × 44pt, within one physical pixel, as `assertEndpointAccessibilityHeight`
    /// allows for AX's rounding of a frame's edges: the card's pencil sits on third-point
    /// positions and reads 43.99999 tall. Unfixed, it read 13.7 wide.
    private func assertTouchTarget(_ element: XCUIElement, file: StaticString = #filePath, line: UInt = #line) {
        let screenshot = app.screenshot().image
        let pixel = app.frame.width / (screenshot.size.width * screenshot.scale)
        XCTAssertGreaterThanOrEqual(element.frame.width + pixel, 44, "width", file: file, line: line)
        XCTAssertGreaterThanOrEqual(element.frame.height + pixel, 44, "height", file: file, line: line)
    }

    func testHostFilteredRouteLocationSelectsSynonymButLoadingAndLocalDoNot() {
        for scenario in ["route-synonym-local", "route-synonym-loading", "route-synonym-host"] {
            launch(scenario)
            app.buttons["Open options"].tap()
            let result = app.buttons["Elevator, Ground floor"]
            if scenario == "route-synonym-host" {
                XCTAssertTrue(result.exists)
                result.tap()
                received("select e1")
                XCTAssertFalse(app.textFields["From"].exists)
            } else {
                XCTAssertFalse(result.exists)
                XCTAssertTrue(app.textFields["From"].isEnabled)
            }
            app.terminate()
        }
    }

    /// GAP-130: the product's own actions come last in the details card's
    /// strip, after the place's and the supplementary ones, each a button
    /// named by its words alone and 44 tall; a press reaches onHostAction with
    /// its id and the POI's, never the card's own handlers; one disabled by
    /// its state is a dimmed button that runs nothing; its message is drawn.
    func testTheDetailsCardRunsTheProductsOwnActions() {
        launch("poi-host-actions")
        let handOff = app.buttons["Open in app"]
        XCTAssertTrue(handOff.waitForExistence(timeout: 3))
        assertTouchTarget(handOff)
        XCTAssertGreaterThan(handOff.frame.minX, app.buttons["Call"].frame.maxX)
        XCTAssertGreaterThan(app.buttons["Call"].frame.minX, app.buttons["Share"].frame.maxX)
        let feedback = app.buttons["Report a problem"]
        XCTAssertTrue(feedback.exists)
        XCTAssertFalse(feedback.isEnabled)
        XCTAssertTrue(app.staticTexts["Opening Pointr Express"].exists)
        handOff.tap()
        received("host open-in-app trattoria")
        // The strip scrolls sideways: bring the disabled one into view, so the
        // press below reaches it rather than being skipped.
        for _ in 0..<4 {
            if feedback.isHittable { break }
            handOff.swipeLeft()
        }
        XCTAssertTrue(feedback.isHittable, "Report a problem is not hittable")
        feedback.tap()
        received("host open-in-app trattoria")
    }

    func testResultGroupExpansionPreservesSelectionAndSeparateActions() {
        launch("result-group")
        XCTAssertFalse(app.buttons["1, Gate 12, Level 1"].exists)
        app.buttons["Show 1 more"].tap()
        let row = app.buttons["1, Gate 12, Level 1"]
        XCTAssertTrue(row.waitForExistence(timeout: 3))
        row.tap()
        app.buttons["Go"].tap()
        received("expanded true|select gate/12|navigate gate/12")
        app.buttons["Hide"].tap()
        // Its members leave when the group has closed (decision 293).
        XCTAssertTrue(row.waitForNonExistence(timeout: 3))
        app.buttons["Show 1 more"].tap()
        XCTAssertTrue(row.waitForExistence(timeout: 3))
        XCTAssertTrue(row.isSelected)
        XCTAssertTrue(app.buttons["Details"].exists)
        received("expanded true|select gate/12|navigate gate/12|expanded false|expanded true")
    }

    /// Decision 293: an open group is as tall as its list shows, with Hide in
    /// view, and of its 250 members only what comes into view is built.
    func testAnOpenResultGroupKeepsHideInViewAndBuildsItsMembersAsTheyCome() {
        launch("result-groups-list")
        let members = app.buttons.matching(NSPredicate(format: "identifier BEGINSWITH 'poi-result-1-'"))
        XCTAssertEqual(members.count, 1)
        app.buttons["Show 249 more"].tap()
        let hide = app.buttons["Hide"]
        XCTAssertTrue(hide.waitForExistence(timeout: 3))
        XCTAssertTrue(hide.isHittable)
        XCTAssertGreaterThan(members.count, 5)
        XCTAssertLessThan(members.count, 40, "of 250 members, \(members.count) were built")
        let list = app.scrollViews.firstMatch.frame, first = app.buttons["poi-result-1-0"].frame, foot = hide.frame
        XCTAssertEqual(first.minY, list.minY, accuracy: 2, "its top is not at the list's")
        XCTAssertEqual(foot.maxY, list.maxY, accuracy: 2, "Hide is not at the list's foot")
        drag(from: 0.7, to: 0.3, in: list)
        XCTAssertEqual(hide.frame, foot, "Hide moved with the members")
        XCTAssertLessThan(app.buttons["poi-result-1-4"].frame.minY, first.minY + 200)
        XCTAssertLessThan(members.count, 40)
        hide.tap()
        XCTAssertTrue(app.buttons["Show 249 more"].waitForExistence(timeout: 3))
        // The members leave when the group has closed.
        XCTAssertTrue(app.buttons["poi-result-1-1"].waitForNonExistence(timeout: 3))
        XCTAssertTrue(app.buttons["poi-result-1-0"].isHittable)
        XCTAssertEqual(members.count, 1)
        received("none")
    }

    /// Decision 293 in the shell's sheet: below the largest detent every drag
    /// on an open group is the sheet's; at the largest, one down scrolls the
    /// group back before it pulls the sheet.
    func testADragOnAnOpenResultGroupScrollsItBackBeforeItPullsTheSheet() {
        launch("result-groups-sheet")
        app.buttons["Show 249 more"].tap()
        let hide = app.buttons["Hide"], first = app.buttons["poi-result-1-0"]
        XCTAssertTrue(hide.waitForExistence(timeout: 3))
        atRest(hide, first)
        XCTAssertTrue(hide.isHittable, "Hide is under the medium sheet's edge")
        var area: CGRect { CGRect(x: first.frame.minX, y: hide.frame.minY - 200, width: first.frame.width, height: 200) }
        let top = first.frame.minY
        drag(from: 0.8, to: -0.6, in: area)
        received("large")
        atRest(hide, first)
        XCTAssertLessThan(first.frame.minY, top - 100, "the sheet did not grow")
        XCTAssertTrue(first.isHittable, "the drag that grew the sheet scrolled the group too")
        XCTAssertTrue(hide.isHittable)
        let grown = first.frame.minY, foot = hide.frame
        // At the largest detent the group takes the drag up, and the one down.
        drag(from: 0.9, to: -0.8, in: area)
        atRest(hide, first)
        XCTAssertFalse(first.exists && first.isHittable, "the group did not scroll")
        XCTAssertEqual(hide.frame, foot)
        drag(from: 0.1, to: 0.7, in: area)
        atRest(hide, first)
        received("large")
        XCTAssertFalse(first.exists && first.isHittable, "a short drag scrolled all of it back")
        // The handle takes it to medium with the group scrolled: a drag up is
        // the sheet's again, and the group stays where it was.
        app.descendants(matching: .any).matching(NSPredicate(format: "label == 'Panel height'")).firstMatch.tap()
        received("large|medium")
        atRest(hide, first)
        XCTAssertTrue(hide.isHittable)
        drag(from: 0.8, to: -0.6, in: area)
        received("large|medium|large")
        atRest(hide, first)
        XCTAssertFalse(first.exists && first.isHittable, "below the largest detent a drag scrolled the group")
        for _ in 0..<4 where !(first.exists && first.isHittable && abs(first.frame.minY - grown) < 2) {
            drag(from: -0.6, to: 0.9, in: area)
            atRest(hide, first)
        }
        XCTAssertEqual(first.frame.minY, grown, accuracy: 2, "the group did not scroll back to its first member")
        received("large|medium|large")
        // Then the list, which opening the group had scrolled, and only then
        // the sheet.
        drag(from: -0.6, to: 0.9, in: area)
        atRest(hide, first)
        received("large|medium|large")
        XCTAssertTrue(app.buttons["poi-result-0-0"].isHittable, "the list did not scroll back")
        XCTAssertGreaterThan(first.frame.minY, grown + 100)
        drag(from: -0.9, to: 0.9, in: CGRect(x: area.minX, y: first.frame.minY + 200, width: area.width, height: 200))
        received("large|medium|large|medium")
    }

    /// A fling that begins just under the shell's sheet's top is over it before
    /// it is known for a drag, and is the sheet's all the same.
    func testAFlingFromTheTopOfTheShellsSheetIsNotLost() {
        launch("result-groups-sheet")
        let grip = app.descendants(matching: .any).matching(NSPredicate(format: "label == 'Panel height'")).firstMatch
        XCTAssertTrue(grip.waitForExistence(timeout: 3))
        // Beside the grip, which has a drag of its own.
        let screen = app.coordinate(withNormalizedOffset: .zero), start = CGVector(dx: grip.frame.midX - 90, dy: grip.frame.maxY + 6)
        screen.withOffset(start).press(forDuration: 0.05, thenDragTo: screen.withOffset(CGVector(dx: start.dx, dy: start.dy - 260)),
                                       withVelocity: 3000, thenHoldForDuration: 0)
        received("large")
    }

    /// The same with a group at the list's top, so the list itself has not
    /// scrolled and only the group says there is anything to scroll back.
    func testADragOnAGroupAtTheListsTopScrollsItBackBeforeItPullsTheSheet() {
        launch("result-groups-sheet")
        app.buttons["Show 11 more"].firstMatch.tap()
        let hide = app.buttons["Hide"], first = app.buttons["poi-result-0-0"], last = app.buttons["poi-result-0-11"]
        XCTAssertTrue(hide.waitForExistence(timeout: 3))
        app.descendants(matching: .any).matching(NSPredicate(format: "label == 'Panel height'")).firstMatch.tap()
        received("large")
        atRest(hide, first)
        let top = first.frame.minY, foot = hide.frame
        let area = CGRect(x: first.frame.minX, y: foot.minY - 200, width: first.frame.width, height: 200)
        for _ in 0..<4 where !(last.exists && last.isHittable) {
            drag(from: 0.9, to: -0.8, in: area)
            atRest(hide, first)
        }
        XCTAssertTrue(last.isHittable, "the group did not scroll")
        XCTAssertFalse(first.exists && first.isHittable)
        XCTAssertEqual(hide.frame.minY, foot.minY, accuracy: 1, "the list scrolled")
        drag(from: 0.1, to: 0.7, in: area)
        atRest(hide, first)
        received("large")
        for _ in 0..<4 where !(first.exists && first.isHittable && abs(first.frame.minY - top) < 2) {
            drag(from: -0.6, to: 0.9, in: area)
            atRest(hide, first)
        }
        XCTAssertEqual(first.frame.minY, top, accuracy: 2, "the group did not scroll back to its first member")
        received("large")
        drag(from: -0.6, to: 0.9, in: area)
        received("large|medium")
    }

    /// At the members' end a new drag goes on to the list, as UIKit's nested
    /// scroll views have it (decision 263): the next group is reached without
    /// Hide.
    func testADragPastTheMembersEndMovesTheList() {
        launch("result-groups-list")
        app.buttons["Show 11 more"].firstMatch.tap()
        let hide = app.buttons["Hide"], last = app.buttons["poi-result-0-11"], next = app.buttons["poi-result-1-0"]
        XCTAssertTrue(hide.waitForExistence(timeout: 3))
        let foot = hide.frame, list = app.scrollViews.firstMatch.frame
        XCTAssertFalse(next.exists && next.isHittable)
        for _ in 0..<5 where !(last.exists && last.isHittable && last.frame.maxY <= foot.minY + 2) { drag(from: 0.8, to: 0.2, in: list) }
        XCTAssertEqual(last.frame.maxY, foot.minY, accuracy: 3, "the last member is not above Hide")
        XCTAssertEqual(hide.frame, foot, "the list moved before the members' end")
        drag(from: 0.8, to: 0.2, in: list)
        XCTAssertLessThan(hide.frame.maxY, foot.maxY - 100, "the list did not take the drag")
        XCTAssertTrue(next.isHittable)
    }

    /// A drag that stops before the finger lifts, so nothing is flung, up and
    /// down `area` by shares of its height.
    /// Waits until these have stood still for three tenths of a second, or are
    /// gone: XCUI does not wait for a sheet's spring or a scroll's glide, and a
    /// place read on the way is where the next drag then begins.
    private func atRest(_ parts: XCUIElement..., file: StaticString = #filePath, line: UInt = #line) {
        func places() -> [CGFloat?] { parts.map { $0.exists ? $0.frame.minY.rounded() : nil } }
        var last = places(), since = Date()
        let end = Date().addingTimeInterval(8)
        while Date().timeIntervalSince(since) < 0.3 {
            guard Date() < end else { return XCTFail("it never came to rest", file: file, line: line) }
            let now = places()
            if now != last { last = now; since = Date() }
        }
    }

    private func drag(from start: CGFloat, to end: CGFloat, in area: CGRect) {
        let screen = app.coordinate(withNormalizedOffset: .zero)
        func at(_ share: CGFloat) -> XCUICoordinate {
            screen.withOffset(CGVector(dx: area.midX, dy: area.minY + area.height * share))
        }
        at(start).press(forDuration: 0.05, thenDragTo: at(end), withVelocity: 600, thenHoldForDuration: 0.3)
    }

    /// What a press draws, read off the screen while the finger is down: a
    /// filled part draws its own emotion's pressed token (decision 59), not
    /// SwiftUI's highlight over the idle fill, which lightened a danger
    /// button's #B01736 to #EFD1D7. The light theme's values: since decision
    /// 60 each emotion presses two steps along its own ramp, away from the
    /// page (danger 900, informative 900, the neutral's background 400).
    /// The parts are drawn with "received-events", which `launch` waited for,
    /// so each is looked up once rather than polled.
    func testAPressDrawsEachFillsOwnPressedToken() {
        launch("press-feedback")
        let pressed = [
            "themed": "#0D44C2", "danger": "#670E20", "success": "#0F4C2D", "neutral": "#9095A2",
            "informative": "#154761", "alert": "#472F02", "icon": "#0D44C2", "icon-danger": "#670E20",
            "fab": "#0D44C2", "map-filled-on": "#0D44C2",
        ]
        for id in pressed.keys.sorted() {
            let part = app.buttons["part-\(id)"]
            XCTAssertTrue(part.exists, id)
            part.press(forDuration: 1)
        }
        for (id, want) in pressed.sorted(by: { $0.key < $1.key }) {
            let sample = Self.sample(app, id)
            XCTAssertTrue(Self.near(sample.press, want), "\(id): a press drew \(sample.press), not \(want) (at rest \(sample.rest))")
        }
    }

    /// A filled map control that is off is drawn on the page's surface, and
    /// a press dims it as the plain style does, the style every map control
    /// had until the filled one drew its own press: the same colour on its
    /// mark as the tinted control's, under the same press.
    func testAFilledMapControlThatIsOffDimsUnderAPressAsAPlainOneDoes() {
        launch("press-feedback")
        for id in ["map-tinted-off", "map-filled-off"] {
            let part = app.buttons["part-\(id)"]
            XCTAssertTrue(part.exists, id)
            part.press(forDuration: 1)
        }
        let plain = Self.sample(app, "map-tinted-off")
        let filled = Self.sample(app, "map-filled-off")
        XCTAssertFalse(Self.near(plain.press, plain.rest), "the plain control did not dim: \(plain)")
        XCTAssertTrue(Self.near(filled.rest, plain.rest), "the two marks differ at rest: \(filled.rest), \(plain.rest)")
        XCTAssertTrue(Self.near(filled.press, plain.press), "pressed, the filled control's mark is \(filled.press), the plain one's \(plain.press)")
    }

    /// The fixture's report for one part: its colour at rest, and the one
    /// furthest from it seen so far.
    private static func sample(_ app: XCUIApplication, _ id: String) -> (rest: String, press: String) {
        let label = app.staticTexts["sample-\(id)"].label
        func value(_ key: String) -> String {
            label.components(separatedBy: " ").first { $0.hasPrefix(key + "=") }.map { String($0.dropFirst(key.count + 1)) } ?? "missing"
        }
        return (value("rest"), value("press"))
    }

    /// Two #RRGGBB colours within 3 levels a channel.
    private static func near(_ a: String, _ b: String) -> Bool {
        func channels(_ hex: String) -> [Int]? {
            guard hex.count == 7, let value = Int(hex.dropFirst(), radix: 16) else { return nil }
            return [(value >> 16) & 0xFF, (value >> 8) & 0xFF, value & 0xFF]
        }
        guard let x = channels(a), let y = channels(b) else { return false }
        return zip(x, y).allSatisfy { abs($0 - $1) <= 3 }
    }

    /// The assistant's input bar as VoiceOver finds it (GAP-141): the field
    /// by its name, Send, and the microphone, a button named for what a press
    /// does; unavailable, still found, not enabled, and a press does nothing.
    /// A unit process's walk gives a hosted text field no element, so the
    /// field's name is checked here.
    func testAssistantInputBarIsNamedForVoiceOver() {
        launch("ai-input-bar")
        let field = app.textFields["Ask the assistant"]
        XCTAssertTrue(field.waitForExistence(timeout: 3), "no text field is named by the bar's inputLabel")
        XCTAssertTrue(field.isHittable)
        // By its label alone: with submitLabel(.send) the keyboard's return
        // key is a button too, identified "Send" and labelled "send".
        let send = app.buttons.matching(NSPredicate(format: "label == %@", "Send")).element
        XCTAssertTrue(send.exists)
        XCTAssertFalse(send.isEnabled, "Send takes empty words")
        let microphone = app.buttons["Start voice conversation"]
        XCTAssertTrue(microphone.exists, "the idle microphone is not a button named for what a press does")
        XCTAssertTrue(microphone.isEnabled)
        field.tap()
        field.typeText("  Where is the lift? ")
        XCTAssertTrue(within(3) { send.isEnabled })
        send.tap()
        received("submit Where is the lift?")
        microphone.tap()
        received("submit Where is the lift?|voice start")
        app.terminate()

        launch("ai-input-bar-unavailable")
        XCTAssertTrue(app.textFields["Ask the assistant"].waitForExistence(timeout: 3))
        XCTAssertTrue(app.buttons.matching(NSPredicate(format: "label == %@", "Send")).element.exists)
        let unavailable = app.buttons["Voice conversation unavailable"]
        XCTAssertTrue(unavailable.exists, "VoiceOver no longer finds the unavailable microphone")
        XCTAssertFalse(unavailable.isEnabled)
        XCTAssertFalse(app.buttons["Start voice conversation"].exists)
        unavailable.tap()
        received("none")
    }

    /// The assistant's thread as VoiceOver finds it (GAP-141): a container
    /// named by its label, holding each turn by its spoken name. A unit
    /// process's walk stops at a SwiftUI scroll view, so this is checked here.
    func testAssistantThreadIsNamedAndItsTurnsAreFound() {
        launch("ai-thread")
        let thread = app.descendants(matching: .any).matching(identifier: "Assistant conversation").firstMatch
        XCTAssertTrue(thread.waitForExistence(timeout: 3), "no element is named by the thread's label")
        for name in ["You said, Where is the lift?", "Assistant said, Beside gate 12."] {
            XCTAssertTrue(app.descendants(matching: .any)[name].exists, "the turn \"\(name)\" is not found")
            XCTAssertTrue(thread.descendants(matching: .any)[name].exists, "the turn \"\(name)\" is not inside the thread")
        }
    }

    /// Decision 261's jump as a real app draws it (review round 2, fix 1). A
    /// unit test's window has no scene, so SwiftUI animates nothing there and
    /// KozmosAIMessageListTests jumps at once; here the scroll is animated. As
    /// a reply streams under the visitor's question, which decision 262 holds
    /// at the top, the reader scrolls up a little and presses the control
    /// mid-stream: it goes, the reply's last words are in view at the
    /// thread's end, and the thread stays there as the reply grows on. The
    /// fixture turns motion on whatever the runner's Reduce Motion, and its
    /// trace says how the scroll got there, which is checked too: drawn more
    /// than 16 from the end for several frames, so animated, and for several
    /// more after the reply grew on the way, so the jump was aimed again. An
    /// instant jump fails here rather than passing as an animated one, and so
    /// does a jump that growth on its way sends back to the question or cuts
    /// to the end at once.
    func testTheAnimatedJumpLandsAtTheEndAsAReplyStreamsUnderTheQuestion() {
        launch("ai-thread-streaming")
        let thread = app.descendants(matching: .any).matching(identifier: "Assistant conversation").firstMatch
        XCTAssertTrue(thread.waitForExistence(timeout: 3), "no element is named by the thread's label")
        let jump = app.buttons["Jump to latest"]
        XCTAssertTrue(jump.waitForExistence(timeout: 10), "the reply never ran below the question held at the top")
        // The reader scrolls up a little, by a slow drag that leaves no fling.
        let grip = thread.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.2))
        grip.press(forDuration: 0.05, thenDragTo: grip.withOffset(CGVector(dx: 0, dy: 300)),
                   withVelocity: .slow, thenHoldForDuration: 0.1)
        let trace = app.staticTexts["jump-trace"]
        XCTAssertEqual(trace.label, "read", "the fixture saw the reader's scroll")
        XCTAssertTrue(jump.isHittable, "the control shows over the thread")
        jump.tap()
        let gone = XCTNSPredicateExpectation(predicate: NSPredicate(format: "exists == false"), object: jump)
        XCTAssertEqual(XCTWaiter.wait(for: [gone], timeout: 5), .completed, "the control went: \(trace.label)")
        let state = app.staticTexts["stream-state"].label
        XCTAssertTrue(state.hasPrefix("streaming"), "pressed mid-stream: \(state)")
        // Which path ran, in the run's log and its result bundle.
        XCTContext.runActivity(named: "The jump's trace: \(trace.label)") { _ in }
        let way = jumpTrace(trace.label)
        XCTAssertGreaterThanOrEqual(way["shown"] ?? 0, 4,
                                    "an animated scroll, drawn short of the end over several frames: \(trace.label)")
        // Aimed again: the reply grew on its way, and the scroll went on,
        // animated, to the new end, neither sent back to the question nor
        // cut to the end at once.
        XCTAssertGreaterThanOrEqual(way["aimed"] ?? 0, 4,
                                    "drawn short of the end over several frames after the reply grew on its way: \(trace.label)")
        let reply = app.descendants(matching: .any).matching(identifier: "streaming-reply").firstMatch
        var words = reply.label
        for _ in 0..<3 {
            let end = lastWordsInView(reply, thread)
            XCTAssertTrue(end.inView, "the reply's last words in view at the thread's end: \(end.below) below them; \(trace.label)")
            Thread.sleep(forTimeInterval: 0.6)
            XCTAssertNotEqual(reply.label, words, "the reply grew on")
            words = reply.label
        }
        XCTAssertFalse(jump.exists, "the control stayed away")
        XCTAssertTrue(app.staticTexts["stream-state"].label.hasPrefix("streaming"), "still streaming")
        // Since it arrived, the thread follows a step's new line in the frame
        // that draws it (measured on iOS 26.5: 0 of 1,571 frames late); a read
        // by XCUI can lay the line out just before. A thread that stopped
        // following would stay away.
        XCTContext.runActivity(named: "The trace since: \(trace.label)") { _ in }
        XCTAssertLessThanOrEqual(jumpTrace(trace.label)["run"] ?? .max, 1, "kept to the end since: \(trace.label)")
    }

    /// GAP-677. Lines that come at any moment of the animated jump, and just
    /// after it, are in view: SwiftUI's layout, soon after a scroll it animated,
    /// put the scroll view back where its end had been, and a reply's last line
    /// stayed below the fold.
    func testTheLinesThatComeAsTheJumpLandsAreInView() {
        launch("ai-thread-jump-tail")
        let report = app.staticTexts["jump-report"]
        XCTAssertTrue(report.waitForExistence(timeout: 5))
        app.buttons["jumps"].tap()
        let short = XCTNSPredicateExpectation(predicate: NSPredicate(format: "label BEGINSWITH 'short'"), object: report)
        XCTAssertEqual(XCTWaiter.wait(for: [short], timeout: 180), .completed, report.label)
        XCTAssertEqual(report.label, "short 0 of 30 []")
    }

    /// GAP-522 and GAP-393 in a real app. A scroll in one step, at any moment as
    /// a reply grows, leaves the reader where they went, 120 times in 120; and
    /// older turns come above them with what they read never drawn elsewhere.
    func testAReadersPlaceIsKeptAsTheThreadChanges() {
        launch("ai-thread-place")
        let report = app.staticTexts["place-report"]
        XCTAssertTrue(report.waitForExistence(timeout: 5))
        app.buttons["steps"].tap()
        let undone = XCTNSPredicateExpectation(predicate: NSPredicate(format: "label BEGINSWITH 'undone'"), object: report)
        XCTAssertEqual(XCTWaiter.wait(for: [undone], timeout: 120), .completed, report.label)
        XCTAssertEqual(report.label, "undone 0 of 120 []")
        app.buttons["older"].tap()
        let came = XCTNSPredicateExpectation(predicate: NSPredicate(format: "label BEGINSWITH 'came'"), object: report)
        XCTAssertEqual(XCTWaiter.wait(for: [came], timeout: 60), .completed, report.label)
        XCTAssertEqual(report.label, "came 20 of 20, drawn away 0")
    }

    /// Older turns that come under the reader's finger, as a product loads them
    /// near the top, leave the finger what it holds: a turn drawn down 120 is 120
    /// lower, whatever came above it on the way.
    func testOlderTurnsComeUnderAFingerThatScrolls() {
        launch("ai-thread-place")
        let thread = app.descendants(matching: .any).matching(identifier: "Assistant conversation").firstMatch
        XCTAssertTrue(thread.waitForExistence(timeout: 5))
        let first = app.descendants(matching: .any).matching(identifier: "turn-100").firstMatch
        let grip = thread.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.2))
        func drag(_ by: CGFloat) {
            grip.press(forDuration: 0.05, thenDragTo: grip.withOffset(CGVector(dx: 0, dy: by)),
                       withVelocity: .slow, thenHoldForDuration: 0.3)
        }
        // To the top of the thread it opened with, nothing loading.
        for _ in 0..<6 where first.frame.minY < thread.frame.minY { drag(300) }
        XCTAssertGreaterThan(first.frame.minY, thread.frame.minY, "the reader is at the top")
        app.buttons["load"].tap()
        let older = app.staticTexts["place-older"]
        let came = XCTNSPredicateExpectation(predicate: NSPredicate(format: "label BEGINSWITH '10 older'"), object: older)
        XCTAssertEqual(XCTWaiter.wait(for: [came], timeout: 5), .completed, older.label)
        let before = first.frame.minY
        drag(120)
        XCTAssertEqual(first.frame.minY - before, 120, accuracy: 16, "the finger's 120, \(older.label)")
        for _ in 0..<3 where older.label.hasPrefix("10 older") { drag(300) }
        XCTAssertFalse(older.label.hasPrefix("10 older"), "older turns came as the reader's finger went on: \(older.label)")
    }

    /// Whether a thread's last turn, `reply`, has its last words in view at the
    /// end: its bottom inside the thread's, by no more than the 16 the thread
    /// leaves under its last turn at the very end, its bottom padding, and the
    /// 16 that still counts as the end. Read for up to two seconds: the two
    /// frames are read one after the other, a streaming reply grows between,
    /// and a read can lay its new line out before the thread's frame does. Three
    /// reads were not enough on CI once, each a line (20) less the 16 early.
    /// That the thread kept to the end all along is the trace's to say.
    private func lastWordsInView(_ reply: XCUIElement, _ thread: XCUIElement) -> (inView: Bool, below: CGFloat) {
        var below = CGFloat.nan
        let end = Date().addingTimeInterval(2)
        repeat {
            below = thread.frame.maxY - reply.frame.maxY
            if (0...32).contains(below) { return (true, below) }
        } while Date() < end
        return (false, below)
    }

    /// "ai-thread-streaming"'s trace, `name=count` by name.
    private func jumpTrace(_ label: String) -> [String: Int] {
        Dictionary(label.split(separator: " ").compactMap { pair -> (String, Int)? in
            let parts = pair.split(separator: "=")
            guard parts.count == 2, let count = Int(parts[1]) else { return nil }
            return (String(parts[0]), count)
        }, uniquingKeysWith: { $1 })
    }

    private func launch(_ scenario: String, arguments: [String] = []) {
        app = XCUIApplication()
        app.launchArguments = [scenario] + arguments
        app.launch()
        XCTAssertTrue(app.staticTexts["received-events"].waitForExistence(timeout: 5))
    }

    func testResultCornerTagIsInsideTheSelectionHitArea() {
        launch("result-group")
        let group = app.descendants(matching: .any).matching(identifier: "result-group-container").firstMatch
        XCTAssertTrue(group.waitForExistence(timeout: 3))
        group.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: 20, dy: 10)).tap()
        received("select cafe")
    }

    /// TourStep on a phone, tapped for real (decision 70): the lit control
    /// takes its tap and the step hears it as outside, as React's does; a tap
    /// on the dim is outside alone; Close closes. For a Kozmos button, a plain
    /// SwiftUI one, and right to left. The Mac's window tests click with
    /// synthetic events and drew different answers on macOS 26 and 27; this is
    /// the platform the part ships on.
    func testATourStepsLitControlTakesARealTapAndTheDimAndCloseReport() {
        for scenario in ["tour-step", "tour-step-plain", "tour-step-rtl"] {
            launch(scenario)
            let close = app.buttons["Close"]
            XCTAssertTrue(close.waitForExistence(timeout: 3), "\(scenario): the card is open")
            let target = app.buttons["Layers"]
            XCTAssertTrue(target.exists, "\(scenario): the lit control")
            target.tap()
            receivedInAnyOrder(["outside", "target"], scenario)
            // The region's foot, below the card: the dim.
            let events = app.staticTexts["received-events"].frame
            app.coordinate(withNormalizedOffset: .zero)
                .withOffset(CGVector(dx: events.midX, dy: events.minY - 40)).tap()
            receivedInAnyOrder(["outside", "target", "outside"], scenario)
            close.tap()
            receivedInAnyOrder(["outside", "target", "outside", "close"], scenario)
            app.terminate()
        }
    }

    /// The callbacks so far, in any order: a press on a lit control reaches
    /// both its own action and the step's, and which runs first is SwiftUI's.
    /// The dim takes a tap up to the hole's drawn edge: in the slivers between
    /// its rounded corners and its box too, as React's clipped scrim does
    /// (GAP-383), left to right and right to left. One just inside a corner
    /// reaches what the hole lights.
    func testTheDimTakesATapInTheHolesCorners() {
        for scenario in ["backdrop-corners", "backdrop-corners-rtl"] {
            launch(scenario)
            let region = app.buttons["backdrop-region"]
            XCTAssertTrue(region.waitForExistence(timeout: 3))
            var heard: [String] = []
            for (x, y, name) in [(60.0, 80.0, "top left"), (176, 80, "top right"), (60, 196, "bottom left"), (176, 196, "bottom right")] {
                let into = CGVector(dx: x < 100 ? 1 : -1, dy: y < 100 ? 1 : -1)
                for (deep, by) in [(3.0, "dim"), (10, "under")] {
                    region.coordinate(withNormalizedOffset: .zero)
                        .withOffset(CGVector(dx: x + deep * into.dx, dy: y + deep * into.dy)).tap()
                    heard.append(by)
                    let now = callbacks { $0.count < heard.count }
                    XCTAssertEqual(now.last, by, "\(scenario), \(name), \(deep) in: \(now)")
                    heard = now
                }
            }
            app.terminate()
        }
    }

    private func receivedInAnyOrder(_ value: [String], _ scenario: String,
                                    file: StaticString = #filePath, line: UInt = #line) {
        let actual = callbacks { $0.count < value.count }
        XCTAssertEqual(actual.sorted(), value.sorted(), "\(scenario): callbacks \(actual)", file: file, line: line)
    }

    private func received(_ value: String, file: StaticString = #filePath, line: UInt = #line) {
        // The fixtures only ever add to this list, so a report that is the
        // start of what is expected is one the app has not finished, and is
        // read again. Any other is compared as it is, at once: a wrong
        // callback, order or duplicate can never become right by waiting.
        let expected = value == "none" ? [] : value.components(separatedBy: "|")
        let actual = callbacks { $0.count < expected.count && expected.starts(with: $0) }
            .joined(separator: "|")
        XCTAssertEqual(actual.isEmpty ? "none" : actual, value, "callbacks", file: file, line: line)
    }

    /// The callbacks the app has reported, read until they are no longer
    /// `unfinished`, for three seconds at most. XCUI waits until the app is
    /// idle, and on a slow machine it can count it as idle before the touch it
    /// has just made is handled: a double tap was read as "none" over a second
    /// later (run 52546976232).
    private func callbacks(while unfinished: ([String]) -> Bool) -> [String] {
        var reported: [String] = []
        _ = within(3) {
            let label = app.staticTexts["received-events"].label
            reported = label == "none" ? [] : label.components(separatedBy: "|")
            return !unfinished(reported)
        }
        return reported
    }

    /// Waits for what a touch changes, for the reason `callbacks` does. It
    /// fails nothing: the assertion after it reads what the app came to.
    private func afterTouch(_ changed: () -> Bool) { _ = within(3, changed) }

    /// What "Inspect field accessibility" has the app report, line by line,
    /// once it has: before, a test that expects a word to be missing would
    /// find it missing from "not inspected".
    private func inspectedField(file: StaticString = #filePath, line: UInt = #line) -> [String] {
        app.buttons["Inspect field accessibility"].tap()
        let report = app.staticTexts["field-accessibility-report"]
        XCTAssertTrue(within(3) { report.label != "not inspected" }, "the app reported nothing", file: file, line: line)
        return report.label.components(separatedBy: "|")
    }

    /// An external menu item in the system's own menu (decision 152): UIKit
    /// draws the menu from what SwiftUI gave it, so the hint and the new-tab
    /// image must survive that, not only Kozmos's rows. XCUI reads no hints:
    /// the app reports what VoiceOver is given for the open menu's items.
    func testAnExternalMenuItemKeepsItsHintAndIconInTheSystemMenu() {
        for scenario in ["menu-external", "context-menu-external"] {
            launch(scenario)
            if scenario == "menu-external" {
                app.buttons["Help"].tap()
            } else {
                app.staticTexts["Gate A12"].press(forDuration: 1.2)
            }
            let item = app.buttons["Help centre"]
            XCTAssertTrue(item.waitForExistence(timeout: 5), "\(scenario): the menu opened")
            let report = app.staticTexts["control-accessibility-report"]
            let expected = "Help centre=Opens in your browser=image|Keyboard shortcuts=no hint=no image"
            let settled = NSPredicate(format: "label == %@", expected)
            _ = XCTWaiter().wait(for: [expectation(for: settled, evaluatedWith: report)], timeout: 3)
            XCTAssertEqual(report.label, expected, scenario)
            item.tap()
            received("Help centre")
            app.terminate()
        }
    }

    /// Which row of a menu is on, or chosen, is told to VoiceOver as well as
    /// drawn, in the system's own menu: UIKit reads what SwiftUI gave it.
    func testAMenusChosenRowIsToldToVoiceOver() {
        for scenario in ["menu-checked", "menu-chosen"] {
            launch(scenario)
            app.buttons["Show"].tap()
            let item = app.buttons["Lifts"]
            XCTAssertTrue(item.waitForExistence(timeout: 5), "\(scenario): the menu opened")
            let report = app.staticTexts["control-accessibility-report"]
            let expected = "Lifts=selected=image|Stairs=not selected=no image"
            let settled = NSPredicate(format: "label == %@", expected)
            _ = XCTWaiter().wait(for: [expectation(for: settled, evaluatedWith: report)], timeout: 3)
            XCTAssertEqual(report.label, expected, scenario)
            app.buttons["Stairs"].tap()
            received("Stairs")
            app.terminate()
        }
    }

    func testMapControlRegionsHaveNamesAndKeepChildActions() {
        launch("map-control-regions")
        for name in ["Map controls", "Map corner controls"] {
            XCTAssertTrue(app.otherElements[name].exists, name)
        }
        app.buttons["Locate"].tap()
        app.buttons["Language"].tap()
        app.buttons["Zoom"].tap()
        received("locate|language|zoom")
        func inspect(_ expected: String) {
            app.buttons["Inspect control accessibility"].tap()
            afterTouch { app.staticTexts["control-accessibility-report"].label == expected }
            XCTAssertEqual(app.staticTexts["control-accessibility-report"].label, expected)
        }
        let visible = "Language|Locate|Map controls|Map corner controls|Zoom"
        inspect(visible)
        app.buttons["Toggle map size"].tap()
        inspect("no controls")
        for name in ["Locate", "Language", "Zoom"] { XCTAssertFalse(app.buttons[name].isHittable, name) }
        app.buttons["Toggle map size"].tap()
        inspect(visible)
        app.buttons["Zoom"].tap()
        received("locate|language|zoom|zoom")
    }

    /// Decision 296: a status is drawn over the map's credits and takes the
    /// press where it covers them; beside it the credits keep theirs, and the
    /// rest of their row, which spans the map, is the map's.
    func testAPressOnAStatusOverTheCreditsIsTheStatuss() {
        launch("map-logo-presses")
        let credit = app.links["© OpenStreetMap contributors"], status = app.staticTexts["Ready"]
        XCTAssertTrue(credit.waitForExistence(timeout: 5))
        XCTAssertTrue(status.exists)
        // The pill is 48 tall and 12 wider than its words at each side.
        let line = credit.frame, pill = status.frame.insetBy(dx: -12, dy: (status.frame.height - 48) / 2)
        XCTAssertTrue(pill.contains(CGPoint(x: line.midX, y: line.midY)), "the status \(pill) is not over the credits \(line)")
        // Anywhere on it: on its words, and on its surface to within a point
        // of the edge, where what is under it is a link.
        for y in [pill.midY, line.midY, pill.maxY - 1] { press(line.midX, y) }
        received("none")
        press(line.minX + 6, line.midY)
        received("credit osm")
        press(8 + app.frame.minX + 20, line.midY)
        received("credit osm|map")
        press(app.frame.maxX - 28, pill.midY)
        received("credit osm|map|map")
    }

    /// Where a wide corner covers the credits the corner takes the press. It
    /// leaves the status no middle slot, so the status is not drawn, and what
    /// would have been under it is the credits' and the map's.
    func testAPressWhereACornerCoversTheCreditsIsTheCorners() {
        launch("map-logo-presses-corners")
        let credit = app.links["© OpenStreetMap contributors"], corner = app.buttons["Wide corner"]
        XCTAssertTrue(credit.waitForExistence(timeout: 5))
        let line = credit.frame, box = corner.frame
        XCTAssertTrue(box.intersects(line), "the corner \(box) is not over the credits \(line)")
        press((max(line.minX, box.minX) + box.maxX) / 2, line.midY)
        received("corner")
        // What a corner draws and is no control keeps its press too; the gap
        // it leaves is the map's, and a list in it scrolls and is pressed.
        let scale = app.staticTexts["scale"].frame
        XCTAssertTrue(CGRect(x: scale.midX - 60, y: scale.midY - 22, width: 120, height: 44).intersects(line), "\(scale) is not over \(line)")
        for y in [scale.midY, box.maxY - 2] { press(line.maxX - 4, y) }
        received("corner")
        press(scale.midX, box.minY - 12)
        received("corner|map")
        app.buttons["Floor 2"].coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.8))
            .press(forDuration: 0.05, thenDragTo: app.buttons["Floor 1"].coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: -6)))
        XCTAssertTrue(app.buttons["Floor 8"].waitForExistence(timeout: 3))
        app.buttons["Floor 8"].tap()
        received("corner|map|floor 8")
        press(box.maxX + 12, line.midY)
        received("corner|map|floor 8|credit osm")
        press(box.midX, box.minY - 40)
        received("corner|map|floor 8|credit osm|map")
    }

    /// GAP-543: the sheet's grip takes a press on 44 by 44, from 24 over the
    /// sheet's edge, on the map, to 4 under its row of 16. Beside those 44 the
    /// map keeps its press.
    func testASheetsGripTakesAPressOn44() {
        launch("sheet-corner")
        let grip = app.descendants(matching: .any).matching(NSPredicate(format: "label == 'Panel height'")).firstMatch
        XCTAssertTrue(grip.waitForExistence(timeout: 5))
        let middle = app.frame.midX, low = grip.frame.minY
        // Where the sheet has come to rest, not where it is on its way.
        func rests(_ there: @escaping (CGFloat) -> Bool) {
            afterTouch {
                let now = grip.frame.minY
                usleep(200_000)
                return there(now) && grip.frame.minY == now
            }
        }
        // Over the sheet, below the credit's line, whose presses are its own.
        press(middle, low - 4)
        received("large")
        rests { $0 < low - 40 }
        // Under the grip's row, away from a button: SwiftUI gives a press that
        // near one to it.
        press(middle - 18, grip.frame.minY + 18)
        received("large|medium")
        rests { abs($0 - low) < 1 }
        press(middle + 20, low - 4)
        received("large|medium|large")
        rests { $0 < low - 40 }
        press(middle + 26, grip.frame.minY - 4)
        received("large|medium|large|map")
        // Beside the 44 the row is the place's, which has no action there.
        press(middle - 26, grip.frame.minY + 8)
        received("large|medium|large|map")
    }

    /// A sheet as tall as what it holds keeps that height while a finger moves
    /// it: it jumped to medium, 302 here, at the first move, and a pull had to
    /// make up the difference to put it away. And the 24 of the grip over the
    /// sheet's edge take a drag as they take a press.
    func testASheetAsTallAsItsContentIsPulledFromWhereItStands() {
        launch("content-sheet")
        let grip = app.descendants(matching: .any).matching(NSPredicate(format: "label == 'Panel height'")).firstMatch
        XCTAssertTrue(grip.waitForExistence(timeout: 5))
        let screen = app.coordinate(withNormalizedOffset: .zero), x = app.frame.midX
        func pull(from y: CGFloat, by distance: CGFloat) {
            screen.withOffset(CGVector(dx: x, dy: y))
                .press(forDuration: 0.05, thenDragTo: screen.withOffset(CGVector(dx: x, dy: y + distance)), withVelocity: .slow, thenHoldForDuration: 0.3)
        }
        let top = grip.frame.minY
        // Past half way from about 200 to the 112 it is put away at, and short
        // of half way from 302.
        pull(from: grip.frame.midY, by: 70)
        received("collapsed")
        afterTouch { grip.frame.minY > top + 60 }
        pull(from: grip.frame.minY - 12, by: -70)
        received("collapsed|content")
        afterTouch { abs(grip.frame.minY - top) < 1 }
        pull(from: grip.frame.minY - 12, by: 70)
        received("collapsed|content|collapsed")
    }

    /// GAP-440: a card takes a press from its picture's corner to under its
    /// description, edge to edge; its close and its actions keep their own, and
    /// the rest of the actions' row is nobody's.
    func testAPlacesCardIsPressedAnywhereButOnItsCloseAndItsActions() {
        launch("poi-card-press")
        let card = app.buttons["Choose Harbour Coffee"], close = app.buttons["Close card"], share = app.buttons["Share"]
        XCTAssertTrue(card.waitForExistence(timeout: 5))
        assertTouchTarget(close)
        assertTouchTarget(share)
        let box = card.frame
        XCTAssertEqual(box.width, app.frame.width - 32, accuracy: 1)
        press(box.minX + 24, box.minY + 4)
        received("card")
        press(box.maxX - 3, box.midY + 40)
        received("card|card")
        press(box.midX, box.maxY - 2)
        received("card|card|card")
        press(close.frame.minX + 2, close.frame.midY)
        received("card|card|card|close")
        share.tap()
        received("card|card|card|close|share")
        press(box.maxX - 20, share.frame.midY)
        received("card|card|card|close|share")
    }

    /// GAP-442: a list brings the result chosen into view in one movement, far
    /// below and back up, and a member of a group in its group; and it waits
    /// for a finger that rests on the list.
    func testAListBringsItsChosenResultIntoViewAndWaitsForAFinger() {
        launch("result-list-scroll")
        let list = app.scrollViews["results"], log = app.staticTexts["list-moves"]
        XCTAssertTrue(list.waitForExistence(timeout: 5))
        func moves() -> [Int] { log.label.split(separator: " ").compactMap { Int($0) } }
        /// Once the list has moved and is still.
        func settled() -> [Int] {
            afterTouch { (moves().first ?? 0) > 0 }
            var last = moves()
            for _ in 0..<10 {
                usleep(400_000)
                let now = moves()
                if now == last { break }
                last = now
            }
            return last
        }
        func row(_ name: String) -> CGRect {
            app.buttons.matching(NSPredicate(format: "label CONTAINS %@", name)).firstMatch.frame
        }
        let go = app.buttons["Go"]
        /// A jump covers its way in one move, whatever small ones follow it, and
        /// is not always heard. A machine that stalls draws a movement in few
        /// moves, and one of them is most of it: as much as the movement goes in
        /// the time that one had, which at its fastest is 2.6 times its even
        /// pace over 280 ms.
        func moved(_ log: [Int], line: UInt = #line) {
            XCTAssertGreaterThan(log[3], 300, "it jumped, unheard: \(log)", line: line)
            let share = max(0.7, 2.6 * Double(log[5]) / 280)
            XCTAssertLessThanOrEqual(Double(log[4]), share * Double(log[3]), "it jumped: \(log)", line: line)
        }

        app.buttons["Choose 40"].tap()
        let down = settled()
        moved(down)
        XCTAssertEqual(down[1], 0, "it went back: \(down)")
        XCTAssertTrue(go.exists)
        XCTAssertEqual(list.frame.maxY - go.frame.maxY, 12 + 16, accuracy: 6, "12 under the card, whose button is 16 from its edge")
        let under = row("Pod 40")
        XCTAssertGreaterThan(under.minY, list.frame.minY)

        app.buttons["Choose 2"].tap()
        let up = settled()
        moved(up)
        XCTAssertEqual(up[1], 0, "it went back: \(up)")
        XCTAssertEqual(row("Pod 2").minY - list.frame.minY, 12, accuracy: 4)

        app.buttons["Choose in 15"].tap()
        _ = settled()
        XCTAssertTrue(go.exists && go.isHittable)
        XCTAssertGreaterThan(go.frame.minY, list.frame.minY)
        XCTAssertLessThan(go.frame.maxY, app.buttons["Hide"].frame.minY)

        app.buttons["Choose 2"].tap()
        _ = settled()
        list.swipeDown(velocity: .fast)
        let notice = app.staticTexts["Hours may differ today."]
        XCTAssertTrue(notice.waitForExistence(timeout: 5) && notice.isHittable)
        app.buttons["Later"].tap()
        notice.press(forDuration: 3)
        let waited = settled()
        XCTAssertEqual(waited[2], 0, "it moved under a finger: \(waited)")
        XCTAssertGreaterThan(waited[0], 0, "it never moved: \(waited)")
        XCTAssertTrue(row("Pod 30").maxY <= list.frame.maxY && row("Pod 30").minY >= list.frame.minY, "\(row("Pod 30")) in \(list.frame)")
    }

    /// GAP-404: the shell tells the app of its layout once for each change and
    /// then falls silent: as it opens, through a drag of its sheet, as a
    /// keyboard comes and goes, and through a turn of the screen.
    func testTheShellTellsOfEachLayoutOnceAndSettles() {
        launch("shell-layout")
        let log = app.staticTexts["told-layouts"]
        func told() -> [String] { log.label.split(separator: "|").map(String.init) }
        func panel(_ layout: String) -> Int { layout.split(separator: " ").last.flatMap { Int($0) } ?? -1 }
        /// What was told once nothing more is for a second.
        func settled(after count: Int, _ what: String) -> [String] {
            afterTouch { told().count > count }
            var last = told()
            for _ in 0..<10 {
                sleep(1)
                let now = told()
                if now == last { return Array(now.dropFirst(count)) }
                last = now
            }
            XCTFail("\(what): still told after ten seconds: \(last)")
            return []
        }
        XCTAssertTrue(log.waitForExistence(timeout: 5))
        let first = settled(after: 0, "at first")
        XCTAssertEqual(first.count, 1, "at first: \(first)")

        let grip = app.descendants(matching: .any).matching(NSPredicate(format: "label == 'Resize the places'")).firstMatch
        XCTAssertTrue(grip.waitForExistence(timeout: 5))
        let from = grip.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
        from.press(forDuration: 0.1, thenDragTo: from.withOffset(CGVector(dx: 0, dy: -220)), withVelocity: .slow, thenHoldForDuration: 0.3)
        let drag = settled(after: 1, "a drag")
        XCTAssertGreaterThan(drag.count, 5, "no steps of the drag: \(drag)")
        XCTAssertEqual(zip(drag, drag.dropFirst()).filter(==).count, 0, "a layout told twice: \(drag)")
        // The finger's steps only grow the sheet, and letting go is one more.
        let steps = drag.dropLast().map(panel)
        XCTAssertEqual(steps, steps.sorted(), "\(drag)")
        XCTAssertGreaterThan(panel(drag.last ?? ""), panel(first[0]), "the sheet is at rest where it was")

        var count = 1 + drag.count
        app.textFields["Search"].tap()
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 5))
        let up = settled(after: count, "the keyboard")
        XCTAssertLessThanOrEqual(up.count, 3, "the keyboard: \(up)")
        count += up.count

        hasTurned = true
        XCUIDevice.shared.orientation = .landscapeLeft
        let turned = settled(after: count, "a turn")
        XCTAssertLessThanOrEqual(turned.count, 4, "a turn: \(turned)")
        XCTAssertEqual(Set(told().map { $0.split(separator: " ")[0] }), ["bottom"], "asked for a sheet at every width")
    }

    private func launchWayfinding(_ arguments: String...) {
        app = XCUIApplication()
        app.launchArguments = ["wayfinding"] + arguments
        app.launch()
        // On every page.
        XCTAssertTrue(app.buttons["Information"].waitForExistence(timeout: 10))
    }
    private var panelGrip: XCUIElement {
        app.descendants(matching: .any).matching(NSPredicate(format: "label == 'Panel height'")).firstMatch
    }
    private func pull(_ grip: XCUIElement, by distance: CGFloat) {
        let from = grip.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
        from.press(forDuration: 0.1, thenDragTo: from.withOffset(CGVector(dx: 0, dy: distance)), withVelocity: 600, thenHoldForDuration: 0.3)
    }

    /// Decision 336: on a phone on its side the sheet is a column at the start
    /// with the turn over it. Pulled up by its grip it covers the turn, which a
    /// finger no longer reaches; its steps scroll; and pulled down it gives the
    /// turn back. What VoiceOver finds is KozmosMapShellSheetStandsTests's:
    /// XCUI's `exists` counts what is hidden from it.
    func testOnAPhoneOnItsSideTheSheetIsPulledUpOverTheTurn() throws {
        try XCTSkipIf(UIDevice.current.userInterfaceIdiom == .pad, "a phone's layout")
        launchWayfinding("-route")
        hasTurned = true
        XCUIDevice.shared.orientation = .landscapeLeft
        afterTouch { app.frame.width > app.frame.height }
        let grip = panelGrip, turn = app.buttons.matching(NSPredicate(format: "label CONTAINS 'follow the corridor to the stairs'")).firstMatch
        XCTAssertTrue(grip.waitForExistence(timeout: 5))
        atRest(grip)
        XCTAssertTrue(turn.exists && turn.isHittable, "no turn over the sheet")
        let card = turn.frame, low = grip.frame
        XCTAssertLessThan(card.maxX, app.frame.midX, "the turn is not in the column")
        XCTAssertLessThan(grip.frame.maxX, app.frame.midX, "the sheet is not in the column")
        pull(grip, by: -260)
        atRest(grip)
        XCTAssertLessThan(grip.frame.minY, card.maxY, "the sheet did not come over the turn")
        XCTAssertFalse(turn.exists && turn.frame == card && turn.isHittable, "a finger reaches the turn under the sheet")
        let last = app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS 'Dining Hall'")).allElementsBoundByIndex.last
        let foot = last?.frame.minY ?? 0
        drag(from: 0.8, to: 0.2, in: CGRect(x: card.minX, y: app.frame.midY - 40, width: card.width, height: 160))
        atRest(grip)
        XCTAssertLessThan(last?.frame.minY ?? 0, foot, "the steps do not scroll")
        // So near the screen's top the system can take a pull on the grip for its
        // own. The sheet then rests at one of its two heights, never between.
        let high = grip.frame
        pull(grip, by: 260)
        sleep(1)
        app.activate()
        sleep(2)
        afterTouch { grip.frame.width == low.width }
        atRest(grip)
        XCTAssertLessThan(min(abs(grip.frame.minY - low.minY), abs(grip.frame.minY - high.minY)), 2, "the sheet is left between its heights, at \(grip.frame.minY)")
        // By its summary, which the steps scroll under, it is the sheet's pull.
        if grip.frame.minY < low.minY - 2 {
            let summary = app.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: grip.frame.midX, dy: grip.frame.maxY + 60))
            summary.press(forDuration: 0.1, thenDragTo: summary.withOffset(CGVector(dx: 0, dy: 200)), withVelocity: 600, thenHoldForDuration: 0.3)
            atRest(grip)
        }
        XCTAssertEqual(grip.frame.minY, low.minY, accuracy: 2, "the sheet did not go back down")
        XCTAssertTrue(turn.exists && turn.isHittable, "the turn did not come back")
    }

    /// Decision 357: with no live position Go asks for From, then shows the
    /// route, and Previous and Next go through its turns; with one, Go shows
    /// the route at once. On the phone both ways up, and on a tablet.
    func testWithNoPositionTheRouteIsAskedForAndWalkedByHand() {
        hasTurned = true
        func turn(_ words: String) -> XCUIElement { app.buttons.matching(NSPredicate(format: "label CONTAINS %@", words)).firstMatch }
        for orientation in [UIDeviceOrientation.portrait, .landscapeLeft] {
            XCUIDevice.shared.orientation = orientation
            launchWayfinding()
            app.buttons["Go"].tap()
            XCTAssertTrue(app.staticTexts["Your position isn’t available here. Choose where you start."].waitForExistence(timeout: 3))
            XCTAssertFalse(app.buttons["Show route"].exists)
            app.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH 'Door 1'")).firstMatch.tap()
            let show = app.buttons["Show route"]
            XCTAssertTrue(show.waitForExistence(timeout: 3))
            show.tap()
            XCTAssertTrue(turn("follow the corridor to the stairs").waitForExistence(timeout: 3))
            let previous = app.buttons["Previous"], next = app.buttons["Next"]
            XCTAssertFalse(previous.isEnabled)
            next.tap()
            XCTAssertTrue(turn("Go up the stairs to Level 2").waitForExistence(timeout: 3))
            XCTAssertTrue(previous.isEnabled)
            next.tap()
            XCTAssertTrue(turn("It is on your").waitForExistence(timeout: 3))
            XCTAssertFalse(next.isEnabled)
            previous.tap()
            XCTAssertTrue(turn("Go up the stairs to Level 2").waitForExistence(timeout: 3))
            app.buttons["End"].tap()
            XCTAssertTrue(app.buttons["Go"].waitForExistence(timeout: 3))
            app.terminate()
        }
        launchWayfinding("-dot")
        app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Go'")).firstMatch.tap()
        XCTAssertTrue(turn("Follow the corridor to the stairs").waitForExistence(timeout: 3))
        XCTAssertFalse(app.buttons["Next"].exists)
    }

    /// Decision 337: on a tablet, either way up, the sheet is 402 in the middle;
    /// the corners beside it stand at the map's foot and take their own presses,
    /// and the grip puts the sheet away and brings it back.
    func testOnATabletTheCornersBesideTheSheetTakeTheirOwnPresses() throws {
        try XCTSkipIf(UIDevice.current.userInterfaceIdiom != .pad, "a tablet's layout")
        // A sheet with more to hold than it is put away to, so it has its grip.
        launchWayfinding("-asks")
        hasTurned = true
        for (orientation, wide) in [(UIDeviceOrientation.portrait, false), (.landscapeLeft, true)] {
            XCUIDevice.shared.orientation = orientation
            afterTouch { (app.frame.width > app.frame.height) == wide }
            let grip = panelGrip
            XCTAssertTrue(grip.waitForExistence(timeout: 5))
            atRest(grip)
            XCTAssertEqual(grip.frame.midX, app.frame.midX, accuracy: 1)
            let german = app.buttons.matching(NSPredicate(format: "label CONTAINS 'English'")).firstMatch, zoom = app.buttons["Zoom in"]
            for corner in [german, zoom] {
                XCTAssertTrue(corner.exists && corner.isHittable, "\(corner) takes no press")
                XCTAssertGreaterThan(corner.frame.maxY, grip.frame.minY, "\(corner) stands over the sheet, not beside it")
                XCTAssertFalse((app.frame.midX - 201...app.frame.midX + 201).contains(corner.frame.midX), "\(corner) is in the sheet")
            }
            german.tap()
            let choice = app.descendants(matching: .any).matching(NSPredicate(format: "label == 'Deutsch'")).firstMatch
            XCTAssertTrue(choice.waitForExistence(timeout: 3), "the language's button did not open")
            choice.tap()
            let high = grip.frame.minY
            pull(grip, by: 260)
            atRest(grip)
            XCTAssertGreaterThan(grip.frame.minY, high + 20, "the sheet was not put away")
            pull(grip, by: -260)
            atRest(grip)
            XCTAssertEqual(grip.frame.minY, high, accuracy: 2, "the sheet did not come back")
            // The same by what it holds.
            let title = app.staticTexts["Directions"].firstMatch
            pull(title, by: 260)
            atRest(grip)
            XCTAssertGreaterThan(grip.frame.minY, high + 20, "the sheet was not put away by its title")
            pull(title, by: -260)
            atRest(grip)
            XCTAssertEqual(grip.frame.minY, high, accuracy: 2, "the sheet did not come back by its title")
        }
    }

    /// Decision 316: a place's buttons stand beside the grip, 8 under the
    /// sheet's edge, in the row the grip once had to itself. Each takes a press
    /// to its top edge, and a credit's link over the sheet keeps its own.
    func testAPlacesButtonsBesideTheGripTakeTheirOwnPresses() {
        launch("sheet-corner")
        let grip = app.descendants(matching: .any).matching(NSPredicate(format: "label == 'Panel height'")).firstMatch
        let close = app.buttons["Close details"], favourite = app.buttons["Favourite"], credit = app.links.firstMatch
        XCTAssertTrue(grip.waitForExistence(timeout: 5))
        XCTAssertTrue(close.exists && favourite.exists && credit.exists)
        let top = grip.frame.minY
        XCTAssertEqual(close.frame.minY - top, 8, accuracy: 1)
        // The sheet is as wide as the credits' row and the 16 at its sides.
        let sheet = app.otherElements["Map details"].frame
        XCTAssertEqual(sheet.maxX - close.frame.maxX, 8, accuracy: 1)
        press(close.frame.midX, close.frame.minY + 2)
        received("close")
        press(favourite.frame.minX + 3, favourite.frame.minY + 3)
        received("close|favourite")
        let line = credit.frame, middle = app.frame.midX
        XCTAssertTrue(line.minX < middle - 10 && line.maxX > middle + 10 && line.maxY > top - 24, "the credit \(line) is not over the grip's target, \(top - 24) down at \(middle)")
        press(middle, line.maxY - 2)
        received("close|favourite|credit osm")
    }

    /// GAP-553: an overlay's control takes the presses on it alone. The rest
    /// of the overlay's width, up to its 384, and the 16 round the control
    /// are the map's.
    func testAPressBesideAnOverlaysControlIsTheMaps() {
        launch("map-overlay-presses")
        let control = app.buttons["Control"]
        XCTAssertTrue(control.waitForExistence(timeout: 5))
        let box = control.frame
        XCTAssertLessThan(box.maxX, app.frame.midX - 60, "the control \(box) is not in its corner")
        press(box.midX, box.midY)
        received("control")
        press(box.maxX + 8, box.midY)
        received("control|map")
        press(app.frame.midX, box.midY)
        received("control|map|map")
        press(box.midX, box.maxY + 8)
        received("control|map|map|map")
    }

    /// A press at a point of the screen, not at an element's centre, which
    /// XCUI may move to a part of it that nothing covers.
    private func press(_ x: CGFloat, _ y: CGFloat) {
        app.coordinate(withNormalizedOffset: .zero)
            .withOffset(CGVector(dx: x - app.frame.minX, dy: y - app.frame.minY)).tap()
    }

    func testMapControlRegionNamesCanBeLocalized() {
        launch("map-control-regions-localized")
        XCTAssertTrue(app.otherElements["Kartensteuerung"].exists)
        XCTAssertTrue(app.otherElements["Weitere Kartensteuerung"].exists)
        XCTAssertFalse(app.otherElements["Map controls"].exists)
        app.buttons["Zoom"].tap()
        received("zoom")
    }

    func testAbsentMapControlsDoNotCreateEmptyContainers() {
        launch("map-control-regions-empty")
        XCTAssertFalse(app.otherElements["Map controls"].exists)
        XCTAssertFalse(app.otherElements["Map corner controls"].exists)
    }

    /// Decision 271 (GAP-472): the parts React names a region or group in
    /// name one container each, by React's default words, and each child in
    /// it is still its own element, with its own action. A container that
    /// scrolls (the tree, the action strip) is a scroll view named so; the
    /// rest are elements of no type.
    private func region(_ name: String) -> XCUIElement {
        app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", name)).firstMatch
    }

    private func assertRegion(_ name: String, _ types: [XCUIElement.ElementType] = [.other],
                              file: StaticString = #filePath, line: UInt = #line) {
        let found = region(name)
        XCTAssertTrue(found.exists, "no element is named \(name)", file: file, line: line)
        XCTAssertTrue(types.contains(found.elementType), "\(name) is a \(found.elementType.rawValue), not a container",
                      file: file, line: line)
    }

    func testThePartsNameTheRegionsReactNames() {
        launch("named-regions")
        for name in ["Main navigation", "Map controls", "pagination"] { assertRegion(name) }
        assertRegion("Tree", [.other, .scrollView, .table, .collectionView])
        region("Main navigation").buttons["Maps"].tap()
        region("Map controls").buttons["Zoom in"].tap()
        region("pagination").buttons["1"].tap()
        received("maps|zoom in|page 1")
        XCTAssertTrue(region("Tree").staticTexts["Atrium"].exists, "the tree's row is not in it")
    }

    func testTheMapPartsNameTheRegionsReactNames() {
        launch("named-regions-map")
        for name in ["Map", "Itinerary"] { assertRegion(name) }
        assertRegion("Place actions", [.other, .scrollView])
        region("Map").buttons["Floor 1"].tap()
        region("Itinerary").buttons["Step one"].tap()
        region("Place actions").buttons["Go"].tap()
        received("floor|step|navigate cafe")
    }

    /// Decision 273 (GAP-476): an overlay given `dismissible: false` stays
    /// open on its scrim, a drag down or a tap outside, and its own close
    /// still closes it; the same press closes the same overlay left
    /// dismissible, so a press that reached nothing proves nothing. A tap on
    /// the scrim's top, clear of the panel.
    private func tapAbove(_ x: CGFloat = 0.5) {
        app.coordinate(withNormalizedOffset: CGVector(dx: x, dy: 0.12)).tap()
    }

    func testARefusedDialogStaysOpenOnItsScrimAndClosesFromItsClose() {
        launch("overlays-refused")
        let title = app.staticTexts["Leave the route?"]
        app.buttons["Open dismissible dialog"].tap()
        XCTAssertTrue(title.waitForExistence(timeout: 3))
        tapAbove()
        XCTAssertTrue(title.waitForNonExistence(timeout: 2), "the tap on the scrim did not close a dismissible dialog: it reached nothing")
        app.buttons["Open dialog"].tap()
        XCTAssertTrue(title.waitForExistence(timeout: 3))
        tapAbove()
        XCTAssertTrue(title.exists, "a tap on the scrim closed a dialog that refuses it")
        app.buttons["Close dialog"].tap()
        XCTAssertFalse(title.waitForExistence(timeout: 1), "its close did not close it")
    }

    func testARefusedDrawerStaysOpenOnItsScrimAndClosesFromItsClose() {
        launch("overlays-refused")
        let levels = app.staticTexts["Levels"]
        // The scrim above the bottom drawer, inside the fixture's frame: a
        // fixed drawer covers its parent's region, not the screen round it.
        let scrim = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.2))
        app.buttons["Open dismissible drawer"].tap()
        XCTAssertTrue(levels.waitForExistence(timeout: 3))
        scrim.tap()
        XCTAssertTrue(levels.waitForNonExistence(timeout: 2), "the tap on the scrim did not close a dismissible drawer: it reached nothing")
        app.buttons["Open drawer"].tap()
        XCTAssertTrue(levels.waitForExistence(timeout: 3))
        scrim.tap()
        XCTAssertTrue(levels.exists, "a tap on the scrim closed a drawer that refuses it")
        app.buttons["Close drawer"].tap()
        XCTAssertFalse(levels.waitForExistence(timeout: 1), "its close did not close it")
    }

    /// Decision 334: 48 of the page stay beside a side drawer on a phone. A
    /// press 36 in, which a drawer 384 wide covers, closes one that may be
    /// closed and does nothing to one that may not.
    func testAPressBesideASideDrawerClosesIt() {
        launch("overlays-refused")
        let levels = app.staticTexts["Levels"]
        let strip = app.coordinate(withNormalizedOffset: CGVector(dx: 0, dy: 0.5)).withOffset(CGVector(dx: 36, dy: 0))
        app.buttons["Open dismissible side drawer"].tap()
        XCTAssertTrue(levels.waitForExistence(timeout: 3))
        strip.tap()
        XCTAssertTrue(levels.waitForNonExistence(timeout: 3), "a press beside it did not close it")
        app.buttons["Open side drawer"].tap()
        XCTAssertTrue(levels.waitForExistence(timeout: 3))
        strip.tap()
        XCTAssertFalse(levels.waitForNonExistence(timeout: 2), "a press beside it closed one that refuses it")
        app.buttons["Close drawer"].tap()
        XCTAssertTrue(levels.waitForNonExistence(timeout: 3), "its close did not close it")
    }

    /// A drag down from the sheet's words to the screen's foot: far enough
    /// to close a sheet that may be closed, which a swipe over the words alone
    /// is not.
    private func dragSheetDown(_ body: XCUIElement) {
        body.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).press(
            forDuration: 0.05,
            thenDragTo: app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.98)),
            withVelocity: .fast,
            thenHoldForDuration: 0
        )
    }

    /// A sheet opened by `button` stays up on a drag down and a tap above.
    private func assertSheetHolds(_ button: String, _ what: String) {
        app.buttons[button].tap()
        let body = app.staticTexts["Sheet body"]
        XCTAssertTrue(body.waitForExistence(timeout: 3))
        dragSheetDown(body)
        XCTAssertTrue(body.waitForExistence(timeout: 2), "a drag down closed \(what)")
        tapAbove()
        XCTAssertTrue(body.waitForExistence(timeout: 2), "a tap above closed \(what)")
        app.buttons["Close sheet"].tap()
        XCTAssertTrue(body.waitForNonExistence(timeout: 2), "its close did not close \(what)")
    }

    func testARefusedSheetStaysUpOnADragDownAndATapAbove() {
        launch("overlays-refused")
        let body = app.staticTexts["Sheet body"]
        app.buttons["Open dismissible sheet"].tap()
        XCTAssertTrue(body.waitForExistence(timeout: 3))
        dragSheetDown(body)
        XCTAssertTrue(body.waitForNonExistence(timeout: 2), "a drag down did not close a dismissible sheet: it reached nothing")
        app.buttons["Open dismissible sheet"].tap()
        XCTAssertTrue(body.waitForExistence(timeout: 3))
        tapAbove()
        XCTAssertTrue(body.waitForNonExistence(timeout: 2), "a tap above did not close a dismissible sheet: it reached nothing")
        assertSheetHolds("Open sheet", "a sheet that refuses it")
    }

    func testARefusedPopoverStaysOpenOnATapOutside() {
        launch("overlays-refused")
        let body = app.staticTexts["Popover body"]
        app.buttons["Open dismissible popover"].tap()
        XCTAssertTrue(body.waitForExistence(timeout: 3))
        tapAbove()
        XCTAssertTrue(body.waitForNonExistence(timeout: 2), "a tap outside did not close a dismissible popover: it reached nothing")
        app.buttons["Open popover"].tap()
        XCTAssertTrue(body.waitForExistence(timeout: 3))
        tapAbove()
        XCTAssertTrue(body.waitForExistence(timeout: 2), "a tap outside closed a popover that refuses it")
        app.buttons["Close popover"].tap()
        XCTAssertFalse(body.waitForExistence(timeout: 2), "its close did not close it")
    }

    /// A dismissible sheet or popover writes no refusal of its own over the
    /// caller's: content that holds itself with
    /// `interactiveDismissDisabled(true)` stays up.
    func testACallersOwnRefusalHoldsInADismissibleSheetAndPopover() {
        launch("overlays-refused")
        assertSheetHolds("Open sheet holding itself", "a dismissible sheet whose content holds it")
        let body = app.staticTexts["Popover body"]
        app.buttons["Open popover holding itself"].tap()
        XCTAssertTrue(body.waitForExistence(timeout: 3))
        tapAbove()
        XCTAssertTrue(body.waitForExistence(timeout: 2), "a tap outside closed a dismissible popover whose content holds it")
        app.buttons["Close popover"].tap()
        XCTAssertTrue(body.waitForNonExistence(timeout: 2), "its close did not close it")
    }

    func testResultActionsHaveAtLeast44PointTargets() {
        launch("result-action-targets")
        for name in ["Go", "Details", "Order ahead"] {
            let target = app.buttons[name]
            assertTouchTarget(target)
        }
        XCTAssertFalse(app.buttons["Order ahead"].isEnabled)
        // Tap inside the padded top edge, not just the text at its centre.
        app.buttons["Go"].coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.05)).tap()
        received("navigate cafe")
        app.buttons["Details"].tap()
        received("navigate cafe|details cafe")
    }

    /// Notice's More and its close (decision 243) are drawn small on the
    /// summary's first line, More one line tall and the × 16, so neither
    /// makes the notice taller. Each takes a press across its own target, as
    /// React's and Compose's do: More's is 44 tall and ends at More's end;
    /// the close's is 44 square round its ×, and reaches across the gap to
    /// More's end, so the two meet there. A press just inside each corner,
    /// and either side of the edge between them, goes to its own control.
    func testNoticeMoreAndCloseTake44PointTargets() {
        launch("notice-targets")
        let more = app.buttons["More"]
        XCTAssertTrue(more.waitForExistence(timeout: 3))
        let close = app.buttons["Dismiss notice"]
        XCTAssertTrue(close.exists)
        // The host is left to right and lays the notice out from the top, so
        // the first line stays put as the detail opens. More's end is the
        // edge, the × is the gap's 16 past it, and both are centred on the
        // first line: each press is placed from More's frame as it is then.
        let origin = app.coordinate(withNormalizedOffset: CGVector(dx: 0, dy: 0))
        var taps: [String] = []
        var open = false
        func press(_ part: String, at place: (CGRect) -> CGPoint, line: UInt = #line) {
            let point = place(more.frame)
            origin.withOffset(CGVector(dx: point.x, dy: point.y)).tap()
            if part == "more" {
                open.toggle()
                taps.append(open ? "open" : "close")
            } else {
                taps.append(part)
            }
            received(taps.joined(separator: "|"), line: line)
        }
        // More: just inside its target's start corners, and 3 before the edge.
        for dy in [-20.0, 20.0] {
            press("more") { CGPoint(x: min($0.minX, $0.maxX - 44) + 2, y: $0.midY + dy) }
        }
        for dy in [-20.0, 0, 20.0] {
            press("more") { CGPoint(x: $0.maxX - 3, y: $0.midY + dy) }
        }
        // The close: 3 past the edge, and just inside its outer corners, 20
        // past the ×'s centre.
        for dy in [-20.0, 0, 20.0] {
            press("dismiss") { CGPoint(x: $0.maxX + 3, y: $0.midY + dy) }
        }
        for dy in [-20.0, 20.0] {
            press("dismiss") { CGPoint(x: $0.maxX + 16 + 8 + 20, y: $0.midY + dy) }
        }
    }

    /// A Tag's remove mark is drawn small, but its target is 24 by 24 round
    /// it (WCAG 2.2's 2.5.8), and it is a button named "Remove", as React's
    /// is. It was the glyph's own size, read by its symbol's name.
    func testTagRemoveIsNamedRemoveWithA24PointTarget() {
        launch("tag-remove")
        let remove = app.buttons["Remove"]
        XCTAssertTrue(remove.waitForExistence(timeout: 3), "the remove button is not named Remove")
        var taps: [String] = []
        // Just inside each edge and corner of a 24pt square centred on the
        // mark: SwiftUI's own hit testing gives the 12pt glyph that target,
        // so the Tag draws no larger for it.
        for offset in [CGVector(dx: -11, dy: 0), CGVector(dx: 11, dy: 0),
                       CGVector(dx: 0, dy: -11), CGVector(dx: 0, dy: 11),
                       CGVector(dx: -11, dy: -11), CGVector(dx: 11, dy: -11),
                       CGVector(dx: -11, dy: 11), CGVector(dx: 11, dy: 11)] {
            remove.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).withOffset(offset).tap()
            taps.append("remove")
            received(taps.joined(separator: "|"))
        }
    }

    func testTagRemoveLabelCanBeLocalized() {
        launch("tag-remove-localized")
        XCTAssertTrue(app.buttons["Vegan entfernen"].waitForExistence(timeout: 3))
        XCTAssertFalse(app.buttons["Remove"].exists)
        app.buttons["Vegan entfernen"].tap()
        received("remove")
    }

    func testResultActionTargetsGrowForDynamicType() {
        launch("result-action-targets-large")
        for name in ["Go", "Details", "Order ahead"] {
            XCTAssertGreaterThan(app.buttons[name].frame.height, 44, name)
        }
    }

    func testExpandedManoeuvreKeepsItsNameAndChildControls() {
        launch("manoeuvre-custom")
        let card = app.otherElements["Navigation en cours"]
        XCTAssertTrue(card.exists, "the expanded card lost its localized container name")
        XCTAssertTrue(card.staticTexts["Continue to the gate"].exists)
        let close = card.buttons["Masquer le trajet"]
        XCTAssertTrue(close.isHittable)
        close.tap()
        received("toggle")
        XCTAssertTrue(card.exists, "the closed card lost its name")
        XCTAssertFalse(card.staticTexts["Continue to the gate"].exists)
        // XCUI exposes the accessibility-focused instruction as a button
        // containing a button with the same label. Target the card's direct
        // control, not an arbitrary first descendant with that name.
        let instruction = card.children(matching: .button).matching(identifier: "Turn right")
        XCTAssertEqual(instruction.count, 1)
        instruction.element.tap()
        received("toggle|toggle")
        XCTAssertTrue(card.staticTexts["Continue to the gate"].exists)
    }

    /// The grab bar's 44-point target reaches up from the card's bottom
    /// edge over the bottom of the content (decision 74): a tap 40 above
    /// the edge, at the card's middle, toggles the card, closed (where the
    /// instruction row under it opens the card too) and open (where the
    /// itinerary's last line is under it).
    func testATapFortyAboveTheCardsBottomEdgeTogglesIt() {
        launch("manoeuvre-closed")
        let card = app.otherElements["Navigation en cours"]
        XCTAssertTrue(card.waitForExistence(timeout: 3))
        let fortyAboveTheEdge = { card.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 1)).withOffset(CGVector(dx: 0, dy: -40)) }
        fortyAboveTheEdge().tap()
        received("toggle")
        XCTAssertTrue(card.staticTexts["Continue to the gate"].waitForExistence(timeout: 3), "the card did not open")
        fortyAboveTheEdge().tap()
        received("toggle|toggle")
        XCTAssertFalse(card.staticTexts["Continue to the gate"].exists, "the card did not close")
    }

    /// A part that says a name in another language than the interface's is
    /// one element to XCUITest, as to VoiceOver: a UIKit element laid over
    /// the part says its words with each phrase's speech language
    /// (SpeechLanguage.swift). A result named in French is one button found
    /// by its identifier, a step with a German landmark one static text found
    /// by the product's identifier, an itinerary row with it one static text,
    /// and a manoeuvre's instruction one button, each named by its whole
    /// label, at rest and again with the result selected. A tagged part's
    /// separate texts, such as the step's "20 m • 1 min", are gone with it.
    /// Unfixed: `.accessibilityHidden(true)` hid the part under each element
    /// from assistive technologies but not from XCUITest, which listed it,
    /// with its texts, beside the element: two buttons `poi-result-bakery`,
    /// four elements `spoken-step` (the glyph, the instruction, the distance
    /// and time, and the element), two static texts in the itinerary saying
    /// the instruction, and two buttons in the manoeuvre.
    ///
    /// XCUI reads no speech language, hint or named action, so the app
    /// reports what VoiceOver is given for each element: the words as read
    /// before the fix.
    func testAPartSaidInItsOwnLanguageIsOneElement() {
        launch("spoken-language")
        let result = app.buttons.matching(identifier: "poi-result-bakery")
        let step = app.descendants(matching: .any).matching(identifier: "spoken-step")
        let instruction = NSPredicate(format: "label BEGINSWITH %@", "Take the lift to Gleis 3")
        let itinerary = app.otherElements["Itinerary"]
        let manoeuvre = app.otherElements["Spoken manoeuvre"]
        // The result's buttons, the step's elements, the itinerary's static
        // texts that say the instruction, and the manoeuvre's buttons that
        // say it.
        let counts = { [result.count, step.count, itinerary.staticTexts.matching(instruction).count,
                        manoeuvre.buttons.matching(instruction).count] }
        let report = app.staticTexts["spoken-report"]
        func spoken(resultTraits: String) -> String {
            ["Boulangerie Paul, Level 1, Croissants chauds toute la journée; "
                + "languages [fr Boulangerie Paul, fr Croissants chauds toute la journée]; hint []; "
                + "id [poi-result-bakery]; traits [\(resultTraits)]; actions [Open details]",
             "Take the lift to Gleis 3, 20 m, 1 min; languages [de Gleis 3]; hint []; id [spoken-step]; traits [text]; actions []",
             "Take the lift to Gleis 3, Then 40 m; languages [de Gleis 3]; hint [Show itinerary]; id []; "
                + "traits [button]; actions []",
             "Take the lift to Gleis 3, 30 m, 2 min; languages [de Gleis 3]; hint []; id []; traits [text selected]; actions []",
            ].joined(separator: "\n")
        }
        XCTAssertEqual(counts(), [1, 1, 1, 1], "at rest:\n\(app.debugDescription)")
        XCTAssertEqual(app.staticTexts.matching(identifier: "spoken-step").element.label, "Take the lift to Gleis 3, 20 m, 1 min")
        XCTAssertTrue(itinerary.staticTexts["Take the lift to Gleis 3, 30 m, 2 min"].isSelected, "the current row")
        XCTAssertTrue(manoeuvre.buttons["Take the lift to Gleis 3, Then 40 m"].exists)
        for part in ["20 m • 1 min", "30 m • 2 min", "Then 40 m"] {
            XCTAssertFalse(app.staticTexts[part].exists, "a tagged part's own text: \(part)")
        }
        XCTAssertFalse(result.element.isSelected)
        app.buttons["Inspect spoken elements"].tap()
        afterTouch { report.label == spoken(resultTraits: "button") }
        XCTAssertEqual(report.label, spoken(resultTraits: "button"))

        result.element.tap()
        received("select bakery")
        XCTAssertEqual(counts(), [1, 1, 1, 1], "selected:\n\(app.debugDescription)")
        XCTAssertTrue(result.element.isSelected)
        app.buttons["Inspect spoken elements"].tap()
        afterTouch { report.label == spoken(resultTraits: "button selected") }
        XCTAssertEqual(report.label, spoken(resultTraits: "button selected"))
    }

    func testAnInteractiveChipIsAButtonThatSaysWhetherItIsSelected() {
        launch("traits")
        XCTAssertTrue(app.buttons["Vegan"].isSelected)
        XCTAssertTrue(app.buttons["Halal"].exists)
        XCTAssertFalse(app.buttons["Halal"].isSelected)
        XCTAssertTrue(app.staticTexts["Step-free"].exists)
        XCTAssertFalse(app.buttons["Step-free"].exists)
        received("none")
    }

    func testTheSelectionFollowsTheParentsState() {
        launch("toggle")
        XCTAssertFalse(app.buttons["Vegan"].isSelected)
        app.buttons["Vegan"].tap()
        received("Vegan")
        XCTAssertTrue(app.buttons["Vegan"].isSelected)
        app.buttons["Vegan"].tap()
        received("Vegan|Vegan")
        XCTAssertFalse(app.buttons["Vegan"].isSelected)
    }

    func testASelectedPinSaysSoWhetherOrNotItCanBePressed() {
        launch("pin-traits")
        for (label, selected, pressable) in [
            ("Selected static", true, false), ("Selected disabled", true, false),
            ("Selected action", true, true), ("Rest action", false, true), ("Rest static", false, false)
        ] {
            // The label is the whole name (Olcay, 15 Oct 2026): no number is added.
            let name = label
            let pin = app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", name)).firstMatch
            XCTAssertTrue(pin.exists, name)
            XCTAssertEqual(pin.isSelected, selected, name)
            if pressable { XCTAssertTrue(app.buttons[name].exists) }
        }
    }

    /// Decision 71 (GAP-120), with a real finger: a double tap on a pin
    /// selects it once, at the first tap, and opens the place's details once,
    /// at the second, which is not a second selection; a tap after a pause
    /// selects again. The first tap selects the pin, which redraws it, and
    /// the second still pairs with it.
    func testADoubleTapOnAPinSelectsItOnceAndOpensItOnce() {
        launch("pin-open")
        let pin = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Gate 12")).firstMatch
        XCTAssertTrue(pin.waitForExistence(timeout: 3))
        pin.doubleTap()
        received("select|open")
        // Past the double-tap time: a new tap, and a selection.
        Thread.sleep(forTimeInterval: 0.6)
        pin.tap()
        received("select|open|select")
    }

    /// A disabled pin with an action is a dimmed button, as React's
    /// aria-disabled button and Compose's disabled Role.Button are: XCUI finds
    /// it as a button that is not enabled, and a tap or a double tap on it
    /// runs nothing.
    func testADisabledPinIsADimmedButtonThatRunsNothing() {
        launch("pin-disabled")
        let pin = app.buttons["Gate 12"]
        XCTAssertTrue(pin.waitForExistence(timeout: 3), "the disabled pin is not a button")
        XCTAssertFalse(pin.isEnabled, "the disabled pin is not heard as dimmed")
        pin.tap()
        pin.doubleTap()
        received("none")
    }

    /// The pin's target is 44 tall, centred on its 38 body: a tap 2 inside
    /// its top edge, above the drawn pill, still reaches it.
    func testAPinTakesATapAboveItsPillInsideIts44PointTarget() {
        launch("pin-open")
        let pin = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Gate 12")).firstMatch
        XCTAssertTrue(pin.waitForExistence(timeout: 3))
        assertTouchTarget(pin)
        pin.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0)).withOffset(CGVector(dx: 0, dy: 2)).tap()
        received("select")
    }

    func testRemoveIsItsOwnButtonAndTheChipsDoubleTapIsTheChips() {
        launch("remove")
        XCTAssertTrue(app.buttons["Coffee"].isSelected)
        app.buttons["Coffee"].tap()
        received("Coffee")
        XCTAssertFalse(app.buttons["Remove Coffee"].isSelected)
        app.buttons["Remove Coffee"].tap()
        received("Coffee|remove Coffee")
        XCTAssertFalse(app.buttons["Open now"].exists)
        XCTAssertTrue(app.staticTexts["Open now"].exists)
        app.buttons["Remove Open now"].tap()
        received("Coffee|remove Coffee|remove Open now")
    }

    /// A chip's remove is drawn 20 but takes a tap 44 square, Apple's minimum
    /// and Kozmos's SwiftUI one, at every size, with the chip no taller for
    /// it, and a tap on the chip's words is never a remove, up to their last
    /// point. It took a tap only on the 20.
    func testAChipsRemoveTakesATap44SquareWhileTheChipKeepsItsHeight() {
        launch("chip-remove-targets")
        XCTAssertEqual(app.staticTexts["chip-heights"].label, "28|32|36", "a remove target made a chip taller")
        func last() -> String {
            String(app.staticTexts["received-events"].label.split(separator: "|").last ?? "none")
        }
        for text in ["Lift", "Coffee", "Gate"] {
            let remove = app.buttons["Remove \(text)"]
            XCTAssertTrue(remove.waitForExistence(timeout: 3), text)
            let frame = remove.frame
            // In the screen's pixels: a target that starts at a third of a
            // point (words of a fractional width before it) reads 44 as
            // 43.99999999999997 in points.
            let scale = UIScreen.main.scale
            XCTAssertGreaterThanOrEqual((frame.width * scale).rounded(), 44 * scale, "\(text): \(frame)")
            XCTAssertGreaterThanOrEqual((frame.height * scale).rounded(), 44 * scale, "\(text): \(frame)")
            // The trailing corners, the mark, and above and below it: the
            // mark is 20 wide, 4 in from the target's leading edge.
            for (x, y) in [(42.0, 2.0), (42.0, 42.0), (14.0, 22.0), (14.0, 2.0), (14.0, 42.0), (8.0, 22.0)] {
                remove.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: x, dy: y)).tap()
                afterTouch { last() == "remove \(text)" }
                XCTAssertEqual(last(), "remove \(text)", "\(text): a tap at \(x),\(y) in the remove's \(frame)")
            }
            // Across the words to their last point, every tap is the chip's.
            // The words stop where the remove's target starts, 4 before the
            // mark; the chip's element reads as the whole chip on iOS, so its
            // frame does not say where they stop.
            let words = app.buttons[text]
            for back in [1.0, 2.0, 4.0, 8.0] {
                app.coordinate(withNormalizedOffset: .zero)
                    .withOffset(CGVector(dx: frame.minX - back, dy: frame.midY)).tap()
                afterTouch { last() == text }
                XCTAssertEqual(last(), text, "\(text): a tap \(back) before the remove's \(frame), on the words")
            }
            // Where the target's leading edge yields to the words, for the
            // record: printed, not asserted.
            var edge: [String] = []
            for x in stride(from: 1.0, through: 7.0, by: 2.0) {
                remove.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: x, dy: 22)).tap()
                edge.append("\(Int(x))=\(last())")
            }
            print("chip-remove-edge \(text) remove=\(frame) words=\(words.frame) \(edge.joined(separator: " "))")
        }
    }

    func testTheDocsExampleSaysWhichCategoryIsSelected() {
        launch("chip-docs")
        XCTAssertTrue(app.buttons["All"].isSelected)
        app.buttons["Coffee"].tap()
        afterTouch { app.buttons["Coffee"].isSelected }
        XCTAssertTrue(app.buttons["Coffee"].isSelected)
        XCTAssertFalse(app.buttons["All"].isSelected)
        XCTAssertFalse(app.buttons["Open now"].exists)
        app.buttons["Remove Open now"].tap()
        afterTouch { !app.staticTexts["Open now"].exists }
        XCTAssertFalse(app.staticTexts["Open now"].exists)
    }

    func testTheRemoveLabelCanBeLocalizedInBothInitializers() {
        launch("localized-remove")
        app.buttons["Kaffee"].tap()
        received("Kaffee")
        app.buttons["Kaffee entfernen"].tap()
        app.buttons["Tee entfernen"].tap()
        received("Kaffee|remove Kaffee|remove Tee")
        XCTAssertFalse(app.buttons["Remove Kaffee"].exists)
        XCTAssertFalse(app.buttons["Remove Tee"].exists)
        XCTAssertFalse(app.buttons["Milch entfernen"].isEnabled)
        app.buttons["Milch entfernen"].tap()
        received("Kaffee|remove Kaffee|remove Tee")
    }

    func testADisabledChipIsHeardAsDimmedAndRunsNothing() {
        launch("disabled-chip")
        XCTAssertTrue(app.buttons["Vegan"].isSelected)
        for label in ["Vegan", "Remove Vegan", "Halal"] {
            XCTAssertFalse(app.buttons[label].isEnabled)
            app.buttons[label].tap()
        }
        XCTAssertFalse(app.buttons["Halal"].isSelected)
        received("none")
    }

    /// Decision 72 (GAP-143), with a real finger: a double tap on a result
    /// selects it once, at the first tap, and opens it once, at the second;
    /// a tap after a pause selects again. In a list, and on a group's branch.
    func testADoubleTapOnAResultSelectsItOnceAndOpensItOnce() {
        for scenario in ["list-open", "group-open"] {
            launch(scenario)
            let row = app.buttons["poi-result-gate%2F12"]
            XCTAssertTrue(row.waitForExistence(timeout: 3), scenario)
            row.doubleTap()
            received("select gate/12|open gate/12")
            // Past the double-tap time: a new tap, and a selection.
            Thread.sleep(forTimeInterval: 0.6)
            row.tap()
            received("select gate/12|open gate/12|select gate/12")
            app.terminate()
        }
    }

    /// GAP-569: a double tap is timed by its touches. An app busy for a second
    /// after the first tap comes to the second a second late, and read it as a
    /// new tap: it selected twice and never opened. Two taps apart still
    /// select twice.
    func testADoubleTapOnABusyAppOpensAResult() { doubleTapWhileBusy("list-open", id: " gate/12") }
    func testADoubleTapOnABusyAppOpensAGroupsBranch() { doubleTapWhileBusy("group-open", id: " gate/12") }
    func testADoubleTapOnABusyAppOpensAPin() { doubleTapWhileBusy("pin-open", id: "") }

    private func doubleTapWhileBusy(_ scenario: String, id: String) {
        launch(scenario, arguments: ["busy"])
        let place = id.isEmpty ? app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Gate 12")).firstMatch
            : app.buttons["poi-result-gate%2F12"]
        XCTAssertTrue(place.waitForExistence(timeout: 3))
        place.doubleTap()
        received("select\(id)|open\(id)")
        for taps in ["|select\(id)", "|select\(id)|select\(id)"] {
            Thread.sleep(forTimeInterval: 0.6)
            place.tap()
            received("select\(id)|open\(id)" + taps)
        }
    }

    /// Without onOpen a double tap is two selections, as before.
    func testWithoutOnOpenADoubleTapSelectsTwice() {
        launch("list-short")
        app.buttons["poi-result-gate%2F12"].doubleTap()
        received("select gate/12|select gate/12")
    }

    func testAnActionPressedInTheListReachesTheApp() {
        launch("list-full")
        app.buttons["Go"].tap()
        received("navigate gate/12")
        app.buttons["Details"].tap()
        received("navigate gate/12|details gate/12")
    }

    func testTheDocsExampleReachesTheApp() {
        launch("list-docs")
        app.buttons["Go"].tap()
        received("navigate gate/12")
    }

    func testTheShortInitialiserHandsActionsOnToo() {
        launch("list-short")
        app.buttons["Go"].tap()
        received("navigate cafe")
    }

    func testTheActionsKeepTheProductsWords() {
        launch("list-localized")
        let group = app.otherElements["Aktionen für dieses Ergebnis"]
        XCTAssertTrue(group.exists)
        XCTAssertTrue(group.buttons["Los"].exists)
        group.buttons["Einzelheiten"].tap()
        received("details gate/12")
    }

    func testADisabledActionAndAnUnavailableResultStayInert() {
        launch("list-disabled")
        app.buttons["Go"].tap()
        XCTAssertFalse(app.buttons["Share"].isEnabled)
        app.buttons["Share"].tap()
        received("navigate cafe")
        app.terminate()
        launch("list-unavailable")
        XCTAssertFalse(app.buttons["Go"].exists)
        let row = app.buttons["poi-result-gate%2F12"]
        XCTAssertTrue(row.exists)
        XCTAssertFalse(row.isEnabled)
        row.tap()
        received("none")
    }

    func testWithoutAHandlerTheActionsAreDrawnDisabled() {
        launch("no-handler")
        for label in ["Go", "Details"] {
            XCTAssertTrue(app.buttons[label].exists)
            XCTAssertFalse(app.buttons[label].isEnabled)
            app.buttons[label].tap()
        }
        received("none")
    }

    func testOpeningOnTheLastPhotoReportsNoChange() {
        launch("gallery-last")
        XCTAssertTrue(app.staticTexts["Image 3 of 3"].waitForExistence(timeout: 5))
        XCTAssertFalse(app.buttons["Next image"].isEnabled)
        received("none")
    }

    func testAControlledGalleryReportsOnlyTheChangeTheVisitorAskedFor() {
        launch("gallery-controlled")
        XCTAssertTrue(app.staticTexts["Image 2 of 3"].waitForExistence(timeout: 5))
        received("none")
        app.buttons["Next image"].tap()
        XCTAssertTrue(app.staticTexts["Image 3 of 3"].waitForExistence(timeout: 5))
        received("index 2")
    }

    func testReplacingThePhotosReportsNoChange() {
        launch("gallery-replace")
        XCTAssertTrue(app.staticTexts["Image 3 of 3"].waitForExistence(timeout: 5))
        app.buttons["Replace the photos"].tap()
        XCTAssertTrue(app.staticTexts["Image 2 of 2"].waitForExistence(timeout: 5))
        received("none")
    }

    func testAParentIndexChangeReportsNothingAndTheNextButtonStillWorks() {
        launch("gallery-controlled")
        XCTAssertTrue(app.staticTexts["Image 2 of 3"].waitForExistence(timeout: 5))
        app.buttons["Choose first photo"].tap()
        XCTAssertTrue(app.staticTexts["Image 1 of 3"].waitForExistence(timeout: 5))
        received("none")
        app.buttons["Next image"].tap()
        received("index 1")
        XCTAssertTrue(app.staticTexts["Image 2 of 3"].exists)
    }

    func testAUserScrollAfterInitialAlignmentStillReportsAChange() {
        launch("gallery-last")
        XCTAssertTrue(app.staticTexts["Image 3 of 3"].waitForExistence(timeout: 5))
        app.scrollViews.firstMatch.swipeRight()
        let changed = NSPredicate(format: "label != %@", "none")
        XCTAssertEqual(XCTWaiter.wait(for: [XCTNSPredicateExpectation(predicate: changed,
                             object: app.staticTexts["received-events"])], timeout: 5), .completed)
        XCTAssertFalse(app.staticTexts["Image 3 of 3"].exists)
    }

    func testAControlledParentMayRefuseARequestedIndex() {
        launch("gallery-refused")
        app.buttons["Next image"].tap()
        received("index 1")
        XCTAssertTrue(app.staticTexts["Image 1 of 3"].exists)
        XCTAssertFalse(app.buttons["Previous image"].isEnabled)
    }

    // A plain button takes a tap only where its label draws something: a
    // frame or padding over a clear background adds nothing to its target,
    // or to the frame VoiceOver outlines, without a content shape. Each test
    // below checks the target's size, and taps inside the control where it
    // draws nothing, at the default text size well clear of its words and
    // marks: SwiftUI's own touch tolerance reaches a few points round them,
    // and a tap 7pt from an outlined part's edge and glyph still lands. At
    // accessibility3 the words and marks grow and a tap can land on them, so
    // there the size check is what proves the target. Each failed on the
    // unfixed parts, which measured as the comments say.

    /// The clear and the chevron are 44pt targets, as Combobox's are, and
    /// the chevron's runs to the field's end, as Combobox's does: the field
    /// is the fixture's 320pt, centred. Unfixed: the chevron 13.3 by 8pt,
    /// the clear 12.3pt square.
    func testAMultiSelectsClearAndChevronAre44PointTargets() {
        for scenario in ["multiselect", "multiselect-large-rtl"] {
            launch(scenario)
            let open = app.buttons["Open options"]
            assertTouchTarget(open)
            let fieldEnd = scenario == "multiselect-large-rtl" ? app.frame.midX - 160 : app.frame.midX + 160
            let targetEnd = scenario == "multiselect-large-rtl" ? open.frame.minX : open.frame.maxX
            XCTAssertEqual(targetEnd, fieldEnd, accuracy: 1, "\(scenario): the chevron's target stops short of the field's end")
            // Inward, clear of the field's rounded corner.
            tap(open, dx: -18 * outward(open), dy: -18)
            XCTAssertTrue(app.buttons["Close options"].waitForExistence(timeout: 3), "\(scenario): the chevron missed")
            let clear = app.buttons["Clear selected options"]
            assertTouchTarget(clear)
            tap(clear, dx: 18 * outward(clear), dy: -18)
            received("values none")
            app.terminate()
        }
    }

    /// A page link is 44pt square, as React's touch link is, and Previous
    /// and Next are as tall as the links. Unfixed: the link "1" 7 by 18pt,
    /// its tap reached Previous; Previous and Next 36pt tall.
    func testPaginationLinksAre44PointTargets() {
        launch("pagination")
        for page in ["1", "3"] {
            let link = app.buttons[page]
            assertTouchTarget(link)
            tap(link, dx: -18, dy: 0)
        }
        received("page 1|page 3")
        for name in ["Previous", "Next"] {
            let end = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", name)).firstMatch
            XCTAssertTrue(end.exists, name)
            assertTouchTarget(end)
        }
        app.terminate()
        launch("pagination-large-rtl")
        for page in ["1", "3"] {
            let link = app.buttons[page]
            assertTouchTarget(link)
            XCTAssertGreaterThanOrEqual(link.frame.minX, 0)
            XCTAssertLessThanOrEqual(link.frame.maxX, app.frame.maxX)
            tap(link, dx: -18, dy: 0)
        }
        received("page 1|page 3")
    }

    /// Code Connect's Ellipsis composition (Previous, 1, 2, 3, the ellipsis,
    /// 10, Next) is 385pt with 44pt links, wider than the 370pt column of a
    /// 402pt phone. It wraps, as React's flex-wrap row does, rather than
    /// squeeze Previous and Next: each keeps the size it has on its own, so
    /// its word stays on one line, and every part stays inside the column.
    /// Next goes on a second row, no two parts overlap, the rows stay inside
    /// the size the row reports (16pt above the next part of the host), and
    /// the parts keep their reading order. At accessibility3 right to left too.
    func testPaginationWrapsRatherThanSqueezingPreviousAndNext() {
        for scenario in ["pagination-ellipsis", "pagination-ellipsis-large-rtl"] {
            launch(scenario)
            let rtl = scenario == "pagination-ellipsis-large-rtl"
            let column = (minX: app.frame.midX - 185, maxX: app.frame.midX + 185)
            for end in ["previous", "next"] {
                let inRow = app.buttons["row-\(end)"]
                let alone = app.buttons["alone-\(end)"]
                XCTAssertTrue(inRow.exists && alone.exists, "\(scenario): \(end)")
                XCTAssertEqual(inRow.frame.width, alone.frame.width, accuracy: 0.5, "\(scenario): \(end) was squeezed")
                XCTAssertEqual(inRow.frame.height, alone.frame.height, accuracy: 0.5, "\(scenario): \(end)'s word wrapped")
            }
            let names = ["row-previous", "1", "2", "3", "10", "row-next"]
            let frames = names.map { app.buttons[$0].frame }
            for (name, frame) in zip(names, frames) {
                XCTAssertGreaterThanOrEqual(frame.minX, column.minX - 0.5, "\(scenario): \(name) \(frame)")
                XCTAssertLessThanOrEqual(frame.maxX, column.maxX + 0.5, "\(scenario): \(name) \(frame)")
            }
            for i in frames.indices {
                for j in frames.indices where j > i {
                    XCTAssertFalse(frames[i].insetBy(dx: 0.5, dy: 0.5).intersects(frames[j].insetBy(dx: 0.5, dy: 0.5)),
                                   "\(scenario): \(names[i]) \(frames[i]) overlaps \(names[j]) \(frames[j])")
                }
            }
            let previous = app.buttons["row-previous"].frame, next = app.buttons["row-next"].frame
            XCTAssertGreaterThan(next.minY, previous.maxY, "\(scenario): Next is not on a second row")
            XCTAssertLessThanOrEqual(next.maxY, app.buttons["alone-previous"].frame.minY - 16 + 0.5,
                                     "\(scenario): the rows pass the size the row reports")
            let one = app.buttons["1"].frame
            if rtl {
                XCTAssertGreaterThan(previous.minX, one.maxX, "\(scenario): Previous is not first, right to left")
            } else {
                XCTAssertLessThan(previous.maxX, one.minX, "\(scenario): Previous is not first, left to right")
            }
            app.terminate()
        }
    }

    /// An unselected segment takes a tap anywhere across it, not just on its
    /// word. Unfixed: "Ramp" 38 by 17pt in its 117 by 44pt segment.
    func testAnUnselectedSegmentTakesATapAcrossItsWidth() {
        for scenario in ["segmented", "segmented-large-rtl"] {
            launch(scenario)
            let ramp = app.buttons["Ramp"]
            assertTouchTarget(ramp)
            tap(ramp, dx: 40 * outward(ramp), dy: 0)
            received("segment 2")
            XCTAssertTrue(ramp.isSelected, scenario)
            app.terminate()
        }
    }

    /// A row is 44pt tall at least, as React's list rows are (decision 115),
    /// and takes a tap across its width, 20pt in from its trailing end.
    /// Unfixed: "Lobby" 43.3 by 18pt in a 312 by 34pt row.
    func testAListboxRowTakesATapAcrossItsWidth() {
        for scenario in ["listbox", "listbox-large-rtl"] {
            launch(scenario)
            let list = app.scrollViews.firstMatch
            let trailingEnd = scenario == "listbox-large-rtl" ? list.frame.minX + 20 : list.frame.maxX - 20
            for name in ["Lobby", "Gate 12, Level 1"] {
                let row = app.buttons[name]
                assertTouchTarget(row)
                tap(atX: trailingEnd, y: row.frame.midY)
            }
            received("choose lobby|choose gate")
            app.terminate()
        }
    }

    /// An idle item takes a tap across its shape: a side item 16pt in from
    /// its trailing end (the fixture is 320pt wide, centred), a rail item
    /// 36pt from its middle. Unfixed: the side item 85.7 by 18pt of 320 by
    /// 44pt, the rail item 28.7 by 39.7pt of 96 by 75.3pt.
    func testAnIdleNavigationItemTakesATapAcrossItsShape() {
        for scenario in ["navigation-items", "navigation-items-large-rtl"] {
            launch(scenario)
            let rtl = scenario == "navigation-items-large-rtl"
            let side = app.buttons["Settings"]
            assertTouchTarget(side)
            tap(atX: rtl ? app.frame.midX - 144 : app.frame.midX + 144, y: side.frame.midY)
            assertTouchTarget(app.buttons["Home"])
            let rail = app.buttons["Maps"]
            assertTouchTarget(rail)
            tap(rail, dx: rtl ? -36 : 36, dy: 0)
            received("side|rail")
            app.terminate()
        }
    }

    /// An unselected tile takes a tap across its 64pt square, 24pt above and
    /// before its middle. Unfixed: 38.3 by 37.7pt; at accessibility3 its
    /// words alone are taller than 44pt.
    func testAnUnselectedBottomNavigationTileTakesATapAcrossItsShape() {
        for scenario in ["bottom-navigation", "bottom-navigation-large-rtl"] {
            launch(scenario)
            let search = app.buttons["Search"]
            assertTouchTarget(search)
            tap(search, dx: -24, dy: -24)
            received("tab 1")
            XCTAssertTrue(search.isSelected, scenario)
            app.terminate()
        }
    }

    /// A radio, a checkbox and a switch are 44pt targets, with a label or
    /// without one. Without one, a radio's and a checkbox's target reaches
    /// past the 20pt mark: a tap 36pt in from the leading edge chooses it.
    /// Unfixed: 21pt tall with a label, 21pt square without; a switch 26pt.
    func testSelectionControlsAre44PointTargets() {
        for scenario in ["selection-controls", "selection-controls-large-rtl"] {
            launch(scenario)
            let rtl = scenario == "selection-controls-large-rtl"
            for name in ["Ramp", "Stairs", "Step-free", "Bare checkbox", "Announce turns", "Bare switch"] {
                assertTouchTarget(selectionControl(name))
            }
            for name in ["Stairs", "Bare checkbox"] {
                selectionControl(name).coordinate(withNormalizedOffset: CGVector(dx: rtl ? 1 : 0, dy: 0.5))
                    .withOffset(CGVector(dx: rtl ? -36 : 36, dy: 0)).tap()
            }
            received("radio stairs|bare checkbox true")
            app.terminate()
        }
    }

    /// A radio, checkbox or switch by its name, whatever type XCUITest gives
    /// it: a radio is a button, but from iOS 17 a checkbox or switch carries
    /// the toggle trait (#523), so VoiceOver says it can be switched, and
    /// XCUITest no longer lists it among the buttons.
    private func selectionControl(_ name: String) -> XCUIElement {
        app.descendants(matching: .any)
            .matching(NSPredicate(format: "label == %@ AND elementType != %d", name, XCUIElement.ElementType.staticText.rawValue))
            .firstMatch
    }

    /// The trigger takes a tap across its row, between its title and its
    /// chevron. Unfixed: 318 by 18pt, the title and the chevron, in a 50pt row.
    func testAnAccordionTriggerTakesATapAcrossItsRow() {
        for scenario in ["accordion", "accordion-large-rtl"] {
            launch(scenario)
            let trigger = app.buttons["Hours"]
            assertTouchTarget(trigger)
            tap(atX: app.frame.midX, y: trigger.frame.midY)
            received("open hours")
            XCTAssertTrue(app.staticTexts["Open 06:00 to 22:00"].waitForExistence(timeout: 3), scenario)
            app.terminate()
        }
    }

    /// The trigger is one button, closed and open. From iOS 18 VoiceOver
    /// reads a UIKit element laid over it, which says whether its panel is
    /// open. Unfixed: two buttons named "Hours", that element and the SwiftUI
    /// button under it, which `.accessibilityHidden(true)` hid from VoiceOver
    /// but not from XCUITest.
    func testAnAccordionTriggerIsOneButton() {
        let named = NSPredicate(format: "label == %@", "Hours")
        for scenario in ["accordion", "accordion-large-rtl"] {
            launch(scenario)
            XCTAssertEqual(app.buttons.matching(named).count, 1, "closed, \(scenario)")
            app.buttons["Hours"].tap()
            received("open hours")
            XCTAssertTrue(app.staticTexts["Open 06:00 to 22:00"].waitForExistence(timeout: 3), scenario)
            XCTAssertEqual(app.buttons.matching(named).count, 1, "open, \(scenario)")
            app.terminate()
        }
    }

    /// GAP-466: a tooltip tells its app as it opens and closes, once each. A
    /// finger that stays on it opens it, and lifting closes it; a tap is the
    /// view's own, and opens nothing (GAP-627).
    func testATooltipTellsItsAppAsItOpensAndCloses() {
        launch("tooltip")
        let map = app.buttons["Map"], words = app.staticTexts["Centre map"]
        map.press(forDuration: 1)
        received("opened|closed|map")
        XCTAssertTrue(gone(words))
        map.tap()
        received("opened|closed|map|map")
    }

    /// Held, the bubble is there until the finger lifts.
    func testATooltipStaysWhileAFingerHoldsIt() throws {
        launch("tooltip")
        let map = app.buttons["Map"]
        // The view is 60 tall round its word, and the bubble 4 over it: its
        // line of words is 54 over the view's middle.
        let bubble = CGPoint(x: map.frame.midX, y: map.frame.midY - 54)
        let rest = Self.dark(app.screenshot().image, around: bubble, pointsWide: app.frame.width)
        let held = try whilePressing(map)
        XCTAssertGreaterThan(Self.dark(held, around: bubble, pointsWide: app.frame.width), rest + 20, "no words over the view while it was held")
        received("opened|closed|map")
    }

    /// GAP-627: a row that does nothing at a press does not dim under it; one
    /// that opens, or is checked, does.
    func testATreeRowThatDoesNothingDoesNotDimUnderAFinger() throws {
        launch("tree-check-off")
        for (name, dims) in [("Acme", true), ("Initech", false)] {
            let row = app.buttons[name]
            XCTAssertTrue(row.waitForExistence(timeout: 3))
            let frame = row.frame
            let rest = Self.darkest(app.screenshot().image, in: frame, pointsWide: app.frame.width)
            let held = Self.darkest(try whilePressing(row), in: frame, pointsWide: app.frame.width)
            if dims { XCTAssertGreaterThan(held, rest + 20, "\(name): not dimmed, \(rest) to \(held)") }
            else { XCTAssertEqual(held, rest, accuracy: 6, "\(name): dimmed, \(rest) to \(held)") }
        }
    }

    /// GAP-627: a tree says its rows' states in the app's own words.
    func testATreesStateWordsAreTheApps() {
        launch("tree-state-words")
        let acme = app.buttons["Acme"]
        XCTAssertTrue(acme.waitForExistence(timeout: 3))
        XCTAssertEqual(acme.value as? String, "İşaretsiz, Değiştirilemez, Kapalı")
        acme.tap()
        XCTAssertTrue(app.switches["Acme HQ"].waitForExistence(timeout: 3))
        XCTAssertEqual(acme.value as? String, "İşaretsiz, Değiştirilemez, Açık")
        XCTAssertEqual(app.switches["Acme HQ"].value as? String, "İşaretsiz")
    }

    /// The screen while a finger is on `element`: taken from another thread,
    /// as `press` returns only once the finger is up.
    private func whilePressing(_ element: XCUIElement) throws -> UIImage {
        let taken = expectation(description: "a picture under the finger")
        var picture: UIImage?
        DispatchQueue.global().asyncAfter(deadline: .now() + 2) {
            let screen = XCUIScreen.main.screenshot().image
            DispatchQueue.main.async { picture = screen; taken.fulfill() }
        }
        element.press(forDuration: 4)
        wait(for: [taken], timeout: 5)
        return try XCTUnwrap(picture)
    }

    /// The brightness, 0 to 255, of every pixel of `rect`.
    private static func brightness(_ image: UIImage, in rect: CGRect, pointsWide: CGFloat) -> [Int] {
        guard let whole = image.cgImage else { return [] }
        let scale = CGFloat(whole.width) / pointsWide
        guard let part = whole.cropping(to: CGRect(x: rect.minX * scale, y: rect.minY * scale, width: rect.width * scale, height: rect.height * scale).integral) else { return [] }
        var pixels = [UInt8](repeating: 0, count: part.width * part.height)
        pixels.withUnsafeMutableBytes { bytes in
            CGContext(data: bytes.baseAddress, width: part.width, height: part.height, bitsPerComponent: 8, bytesPerRow: part.width,
                      space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGImageAlphaInfo.none.rawValue)?
                .draw(part, in: CGRect(x: 0, y: 0, width: part.width, height: part.height))
        }
        return pixels.map(Int.init)
    }

    private static func darkest(_ image: UIImage, in rect: CGRect, pointsWide: CGFloat) -> Int {
        brightness(image, in: rect, pointsWide: pointsWide).min() ?? -1
    }

    /// How many pixels of a line of words, 100 by 24 round `point`, are dark.
    private static func dark(_ image: UIImage, around point: CGPoint, pointsWide: CGFloat) -> Int {
        brightness(image, in: CGRect(x: point.x - 50, y: point.y - 12, width: 100, height: 24), pointsWide: pointsWide).filter { $0 < 120 }.count
    }

    /// One its app holds: a press anywhere else closes it, once, and is
    /// pressed all the same; so does Escape; and so does a tap on the view.
    func testATooltipItsAppShowsClosesAtAPressOutsideAndAtEscape() {
        launch("tooltip-app")
        let words = app.staticTexts["Centre map"]
        var expected: [String] = []
        func shows() {
            app.buttons["Show"].tap()
            XCTAssertTrue(words.waitForExistence(timeout: 3))
        }
        func closes(_ more: [String]) {
            expected += more
            received(expected.joined(separator: "|"))
            XCTAssertTrue(gone(words))
        }
        shows()
        app.buttons["Elsewhere"].tap()
        closes(["set false", "closed", "elsewhere"])
        shows()
        XCTAssertEqual(app.buttons.matching(NSPredicate(format: "label == ''")).count, 0, "what takes Escape is no button of its own")
        escape()
        closes(["set false", "closed"])
        shows()
        app.buttons["Map"].tap()
        closes(["set false", "closed", "map"])
        app.buttons["Map"].press(forDuration: 1)
        closes(["set true", "opened", "set false", "closed", "map"])
    }

    /// The floor switcher's tile is one button, named by the level it shows,
    /// closed and open, and its open column one button a level, top floor
    /// first, the current one selected: three levels, three buttons in the
    /// column and the tile. VoiceOver reads a UIKit element laid over the
    /// tile, which says whether the column is open. Unfixed: two buttons
    /// named "First floor" on the tile, that element and the map control
    /// under it, with its chevrons and its short label, which
    /// `.accessibilityHidden(true)` hid from VoiceOver but not from XCUITest;
    /// and, open, an unnamed button, the column's Escape shortcut, hidden the
    /// same way.
    func testAFloorSwitchersTileIsOneButton() {
        let levels = ["Second floor", "First floor", "Ground floor"]
        let closed = NSPredicate(format: "exists == false")
        for scenario in ["floor-switcher", "floor-switcher-large-rtl"] {
            launch(scenario)
            let switcher = app.otherElements["Floor selector"]
            XCTAssertEqual(switcher.buttons.count, 1, "closed, \(scenario):\n\(switcher.debugDescription)")
            let tile = switcher.buttons["First floor"]
            XCTAssertFalse(tile.isSelected, scenario)
            tile.tap()
            let column = switcher.scrollViews["Floor selector"]
            XCTAssertTrue(column.waitForExistence(timeout: 3), "the column did not open, \(scenario)")
            let shown = column.buttons.allElementsBoundByIndex
            XCTAssertEqual(shown.map(\.label), levels, "open, \(scenario)")
            XCTAssertEqual(shown.map(\.isSelected), [false, true, false], "open, \(scenario)")
            // The column's three and the tile.
            XCTAssertEqual(switcher.buttons.count, 4, "open, \(scenario):\n\(switcher.debugDescription)")
            column.buttons["Ground floor"].tap()
            received("floor G")
            XCTAssertEqual(XCTWaiter.wait(for: [XCTNSPredicateExpectation(predicate: closed, object: column)], timeout: 3),
                           .completed, "the column did not close, \(scenario)")
            XCTAssertEqual(switcher.buttons.count, 1, "closed again, \(scenario):\n\(switcher.debugDescription)")
            XCTAssertEqual(switcher.buttons.firstMatch.label, "Ground floor", scenario)
            app.terminate()
        }
    }

    /// A level's tooltip is its name, and its button is already called by it:
    /// given to VoiceOver as a hint too, every level in the open column was
    /// read twice. XCUI reads no hints, so the app reports what VoiceOver is
    /// given once the column is open: no hint on a level or on the open tile,
    /// and the Zoom in button's tooltip as its hint, so a hint is read where
    /// there is one. "First floor" twice: the column's level and the tile,
    /// one element to VoiceOver whether or not XCUITest sees two.
    func testAFloorSwitchersLevelsAreNotHintedWithTheirOwnNames() {
        launch("floor-switcher")
        app.otherElements["Floor selector"].buttons["First floor"].firstMatch.tap()
        let report = app.staticTexts["control-accessibility-report"]
        let reported = NSPredicate(format: "label != %@", "not inspected")
        XCTAssertEqual(XCTWaiter.wait(for: [XCTNSPredicateExpectation(predicate: reported, object: report)], timeout: 5),
                       .completed, "the app reported nothing")
        XCTAssertEqual(report.label, ["First floor=no hint", "First floor=no hint", "Ground floor=no hint",
                                      "Second floor=no hint", "Zoom in=Zooms the map in"].joined(separator: "|"))
    }

    /// A thumb is a 44pt target round its 40pt circle, as React's is.
    /// Unfixed: the 40pt circle.
    func testARatingsThumbsAre44PointTargets() {
        launch("rating-thumbs")
        for name in ["Poor", "Good"] { assertTouchTarget(app.buttons[name]) }
        app.buttons["Good"].tap()
        received("rating 2")
    }

    /// A small thumb is a 44pt target round its 28pt disc (GAP-507), pressed
    /// 19 from its middle, past the disc. Thumbs up is drawn first and is
    /// still 2.
    func testASmallRatingsThumbsAre44PointTargetsWithThumbsUpFirst() {
        launch("rating-small-thumbs")
        let up = app.buttons["Good"], down = app.buttons["Poor"]
        for thumb in [up, down] { assertTouchTarget(thumb) }
        XCTAssertLessThan(up.frame.maxX, down.frame.minX + 1, "thumbs up is not first")
        tap(up, dx: -19, dy: 0)
        received("rating 2")
        tap(down, dx: 19, dy: 0)
        received("rating 2|rating 1")
    }

    /// A checkable parent's chevron opens it anywhere in 44 by 44, past the
    /// row's edge into the bleed, and the check beside it is the check's: half
    /// of it opened the row.
    func testACheckableTreesChevronEndsAtItsCheck() {
        for (scenario, atRight) in [("tree-chevron", false), ("tree-chevron-rtl", true), ("tree-chevron-end", true)] {
            launch(scenario)
            let west = app.switches["West Wing"], cafe = app.switches["Cafe"]
            XCTAssertTrue(west.waitForExistence(timeout: 3))
            let height = west.frame.height
            XCTAssertGreaterThanOrEqual(height, 44)
            func tap(_ across: CGFloat, _ down: CGFloat) {
                west.coordinate(withNormalizedOffset: CGVector(dx: atRight ? 1 : 0, dy: 0)).withOffset(CGVector(dx: atRight ? -across : across, dy: down)).tap()
            }
            // The glyph is from 8 to 24 in the row.
            for (across, down) in [(-11, 1), (31, height - 1), (-11, height - 1), (31, 1)] as [(CGFloat, CGFloat)] {
                let was = cafe.exists
                tap(across, down)
                XCTAssertTrue(within(3) { cafe.exists != was }, "\(scenario): \(across), \(down) of the chevron is not its own")
            }
            received("none")
            // Over the check, which a finger at the chevron reaches.
            tap(34, height / 2)
            tap(42, height / 2)
            received("checked|checked")
            app.terminate()
        }
    }

    /// A tree's row whose check is off opens and closes at a tap, and is never
    /// checked; one with nothing under it does nothing; the rows under it are
    /// checked as ever (GAP-533).
    func testATreeRowWhoseCheckIsOffOpensAtATap() {
        launch("tree-check-off")
        // A row that can be checked is a switch; one whose check is off opens.
        let acme = app.buttons["Acme"], site = app.switches["Acme HQ"], initech = app.buttons["Initech"]
        XCTAssertTrue(acme.waitForExistence(timeout: 3))
        XCTAssertEqual(acme.value as? String, "Unchecked, Cannot be changed, Collapsed")
        XCTAssertTrue(acme.isEnabled, "VoiceOver could not open it")
        acme.tap()
        XCTAssertTrue(site.waitForExistence(timeout: 3), "a tap did not open it")
        XCTAssertEqual(acme.value as? String, "Unchecked, Cannot be changed, Expanded")
        initech.tap()
        site.tap()
        received("checked acme-hq,initech")
        XCTAssertEqual(initech.value as? String, "Checked, Cannot be changed")
        acme.tap()
        afterTouch { !site.exists }
        XCTAssertFalse(site.exists, "a tap did not close it")
        received("checked acme-hq,initech")
    }

    /// The colour format box opens its menu from anywhere in it, as React's
    /// select does: 30pt before its middle, 6pt in from its end. Unfixed:
    /// 56 by 18pt, the word, in a 72 by 36pt box.
    func testTheColourFormatBoxTakesATapAcrossItsWidth() {
        launch("color-format")
        // Named as React's select is, its format its value.
        let format = app.buttons["Color format"]
        XCTAssertTrue(format.waitForExistence(timeout: 3))
        XCTAssertEqual(format.value as? String, "HEX")
        // React's box is h-9, 36px, a compact control in the panel: within a pixel.
        XCTAssertGreaterThanOrEqual(format.frame.height + 0.5, 36, "\(format.frame)")
        XCTAssertGreaterThanOrEqual(format.frame.width + 0.5, 72, "\(format.frame)")
        // 3 over the box: it takes a finger in 44.
        tap(format, dx: -30, dy: -21)
        XCTAssertTrue(app.buttons["RGB"].waitForExistence(timeout: 3), "the format menu did not open")
        app.buttons["RGB"].tap()
        afterTouch { format.value as? String == "RGB" }
        XCTAssertEqual(format.value as? String, "RGB")
        received("format rgb")
        // The one chosen, chosen again, tells nothing.
        format.tap()
        let again = app.buttons.matching(NSPredicate(format: "label == 'RGB'")).firstMatch
        XCTAssertTrue(again.waitForExistence(timeout: 3))
        again.tap()
        XCTAssertTrue(app.buttons["HEX"].waitForNonExistence(timeout: 3), "the list is open")
        received("format rgb")
    }

    /// The picker's hue under a finger (GAP-525, GAP-604): dragged, pressed
    /// over its thumb, and held on a grey, which it can be moved on.
    func testThePickersHueIsDraggedAndHeldOnAGrey() {
        launch("color-hue")
        let hue = app.sliders["Hue"]
        XCTAssertTrue(hue.waitForExistence(timeout: 3))
        XCTAssertEqual(number(hue), 220)
        func at(_ degrees: CGFloat, up: CGFloat = 0) -> XCUICoordinate {
            // Its 44 stands 18 over the thumb and 6 under: the thumb's middle is 6 under its own.
            thumb(hue, degrees / 3.6, beside: CGVector(dx: 0, dy: 6 - up))
        }
        at(220).press(forDuration: 0.05, thenDragTo: at(120), withVelocity: .slow, thenHoldForDuration: 0.1)
        afterTouch { number(hue) < 200 }
        XCTAssertEqual(number(hue), 120, accuracy: 3)
        // 26 over the thumb's middle, 16 clear of it.
        at(300, up: 26).tap()
        afterTouch { number(hue) > 200 }
        let pressed = number(hue)
        XCTAssertEqual(pressed, 300, accuracy: 3)
        app.buttons["Use #808080"].tap()
        XCTAssertTrue(within(3) { callbacks { _ in false }.last == "#808080" })
        XCTAssertEqual(number(hue), pressed, "a grey lost the hue")
        at(CGFloat(pressed)).press(forDuration: 0.05, thenDragTo: at(60), withVelocity: .slow, thenHoldForDuration: 0.1)
        afterTouch { number(hue) < 200 }
        XCTAssertEqual(number(hue), 60, accuracy: 3, "it does not move on a grey")
        XCTAssertEqual(callbacks { _ in false }.last, "#808080")
    }

    /// A drag of the hue gives the app each colour and tells its analytics
    /// one, the one it ends on, as the square does (GAP-625). On a grey there
    /// is none to tell.
    func testADragOnTheHueIsToldOnceAsItEnds() {
        openColourSquare("color-square")
        let hue = app.sliders["Hue"]
        func drag(to degrees: Int) {
            thumb(hue, CGFloat(number(hue)) / 3.6, beside: CGVector(dx: 0, dy: 6))
                .press(forDuration: 0.05, thenDragTo: thumb(hue, CGFloat(degrees) / 3.6, beside: CGVector(dx: 0, dy: 6)), withVelocity: .slow, thenHoldForDuration: 0.1)
            XCTAssertTrue(within(3) { abs(number(hue) - degrees) <= 3 }, "\(number(hue)), not \(degrees)")
        }
        func state() -> [String] { app.staticTexts["colour-state"].label.components(separatedBy: " ") }
        drag(to: 60)
        XCTAssertTrue(within(3) { colourState("told") > 0 })
        XCTAssertEqual(colourState("told"), 1)
        XCTAssertGreaterThan(colourState("changes"), 5, "the app has the colours between")
        XCTAssertEqual(state().firstIndex(of: "last").map { state()[$0 + 1] }, state()[0], "the colour it ended on")
        onSquare(0, 50).tap()
        XCTAssertTrue(within(3) { colourState("told") == 2 })
        let changes = colourState("changes")
        drag(to: 250)
        XCTAssertEqual([colourState("told"), colourState("changes")], [2, changes], "a grey")
    }

    // MARK: A route's points as places (decision 345)

    private func routePlace(_ said: String) -> XCUIElement { app.buttons[said].firstMatch }

    /// The ids the app holds, in their order, once they are `ids`.
    private func routeIs(_ ids: String, _ what: String = "", file: StaticString = #filePath, line: UInt = #line) {
        let order = app.staticTexts["route-order"]
        XCTAssertTrue(within(3) { order.label == ids }, "\(what): \(order.label), not \(ids)", file: file, line: line)
    }

    /// The dots of `grip` taken and carried `by` down the list.
    private func carry(_ grip: XCUIElement, by: CGFloat, file: StaticString = #filePath, line: UInt = #line) {
        XCTAssertTrue(grip.waitForExistence(timeout: 3), "no grip", file: file, line: line)
        let dots = grip.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
        dots.press(forDuration: 0.05, thenDragTo: dots.withOffset(CGVector(dx: 0, dy: by)), withVelocity: .slow, thenHoldForDuration: 0.1)
    }

    /// A point pressed is looked for in a field that has the keyboard, with the
    /// app's places under it; one of them chosen is the point's.
    func testARoutesPointIsPressedAndItsPlaceLookedFor() {
        launch("route-points")
        XCTAssertTrue(app.buttons["Show route"].exists)
        routePlace("To, Dining Hall, Level 2").tap()
        let field = app.textFields["To"]
        XCTAssertTrue(field.waitForExistence(timeout: 3), app.debugDescription)
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 3), "the field has no keyboard")
        XCTAssertTrue(app.staticTexts["On your way"].exists, "no heading over the places")
        XCTAssertTrue(app.buttons["Coffee, Ground floor"].exists)
        for gone in ["Show route", "Add a stop", "Swap route points"] { XCTAssertFalse(app.buttons[gone].exists, gone) }
        app.typeText("libr")
        XCTAssertTrue(app.buttons["Coffee, Ground floor"].waitForNonExistence(timeout: 3))
        app.buttons["Library, Level 2"].tap()
        XCTAssertTrue(routePlace("To, Library, Level 2").waitForExistence(timeout: 3), app.debugDescription)
        received("edit to|choose library")
        XCTAssertTrue(app.buttons["Show route"].exists)
        app.buttons["Swap route points"].tap()
        routeIs("to from", "swapped")
        XCTAssertTrue(routePlace("From, Library, Level 2").exists, "it is not named by where it stands")
    }

    /// A stop added opens as the field typed in; given up, it goes again. One
    /// chosen is a stop, with the X that takes it out.
    func testAStopIsAddedGivenUpAndTakenOut() {
        launch("route-points")
        app.buttons["Add a stop"].tap()
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 3), "the field has no keyboard")
        XCTAssertTrue(app.textFields["Stop"].exists)
        app.buttons["Cancel Stop"].tap()
        routeIs("from to", "given up")
        XCTAssertTrue(app.keyboards.firstMatch.waitForNonExistence(timeout: 3))
        app.buttons["Add a stop"].tap()
        XCTAssertTrue(app.buttons["Pharmacy, Ground floor"].waitForExistence(timeout: 3))
        app.buttons["Pharmacy, Ground floor"].tap()
        routeIs("from new to")
        XCTAssertTrue(routePlace("Stop, Pharmacy, Ground floor").waitForExistence(timeout: 3))
        XCTAssertFalse(app.buttons["Remove Door 6"].exists || app.buttons["Remove Dining Hall"].exists, "the ends stay")
        app.buttons["Remove Pharmacy"].tap()
        routeIs("from to", "taken out")
        received("add|cancel new|add|choose pharmacy|remove new")
    }

    /// Another point pressed while one is looked for gives that one up first.
    func testAnotherPointPressedGivesUpTheSearch() {
        launch("route-points")
        app.buttons["Add a stop"].tap()
        XCTAssertTrue(app.textFields["Stop"].waitForExistence(timeout: 3))
        routePlace("From, Door 6, Ground floor").tap()
        XCTAssertTrue(app.textFields["From"].waitForExistence(timeout: 3))
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 3))
        routeIs("from to")
        received("add|cancel new|edit from")
    }

    /// Return chooses nothing until something is typed or moved to, then the
    /// first place or that one; Escape gives the search up.
    func testAKeyboardChoosesARoutesPlace() {
        launch("route-points")
        routePlace("To, Dining Hall, Level 2").tap()
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 3))
        // The first key may be spent on the switch to a hardware keyboard.
        app.typeKey(.end, modifierFlags: [])
        app.typeKey(.downArrow, modifierFlags: [])
        app.typeKey(.downArrow, modifierFlags: [])
        app.typeText("\n")
        XCTAssertTrue(routePlace("To, Pharmacy, Ground floor").waitForExistence(timeout: 3), "the arrows' place")
        routePlace("To, Pharmacy, Ground floor").tap()
        XCTAssertTrue(app.textFields["To"].waitForExistence(timeout: 3))
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 3))
        app.typeText("do")
        XCTAssertTrue(within(3) { app.buttons["Door 6, Ground floor"].exists })
        app.typeText("\n")
        XCTAssertTrue(routePlace("To, Door 6, Ground floor").waitForExistence(timeout: 3), "the first of what was typed for")
        routePlace("To, Door 6, Ground floor").tap()
        XCTAssertTrue(app.textFields["To"].waitForExistence(timeout: 3))
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 3))
        app.typeText("\n")
        XCTAssertTrue(app.textFields["To"].exists, "nothing typed, and something chosen")
        app.textFields["To"].tap()
        escape()
        XCTAssertTrue(app.textFields["To"].waitForNonExistence(timeout: 3))
        received("edit to|choose pharmacy|edit to|choose door|edit to|cancel to")
    }

    /// A search that is open as the page appears takes no focus from it.
    func testASearchOpenFromTheStartTakesNoFocus() {
        launch("route-points-open")
        XCTAssertTrue(app.textFields["From"].waitForExistence(timeout: 3))
        XCTAssertFalse(app.keyboards.firstMatch.waitForExistence(timeout: 2), "it took the keyboard")
        app.textFields["From"].tap()
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 3))
    }

    /// A point goes where its dots are let go, in one move, in either reading
    /// direction; what it passes makes room, and the page does not scroll.
    func testAPointIsCarriedByItsDots() {
        for scenario in ["route-points-stops", "route-points-stops-rtl", "route-points-stops-page"] {
            launch(scenario)
            if scenario.hasSuffix("page") { app.swipeUp(velocity: .slow) }
            let coffee = app.buttons["Move Coffee"], library = routePlace("Stop 2, Library, Level 2")
            XCTAssertTrue(library.waitForExistence(timeout: 3) && library.isHittable, scenario)
            var top = CGFloat.nan
            XCTAssertTrue(within(3) { defer { top = library.frame.minY }; return library.frame.minY == top })
            carry(coffee, by: 70)
            routeIs("from library coffee to", scenario)
            XCTAssertEqual(routePlace("Stop 1, Library, Level 2").frame.minY, top - 64, accuracy: 1, "\(scenario): the page moved")
            // Back over the first, which the last can be too.
            carry(app.buttons["Move Dining Hall"], by: -400)
            routeIs("to from library coffee", scenario)
            received("move coffee 2|move to 0")
            app.terminate()
        }
    }

    /// An app that does not move it has its list as it was.
    func testAPointTheAppDoesNotMoveGoesBack() {
        launch("route-points-stops-fixed")
        let coffee = routePlace("Stop 1, Coffee, Ground floor"), frame = coffee.frame
        carry(app.buttons["Move Coffee"], by: 70)
        received("move coffee 2")
        routeIs("from coffee library to")
        XCTAssertTrue(within(3) { coffee.frame == frame }, "\(coffee.frame), not \(frame)")
    }

    /// The dots pressed give Move up and Move down in the place of the row's
    /// buttons, as many times as they are wanted, until something else is
    /// pressed.
    func testADotsPressGivesMoveUpAndMoveDown() {
        launch("route-points-stops")
        let up = app.buttons["Move up"], down = app.buttons["Move down"], dots = app.buttons["Move Coffee"]
        let place = dots.frame
        dots.tap()
        XCTAssertTrue(up.waitForExistence(timeout: 3) && down.exists, app.debugDescription)
        XCTAssertFalse(app.buttons["Remove Coffee"].exists, "its own buttons are there too")
        XCTAssertEqual(down.frame, place, "not where the dots were")
        down.tap()
        routeIs("from library coffee to")
        XCTAssertTrue(up.exists && down.exists, "they went after one")
        down.tap()
        routeIs("from library to coffee")
        XCTAssertTrue(within(3) { !down.exists }, "down from the last")
        up.tap()
        routeIs("from library coffee to")
        app.staticTexts["Directions"].tap()
        XCTAssertTrue(up.waitForNonExistence(timeout: 3), "a press elsewhere left them")
        XCTAssertTrue(app.buttons["Move Coffee"].exists && app.buttons["Remove Coffee"].exists)
        // The first goes down only, and another's dots take them over.
        app.buttons["Move Door 6"].tap()
        XCTAssertTrue(down.waitForExistence(timeout: 3))
        XCTAssertFalse(up.exists)
        app.buttons["Move Dining Hall"].tap()
        XCTAssertTrue(up.waitForExistence(timeout: 3))
        XCTAssertTrue(within(3) { !down.exists })
        received("move coffee 2|move coffee 3|move coffee 2")
    }

    /// A hardware keyboard's arrows move the point whose dots were pressed last,
    /// no further than the ends, and Escape gives it its buttons again.
    func testAKeyboardMovesARoutesPoint() {
        launch("route-points-stops")
        app.buttons["Move Coffee"].tap()
        XCTAssertTrue(app.buttons["Move up"].waitForExistence(timeout: 3))
        app.typeKey(.downArrow, modifierFlags: [])
        routeIs("from library coffee to")
        escape()
        XCTAssertTrue(app.buttons["Move up"].waitForNonExistence(timeout: 3), "Escape left the steps")
        for order in ["from coffee library to", "coffee from library to", "coffee from library to"] {
            app.typeKey(.upArrow, modifierFlags: [])
            routeIs(order)
        }
        received("move coffee 2|move coffee 1|move coffee 0")
    }

    /// Every button is 44 or more to a press and in a phone 320 wide, at the
    /// largest text too, and none is over another.
    func testARoutesPointsFitASmallPhoneAtTheLargestText() {
        for scenario in ["route-points-small", "route-points-stops-small", "route-points-stops-small-rtl", "route-points-large", "route-points-stop-large"] {
            launch(scenario)
            let stage = app.staticTexts["Directions"]
            XCTAssertTrue(stage.waitForExistence(timeout: 3))
            let middle = app.frame.midX, edges = (middle - 160)...(middle + 160)
            let buttons = app.buttons.allElementsBoundByIndex.map { ($0.label, $0.frame) }
            XCTAssertGreaterThanOrEqual(buttons.count, 6, scenario)
            for (name, frame) in buttons {
                XCTAssertGreaterThanOrEqual(frame.width, 43.9, "\(scenario): \(name)")
                XCTAssertGreaterThanOrEqual(frame.height, 43.9, "\(scenario): \(name)")
                XCTAssertTrue(edges.contains(frame.minX) && edges.contains(frame.maxX), "\(scenario): \(name) at \(frame)")
            }
            for (index, one) in buttons.enumerated() {
                for other in buttons[(index + 1)...] {
                    let shared = one.1.intersection(other.1)
                    XCTAssertTrue(shared.isNull || shared.width < 1 || shared.height < 1, "\(scenario): \(one.0) is over \(other.0)")
                }
            }
            app.terminate()
        }
    }

    // MARK: Typed fields and the keyboard (GAP-624)

    /// All of a field's box is 8 over the keyboard while it is typed in, and
    /// over an app's bar on it. Unfixed, in a sheet with a bar, the foot of an
    /// Input's box is 47 under it, and 13 under the keyboard without one.
    func testATypedFieldIsOverTheKeyboard() {
        for scenario in ["sheet-input-bar", "sheet-number-bar", "sheet-area-bar", "sheet-combobox-bar", "sheet-code-plain", "sheet-input-plain", "page-input-bar"] {
            launch("typed-\(scenario)")
            if scenario.hasPrefix("sheet") { app.buttons["Open sheet"].tap() }
            let isArea = scenario.contains("area"), top = app.staticTexts["keyboard-top"]
            let field = isArea ? app.textViews.firstMatch : app.textFields.firstMatch
            XCTAssertTrue(field.waitForExistence(timeout: 3), "\(scenario): no field")
            XCTAssertTrue(within(3) { field.isHittable }, "\(scenario): \(field.frame)")
            field.tap()
            XCTAssertTrue(within(3) { app.keyboards.firstMatch.exists && top.label != "0" }, "\(scenario): no keyboard")
            if scenario.hasSuffix("bar") { XCTAssertTrue(app.buttons["Leave"].waitForExistence(timeout: 3), "\(scenario): no bar") }
            // A line of words is in the middle of its 44. A text area's words
            // end a little over its foot.
            func over() -> CGFloat {
                min(CGFloat(Int(top.label) ?? 0), app.scrollViews.firstMatch.frame.maxY) - (isArea ? field.frame.maxY : field.frame.midY + 22)
            }
            XCTAssertTrue(within(3) { over() > 7 && over() < (isArea ? 20 : 9) }, "\(scenario): \(over()) over the keyboard")
            app.terminate()
        }
    }

    // MARK: The colour picker's square and value boxes (GAP-615)

    private var colourSquare: XCUIElement { app.descendants(matching: .any)["Choose saturation and lightness"].firstMatch }

    private func onSquare(_ saturation: CGFloat, _ lightness: CGFloat) -> XCUICoordinate {
        colourSquare.coordinate(withNormalizedOffset: CGVector(dx: saturation / 100, dy: 1 - lightness / 100))
    }

    /// The saturation and the lightness it says it is at, once they are near these.
    private func squareIs(_ saturation: Int, _ lightness: Int, _ what: String = "", within most: Int = 1, file: StaticString = #filePath, line: UInt = #line) {
        func read() -> [Int] { (colourSquare.value as? String ?? "").split { !$0.isNumber }.compactMap { Int($0) } }
        func near() -> Bool { let now = read(); return now.count == 2 && abs(now[0] - saturation) <= most && abs(now[1] - lightness) <= most }
        XCTAssertTrue(within(3, near), "\(what): \(colourSquare.value ?? "no value"), not \(saturation) and \(lightness)", file: file, line: line)
    }

    /// What the app has: "changes", "told", "held", in tenths of a second.
    private func colourState(_ name: String) -> Int {
        let words = app.staticTexts["colour-state"].label.components(separatedBy: " ")
        return words.firstIndex(of: name).flatMap { Int(words[$0 + 1]) } ?? -1
    }

    private func openColourSquare(_ scenario: String) {
        launch(scenario)
        if scenario.hasPrefix("color-square-sheet") { app.buttons["Open sheet"].tap() }
        XCTAssertTrue(colourSquare.waitForExistence(timeout: 3), app.debugDescription)
        // The sheet has stopped.
        var top = CGFloat.nan
        XCTAssertTrue(within(3) { defer { top = colourSquare.frame.minY }; return colourSquare.frame.minY == top })
    }

    /// The ring comes as the finger comes down, and not as it lifts, and goes
    /// where it goes: the app has each colour, and is told once.
    func testTheColourSquareHasAFingerAtOnceAndTellsOnce() {
        openColourSquare("color-square")
        squareIs(85, 50)
        onSquare(25, 75).press(forDuration: 1.5)
        squareIs(25, 75, "pressed")
        XCTAssertTrue(within(3) { colourState("told") == 1 })
        XCTAssertEqual(colourState("changes"), 1)
        XCTAssertGreaterThanOrEqual(colourState("held"), 12, "tenths of a second it had the colour before the finger lifted")
        onSquare(25, 75).press(forDuration: 0.05, thenDragTo: onSquare(60, 30), withVelocity: .slow, thenHoldForDuration: 0.1)
        squareIs(60, 30, "dragged")
        XCTAssertTrue(within(3) { colourState("told") == 2 })
        XCTAssertGreaterThan(colourState("changes"), 5, "the app has the colours between")
        // Where it is already, nothing changes and nobody is told.
        let changes = colourState("changes")
        onSquare(60, 30).tap()
        squareIs(60, 30)
        XCTAssertLessThanOrEqual(colourState("changes"), changes + 1)
    }

    /// Off the square the finger still has the ring, at its edge.
    func testADragThatLeavesTheColourSquareStaysAtItsEdges() {
        openColourSquare("color-square")
        let middle = onSquare(50, 50), size = colourSquare.frame.size
        middle.press(forDuration: 0.05, thenDragTo: middle.withOffset(CGVector(dx: size.width / 2 + 15, dy: -size.height / 2 - 60)), withVelocity: .slow, thenHoldForDuration: 0.1)
        squareIs(100, 100, "past the top at the right", within: 0)
        middle.press(forDuration: 0.05, thenDragTo: middle.withOffset(CGVector(dx: -size.width / 2 - 15, dy: size.height / 2 + 200)), withVelocity: .slow, thenHoldForDuration: 0.1)
        squareIs(0, 0, "past the foot at the left", within: 0)
        XCTAssertEqual(colourState("told"), 2)
    }

    /// A drag that begins on it, straight up or down, chooses a colour: the
    /// page does not scroll, and the sheet it stands in does not go down.
    func testADragOnTheColourSquareMovesNoPageAndNoSheet() {
        for scenario in ["color-square", "color-square-sheet"] {
            openColourSquare(scenario)
            let frame = colourSquare.frame
            for (from, to) in [(90, 10), (10, 90)] as [(CGFloat, CGFloat)] {
                onSquare(40, from).press(forDuration: 0.05, thenDragTo: onSquare(40, to), withVelocity: .fast, thenHoldForDuration: 0)
                squareIs(40, Int(to), scenario)
                XCTAssertEqual(colourSquare.frame, frame, "\(scenario): what is round it moved")
            }
            onSquare(40, 90).press(forDuration: 0.05, thenDragTo: onSquare(40, 90).withOffset(CGVector(dx: 0, dy: 400)), withVelocity: .fast, thenHoldForDuration: 0)
            squareIs(40, 0, scenario)
            XCTAssertEqual(colourSquare.frame, frame, "\(scenario): what is round it moved")
            app.terminate()
        }
    }

    /// Right to left the square is as it was, as the web's: white at the left.
    func testTheColourSquareIsNotTurnedRoundRightToLeft() {
        openColourSquare("color-square-rtl")
        onSquare(10, 80).tap()
        squareIs(10, 80)
        onSquare(10, 80).press(forDuration: 0.05, thenDragTo: onSquare(90, 40), withVelocity: .slow, thenHoldForDuration: 0.1)
        squareIs(90, 40)
    }

    /// A hardware keyboard's arrows, by 1 and with Shift by 10, each told.
    func testAKeyboardMovesTheColourSquare() {
        openColourSquare("color-square")
        app.buttons["Keyboard"].tap()
        for (key, shift, saturation, lightness) in [(XCUIKeyboardKey.rightArrow, false, 86, 50), (.upArrow, false, 86, 51), (.leftArrow, true, 76, 51), (.downArrow, true, 76, 41),
                                                    (.rightArrow, true, 86, 41), (.leftArrow, false, 85, 41), (.downArrow, false, 85, 40), (.upArrow, true, 85, 50)] {
            app.typeKey(key, modifierFlags: shift ? [.shift] : [])
            squareIs(saturation, lightness, "\(key) \(shift)", within: 0)
        }
        XCTAssertEqual(colourState("told"), 8)
    }

    /// A finger anywhere in a box's 44 puts the caret in it, with the number
    /// pad. What is typed counts at once, and Done leaves it.
    func testANumberIsTypedInAColoursBox() {
        openColourSquare("color-square")
        let hue = app.textFields["Hue value"], keyboard = app.keyboards.firstMatch, done = app.buttons["Done"]
        XCTAssertTrue(hue.exists, "no field of the hue's")
        XCTAssertEqual(hue.value as? String, "220")
        XCTAssertFalse(done.exists)
        tap(hue, dx: 20, dy: -17)
        XCTAssertTrue(keyboard.waitForExistence(timeout: 3), "no keyboard")
        XCTAssertTrue(app.keys["1"].exists && !app.keys["a"].exists && !app.keys["A"].exists, "not the number pad")
        XCTAssertTrue(done.waitForExistence(timeout: 3), "no way to leave the box")
        hue.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: 3))
        XCTAssertTrue(within(3) { hue.value as? String == "" }, "\(hue.value ?? "")")
        XCTAssertTrue(within(3) { app.staticTexts["colour-state"].label.hasPrefix("#EC1A13") }, "emptied, the colour waits at the hue of 2: \(app.staticTexts["colour-state"].label)")
        hue.typeText("400")
        XCTAssertTrue(within(3) { hue.value as? String == "400" }, "\(hue.value ?? "")")
        XCTAssertEqual(app.sliders["Hue"].value as? String, "360")
        done.tap()
        XCTAssertTrue(keyboard.waitForNonExistence(timeout: 3), "Done left the keyboard")
        XCTAssertTrue(within(3) { hue.value as? String == "360" }, "\(hue.value ?? "")")
        XCTAssertFalse(done.exists)
    }

    /// A hardware keyboard's up and down arrows step a number by 1 and stop at
    /// its ends, each told as a typed one is, and one in the middle of typing.
    func testAKeyboardStepsANumberInAColoursBox() {
        openColourSquare("color-square")
        let lightness = app.textFields["Lightness value"], opacity = app.textFields["Opacity value"]
        lightness.tap()
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 3))
        for (key, stands) in [(XCUIKeyboardKey.upArrow, 51), (.upArrow, 52), (.downArrow, 51)] {
            app.typeKey(key, modifierFlags: [])
            XCTAssertTrue(within(3) { lightness.value as? String == "\(stands)" }, "\(stands): \(lightness.value ?? "")")
            squareIs(85, stands, within: 0)
        }
        XCTAssertEqual(colourState("told"), 3)
        // At the end of what an arrow made, a digit goes on from it.
        lightness.typeText(XCUIKeyboardKey.delete.rawValue + "9")
        XCTAssertTrue(within(3) { lightness.value as? String == "59" }, "\(lightness.value ?? "")")
        opacity.tap()
        let told = colourState("told")
        app.typeKey(.upArrow, modifierFlags: [])
        app.typeKey(.downArrow, modifierFlags: [])
        XCTAssertTrue(within(3) { opacity.value as? String == "99" }, "\(opacity.value ?? "")")
        XCTAssertEqual(colourState("told"), told, "the opacity is no colour")
    }

    /// The keyboard and its Done are under all of the box that is typed in: in
    /// a page, in a sheet, where SwiftUI leaves it behind them, and where the
    /// picker is the last thing in the sheet. What is typed there stays.
    func testAColoursBoxIsOverItsKeyboard() {
        for scenario in ["color-square", "color-square-sheet", "color-square-sheet-last"] {
            openColourSquare(scenario)
            let opacity = app.textFields["Opacity value"], keyboard = app.keyboards.firstMatch, done = app.buttons["Done"]
            let over = app.staticTexts["Over 2"].coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
            // In a sheet the box is under the fold: it is drawn up, the sheet first.
            for _ in 0..<2 where !opacity.isHittable {
                over.press(forDuration: 0.05, thenDragTo: over.withOffset(CGVector(dx: 0, dy: -250)), withVelocity: .slow, thenHoldForDuration: 0.1)
            }
            XCTAssertTrue(within(3) { opacity.isHittable }, "\(scenario): the box is not in view")
            // Past its number, where the caret goes to the end.
            tap(opacity, dx: 22, dy: 0)
            XCTAssertTrue(keyboard.waitForExistence(timeout: 3) && done.waitForExistence(timeout: 3), "\(scenario): no keyboard, or no Done")
            func foot() -> CGFloat { min(done.frame.minY, keyboard.frame.minY, app.scrollViews.firstMatch.frame.maxY) }
            // Its frame is a finger's 44, 4 past the box.
            XCTAssertTrue(within(3) { opacity.frame.maxY - 4 <= foot() }, "\(scenario): \(opacity.frame) goes under \(foot())")
            opacity.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: 3) + "140")
            XCTAssertTrue(within(3) { opacity.value as? String == "140" }, "\(scenario): \(opacity.value ?? "")")
            XCTAssertLessThanOrEqual(opacity.frame.maxY - 4, foot(), "\(scenario), typed in")
            done.tap()
            XCTAssertTrue(within(3) { opacity.value as? String == "100" }, "\(scenario): \(opacity.value ?? "")")
            app.terminate()
        }
    }

    /// The square, pressed, takes the reader out of a box.
    func testAPressOnTheColourSquareLeavesTheBox() {
        openColourSquare("color-square")
        app.textFields["Lightness value"].tap()
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 3))
        onSquare(30, 60).tap()
        XCTAssertTrue(app.keyboards.firstMatch.waitForNonExistence(timeout: 3))
        squareIs(30, 60)
    }

    /// A hex is pasted over the one there, and Return leaves its box.
    func testAHexIsPastedInAColoursBox() {
        launch("color-format")
        let hex = app.textFields["Hex value"]
        XCTAssertTrue(hex.waitForExistence(timeout: 3), "no field of the hex")
        XCTAssertEqual(hex.value as? String, "#135BEC")
        UIPasteboard.general.string = "ff8800"
        hasPasted = true
        hex.tap()
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 3))
        hex.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: 7))
        hex.press(forDuration: 1.2)
        let paste = app.descendants(matching: .any).matching(identifier: "Paste").firstMatch
        XCTAssertTrue(paste.waitForExistence(timeout: 3), "no Paste in the box's edit menu")
        paste.tap()
        XCTAssertTrue(within(3) { hex.value as? String == "FF8800" }, "\(hex.value ?? "")")
        XCTAssertEqual(app.buttons["Color"].value as? String, "#FF8800", "the field over it")
        hex.typeText("\n")
        XCTAssertTrue(app.keyboards.firstMatch.waitForNonExistence(timeout: 3), "Return left the keyboard")
        XCTAssertTrue(within(3) { hex.value as? String == "#FF8800" }, "\(hex.value ?? "")")
    }

    /// Each box is named as the web's is, its number its value.
    func testEachOfAColoursBoxesHasItsName() {
        launch("color-format")
        for (format, values) in [("HEX", [("Hex value", "#135BEC")]), ("RGB", [("Red value", "19"), ("Green value", "91"), ("Blue value", "236")]),
                                 ("HSL", [("Hue value", "220"), ("Saturation value", "85"), ("Lightness value", "50")])] {
            let list = app.buttons["Color format"]
            if list.value as? String != format {
                list.tap()
                XCTAssertTrue(app.buttons[format].waitForExistence(timeout: 3))
                app.buttons[format].tap()
            }
            for (name, value) in values + [("Opacity value", "100")] {
                let box = app.textFields[name]
                XCTAssertTrue(box.waitForExistence(timeout: 3), "\(format): no field named \(name)")
                XCTAssertEqual(box.value as? String, value, name)
            }
            XCTAssertEqual(app.textFields.count, values.count + 1)
        }
    }

    /// In an app's own words nothing the picker is found by is in English: its
    /// fields, its sliders and its buttons, Done and the two lists, open.
    func testTheColourPickersWordsAreTheApps() {
        launch("color-words")
        let boxes = [("HEX", ["ΩhexValue"]), ("RGB", ["ΩredValue", "ΩgreenValue", "ΩblueValue"]), ("HSL", ["ΩhueValue", "ΩsaturationValue", "ΩlightnessValue"])]
        let formats = boxes.map(\.0)
        func labels(_ found: XCUIElementQuery) -> [String] { found.allElementsBoundByIndex.map(\.label) }
        // A system menu's button has a second one within it, with no name.
        func buttons() -> [String] { labels(app.buttons).filter { !$0.isEmpty } }
        func strange() -> [String] { buttons().filter { !$0.hasPrefix("Ω") && !formats.contains($0) } }
        for (format, names) in boxes {
            let list = app.buttons["Ωformat"]
            XCTAssertTrue(list.waitForExistence(timeout: 3), app.debugDescription)
            list.tap()
            XCTAssertTrue(app.buttons[format].waitForExistence(timeout: 3))
            XCTAssertEqual(strange(), [], "the format's list, open")
            app.buttons[format].tap()
            XCTAssertTrue(app.textFields[names[0]].waitForExistence(timeout: 3), "\(format): \(labels(app.textFields))")
            XCTAssertEqual(labels(app.textFields), ["Ωfield"] + names + ["ΩopacityValue"], format)
        }
        app.buttons["Ωpalette"].tap()
        XCTAssertTrue(app.buttons["ΩpaletteLabel"].waitForExistence(timeout: 3))
        XCTAssertEqual(strange(), [], "the palette's list, open")
        app.buttons["ΩpaletteLabel"].tap()
        XCTAssertEqual(labels(app.sliders), ["Ωhue", "Ωopacity"])
        app.textFields["ΩhueValue"].tap()
        XCTAssertTrue(app.buttons["Ωdone"].waitForExistence(timeout: 3), "\(labels(app.buttons))")
        app.buttons["Ωdone"].tap()
        XCTAssertTrue(app.keyboards.firstMatch.waitForNonExistence(timeout: 3))
        XCTAssertEqual(buttons(), ["Ωfield", "Ωformat", "Ωpalette", "Ωpreset #808080"])
    }

    /// A disabled or read-only picker opened by default shows its panel, but
    /// its format box is disabled and opens no menu, as React's select is
    /// disabled with the picker.
    func testADisabledOrReadOnlyColourPickersFormatBoxOpensNoMenu() {
        for scenario in ["color-format-disabled", "color-format-readonly"] {
            launch(scenario)
            let format = app.buttons["Color format"]
            XCTAssertTrue(format.waitForExistence(timeout: 3), scenario)
            XCTAssertFalse(format.isEnabled, "\(scenario): the format box is enabled")
            format.tap()
            XCTAssertFalse(app.buttons["RGB"].waitForExistence(timeout: 2), "\(scenario): the format menu opened")
            app.terminate()
        }
    }

    /// A read-only or disabled MultiSelect opened by default shows its chip
    /// and a closed chevron it cannot open, and no list, as React's closes;
    /// a tap where the list's second row, Ramp, was drawn changes nothing.
    func testAReadOnlyOrDisabledMultiSelectOpenedByDefaultShowsNoList() {
        for scenario in ["multiselect-readonly", "multiselect-disabled"] {
            launch(scenario)
            let chevron = app.buttons.matching(NSPredicate(format: "label IN %@", ["Open options", "Close options"])).firstMatch
            XCTAssertTrue(chevron.waitForExistence(timeout: 3), "\(scenario): no chevron")
            XCTAssertEqual(chevron.label, "Open options", "\(scenario): the list is open")
            XCTAssertFalse(chevron.isEnabled, "\(scenario): the chevron can be used")
            XCTAssertTrue(app.staticTexts["Lift"].exists, "\(scenario): the chosen option's chip")
            XCTAssertFalse(app.buttons["Ramp"].exists, "\(scenario): the list is shown")
            tap(atX: app.frame.midX, y: chevron.frame.maxY + 80)
            received("none")
            XCTAssertTrue(app.staticTexts["Lift"].exists, scenario)
            app.terminate()
        }
    }

    /// A list closed by read-only stays closed when the field can be used
    /// again, as React's does: it opens again only when the visitor opens it.
    func testAMultiSelectClosedByReadOnlyStaysClosedAfterwards() {
        launch("multiselect-lock")
        XCTAssertTrue(app.buttons["Ramp"].waitForExistence(timeout: 3), "the list was not open to begin with")
        let toggle = app.buttons["Toggle read-only"]
        let toggleFrame = toggle.frame
        toggle.tap()
        afterTouch { !app.buttons["Ramp"].exists }
        XCTAssertFalse(app.buttons["Ramp"].exists, "a read-only MultiSelect shows its list")
        XCTAssertEqual(toggle.frame, toggleFrame, "the list's closing moved the toggle: the next tap may land where it was")
        toggle.tap()
        XCTAssertTrue(app.buttons["Open options"].waitForExistence(timeout: 3), "the list opened again by itself")
        XCTAssertFalse(app.buttons["Ramp"].exists, "the list opened again by itself")
        app.buttons["Open options"].tap()
        XCTAssertTrue(app.buttons["Ramp"].waitForExistence(timeout: 3), "the chevron does not open it")
    }

    /// A MultiSelect opened by default while read-only or disabled stays
    /// closed when it can be used, as React's, which closes its list on mount
    /// when the field cannot be used: it opens when the visitor opens it.
    func testAMultiSelectOpenedByDefaultWhileUnusableStaysClosedWhenUsable() {
        for scenario in ["multiselect-unlock-readonly", "multiselect-unlock-disabled"] {
            launch(scenario)
            let chevron = app.buttons.matching(NSPredicate(format: "label IN %@", ["Open options", "Close options"])).firstMatch
            XCTAssertTrue(chevron.waitForExistence(timeout: 3), "\(scenario): no chevron")
            XCTAssertFalse(chevron.isEnabled, "\(scenario): the chevron can be used before the field can")
            app.buttons["Make usable"].tap()
            afterTouch { chevron.isEnabled }
            XCTAssertTrue(chevron.isEnabled, "\(scenario): the field cannot be used")
            XCTAssertEqual(chevron.label, "Open options", "\(scenario): the list opened by itself")
            XCTAssertFalse(app.buttons["Ramp"].exists, "\(scenario): the list opened by itself")
            chevron.tap()
            XCTAssertTrue(app.buttons["Ramp"].waitForExistence(timeout: 3), "\(scenario): the chevron does not open it")
            app.terminate()
        }
    }

    /// A Combobox opened by default while read-only or disabled stays closed
    /// when it can be used, as React's, which closes its list on mount when
    /// the field cannot be used: it opens when the visitor opens it.
    func testAComboboxOpenedByDefaultWhileUnusableStaysClosedWhenUsable() {
        for scenario in ["combobox-unlock-readonly", "combobox-unlock-disabled"] {
            launch(scenario)
            let chevron = app.buttons.matching(NSPredicate(format: "label IN %@", ["Open options", "Close options"])).firstMatch
            XCTAssertTrue(chevron.waitForExistence(timeout: 3), "\(scenario): no chevron")
            XCTAssertFalse(chevron.isEnabled, "\(scenario): the chevron can be used before the field can")
            XCTAssertFalse(app.buttons["Lobby"].exists, "\(scenario): an unusable Combobox shows its list")
            app.buttons["Make usable"].tap()
            afterTouch { chevron.isEnabled }
            XCTAssertTrue(chevron.isEnabled, "\(scenario): the field cannot be used")
            XCTAssertEqual(chevron.label, "Open options", "\(scenario): the list opened by itself")
            XCTAssertFalse(app.buttons["Lobby"].exists, "\(scenario): the list opened by itself")
            chevron.tap()
            XCTAssertTrue(app.buttons["Lobby"].waitForExistence(timeout: 3), "\(scenario): the chevron does not open it")
            app.terminate()
        }
    }

    /// A Combobox list closed by read-only stays closed when the field can be
    /// used again, as React's does: it opens again only when the visitor
    /// opens it.
    ///
    /// The toggle is tapped twice and must not move between the taps. Under
    /// the field, the list's closing moved it up 106pt, and SwiftUI slid it
    /// there for about 300ms after XCTest found the app idle. The second tap
    /// read it at 207.3, 35pt below where it came to rest, and the touch
    /// landed on the events line (run 40213559266).
    func testAComboboxClosedByReadOnlyStaysClosedAfterwards() {
        launch("combobox-lock")
        XCTAssertTrue(app.buttons["Lobby"].waitForExistence(timeout: 3), "the list was not open to begin with")
        let toggle = app.buttons["Toggle read-only"]
        let toggleFrame = toggle.frame
        toggle.tap()
        afterTouch { !app.buttons["Lobby"].exists }
        XCTAssertFalse(app.buttons["Lobby"].exists, "a read-only Combobox shows its list")
        XCTAssertEqual(toggle.frame, toggleFrame, "the list's closing moved the toggle: the next tap may land where it was")
        toggle.tap()
        let chevron = app.buttons.matching(NSPredicate(format: "label IN %@", ["Open options", "Close options"])).firstMatch
        XCTAssertTrue(chevron.waitForExistence(timeout: 3), "no chevron")
        XCTAssertTrue(chevron.isEnabled, "the field cannot be used again")
        XCTAssertEqual(chevron.label, "Open options", "the list opened again by itself")
        XCTAssertFalse(app.buttons["Lobby"].exists, "the list opened again by itself")
        chevron.tap()
        XCTAssertTrue(app.buttons["Lobby"].waitForExistence(timeout: 3), "the chevron does not open it")
    }

    /// A tap `dx`, `dy` from `element`'s centre.
    private func tap(_ element: XCUIElement, dx: CGFloat, dy: CGFloat) {
        element.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).withOffset(CGVector(dx: dx, dy: dy)).tap()
    }

    /// A tap at a point in the window.
    private func tap(atX x: CGFloat, y: CGFloat) {
        app.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: x, dy: y)).tap()
    }

    /// 1 where `element` is right of the window's middle, -1 where it is left
    /// of it: the way out of a row of parts, whichever way the row reads.
    private func outward(_ element: XCUIElement) -> CGFloat {
        element.frame.midX > app.frame.midX ? 1 : -1
    }

    // MARK: Decision 258: the pickers' own calendar and time list

    /// Pressed, the date field opens Kozmos's calendar in its popover, on the
    /// chosen day; a day chosen writes it, is reported and closes it, with
    /// nothing to confirm.
    func testTheDateFieldOpensTheCalendarAndAChoiceClosesIt() {
        launch("date-picker")
        app.buttons["Visit date"].tap()
        let chosen = app.buttons["Monday, May 25, 2026"]
        XCTAssertTrue(chosen.waitForExistence(timeout: 3), "the calendar never opened:\n\(app.debugDescription)")
        XCTAssertTrue(chosen.isSelected, "the chosen day")
        assertTheMonthIsInView(below: app.buttons["Visit date"])
        app.buttons["Wednesday, May 27, 2026"].tap()
        XCTAssertTrue(gone(chosen), "a choice left the calendar open")
        received("open|value 2026-05-27T12:00:00Z|close")
        XCTAssertEqual(app.buttons["Visit date"].value as? String, "May 27, 2026")
    }

    /// Closed without a choice, a tap outside it, nothing changes.
    func testClosingTheCalendarWithoutAChoiceChangesNothing() {
        launch("date-picker")
        app.buttons["Visit date"].tap()
        let chosen = app.buttons["Monday, May 25, 2026"]
        XCTAssertTrue(chosen.waitForExistence(timeout: 3), "the calendar never opened")
        app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.95)).tap()
        XCTAssertTrue(gone(chosen), "a tap outside left the calendar open")
        received("open|close")
        XCTAssertEqual(app.buttons["Visit date"].value as? String, "May 25, 2026")
    }

    /// Mixed, the calendar opens on no day: none is selected.
    func testAMixedFieldOpensOnNoDay() {
        launch("date-picker-mixed")
        app.buttons["Visit date"].tap()
        XCTAssertTrue(app.buttons["Monday, May 25, 2026"].waitForExistence(timeout: 3), "the calendar never opened")
        let selected = app.buttons.matching(NSPredicate(format: "selected == true AND label ENDSWITH '2026'"))
        XCTAssertEqual(selected.count, 0, "a day selected in a mixed field's calendar")
    }

    /// Mixed, the field shows no day chosen, and a day chosen keeps the
    /// binding's time of day, 12:00 here, as an unmixed field's does. It fell
    /// to midnight until 15 Dec 2026: the calendar was given no date.
    func testAMixedDateFieldKeepsItsTimeOfDay() {
        launch("date-picker-mixed")
        app.buttons["Visit date"].tap()
        let day = app.buttons["Thursday, May 21, 2026"]
        XCTAssertTrue(day.waitForExistence(timeout: 3), "the calendar never opened")
        day.tap()
        XCTAssertTrue(gone(day), "a choice left the calendar open")
        received("open|value 2026-05-21T12:00:00Z|close")
    }

    /// A mixed range, too: its start keeps the start's time of day, and its
    /// end the start's, as an unmixed range's does.
    func testAMixedRangeKeepsItsTimeOfDay() {
        launch("date-range-picker-mixed")
        app.buttons["Start date"].tap()
        let start = app.buttons["Thursday, May 21, 2026"]
        XCTAssertTrue(start.waitForExistence(timeout: 3), "the calendar never opened")
        start.tap()
        app.buttons["Wednesday, May 27, 2026"].tap()
        XCTAssertTrue(gone(start), "the range's end left the calendar open")
        received("open|range 2026-05-21T12:00:00Z none|range 2026-05-21T12:00:00Z 2026-05-27T12:00:00Z|close")
    }

    /// A tap on a closed day takes the keyboard's day, as React's grid sets
    /// it before it refuses the choice, and the day is still dimmed: the left
    /// arrow goes from Saturday the 23rd, closed, to Friday the 22nd, and
    /// Return chooses it. The keyboard stayed on the chosen 25th, and its
    /// left arrow reached Sunday the 24th, closed too, which Return refused.
    func testATapOnAClosedDayTakesTheKeyboardsDay() {
        launch("date-picker-closed")
        app.buttons["Visit date"].tap()
        let closed = app.buttons["Saturday, May 23, 2026"]
        XCTAssertTrue(closed.waitForExistence(timeout: 3), "the calendar never opened")
        XCTAssertFalse(closed.isEnabled, "the closed day is not dimmed")
        closed.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        XCTAssertTrue(closed.exists, "the closed day closed the calendar")
        app.typeKey(XCUIKeyboardKey.leftArrow, modifierFlags: [])
        // Space, not Return: XCUITest's Return never reaches the app on the
        // simulator (measured 15 Dec on 26.5: the arrow's press arrives,
        // Return's does not), where Space does, and the grid takes both.
        app.typeKey(XCUIKeyboardKey.space, modifierFlags: [])
        XCTAssertTrue(gone(closed), "Space chose nothing: the keyboard's day was not the one before the closed day tapped")
        received("open|value 2026-05-22T12:00:00Z|close")
    }

    /// A tap on a read-only day takes the keyboard's day, as React's grid
    /// does: the right arrow goes from Sunday the 31st, tapped, to June's
    /// first and shows June. The keyboard stayed on the chosen 25th, and the
    /// arrow went to the 26th.
    func testATapOnAReadOnlyDayTakesTheKeyboardsDay() {
        launch("calendar-read-only")
        let last = app.descendants(matching: .any).matching(identifier: "Sunday, May 31, 2026").firstMatch
        XCTAssertTrue(last.waitForExistence(timeout: 3), "no calendar")
        last.tap()
        app.typeKey(XCUIKeyboardKey.rightArrow, modifierFlags: [])
        XCTAssertTrue(app.descendants(matching: .any).matching(identifier: "Monday, June 1, 2026").firstMatch.waitForExistence(timeout: 3),
                      "the arrow did not go from the day tapped to June")
        received("month 2026-06")
    }

    /// Either field of a range opens one calendar; the first day starts the
    /// range, the second ends it, in order, and closes it.
    func testTheRangeOpensOneCalendarAndClosesOnItsEnd() {
        launch("date-range-picker")
        XCTAssertEqual(app.buttons["Start date"].value as? String, "May 25, 2026")
        app.buttons["End date"].tap()
        let start = app.buttons["Thursday, May 21, 2026"]
        XCTAssertTrue(start.waitForExistence(timeout: 3), "the calendar never opened")
        XCTAssertEqual(app.buttons.matching(identifier: "Next month").count, 1, "one calendar for both fields")
        start.tap()
        XCTAssertTrue(start.exists, "the start closed the calendar")
        app.buttons["Wednesday, May 27, 2026"].tap()
        XCTAssertTrue(gone(start), "the range's end left the calendar open")
        received("open|range 2026-05-21T12:00:00Z none|range 2026-05-21T12:00:00Z 2026-05-27T12:00:00Z|close")
        XCTAssertEqual(app.buttons["Start date"].value as? String, "May 21, 2026")
        XCTAssertEqual(app.buttons["End date"].value as? String, "May 27, 2026")
    }

    /// GAP-421: a range held as one value starts empty, holds its start alone
    /// once that is chosen, then both.
    func testARangeHeldAsOneValueStartsEmptyAndIsChosen() {
        launch("date-range-picker-value")
        let stay = app.staticTexts["stay"]
        XCTAssertEqual(stay.label, "none none")
        app.buttons["Start date"].tap()
        let start = app.buttons["Thursday, May 21, 2026"]
        XCTAssertTrue(start.waitForExistence(timeout: 3), "the calendar never opened")
        start.tap()
        app.buttons["Wednesday, May 27, 2026"].tap()
        XCTAssertTrue(gone(start), "the range's end left the calendar open")
        XCTAssertEqual(callbacks { $0.count < 4 }.count, 4, "open, the start, both, close")
        XCTAssertTrue(within(3) { stay.label.hasPrefix("2026-05-21") && stay.label.contains(" 2026-05-27") }, stay.label)
        XCTAssertEqual(app.buttons["Start date"].value as? String, "May 21, 2026")
        XCTAssertEqual(app.buttons["End date"].value as? String, "May 27, 2026")
    }

    /// GAP-416: with no panel the hex is typed, in capitals whatever the
    /// keyboard gives, and an empty field says its placeholder.
    func testAHexIsTypedWhereThereIsNoPanel() {
        launch("color-typed")
        let field = app.textFields["Brand colour"], colour = app.staticTexts["colour"]
        XCTAssertTrue(field.waitForExistence(timeout: 3), app.debugDescription)
        XCTAssertEqual(field.value as? String, "#135BEC")
        XCTAssertFalse(app.buttons["Brand colour"].exists, "nothing opens")
        field.tap()
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 3))
        field.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: 7))
        XCTAssertTrue(within(3) { field.value as? String == "#2563EB" }, "empty, its placeholder: \(field.value ?? "")")
        field.typeText("#ff8800")
        XCTAssertTrue(within(3) { field.value as? String == "#FF8800" }, "\(field.value ?? "")")
        XCTAssertTrue(within(3) { colour.label == "#FF8800" }, colour.label)
    }

    /// The time field opens its list, the chosen time in view and selected;
    /// a time chosen writes it, keeping the day, and closes it.
    func testTheTimeFieldOpensItsListOnTheChosenTime() {
        launch("time-picker")
        app.buttons["Opens at"].tap()
        let chosen = app.buttons["21:00"]
        XCTAssertTrue(chosen.waitForExistence(timeout: 3), "the list never opened")
        XCTAssertTrue(chosen.isSelected, "the chosen time")
        XCTAssertTrue(chosen.isHittable, "the chosen time, the 43rd row, is not scrolled into view")
        app.buttons["21:30"].tap()
        XCTAssertTrue(gone(chosen), "a choice left the list open")
        received("open|time 2026-05-25T21:30:00Z|close")
    }

    /// The calendar opens with the keyboard's focus on the chosen day: the
    /// first right arrow rings the day after it, read off the screen, 2 of
    /// theme/600, 2 outside the day, the page's colour between. Opened by a
    /// tap, no day is ringed before a key, as `:focus-visible`. A key cannot
    /// open the field: it is a button (decision 105), and in this host
    /// neither an iPhone's nor an iPad's Tab, nor focus set from code, gave a
    /// `.focusable` field the keyboard's focus (15 Dec 2026).
    func testTheCalendarOpensWithTheKeyboardOnTheChosenDay() {
        launch("date-picker")
        app.buttons["Visit date"].tap()
        let chosen = app.buttons["Monday, May 25, 2026"]
        XCTAssertTrue(chosen.waitForExistence(timeout: 3), "the calendar never opened")
        XCTAssertFalse(within(2) { self.ring(around: "Monday, May 25, 2026") > 0 }, "opened by a tap, a ring round the chosen day")
        app.typeKey(XCUIKeyboardKey.rightArrow, modifierFlags: [])
        XCTAssertTrue(within(3) { self.ring(around: "Tuesday, May 26, 2026") == 4 },
                      "the first arrow did not ring the day after the chosen one")
        XCTAssertEqual(ring(around: "Monday, May 25, 2026"), 0, "the ring stayed on the chosen day")
    }

    /// The ring is the keyboard's, as React's `:focus-visible`: opened by a
    /// tap, no day has it, nor does a day tapped; an arrow key draws it on
    /// the day it moves to. Until 15 Dec 2026 SwiftUI drew it whenever the
    /// grid had the focus, which it takes as it opens, however it opened.
    func testTheRingShowsAfterAKeyNotAfterATap() {
        launch("date-range-picker")
        app.buttons["Start date"].tap()
        let start = app.buttons["Thursday, May 21, 2026"]
        XCTAssertTrue(start.waitForExistence(timeout: 3), "the calendar never opened")
        XCTAssertFalse(within(2) { self.ring(around: "Monday, May 25, 2026", size: 40) > 0 }, "opened by a tap, a ring round the start")
        start.tap()
        XCTAssertTrue(start.exists, "the start closed the calendar")
        XCTAssertFalse(within(2) { self.ring(around: "Thursday, May 21, 2026", size: 40) > 0 }, "a ring round the day tapped")
        app.typeKey(XCUIKeyboardKey.rightArrow, modifierFlags: [])
        XCTAssertTrue(within(3) { self.ring(around: "Friday, May 22, 2026", size: 40) == 4 }, "an arrow drew no ring on the day it moved to")
    }

    /// Opened from the end's field, the keyboard starts on the end's day, as
    /// React's range focuses `[data-day=end]`: the right arrow goes from the
    /// 29th to the 30th. It started on the start's day, the 25th.
    func testTheRangeOpenedFromItsEndStartsTheKeyboardOnTheEnd() {
        launch("date-range-picker")
        app.buttons["End date"].tap()
        XCTAssertTrue(app.buttons["Friday, May 29, 2026"].waitForExistence(timeout: 3), "the calendar never opened")
        app.typeKey(XCUIKeyboardKey.rightArrow, modifierFlags: [])
        XCTAssertTrue(within(3) { self.ring(around: "Saturday, May 30, 2026", size: 40) == 4 },
                      "the arrow did not go from the end's day to the next: rings on the 26th \(ring(around: "Tuesday, May 26, 2026", size: 40))")
    }

    /// A range half chosen is forgotten whenever the panel closes, however
    /// it closes: here the caller, holding `open`, closes it on the start
    /// alone. Opened again, the next day starts a range; it ended the old
    /// one, 21 to 27, when only the picker's own closing forgot it.
    func testAPanelClosedByItsCallerForgetsAHalfChosenRange() {
        launch("date-range-picker-controlled")
        app.buttons["Start date"].tap()
        let start = app.buttons["Thursday, May 21, 2026"]
        XCTAssertTrue(start.waitForExistence(timeout: 3), "the calendar never opened")
        start.tap()
        XCTAssertTrue(gone(start), "the caller's close left the calendar open")
        app.buttons["Start date"].tap()
        let next = app.buttons["Wednesday, May 27, 2026"]
        XCTAssertTrue(next.waitForExistence(timeout: 3), "the calendar never opened again")
        next.tap()
        let started = "range 2026-05-27T12:00:00Z none"
        afterTouch { app.staticTexts["received-events"].label.hasSuffix(started) }
        let events = app.staticTexts["received-events"].label
        XCTAssertTrue(events.hasSuffix(started), "the 27th did not start a range: \(events)")
        XCTAssertFalse(events.contains("2026-05-21T12:00:00Z 2026-05-27T12:00:00Z"), "the half-chosen range was kept: \(events)")
    }

    /// A disabled or read-only picker opens nothing, even held open by its
    /// caller (`open`, `defaultOpen`), as React's `open = !locked && …`.
    func testALockedPickerHeldOpenOpensNothing() {
        continueAfterFailure = true
        for (scenario, panel) in [("date-picker-held-open", "Monday, May 25, 2026"),
                                  ("date-range-picker-held-open", "Monday, May 25, 2026"),
                                  ("time-picker-held-open", "21:00")] {
            launch(scenario)
            XCTAssertFalse(app.buttons[panel].waitForExistence(timeout: 3), "\(scenario): its panel opened")
            app.terminate()
        }
    }

    /// A picker turned disabled while its panel is open closes it: nothing
    /// is left to choose in a field that takes no choice.
    func testAPickerLockedWhileOpenClosesItsPanel() {
        continueAfterFailure = true
        for (scenario, field, panel) in [("date-picker-locks", "Visit date", "Monday, May 25, 2026"),
                                         ("date-range-picker-locks", "Start date", "Monday, May 25, 2026"),
                                         ("time-picker-locks", "Opens at", "21:00")] {
            launch(scenario)
            app.buttons[field].tap()
            let shown = app.buttons[panel]
            XCTAssertTrue(shown.waitForExistence(timeout: 3), "\(scenario): its panel never opened")
            let locked = NSPredicate(format: "label CONTAINS 'locked'")
            let events = app.staticTexts["received-events"]
            XCTAssertEqual(XCTWaiter().wait(for: [expectation(for: locked, evaluatedWith: events)], timeout: 5), .completed,
                           "\(scenario): never locked")
            XCTAssertTrue(gone(shown), "\(scenario): the panel stayed open on a disabled field")
            app.terminate()
        }
    }

    /// At the largest text, a keyboard's arrow to a day out of view scrolls it
    /// into view, as a browser does a focused day: Saturday the 30th is past
    /// the month's right edge, Sunday the 31st under its foot.
    func testAnArrowToADayOutOfViewScrollsItIntoView() {
        launch("date-picker-largest", arguments: ["-UIPreferredContentSizeCategoryName", "UICTContentSizeCategoryAccessibilityXXXL"])
        app.buttons["Visit date"].tap()
        let saturday = app.buttons["Saturday, May 30, 2026"]
        XCTAssertTrue(saturday.waitForExistence(timeout: 3), "the calendar never opened")
        XCTAssertFalse(saturday.isHittable, "Saturday is in view: not the largest text")
        for _ in 0..<5 { app.typeKey(XCUIKeyboardKey.rightArrow, modifierFlags: []) }
        XCTAssertTrue(within(3) { saturday.isHittable }, "the arrows reached Saturday the 30th out of view")
        app.typeKey(XCUIKeyboardKey.rightArrow, modifierFlags: [])
        let sunday = app.buttons["Sunday, May 31, 2026"]
        XCTAssertTrue(within(3) { sunday.isHittable }, "the arrow reached Sunday the 31st out of view")
    }

    /// The time list at the largest text with its field in the middle of the
    /// screen: React's `min(16rem, the room)`, so the whole list is in its
    /// popover, on the screen and off the field, and the chosen time in it.
    /// It kept its 16 rem, taller than the room, and was cut off.
    func testAtTheLargestTextTheTimeListKeepsToItsRoom() {
        launch("time-picker-largest", arguments: ["-UIPreferredContentSizeCategoryName", "UICTContentSizeCategoryAccessibilityXXXL"])
        let field = app.buttons["Opens at"]
        field.tap()
        let chosen = app.buttons["21:00"]
        XCTAssertTrue(chosen.waitForExistence(timeout: 3), "the list never opened")
        let list = app.scrollViews.containing(.button, identifier: "21:00").firstMatch
        XCTAssertTrue(list.exists, "no list:\n\(app.debugDescription)")
        let l = list.frame, f = field.frame, screen = app.frame
        let at = "the list at \(l), the field at \(f), the screen \(screen)"
        XCTAssertGreaterThanOrEqual(l.minY, screen.minY, "\(at): above the screen")
        XCTAssertLessThanOrEqual(l.maxY, screen.maxY, "\(at): below the screen")
        // The system stands a popover on the nearest whole point, so beside a
        // field that ends between two points it is up to a third of one over it.
        XCTAssertTrue(l.maxY <= f.minY + 0.5 || l.minY >= f.maxY - 0.5, "\(at): over its field")
        XCTAssertTrue(within(3) { chosen.isHittable && l.contains(chosen.frame) }, "\(at): the chosen time at \(chosen.frame), out of view")
    }

    /// React's Listbox rings the keyboard's row: an inset 2 of theme/600
    /// once a key moves it, none while the pointer opened it.
    func testTheTimeListRingsTheKeyboardsRow() {
        launch("time-picker")
        app.buttons["Opens at"].tap()
        let chosen = app.buttons["21:00"]
        XCTAssertTrue(chosen.waitForExistence(timeout: 3), "the list never opened")
        XCTAssertFalse(within(2) { self.rowRinged("21:00") }, "opened by a tap, a ring on the chosen row")
        app.typeKey(XCUIKeyboardKey.downArrow, modifierFlags: [])
        XCTAssertTrue(within(3) { self.rowRinged("21:30") }, "the down arrow's row has no ring")
        XCTAssertFalse(rowRinged("21:00"), "the ring stayed on the chosen row")
    }

    /// Whether a list row's inset ring is drawn: theme/600 one point inside
    /// its top edge, in the middle.
    private func rowRinged(_ row: String) -> Bool {
        let frame = app.buttons[row].frame
        let colour = Self.colour(app.screenshot().image, at: CGPoint(x: frame.midX, y: frame.minY + 1), pointsWide: app.frame.width)
        return Self.near(colour, "#1051E8") || Self.near(colour, "#5887F3")
    }

    /// At the largest text the open month is taller and wider than its room:
    /// its panel, in its popover below the field, scrolls down to the last
    /// week, and the month sideways to its Saturdays; a day there is chosen.
    func testAtTheLargestTextTheOpenCalendarScrollsToEveryDay() {
        launch("date-picker-largest", arguments: ["-UIPreferredContentSizeCategoryName", "UICTContentSizeCategoryAccessibilityXXXL"])
        let field = app.buttons["Visit date"]
        field.tap()
        let title = app.staticTexts["May 2026"]
        XCTAssertTrue(title.waitForExistence(timeout: 3), "the calendar never opened")
        XCTAssertTrue(title.isHittable, "the month's title is out of view")
        XCTAssertGreaterThan(title.frame.minY, field.frame.maxY, "the calendar is not below the field")
        let last = app.buttons["Sunday, May 31, 2026"]
        XCTAssertFalse(last.isHittable, "the month fits its room: not the largest text")
        let up = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.8))
        for _ in 0..<6 where !last.isHittable {
            up.press(forDuration: 0.1, thenDragTo: app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.35)))
        }
        XCTAssertTrue(last.isHittable, "the panel does not scroll down to the last week")
        let saturday = app.buttons["Saturday, May 30, 2026"]
        for _ in 0..<6 where !saturday.isHittable {
            let row = last.frame.midY / app.frame.height
            app.coordinate(withNormalizedOffset: CGVector(dx: 0.85, dy: row))
                .press(forDuration: 0.1, thenDragTo: app.coordinate(withNormalizedOffset: CGVector(dx: 0.15, dy: row)))
        }
        XCTAssertTrue(saturday.isHittable, "the month does not scroll sideways to Saturday")
        saturday.tap()
        // Chosen and still open is the calendar's fault; not chosen, the tap
        // never reached the day.
        XCTAssertTrue(gone(saturday), "the calendar is still open: Saturday at \(saturday.frame), \(saturday.isSelected ? "chosen" : "not chosen")")
        received("open|value 2026-05-30T12:00:00Z|close")
    }

    /// How many of the four points 3 outside a day's box (36, a range's 40),
    /// the middle of React's ring, are the ring's theme/600 (light or dark):
    /// 4 round the day with the keyboard, 0 round the rest.
    private func ring(around day: String, size: CGFloat = 36) -> Int {
        let frame = app.buttons[day].frame
        let screen = app.screenshot().image
        let x = size / 2 + 3, y = size / 2 + 3
        let points = [(0.0, -y), (0, y), (-x, 0), (x, 0)].map { CGPoint(x: frame.midX + $0.0, y: frame.midY + $0.1) }
        return points.filter { point in
            let colour = Self.colour(screen, at: point, pointsWide: app.frame.width)
            return Self.near(colour, "#1051E8") || Self.near(colour, "#5887F3")
        }.count
    }

    /// True once `condition` holds, read again until `seconds` have passed.
    private func within(_ seconds: TimeInterval, _ condition: () -> Bool) -> Bool {
        let deadline = Date().addingTimeInterval(seconds)
        repeat {
            if condition() { return true }
            RunLoop.current.run(until: Date().addingTimeInterval(0.1))
        } while Date() < deadline
        return condition()
    }

    /// The whole month in view as the calendar opens, nothing to scroll to,
    /// in its popover below the field: from iOS 18.1 a popover kept on one
    /// side opened above a field at the top of the screen, a sliver showing
    /// the title alone.
    private func assertTheMonthIsInView(below field: XCUIElement, file: StaticString = #filePath, line: UInt = #line) {
        let title = app.staticTexts["May 2026"]
        XCTAssertTrue(title.isHittable, "the month's title", file: file, line: line)
        XCTAssertGreaterThan(title.frame.minY, field.frame.maxY, "the calendar is not below the field", file: file, line: line)
        // The month's first and last weeks, at both ends: April's and June's
        // days are drawn for the eye only, not buttons.
        for day in ["Friday, May 1, 2026", "Saturday, May 2, 2026", "Sunday, May 3, 2026", "Sunday, May 31, 2026",
                    "Saturday, May 30, 2026"] {
            XCTAssertTrue(app.buttons[day].isHittable, "\(day), at an edge of the month, is out of view", file: file, line: line)
        }
    }

    /// Gone within 3 seconds: a popover's exit is animated.
    private func gone(_ element: XCUIElement) -> Bool {
        let closed = NSPredicate(format: "exists == false")
        // Ten seconds, which only a busy runner takes: a list still up three
        // seconds after a letter was typed failed a run on 1 Jan 2027.
        return XCTWaiter().wait(for: [expectation(for: closed, evaluatedWith: element)], timeout: 10) == .completed
    }

    /// The screen's colour at a point, as #RRGGBB in sRGB.
    private static func colour(_ image: UIImage, at point: CGPoint, pointsWide: CGFloat) -> String {
        guard let cg = image.cgImage, let space = CGColorSpace(name: CGColorSpace.sRGB) else { return "none" }
        let scale = CGFloat(cg.width) / pointsWide
        let x = Int((point.x * scale).rounded(.down)), y = Int((point.y * scale).rounded(.down))
        var pixel = [UInt8](repeating: 0, count: 4)
        let drawn: Bool = pixel.withUnsafeMutableBytes { bytes in
            guard let context = CGContext(data: bytes.baseAddress, width: 1, height: 1, bitsPerComponent: 8, bytesPerRow: 4,
                                          space: space, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return false }
            context.draw(cg, in: CGRect(x: -x, y: y - cg.height + 1, width: cg.width, height: cg.height))
            return true
        }
        return drawn ? String(format: "#%02X%02X%02X", pixel[0], pixel[1], pixel[2]) : "none"
    }

    // MARK: GAP-243: the blur behind a map's header

    /// How far a line of the map stands out from the rooms beside it, 0 to 255,
    /// at the edge between the first two rooms of a row.
    private func edgeContrast(at y: CGFloat) -> Int {
        let wide = app.frame.width
        let strip = CGRect(x: wide / 4 - 12, y: y, width: 24, height: 2)
        let found = Self.brightness(app.screenshot().image, in: strip, pointsWide: wide)
        return (found.max() ?? 0) - (found.min() ?? 0)
    }

    /// The system draws the blur only in a running app. The map's lines are
    /// gone under the status bar and 90 below it, whole again past the foot at
    /// 180, and a tap on the blur is the map's. In a map shell as well, whose
    /// map's box starts at the screen's edge.
    func testTheMapHeadersBlurHidesTheMapsLinesAndLetsItsTapsThrough() {
        let bare = "map-header-scrim-bare"
        for (scenario, look) in [(bare, "-light"), ("map-header-scrim", "-light"), ("map-header-scrim", "-dark"), ("map-header-scrim-shell", "-light")] {
            launch(scenario, arguments: [look])
            let name = "\(scenario) \(look)", settings = app.buttons["Settings"]
            XCTAssertTrue(settings.waitForExistence(timeout: 3), name)
            let safeTop = min(settings.frame.minY, app.staticTexts["scrim-words"].frame.minY) - 16
            XCTAssertGreaterThan(safeTop, 20, "\(name): no status bar to cover")
            let covered = [6, safeTop + 90].map(edgeContrast)
            XCTAssertGreaterThan(edgeContrast(at: safeTop + 184), 90, "\(name): the map is not whole past the foot")
            if scenario == bare {
                XCTAssertGreaterThan(covered.min() ?? 0, 90, "\(name): this reads no lines on a bare map")
            } else {
                XCTAssertLessThan(covered.max() ?? 255, 24, "\(name): the map's lines show under the words: \(covered)")
            }
            app.coordinate(withNormalizedOffset: .zero)
                .withOffset(CGVector(dx: app.frame.width * 0.625, dy: safeTop + 90)).tap()
            received("room \(Int((safeTop + 90) / (app.frame.height / 12)))-2")
            app.terminate()
        }
    }

    // MARK: GAP-241 and GAP-246: what is drawn over a camera

    /// The brightness, 0 to 255, in the middle of a 4 by 4 at a point.
    private func brightness(at x: CGFloat, _ y: CGFloat) -> Int {
        let found = Self.brightness(app.screenshot().image, in: CGRect(x: x - 2, y: y - 2, width: 4, height: 4), pointsWide: app.frame.width)
        return found.isEmpty ? -1 : found.sorted()[found.count / 2]
    }

    /// The wall is 89 of 255, so 49 under the dimming: to the screen's top and
    /// bottom edges, under the status bar and the home indicator, and clear in
    /// the square. The close and the action take their taps, and a code that
    /// is read changes the hint and not the square's place.
    func testAScannerDimsTheWholeScreenRoundItsSquareAndItsButtonsTakeTaps() {
        for arguments in [[], ["-dark", "-rtl"]] {
            launch("scanner-viewfinder", arguments: arguments)
            let close = app.buttons["Close the scanner"], square = app.images["Hold the code inside the square"]
            XCTAssertTrue(close.waitForExistence(timeout: 3))
            XCTAssertEqual(square.frame.width, 250, accuracy: 0.5)
            XCTAssertEqual(square.frame.midX, app.frame.midX, accuracy: 0.5)
            for y in [4, app.frame.height - 4, square.frame.minY - 12] {
                XCTAssertEqual(brightness(at: 40, y), 49, accuracy: 4, "\(arguments): not dimmed at \(y)")
            }
            XCTAssertEqual(brightness(at: square.frame.minX + 30, square.frame.midY), 89, accuracy: 4, "\(arguments): the square is dimmed")
            assertTouchTarget(close)
            XCTAssertEqual(close.frame.midX < app.frame.midX, arguments.isEmpty, "\(arguments): the close is not at the start")
            close.tap()
            let before = square.frame
            app.buttons["Enter a code instead"].tap()
            received("close|action")
            XCTAssertTrue(app.staticTexts["Code found."].waitForExistence(timeout: 3))
            XCTAssertEqual(square.frame, before, "\(arguments): the square moved")
            app.terminate()
        }
    }

    /// In a box too low for it all, it scrolls to the action.
    func testAScannerInALowBoxScrollsToItsAction() {
        launch("scanner-viewfinder-low", arguments: ["-UIPreferredContentSizeCategoryName", "UICTContentSizeCategoryAccessibilityL"])
        let square = app.images["Hold the code inside the square"], action = app.buttons["Enter a code instead"]
        XCTAssertTrue(square.waitForExistence(timeout: 3))
        XCTAssertEqual(square.frame.width, 90, accuracy: 0.5)
        let before = square.frame.midY, middle = app.frame.midY
        XCTAssertGreaterThan(action.frame.maxY, middle + 150, "it all fits, so this scrolls nothing")
        for _ in 0..<3 where action.frame.maxY > middle + 150 { square.swipeUp() }
        afterTouch { action.frame.maxY < middle + 150 }
        XCTAssertLessThan(square.frame.midY, before - 10)
        action.tap()
        received("action")
    }

    /// The shutter is 72 to press. Busy from the first press, it is read as
    /// dimmed, hears no second one, and the close still works.
    func testACamerasShutterHearsOnePressWhileItIsBusy() {
        launch("camera-viewfinder")
        let shutter = app.buttons["Take the photo"]
        XCTAssertTrue(shutter.waitForExistence(timeout: 3))
        XCTAssertEqual(app.images["Keep the beacon inside the square"].frame.width, 326, accuracy: 0.5)
        XCTAssertEqual(shutter.frame.width, 72, accuracy: 0.5)
        XCTAssertEqual(shutter.frame.height, 72, accuracy: 0.5)
        XCTAssertTrue(shutter.isEnabled)
        let middle = app.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: shutter.frame.midX, dy: shutter.frame.midY))
        // Its edge, inside the ring and outside the disc, takes the press too.
        middle.withOffset(CGVector(dx: 30, dy: 0)).tap()
        let busy = app.buttons["Taking the photo"]
        XCTAssertTrue(busy.waitForExistence(timeout: 3))
        XCTAssertFalse(busy.isEnabled)
        middle.tap()
        middle.tap()
        app.buttons["Close the camera without a photo"].tap()
        received("shutter|close")
    }

    // MARK: GAP-324: a dot on the control to press

    /// Whether the dot is on the corner of the control, by its middle: theme
    /// 500 there, and not beside it, where a filled control would have it too.
    private func hotspot(on control: XCUIElement, atLeft: Bool = false) -> Bool {
        let frame = control.frame, x = atLeft ? frame.minX : frame.maxX
        let image = XCUIScreen.main.screenshot().image, wide = app.windows.firstMatch.frame.width
        let marks = [(x, frame.minY), (x + 2.5, frame.minY - 1), (x - 2.5, frame.minY + 1)].map {
            Self.colour(image, at: CGPoint(x: $0.0, y: $0.1), pointsWide: wide)
        }
        return marks.allSatisfy { $0 == "#135BEC" } && Self.colour(image, at: CGPoint(x: frame.midX, y: frame.minY + 4), pointsWide: wide) != "#135BEC"
    }

    /// The list is over the page: a press outside it only closes it. A parent
    /// is chosen by its row, and opened by its arrow anywhere in 44 by 44.
    func testATreeSelectsRowIsChosenAndItsArrowOpensIt() {
        for (scenario, rightToLeft) in [("tree-select", false), ("tree-select-rtl", true)] {
            launch(scenario)
            let field = app.buttons["Client type"], retail = app.buttons["Retail"], mall = app.buttons["Mall"]
            XCTAssertTrue(field.waitForExistence(timeout: 3))
            XCTAssertEqual(field.value as? String, "Healthcare, Clinic")
            assertTouchTarget(field)
            field.tap()
            XCTAssertTrue(retail.waitForExistence(timeout: 3), "\(scenario): no list")
            XCTAssertTrue(app.buttons["Clinic"].isSelected, "\(scenario): the choice's branch is open")
            app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.9)).tap()
            XCTAssertTrue(gone(retail), "\(scenario): a press outside closes it")
            received("none")

            field.tap()
            XCTAssertTrue(retail.waitForExistence(timeout: 3))
            // Its row starts 12 in from the panel, and the arrow's 44 at the panel's edge.
            let height = retail.frame.height
            for (across, down) in [(-11, 1), (31, height - 1), (-11, height - 1), (31, 1)] as [(CGFloat, CGFloat)] {
                let was = mall.exists
                retail.coordinate(withNormalizedOffset: CGVector(dx: rightToLeft ? 1 : 0, dy: 0))
                    .withOffset(CGVector(dx: rightToLeft ? -across : across, dy: down)).tap()
                XCTAssertTrue(within(3) { mall.exists != was }, "\(scenario): \(across), \(down) of the arrow is not its own")
            }
            received("none")
            // Its name starts at 32.
            retail.coordinate(withNormalizedOffset: CGVector(dx: rightToLeft ? 1 : 0, dy: 0.5)).withOffset(CGVector(dx: rightToLeft ? -34 : 34, dy: 0)).tap()
            XCTAssertTrue(gone(retail), "\(scenario): a choice closes it")
            received("option_selected|value retail")
            XCTAssertEqual(field.value as? String, "Retail")
            app.terminate()
        }
    }

    /// With `leavesOnly` a press anywhere on a parent opens it, and the choice
    /// it has already closes the list and is no change.
    func testATreeSelectOfLeavesOpensAParentByItsRow() {
        launch("tree-select-leaves")
        let field = app.buttons["Client type"], retail = app.buttons["Retail"], mall = app.buttons["Mall"]
        field.tap()
        XCTAssertTrue(retail.waitForExistence(timeout: 3))
        retail.tap()
        XCTAssertTrue(mall.waitForExistence(timeout: 3))
        app.buttons["Hospital"].tap()
        XCTAssertTrue(mall.exists, "a disabled row closed it")
        app.buttons["Clinic"].tap()
        XCTAssertTrue(gone(mall))
        received("none")
        field.tap()
        XCTAssertTrue(retail.waitForExistence(timeout: 3))
        XCTAssertFalse(mall.exists, "it opens at the choice, with no other branch open")
        retail.tap()
        XCTAssertTrue(mall.waitForExistence(timeout: 3))
        mall.tap()
        received("option_selected|value mall")
        XCTAssertEqual(field.value as? String, "Retail, Mall")
    }

    /// A hardware keyboard goes through the rows from the choice and chooses
    /// none until Space. XCUITest's Return never reaches the app.
    func testAKeyboardGoesThroughATreeSelectsList() {
        launch("tree-select")
        let field = app.buttons["Client type"], retail = app.buttons["Retail"], mall = app.buttons["Mall"]
        field.tap()
        XCTAssertTrue(retail.waitForExistence(timeout: 3))
        // From Clinic, past Hospital, which is disabled.
        app.typeKey(.downArrow, modifierFlags: [])
        app.typeKey(.rightArrow, modifierFlags: [])
        XCTAssertTrue(mall.waitForExistence(timeout: 3), "Right opens the branch the arrow went to")
        received("none")
        escape()
        XCTAssertTrue(gone(retail), "Escape closes it")
        received("none")
        field.tap()
        XCTAssertTrue(retail.waitForExistence(timeout: 3))
        app.typeKey(.downArrow, modifierFlags: [])
        app.typeKey(" ", modifierFlags: [])
        XCTAssertTrue(gone(retail), "Space chooses")
        received("option_selected|value retail")
    }

    /// It is over the tour's dim, takes no press of the control's, and goes
    /// with the step.
    func testAHotspotIsOnTheControlATourWaitsFor() {
        for (scenario, atLeft) in [("hotspot", false), ("hotspot-rtl", true)] {
            launch(scenario)
            let room = app.buttons["Draw a room"].firstMatch
            XCTAssertTrue(room.waitForExistence(timeout: 3))
            Thread.sleep(forTimeInterval: 0.6)
            XCTAssertTrue(hotspot(on: room, atLeft: atLeft), "\(scenario): no dot on the control's corner")
            XCTAssertFalse(hotspot(on: room, atLeft: !atLeft), "\(scenario): the dot is at the wrong end")
            room.coordinate(withNormalizedOffset: CGVector(dx: atLeft ? 0 : 1, dy: 0)).withOffset(CGVector(dx: atLeft ? 3 : -3, dy: 3)).tap()
            received("room")
            Thread.sleep(forTimeInterval: 0.6)
            XCTAssertFalse(hotspot(on: room, atLeft: atLeft), "\(scenario): the dot stayed after the step")
            app.terminate()
        }
    }

    /// It goes with its control, is not drawn once that has scrolled out of
    /// its list, and a sheet covers it.
    func testAHotspotScrollsWithItsListAndIsUnderASheet() {
        launch("hotspot-list")
        let room = app.buttons["Draw a room"].firstMatch
        XCTAssertTrue(room.waitForExistence(timeout: 3))
        XCTAssertTrue(hotspot(on: room))
        let list = app.scrollViews.firstMatch, start = room.frame.minY
        list.coordinate(withNormalizedOffset: CGVector(dx: 0.2, dy: 0.7)).press(forDuration: 0.05, thenDragTo:
            list.coordinate(withNormalizedOffset: CGVector(dx: 0.2, dy: 0.5)), withVelocity: .slow, thenHoldForDuration: 0.4)
        XCTAssertLessThan(room.frame.minY, start - 30, "the list has not moved")
        XCTAssertTrue(hotspot(on: room), "the dot was left behind")
        app.buttons["Sheet"].tap()
        XCTAssertTrue(app.buttons["Close"].waitForExistence(timeout: 3))
        Thread.sleep(forTimeInterval: 0.6)
        XCTAssertFalse(hotspot(on: room), "the dot is over the sheet")
        app.buttons["Close"].tap()
        XCTAssertTrue(gone(app.buttons["Close"]))
        XCTAssertTrue(hotspot(on: room), "the dot did not come back")
        list.swipeUp()
        Thread.sleep(forTimeInterval: 1)
        let image = XCUIScreen.main.screenshot().image, wide = app.windows.firstMatch.frame.width
        for y in stride(from: 60, to: list.frame.maxY, by: 2) {
            XCTAssertNotEqual(Self.colour(image, at: CGPoint(x: room.frame.maxX, y: y), pointsWide: wide), "#135BEC", "a dot at \(y), its control scrolled out")
        }
    }

    // MARK: GAP-384: Popover opens on React's side

    /// GAP-384: Kozmos's Popover opens on React's side of its anchor: `top`
    /// above it, `bottom` below, `left` to its left and `right` to its right,
    /// physical as React's (Radix) are, so the same left and right right to
    /// left, set by SwiftUI's environment or by the app itself (the system's
    /// right-to-left arguments, as an app in Arabic runs). Read off the
    /// screen: the popover's body wholly beyond the anchor's edge on its
    /// side, and across it on the other axis. Until 15 Dec 2026 `top` opened
    /// below and `bottom` above: SwiftUI's arrow edge on iOS names the arrow.
    func testEachPopoverSideOpensOnReactsSide() {
        let rightToLeftApp = ["-AppleTextDirection", "YES", "-NSForceRightToLeftWritingDirection", "YES"]
        let cases: [(scenario: String, arguments: [String], side: String, direction: String)] = [
            ("popover-top", [], "top", "left to right"),
            ("popover-bottom", [], "bottom", "left to right"),
            ("popover-left", [], "left", "left to right"),
            ("popover-right", [], "right", "left to right"),
            ("popover-left-rtl", [], "left", "right to left"),
            ("popover-right-rtl", [], "right", "right to left"),
            ("popover-left", rightToLeftApp, "left", "right to left"),
            ("popover-right", rightToLeftApp, "right", "right to left"),
        ]
        // Each case its own launch, so one that fails does not stop the rest.
        continueAfterFailure = true
        for (scenario, arguments, side, direction) in cases {
            let name = "\(scenario)\(arguments.isEmpty ? "" : ", the app right to left")"
            launch(scenario, arguments: arguments)
            XCTAssertEqual(app.staticTexts["popover-direction"].label, direction, "\(name): laid out \(direction)")
            let anchor = app.buttons["Anchor"]
            XCTAssertTrue(anchor.waitForExistence(timeout: 5), "\(name): no anchor")
            let a = anchor.frame
            anchor.tap()
            let body = app.staticTexts["popover-body"]
            XCTAssertTrue(body.waitForExistence(timeout: 5), "\(name): no popover")
            let b = body.frame
            let at = "\(name): the body at \(b), the anchor at \(a)"
            switch side {
            case "top":
                XCTAssertLessThanOrEqual(b.maxY, a.minY, "\(at): not above")
                XCTAssertTrue(b.minX < a.maxX && b.maxX > a.minX, "\(at): not across it")
            case "bottom":
                XCTAssertGreaterThanOrEqual(b.minY, a.maxY, "\(at): not below")
                XCTAssertTrue(b.minX < a.maxX && b.maxX > a.minX, "\(at): not across it")
            case "left":
                XCTAssertLessThanOrEqual(b.maxX, a.minX, "\(at): not to its left")
                XCTAssertTrue(b.minY < a.maxY && b.maxY > a.minY, "\(at): not beside it")
            default:
                XCTAssertGreaterThanOrEqual(b.minX, a.maxX, "\(at): not to its right")
                XCTAssertTrue(b.minY < a.maxY && b.maxY > a.minY, "\(at): not beside it")
            }
            app.terminate()
        }
    }

    /// GAP-385: a popover whose side has no room for it opens on the opposite
    /// side, whole, as React's flips (Radix), left to right, right to left, and
    /// held open as it appears; with room on neither it opens where there is
    /// more. One whose side has room keeps it: the test above.
    func testAPopoverWithNoRoomOnItsSideOpensOnTheOther() {
        continueAfterFailure = true
        for scenario in ["popover-top-edge", "popover-bottom-edge", "popover-left-edge", "popover-right-edge",
                         "popover-left-edge-rtl", "popover-right-edge-rtl", "popover-top-edge-held", "popover-top-edge-tall"] {
            launch(scenario)
            let anchor = app.buttons["Anchor"]
            let body = app.descendants(matching: .any).matching(identifier: "popover-body").firstMatch
            var a = CGRect.null
            if scenario.hasSuffix("-held") {
                // Behind the popover, the anchor is no element: its place is
                // the same as in the scenario that opens by a tap.
                a = CGRect(x: 0, y: 0, width: 402, height: 60)
            } else {
                XCTAssertTrue(anchor.waitForExistence(timeout: 5), "\(scenario): no anchor")
                a = anchor.frame
                anchor.tap()
            }
            XCTAssertTrue(body.waitForExistence(timeout: 5), "\(scenario): no popover")
            // A body taller than its room runs out of it both ways: its middle.
            let b = scenario.hasSuffix("-tall") ? CGRect(x: body.frame.midX, y: body.frame.midY, width: 0, height: 0) : body.frame
            let at = "\(scenario): the body at \(b), the anchor at \(a)"
            switch scenario.split(separator: "-")[1] {
            case "top": XCTAssertGreaterThanOrEqual(b.minY, a.maxY, "\(at): not below")
            case "bottom": XCTAssertLessThanOrEqual(b.maxY, a.minY, "\(at): not above")
            case "left": XCTAssertGreaterThanOrEqual(b.minX, a.maxX, "\(at): not to its right")
            default: XCTAssertLessThanOrEqual(b.maxX, a.minX, "\(at): not to its left")
            }
            if !scenario.hasSuffix("-tall") { XCTAssertEqual(b.height, 200, accuracy: 1, "\(at): squashed") }
            app.terminate()
        }
    }

    // MARK: Decision 132: Search's clear, NumberInput's unit, Slider's readout

    /// GAP-161: the clear empties the field through its binding, tells the
    /// product, sends `search_cleared`, and the field has the keyboard again.
    func testSearchClearEmptiesTheFieldAndKeepsTheKeyboardInIt() {
        launch("search-clear")
        let clear = app.buttons["Clear search"]
        XCTAssertTrue(clear.exists)
        assertTouchTarget(clear)
        clear.tap()
        received("clear|search_cleared")
        XCTAssertEqual(app.staticTexts["search-query"].label, "empty")
        XCTAssertFalse(app.buttons["Clear search"].exists, "the clear is drawn on an empty field")
        let field = app.textFields.firstMatch
        XCTAssertEqual(field.value(forKey: "hasKeyboardFocus") as? Bool, true, "the field lost the focus")
    }

    /// GAP-161: Escape from a hardware keyboard clears a clearable Search
    /// that holds text, as its clear does, and keeps the key; in an empty one
    /// it is left to what holds the field.
    func testEscapeClearsAClearableSearchAndLeavesAnEmptyOneAlone() {
        launch("search-escape")
        // In the empty field first: nothing clears, the full field included,
        // so Escape is no shortcut of the screen's.
        app.textFields["Empty search"].tap()
        escape()
        XCTAssertEqual(app.staticTexts["search-query"].label, "Gate 12")
        XCTAssertEqual(app.staticTexts["escape-events"].label, "none")
        app.textFields["Full search"].tap()
        escape()
        XCTAssertEqual(app.staticTexts["search-query"].label, "empty", "after Escape; the app heard: \(heardKeys())")
        XCTAssertEqual(app.staticTexts["escape-events"].label, "clear full")
        XCTAssertEqual(app.textFields["Full search"].value(forKey: "hasKeyboardFocus") as? Bool, true,
                       "the field lost the focus")
    }

    /// The Escape key, as UIKit gives it to an app. XCUITest's
    /// `XCUIKeyboardKey.escape` never reaches the app on the iOS simulator
    /// (measured on 26.5: no press arrives, where every letter does); its
    /// Command-period does, as `UIKeyCommand.inputEscape`, the input the
    /// hardware Escape key sends and the one `onKeyPress(.escape)` hears.
    ///
    /// The End key goes first and edits nothing. The first hardware key after
    /// the field takes the focus switches the system into hardware-keyboard
    /// mode and loses its modifiers on the way: Command-period sent alone
    /// reaches the field as a bare "." (measured 15 Nov on a starved
    /// simulator, 20 runs of 20; with End first, 20 of 20 heard Escape). The
    /// fixture keeps the on-screen keyboard down (`KeyEventLog`), as a
    /// hardware keyboard does: while it was up, it could come back between
    /// End and Command-period, and Command-period was spent on the switch
    /// again (`press . to UITextField`, then `kb willShow`), which is how
    /// these tests failed on CI, 13–15 Nov.
    private func escape() {
        app.typeKey(XCUIKeyboardKey.end, modifierFlags: [])
        app.typeKey(".", modifierFlags: [.command])
    }

    /// In a sheet, Escape in a Search that holds text clears it and the
    /// sheet stays up; Escape in the emptied field then dismisses the sheet.
    func testEscapeInASheetsSearchClearsItAndKeepsTheSheet() {
        escapeInPresentation("search-escape-sheet")
    }

    /// In a popover, the same: cleared and kept, then dismissed.
    func testEscapeInAPopoversSearchClearsItAndKeepsThePopover() {
        escapeInPresentation("search-escape-popover")
    }

    /// What the app heard: each key press, the responder it went to, and the
    /// on-screen keyboard's moves (the fixture's `key-events`).
    private func heardKeys() -> String {
        let keys = app.staticTexts["key-events"]
        return keys.exists ? keys.label : "no key log on screen"
    }

    private func escapeInPresentation(_ scenario: String, file: StaticString = #filePath, line: UInt = #line) {
        launch(scenario)
        app.buttons["Open"].tap()
        let field = app.textFields["Full search"]
        XCTAssertTrue(field.waitForExistence(timeout: 3), "nothing presented", file: file, line: line)
        field.tap()
        // The Escape is the field's only while the field has the focus. On a
        // CI simulator a tap is sometimes lost (8 Nov ruling: re-run, no
        // retry): say so, rather than "none" after Escape, which read as
        // Escape not clearing (13–15 Nov, three times).
        let focused = expectation(for: NSPredicate(format: "hasKeyboardFocus == true"), evaluatedWith: field)
        guard XCTWaiter().wait(for: [focused], timeout: 2) == .completed else {
            XCTFail("the tap on the field never focused it: a lost tap, not Escape", file: file, line: line)
            return
        }
        escape()
        let events = app.staticTexts["escape-events"]
        let shown = events.waitForExistence(timeout: 1)
        let report = shown ? events.label : "gone; presenter: " + app.staticTexts["presenter-events"].label
        XCTAssertEqual(report, "clear full", "after Escape; the app heard: \(heardKeys())", file: file, line: line)
        XCTAssertEqual(app.staticTexts["search-query"].label, "empty", file: file, line: line)
        XCTAssertEqual(field.value(forKey: "hasKeyboardFocus") as? Bool, true,
                       "the field lost the focus", file: file, line: line)
        // A second Escape, the field now empty, is the presentation's: it
        // dismisses the sheet or the popover, as it does with no Search in it.
        escape()
        XCTAssertFalse(app.staticTexts["escape-events"].waitForExistence(timeout: 1),
                       "Escape in the empty field did not reach the presentation", file: file, line: line)
        XCTAssertEqual(app.staticTexts["presenter-events"].label, "clear full|dismissed", file: file, line: line)
    }

    /// GAP-098: an empty field with a unit says nothing of the unit: no
    /// "metres" with no value, on the field or beside it.
    func testAnEmptyNumberInputSaysNothingOfItsUnit() {
        launch("number-unit-empty")
        let value = app.textFields.firstMatch.value as? String ?? ""
        XCTAssertFalse(value.contains("metres"), "the empty field says \(value)")
        let said = inspectedField()
        XCTAssertFalse(said.contains { $0.contains("metres") || $0 == "m" }, "the unit is heard: \(said)")
    }

    /// GAP-098: VoiceOver hears the unit after the value, by its spoken name,
    /// once: the drawn "m" is no element of its own.
    func testNumberInputsUnitIsHeardAfterTheValue() {
        launch("number-unit")
        XCTAssertEqual(app.textFields.firstMatch.value as? String, "15 metres")
        // XCUI's `exists` counts accessibility-hidden views: the app reads the tree VoiceOver walks.
        let said = inspectedField()
        XCTAssertFalse(said.contains("m"), "the drawn unit is heard on its own: \(said)")
    }

    /// GAP-163: the slider says the formatted value; the readout beside it,
    /// drawn the same, is not said again.
    func testSliderReadoutIsHeardOnceFromTheSlider() {
        launch("slider-readout")
        XCTAssertEqual(app.sliders["Floor-plan opacity"].value as? String, "60 %")
        let said = inspectedField()
        XCTAssertFalse(said.contains("60 %"), "the readout is heard on its own: \(said)")
        XCTAssertEqual(said.filter { $0 == "Floor-plan opacity" }.count, 1, "the slider's name is heard \(said)")
    }

    // MARK: Sliders (GAP-454, GAP-568)

    /// Where a slider's thumb is, by its value: its middle goes from 10 in to
    /// 10 short of the far end.
    private func thumb(_ slider: XCUIElement, _ value: CGFloat, beside: CGVector = .zero) -> XCUICoordinate {
        let from = 10 + (slider.frame.width - 20) * value / 100
        return slider.coordinate(withNormalizedOffset: CGVector(dx: 0, dy: 0.5)).withOffset(CGVector(dx: from + beside.dx, dy: beside.dy))
    }

    private func number(_ slider: XCUIElement) -> Int {
        Int((slider.value as? String ?? "").trimmingCharacters(in: CharacterSet(charactersIn: "%"))) ?? -1
    }

    /// Whether a bubble stands over a slider's thumb: its line, half a point
    /// up its foot, is not the page. XCUI has no element for it, as VoiceOver
    /// has none.
    private func hasBubble(_ slider: XCUIElement, over value: CGFloat) -> Bool {
        let screen = app.screenshot().image, frame = slider.frame
        func colour(_ value: CGFloat) -> String {
            Self.colour(screen, at: CGPoint(x: frame.minX + 10 + (frame.width - 20) * value / 100, y: frame.midY - 16.5), pointsWide: app.frame.width)
        }
        return colour(value) != colour(value > 50 ? 20 : 80)
    }

    /// A drag moves it, wherever in its 44 the finger came down, keeping its
    /// distance, and tells the app once.
    func testASliderIsDraggedAndTellsItsAppOnce() {
        launch("sliders")
        let volume = app.sliders["Volume"]
        XCTAssertEqual(volume.frame.height, 44, accuracy: 0.5)
        thumb(volume, 50, beside: CGVector(dx: 15, dy: 18))
            .press(forDuration: 0.05, thenDragTo: thumb(volume, 80, beside: CGVector(dx: 15, dy: 60)), withVelocity: .slow, thenHoldForDuration: 0.1)
        afterTouch { number(volume) != 50 }
        XCTAssertEqual(number(volume), 80, accuracy: 1, "a drag of 30 hundredths")
        received("volume \(number(volume))")
        // Past the end it is at the end.
        thumb(volume, CGFloat(number(volume))).press(forDuration: 0.05, thenDragTo: thumb(volume, 130))
        received("volume 80|volume 100")
        // By tens, read from the right: to the left is more.
        let depth = app.sliders["Depth"]
        thumb(depth, 50).press(forDuration: 0.05, thenDragTo: thumb(depth, 28), withVelocity: .slow, thenHoldForDuration: 0.1)
        received("volume 80|volume 100|depth 70")
    }

    /// GAP-568: a press 21 from the thumb's middle brings it, and one 21 over
    /// the track does; one on the thumb moves and tells nothing.
    func testAPressBesideASlidersThumbBringsIt() {
        launch("sliders")
        let volume = app.sliders["Volume"], width = volume.frame.width - 20
        thumb(volume, 50, beside: CGVector(dx: 8, dy: 0)).tap()
        thumb(volume, 50, beside: CGVector(dx: 21, dy: 0)).tap()
        afterTouch { number(volume) != 50 }
        XCTAssertEqual(CGFloat(number(volume)), 50 + 2100 / width, accuracy: 1)
        let once = "volume \(number(volume))"
        received(once)
        for over in [-21, 21] as [CGFloat] {
            thumb(volume, over < 0 ? 20 : 90, beside: CGVector(dx: 0, dy: over)).tap()
            afterTouch { number(volume) == (over < 0 ? 20 : 90) }
        }
        received("\(once)|volume 20|volume 90")
    }

    /// A finger that comes down on a slider and goes up or down scrolls the
    /// page, and the slider stays as it was.
    func testAScrollThatBeginsOnASliderScrollsThePage() {
        launch("sliders")
        let volume = app.sliders["Volume"], price = app.sliders["Least"], top = price.frame.minY
        for (slider, value) in [(price, nil), (volume, 50)] as [(XCUIElement, CGFloat?)] {
            let start = value.map { thumb(slider, $0) } ?? slider.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
            let by: CGFloat = slider == price ? -60 : 60
            start.press(forDuration: 0.05, thenDragTo: start.withOffset(CGVector(dx: 3, dy: by)), withVelocity: .slow, thenHoldForDuration: 0.2)
            if slider == price {
                afterTouch { price.frame.minY < top - 20 }
                XCTAssertLessThan(price.frame.minY, top - 20, "the page did not scroll")
            } else {
                afterTouch { price.frame.minY > top - 20 }
                XCTAssertGreaterThan(price.frame.minY, top - 20, "the page did not scroll back")
            }
        }
        XCTAssertEqual(number(volume), 50)
        XCTAssertEqual(number(price), 30)
        received("none")
        // It is a slider still.
        thumb(volume, 50).press(forDuration: 0.05, thenDragTo: thumb(volume, 70), withVelocity: .slow, thenHoldForDuration: 0.1)
        received("volume \(number(volume))")
    }

    /// A thumb dragged at its neighbour stops there and stays the one it is;
    /// two on one point come apart whichever way the finger goes.
    func testTwoThumbsThatMeet() {
        launch("sliders")
        let least = app.sliders["Least"], most = app.sliders["Most"], volume = app.sliders["Volume"]
        /// A place on the price's track: its thumbs are 44 wide each, and it is as wide as the volume's.
        func at(_ value: CGFloat, on slider: XCUIElement) -> XCUICoordinate {
            volume.coordinate(withNormalizedOffset: .zero)
                .withOffset(CGVector(dx: 10 + (volume.frame.width - 20) * value / 100, dy: slider.frame.midY - volume.frame.minY))
        }
        at(30, on: least).press(forDuration: 0.05, thenDragTo: at(90, on: least), withVelocity: .slow, thenHoldForDuration: 0.1)
        received("price 70 70")
        XCTAssertEqual([number(least), number(most)], [70, 70])
        at(70, on: least).press(forDuration: 0.05, thenDragTo: at(40, on: least), withVelocity: .slow, thenHoldForDuration: 0.1)
        afterTouch { number(least) < 70 }
        XCTAssertEqual(number(least), 40, accuracy: 1)
        XCTAssertEqual(number(most), 70)
        let first = app.sliders["First"], second = app.sliders["Second"]
        at(50, on: first).press(forDuration: 0.05, thenDragTo: at(80, on: first), withVelocity: .slow, thenHoldForDuration: 0.1)
        afterTouch { number(second) > 50 }
        XCTAssertEqual(number(second), 80, accuracy: 1)
        XCTAssertEqual(number(first), 50)
        received("price 70 70|price \(number(least)) 70|meet 50 \(number(second))")
    }

    /// A hardware keyboard's arrows: each key moves it by a step, or by a
    /// hundredth, and is told; right is less where it is read from the right.
    /// The one that has the keyboard shows its value in its bubble.
    func testAKeyboardMovesASlider() {
        launch("sliders")
        let volume = app.sliders["Volume"], depth = app.sliders["Depth"]
        XCTAssertFalse(hasBubble(volume, over: 50), "a bubble with nothing on the thumb")
        app.buttons["Keyboard to volume"].tap()
        XCTAssertTrue(within(3) { hasBubble(volume, over: 50) }, "no bubble on the thumb that has the keyboard")
        app.typeKey(XCUIKeyboardKey.rightArrow, modifierFlags: [])
        app.typeKey(XCUIKeyboardKey.upArrow, modifierFlags: [.shift])
        app.typeKey(XCUIKeyboardKey.leftArrow, modifierFlags: [])
        received("volume 51|volume 61|volume 60")
        XCTAssertEqual(number(volume), 60)
        app.buttons["Keyboard to depth"].tap()
        XCTAssertTrue(within(3) { !hasBubble(volume, over: 60) }, "the bubble stayed on the thumb the keyboard left")
        app.typeKey(XCUIKeyboardKey.rightArrow, modifierFlags: [])
        app.typeKey(XCUIKeyboardKey.upArrow, modifierFlags: [])
        app.typeKey(XCUIKeyboardKey.upArrow, modifierFlags: [])
        received("volume 51|volume 61|volume 60|depth 40|depth 50|depth 60")
        XCTAssertEqual(number(depth), 60)
    }

    // MARK: Charts (GAP-038)

    /// A chart, which VoiceOver is given as one value: its name comes first.
    private func chart(_ name: String) -> XCUIElement {
        app.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", name + ". ")).firstMatch
    }

    /// A point from a chart's left and top.
    private func at(_ x: CGFloat, _ y: CGFloat, in chart: XCUIElement) -> XCUICoordinate {
        chart.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: x, dy: y))
    }

    /// The middle of one of seven standing bars: its axis's numbers take 41.
    private func bar(_ step: Int, in chart: XCUIElement, turned: Bool = false) -> CGFloat {
        let x = 41 + (chart.frame.width - 41) * (CGFloat(step) + 0.5) / 7
        return turned ? chart.frame.width - x : x
    }

    /// Whether a standing bar is being read: what is over it, in the plot, is
    /// not the page. XCUI has no element for what a step says, as VoiceOver has
    /// none.
    private func isRead(_ step: Int, in chart: XCUIElement) -> Bool {
        let screen = app.screenshot().image, frame = chart.frame
        func colour(_ point: CGPoint) -> String { Self.colour(screen, at: point, pointsWide: app.frame.width) }
        // 15 from the bar's middle, past the bar and inside its band, on the side the words are not.
        let x = frame.minX + bar(step, in: chart) + (step > 3 ? 15 : -15)
        return colour(CGPoint(x: x, y: frame.minY + 60)) != colour(CGPoint(x: frame.minX - 10, y: frame.minY + 60))
    }

    private func says(_ chart: XCUIElement, _ words: String, _ message: String = "", file: StaticString = #filePath, line: UInt = #line) {
        afterTouch { chart.value as? String == words }
        XCTAssertEqual(chart.value as? String, words, message, file: file, line: line)
    }

    /// A finger reads the step under it, or whose name is; what it read stays
    /// until a press elsewhere.
    func testAFingerReadsAChart() {
        launch("charts")
        let bars = chart("Standing")
        says(bars, "Mon: 820")
        XCTAssertFalse(isRead(4, in: bars), "read before a finger is on it")
        at(bar(4, in: bars), 100, in: bars).tap()
        says(bars, "Fri: 1,260")
        XCTAssertTrue(within(2) { isRead(4, in: bars) }, "nothing round the bar it reads")
        at(bar(6, in: bars), 198, in: bars).tap()
        says(bars, "Sun: 410", "on a step's name")
        at(bar(0, in: bars), 100, in: bars)
            .press(forDuration: 0.05, thenDragTo: at(bar(5, in: bars), 112, in: bars), withVelocity: .slow, thenHoldForDuration: 0.1)
        says(bars, "Sat: 640", "drawn across")
        XCTAssertTrue(isRead(5, in: bars), "what it read did not stay")
        app.staticTexts["received-events"].tap()
        XCTAssertTrue(within(2) { !isRead(5, in: bars) }, "a press past the chart did not end it")
        says(bars, "Sat: 640")

        // The next ones are further down.
        let turned = chart("Turned"), start = at(230, 72, in: chart("Donut"))
        start.press(forDuration: 0.05, thenDragTo: start.withOffset(CGVector(dx: 0, dy: -300)), withVelocity: .slow, thenHoldForDuration: 0.2)
        at(bar(4, in: turned, turned: true), 100, in: turned).tap()
        says(turned, "Fri: 1,260", "right to left")
        let lying = chart("Lying")
        at(150, 34 * 2 + 17, in: lying).tap()
        says(lying, "Wed: 1,010")
    }

    /// One that goes up or down scrolls the page, and reads nothing.
    func testAScrollThatBeginsOnAChartScrollsThePage() {
        launch("charts")
        let bars = chart("Standing"), top = bars.frame.minY, start = at(bar(4, in: bars), 150, in: bars)
        start.press(forDuration: 0.05, thenDragTo: start.withOffset(CGVector(dx: 3, dy: -60)), withVelocity: .slow, thenHoldForDuration: 0.2)
        afterTouch { bars.frame.minY < top - 20 }
        XCTAssertLessThan(bars.frame.minY, top - 20, "the page did not scroll")
        XCTAssertFalse(isRead(4, in: bars), "it read what the finger came down on")
    }

    /// Its ring and its names are pressed; its middle is none of them.
    func testAFingerReadsADonut() {
        launch("charts")
        let donut = chart("Donut")
        says(donut, "Published: 11, 55%")
        // The ring is 144 across, and its names are under it, 32 each.
        at(12, 90, in: donut).tap()
        says(donut, "In review: 4, 20%")
        at(200, 144 + 16 + 3 * 32 + 16, in: donut).tap()
        says(donut, "Not started: 3, 15%")
    }

    /// The arrows, from one Tab stop; Escape is its own while it says a step.
    func testAKeyboardReadsAChart() {
        launch("charts")
        let bars = chart("Standing"), donut = chart("Donut"), turned = chart("Turned")
        app.buttons["Keyboard to standing"].tap()
        XCTAssertTrue(within(3) { isRead(0, in: bars) }, "the step it is on is not read as it is reached")
        app.typeKey(XCUIKeyboardKey.rightArrow, modifierFlags: [])
        app.typeKey(XCUIKeyboardKey.rightArrow, modifierFlags: [])
        app.typeKey(XCUIKeyboardKey.leftArrow, modifierFlags: [])
        says(bars, "Tue: 940")
        XCTAssertTrue(within(2) { isRead(1, in: bars) })
        escape()
        XCTAssertTrue(within(2) { !isRead(1, in: bars) }, "Escape did not end it")
        app.buttons["Keyboard to donut"].tap()
        app.typeKey(XCUIKeyboardKey.downArrow, modifierFlags: [])
        says(donut, "In review: 4, 20%")
        app.buttons["Keyboard to turned"].tap()
        app.typeKey(XCUIKeyboardKey.leftArrow, modifierFlags: [])
        says(turned, "Tue: 940", "right to left the next is on the left")
    }

    /// GAP-375: a labelled Textarea and Search are named by their label, as
    /// React's `<label htmlFor>` names the field, with words typed in them.
    /// The text area had no name at all, and the search was named by its
    /// placeholder, its label a caption beside it. A search with no label is
    /// named as it was. The label is the element's name and the typed words
    /// its value, each its own: VoiceOver says the name, then the words, and
    /// the name never stands in for them. An empty labelled search still
    /// gives VoiceOver its placeholder, after its name (review of N3).
    func testALabelledTextareaAndSearchAreNamedByTheirLabels() {
        launch("field-names")
        let area = app.textViews["Feedback"]
        XCTAssertTrue(area.waitForExistence(timeout: 3),
                      "the text area is not named Feedback: \(app.textViews.allElementsBoundByIndex.map(\.label))")
        XCTAssertEqual(area.label, "Feedback", "the text area's name")
        XCTAssertEqual(area.value as? String, "The lift was out", "the text area's value is not its words")
        let search = app.textFields["Destination"]
        XCTAssertTrue(search.exists, "the search is not named Destination: \(app.textFields.allElementsBoundByIndex.map(\.label))")
        XCTAssertEqual(search.label, "Destination", "the search's name")
        XCTAssertEqual(search.value as? String, "Gate 12", "the search's value is not its words")
        XCTAssertEqual(app.textFields.count, 3, "the three searches are not three fields")
        XCTAssertNotEqual(app.textFields.element(boundBy: 1).label, "Destination", "the unlabelled search took the label")
        XCTAssertEqual(app.textFields.element(boundBy: 1).placeholderValue, "Search venue",
                       "the unlabelled search's placeholder, which names it as before")
        let empty = app.textFields["Gate"]
        XCTAssertTrue(empty.exists, "the empty search is not named Gate: \(app.textFields.allElementsBoundByIndex.map(\.label))")
        XCTAssertEqual(empty.placeholderValue, "Search gates", "the empty labelled search's placeholder, as VoiceOver is given it")
    }

    /// GAP-549: an empty field's hint is drawn in Kozmos's colour, not the
    /// system's, and VoiceOver is given what it was: these are the names,
    /// values and hints read before the colour was set, but the labelled
    /// Input's name, which was none (GAP-492).
    func testAnEmptyFieldsNameAndHintAreWhatTheyWere() {
        launch("field-hint-names")
        XCTAssertTrue(app.textFields.firstMatch.waitForExistence(timeout: 3))
        let fields = app.textFields.allElementsBoundByIndex + app.secureTextFields.allElementsBoundByIndex
        XCTAssertEqual(fields.map { "\($0.label)=\($0.value as? String ?? "no value")=\($0.placeholderValue ?? "no hint")" }, [
            "=Input hint=Input hint", "Name=Named input hint=Named input hint", "=Multiple values=Multiple values",
            "=Shown password hint=Shown password hint", "=Number hint=Number hint", "=Search hint=Search hint",
            "Gate=Named search hint=Named search hint", "=Search bar hint=Search bar hint",
            "Combobox hint=Combobox hint=Combobox hint", "=Multi-select hint=Multi-select hint",
            "Chip input hint=Chip input hint=Chip input hint", "=Password hint=Password hint",
        ], "each field's name=value=hint")
    }

    /// GAP-394: each part in error says its words on what VoiceOver lands on,
    /// right after its name and value, whatever the reader's "Speak Hints"
    /// setting: as custom content at high importance, never as its hint,
    /// which VoiceOver says last and, with hints off, not at all. The text
    /// fields, the fields that open a list, the slider, each option of a
    /// SegmentedControl, Select's trigger and FileUpload's button. XCUI reads
    /// neither: the app reports what VoiceOver is given, each
    /// `name=hint=always said`.
    func testEachPartInErrorSaysItsWordsWhateverTheHintsSetting() {
        for (scenario, heard) in [
            ("field-errors-text", ["Name=Required=Error: Enter a name.", "Name=Read only=Error: Not a name.",
                                   "Password==Error: Too short.", "Width==Error: Too wide.",
                                   "Feedback==Error: Tell us what happened.", "Destination==Error: No place matches."]),
            ("field-errors-fields", ["Type==Error: Choose a type.", "Types==Error: Choose two.", "Tags==Error: Add a tag.",
                                     "Code=6 digits=Error: Wrong code.", "Level==Error: Choose a level.",
                                     "Opens on==Error: The venue is closed.", "Language, English==Error: Not changed."]),
            ("field-errors-controls", ["Opacity==Error: Keep it at a half or less.", "Walk==Error: This route is step-free.",
                                       "Stairs==Error: This route is step-free.", "Add plan==Error: Upload the signed plan."]),
        ] {
            launch(scenario)
            let said = inspectedField()
            for line in heard {
                XCTAssertTrue(said.contains(line), "\(scenario): not heard \(line), in \(said)")
            }
        }
    }

    /// GAP-493: a FieldWrapper that does not draw its label still names the
    /// field in it, as React's hidden `<label htmlFor>` does, and the label
    /// is heard once, on the field. A field with a label of its own keeps
    /// it, and one of the app's own Kozmos cannot name: each has the wrapper's
    /// said right before it.
    func testAWrappersHiddenLabelNamesItsField() {
        launch("field-hidden-label")
        XCTAssertTrue(app.textFields.firstMatch.waitForExistence(timeout: 3))
        let named: [(String, XCUIElementQuery)] = [
            ("Name", app.textFields), ("Password", app.secureTextFields), ("Width", app.textFields), ("Note", app.textViews),
            ("Gate", app.textFields), ("Type", app.textFields), ("Types", app.textFields), ("Tags", app.textFields),
            ("Code", app.textFields), ("Level", app.buttons), ("Opacity", app.sliders), ("Opens on", app.buttons),
            ("Its own", app.textFields),
        ]
        for (name, kind) in named {
            XCTAssertTrue(kind[name].exists, "no \(name): \(kind.allElementsBoundByIndex.map(\.label))")
        }
        let heard = inspectedField()
        for name in named.map(\.0) + ["Company", "Section", "Room"] where name != "Its own" {
            XCTAssertEqual(heard.filter { $0 == name }.count, 1, "\(name) is not heard once, in \(heard)")
        }
        for (label, control) in [("Section", "Its own"), ("Room", "The app's own")] {
            let said = heard.firstIndex(of: label) ?? .max, field = heard.firstIndex(of: control) ?? -1
            XCTAssertEqual(field, said + 1, "\(label) is not said right before its control, in \(heard)")
        }
    }

    /// GAP-492: Input, PasswordInput, NumberInput and MultiSelect are named by
    /// their labels, as React's `<label htmlFor>` names them, and still give
    /// VoiceOver their hint as an empty field's.
    func testALabelledFieldIsNamedByItsLabelNotItsHint() {
        launch("field-required")
        for (name, kind, hint) in [("Name", app.textFields, "Your name"), ("Password", app.secureTextFields, "Your password"),
                                   ("Width", app.textFields, ""), ("Types", app.textFields, "Select options")] {
            let field = kind[name]
            XCTAssertTrue(field.waitForExistence(timeout: 3), "no field named \(name): \(kind.allElementsBoundByIndex.map(\.label))")
            if !hint.isEmpty { XCTAssertEqual(field.placeholderValue, hint, "\(name)'s hint") }
        }
    }

    /// GAP-461: a read-only Textarea's long words scroll inside its box, and
    /// VoiceOver still lands on them whole, said "Read only". The app reports
    /// what VoiceOver is given: XCUI reads no hints.
    func testALongReadOnlyTextareaIsHeardWholeAndSaidReadOnly() {
        launch("field-read-only")
        let said = Set(inspectedField())
        let words = Array(repeating: "The lift on level 2 is out of order.", count: 12).joined(separator: " ")
        XCTAssertTrue(said.contains("Log=Read only"), "not heard read only, in \(said.sorted())")
        XCTAssertTrue(said.contains("value=\(words)"), "not heard whole, in \(said.sorted())")
    }

    /// Decision 265 (GAP-469): each required text field says "Required"
    /// first of what VoiceOver hears after its name, on the field itself.
    /// XCUI reads no hints: the app reports what VoiceOver is given, each
    /// `name=hint`, for each element whose hint begins "Required".
    func testEachRequiredTextFieldSaysRequiredOnTheField() {
        launch("field-required")
        let said = inspectedField()
            .filter { !$0.isEmpty }
        XCTAssertEqual(said.count, 8, "not each field says Required: \(said)")
        XCTAssertTrue(said.allSatisfy { $0.hasSuffix("=Required") }, "\(said)")
        // Each by the name VoiceOver gives it: its label (GAP-492), or a
        // search bar's hint, which is all it has.
        for name in ["Name", "Password", "Width", "Gate", "Search venue", "Note", "Type", "Types"] {
            XCTAssertTrue(said.contains("\(name)=Required"), "\(name) not heard required, in \(said)")
        }
    }

    // MARK: OTPInput, one field (React's `otp_code_completed` and the field itself)
    //
    // SwiftUI's OTPInput is one text field that holds the code, with the cells
    // drawn from it. These type with the keyboard, paste from the edit menu
    // and set the code as the host; in the test process SwiftUI takes no
    // synthetic input, so they run here.
    //
    // Analytics: a code completed is reported once, when the user's typing or
    // paste fills the last empty cell: not again while a full code is edited;
    // again once it has been cleared and completed; never for a code the host
    // puts in its binding, and once when the user completes a partial code the
    // host put there; never for a code a shorter `length` makes full; once per
    // entry, whatever the host's binding does with it. Every analytics test
    // ends with a completion the user makes, which is reported, so a field
    // that reports nothing fails each, those that expect silence among them.

    func testTypingAnOTPCodesFirstDigitDoesNotHang() {
        launch("otp")
        app.textFields.firstMatch.tap()
        let start = Date()
        app.typeText("1")
        holdsOTP("1")
        XCTAssertLessThan(Date().timeIntervalSince(start), 10, "typing one digit took \(Date().timeIntervalSince(start)) s")
        typeOTP("23456")
        holdsOTP("123456")
    }

    func testBackspaceFromAnEmptyOTPCellMovesBackAndDeletes() {
        launch("otp")
        app.textFields.firstMatch.tap()
        typeOTP("123")
        for expected in ["12", "1", "empty"] {
            app.typeText(XCUIKeyboardKey.delete.rawValue)
            holdsOTP(expected)
        }
    }

    func testAfterTheHostClearsAnOTPCodeTypingFillsFromTheFirstCell() {
        launch("otp")
        app.textFields.firstMatch.tap()
        typeOTP("12345")
        app.buttons["Host clears"].tap()
        holdsOTP("empty")
        typeOTP("9")
        holdsOTP("9")
    }

    func testPastingReplacesAFullOTPCode() {
        launch("otp")
        app.textFields.firstMatch.tap()
        typeOTP("123456")
        pasteOTP("654-321")
        holdsOTP("654321")
    }

    /// The field is one element: named by the label, with the code as its
    /// value, and no cell, digit or label read beside it. Its hint and its
    /// one-time-code content type are read in the test process
    /// (`KozmosOTPInputFieldTests`), which XCUITest cannot see.
    func testAnOTPInputIsOneFieldNamedByItsLabelWithTheCodeAsItsValue() {
        launch("otp")
        XCTAssertEqual(app.textFields.count, 1)
        let field = app.textFields["Verification code"]
        XCTAssertTrue(field.exists, "no text field named Verification code")
        field.tap()
        typeOTP("123")
        XCTAssertTrue(within(3) { field.value as? String == "123" }, "\(field.value ?? "")")
        XCTAssertFalse(app.staticTexts["Verification code"].exists, "the label is read beside the field")
        for digit in ["1", "2", "3"] {
            XCTAssertFalse(app.staticTexts[digit].exists, "a drawn digit is read beside the field")
        }
    }

    func testTypingAnOTPCodesLastDigitReportsTheCodeOnce() {
        launch("otp")
        app.textFields.firstMatch.tap()
        typeOTP("12345")
        holdsOTP("12345")
        received("none")
        typeOTP("6")
        holdsOTP("123456")
        received("otp_code_completed 6")
    }

    func testPastingAFullOTPCodeReportsItOnce() {
        launch("otp")
        app.textFields.firstMatch.tap()
        pasteOTP("123-456")
        holdsOTP("123456")
        received("otp_code_completed 6")
    }

    func testAPartialOTPCodeReportsNothing() {
        launch("otp")
        app.textFields.firstMatch.tap()
        typeOTP("12")
        pasteOTP("123")
        holdsOTP("123")
        received("none")
        typeOTP("456")
        received("otp_code_completed 6")
    }

    func testEditingAFullOTPCodeReportsNothingMore() {
        launch("otp")
        app.textFields.firstMatch.tap()
        typeOTP("123456")
        received("otp_code_completed 6")
        // A seventh digit changes nothing; a paste replaces the full code.
        typeOTP("7")
        holdsOTP("123456")
        pasteOTP("654321")
        holdsOTP("654321")
        received("otp_code_completed 6")
    }

    func testClearingAndCompletingAnOTPCodeReportsAgain() {
        launch("otp")
        app.textFields.firstMatch.tap()
        typeOTP("123456")
        deleteOTP(6)
        holdsOTP("empty")
        received("otp_code_completed 6")
        typeOTP("654321")
        holdsOTP("654321")
        received("otp_code_completed 6|otp_code_completed 6")
    }

    func testAnOTPCodeTheHostSetsReportsNothing() {
        launch("otp-prefilled")
        holdsOTP("123456")
        app.buttons["Host sets 654321"].tap()
        app.buttons["Host clears"].tap()
        app.buttons["Host sets 654321"].tap()
        holdsOTP("654321")
        received("none")
        // The host's full code, replaced by the user, is still no completion of theirs.
        app.textFields.firstMatch.tap()
        pasteOTP("111222")
        holdsOTP("111222")
        received("none")
        deleteOTP(6)
        typeOTP("123456")
        received("otp_code_completed 6")
    }

    func testAPartialOTPCodeTheHostSetsReportsOnceTheUserCompletesIt() {
        launch("otp")
        app.buttons["Host sets 123"].tap()
        holdsOTP("123")
        received("none")
        app.textFields.firstMatch.tap()
        typeOTP("456")
        holdsOTP("123456")
        received("otp_code_completed 6")
    }

    func testAnOTPCodeAShorterLengthMakesFullReportsNothing() {
        launch("otp-length")
        app.textFields.firstMatch.tap()
        typeOTP("123456")
        app.buttons["Host sets 6 cells"].tap()
        holdsOTP("123456")
        typeOTP("7")
        received("none")
        deleteOTP(6)
        typeOTP("123456")
        received("otp_code_completed 6")
    }

    /// A host that submits a full code and clears it in its binding's setter
    /// hears one completion per entry: a typed code, then a paste. (A typed
    /// code's clearing shows in the cells, so the paste fills them anew. A
    /// paste into empty cells stays drawn, as React's cells keep it, so a
    /// second paste to this host is not reported, as in React.)
    func testASubmitAndClearHostHearsOneOTPCompletionPerEntry() {
        launch("otp-submit-clear")
        app.textFields.firstMatch.tap()
        typeOTP("123456")
        holdsOTP("123456", in: "otp-submitted")
        holdsOTP("empty")
        received("otp_code_completed 6")
        pasteOTP("654321")
        holdsOTP("123456,654321", in: "otp-submitted")
        received("otp_code_completed 6|otp_code_completed 6")
    }

    /// A host whose binding keeps nothing hears its paste's completion once.
    /// (The cells keep the pasted code, as React's do, so a second paste to
    /// this host arrives over a full code and is not reported, as in React.)
    func testAHostThatIgnoresOTPWritesHearsOneCompletionPerPaste() {
        launch("otp-ignore-writes")
        app.textFields.firstMatch.tap()
        pasteOTP("123456")
        holdsOTP("empty")
        received("otp_code_completed 6")
    }

    /// A paste replaces the code, whatever its length, as React's does: a
    /// single digit included. One with no digit in it changes nothing.
    func testAPasteReplacesTheOTPCodeWhateverItsLength() {
        launch("otp")
        app.textFields.firstMatch.tap()
        typeOTP("123456")
        pasteOTP("7")
        holdsOTP("7")
        pasteOTP("abc")
        holdsOTP("7")
        pasteOTP("654-321")
        holdsOTP("654321")
        received("otp_code_completed 6|otp_code_completed 6")
    }

    /// Any decimal digit is taken as its ASCII digit, typed or pasted: the
    /// host receives ASCII.
    func testOTPDigitsInAnyScriptArriveAsASCII() {
        launch("otp")
        app.textFields.firstMatch.tap()
        typeOTP("١٢٣")
        holdsOTP("123", "Arabic-Indic digits typed")
        pasteOTP("४५६७८९")
        holdsOTP("456789", "Devanagari digits pasted")
        received("otp_code_completed 6")
    }

    /// Read-only, the field is read and focused, not dimmed, and takes no edit:
    /// a digit typed is refused and Paste is not offered. XCUITest's `isEnabled`
    /// is the element's not-enabled trait, what VoiceOver reads as dimmed: a
    /// disabled field has it.
    /// GAP-639: the eye of a read-only password shows it and hides it again; a
    /// disabled one's takes no press.
    func testAReadOnlyPasswordIsRevealedByATap() {
        launch("password-read-only")
        let field = app.staticTexts["Password"].firstMatch
        XCTAssertTrue(field.waitForExistence(timeout: 3))
        func said() -> Bool { app.descendants(matching: .any).matching(NSPredicate(format: "value == 'hunter2'")).firstMatch.exists }
        XCTAssertFalse(said(), "a hidden password is said")
        let show = app.buttons["Show password"]
        XCTAssertTrue(show.isEnabled, "the eye is dimmed")
        assertTouchTarget(show)
        show.tap()
        let hide = app.buttons["Hide password"]
        XCTAssertTrue(hide.waitForExistence(timeout: 3), "the tap did nothing")
        XCTAssertTrue(said(), "the password is not shown")
        hide.tap()
        XCTAssertTrue(show.waitForExistence(timeout: 3))
        XCTAssertFalse(said())
        XCTAssertFalse(app.keyboards.firstMatch.exists, "a read-only field took an edit")
        app.terminate()
        launch("password-disabled")
        XCTAssertFalse(app.buttons["Show password"].isEnabled, "a disabled field's eye works")
    }

    func testAReadOnlyOTPFieldIsReadNotDimmedAndTakesNoEdit() {
        launch("otp-disabled")
        XCTAssertFalse(app.textFields["Verification code"].isEnabled, "a disabled field is not dimmed")
        app.terminate()
        launch("otp-read-only")
        let field = app.textFields["Verification code"]
        XCTAssertTrue(field.isEnabled, "a read-only field is dimmed")
        XCTAssertEqual(field.value as? String, "123")
        field.tap()
        // The touch is on its way when `tap` returns, longer on a slow machine.
        XCTAssertTrue(within(5) { self.hasKeyboardFocus(field) }, "a read-only field takes no focus")
        typeOTP("4")
        holdsOTP("123")
        field.press(forDuration: 1.2)
        let paste = app.descendants(matching: .any).matching(identifier: "Paste").firstMatch
        XCTAssertFalse(paste.waitForExistence(timeout: 2), "a read-only field offers Paste")
        holdsOTP("123")
        received("none")
    }

    /// The code the host holds, as the fixture shows it, once the app has
    /// handled the paste, tap or key before (see `received`).
    private func holdsOTP(_ code: String, _ message: String = "", in id: String = "otp-code",
                          file: StaticString = #filePath, line: UInt = #line) {
        let shown = app.staticTexts[id]
        _ = within(3) { shown.label == code }
        XCTAssertEqual(shown.label, code, message, file: file, line: line)
    }

    /// Types `digits` a key at a time into the field that has the focus.
    private func typeOTP(_ digits: String) {
        for digit in digits { app.typeText(String(digit)) }
    }

    /// Backspace, `count` times, a key at a time.
    private func deleteOTP(_ count: Int) {
        for _ in 0..<count { app.typeText(XCUIKeyboardKey.delete.rawValue) }
    }

    /// Pastes `text` from the edit menu of the focused OTP field. It stays on
    /// the pasteboard until the test ends: the app loads it after the menu has
    /// closed, most of a second later on CI's runners, and a pasteboard cleared
    /// under it pastes nothing.
    private func pasteOTP(_ text: String) {
        UIPasteboard.general.string = text
        hasPasted = true
        app.textFields.firstMatch.press(forDuration: 1.2)
        let paste = app.descendants(matching: .any).matching(identifier: "Paste").firstMatch
        if !paste.waitForExistence(timeout: 3) { print("OTP paste: no Paste in\n\(app.debugDescription)") }
        XCTAssertTrue(paste.exists, "no Paste in the field's edit menu")
        paste.tap()
        // The menu closes when the tap arrives: until then "nothing changed"
        // would be true of any paste.
        XCTAssertTrue(within(3) { !paste.exists }, "the edit menu stayed open after Paste")
    }

    /// A Select option with a count, in the system's own menu (GAP-164):
    /// the menu draws the count as the item's subtitle and, alone, would
    /// name the item by its title. Kozmos names it with its count, in the
    /// reader's own number format, "Cafes, 1,234" in English; an option without one
    /// keeps its label, "Toilets". The count is the item's subtitle whether
    /// it is chosen or not, so choosing another option moves no count
    /// (decision 1): the fixture reports where the open menu draws each word.
    func testASelectOptionsCountIsReadWithItsLabelInTheSystemMenu() {
        launch("select-counts")
        // Each count as KozmosSelectItem writes it, `formatted()` in the
        // simulator's own locale, grouped or not: the test asks only that the
        // menu reads what the Select wrote.
        let dozen = 12.formatted(), thousands = 1234.formatted()
        let words = ["Gates", dozen, "Cafes", thousands, "Toilets"]
        let report = app.staticTexts["control-accessibility-report"]
        /// The open menu's words, once the fixture has read its `opening`.
        func openMenu(_ opening: Int, chosen: String) -> [String: String] {
            app.buttons["Category"].tap()
            let gates = app.buttons["Gates, \(dozen)"]
            XCTAssertTrue(gates.waitForExistence(timeout: 5), "the menu opened, or Gates is not named with its count:\n\(app.debugDescription)")
            XCTAssertTrue(app.buttons["Cafes, \(thousands)"].exists, "Cafes is not named with its formatted count")
            XCTAssertTrue(app.buttons["Toilets"].exists, "an option with no count is not named by its label")
            XCTAssertFalse(app.buttons["Gates"].exists, "Gates is named by its title alone")
            let prefix = "open \(opening); chosen \(chosen); "
            let read = NSPredicate(format: "label BEGINSWITH %@", prefix)
            _ = XCTWaiter().wait(for: [expectation(for: read, evaluatedWith: report)], timeout: 5)
            XCTAssertTrue(report.label.hasPrefix(prefix), "the menu's words: \(report.label)")
            var drawn: [String: String] = [:]
            // Keyed by the fixture's own words, so a count whose format
            // holds a space still reads as one word.
            for entry in report.label.dropFirst(prefix.count).components(separatedBy: "|") {
                guard let word = words.first(where: { entry.hasPrefix($0 + " ") }) else { continue }
                drawn[word] = String(entry.dropFirst(word.count + 1))
            }
            return drawn
        }
        let first = openMenu(1, chosen: "gates")
        XCTAssertTrue(app.buttons["Gates, \(dozen)"].isSelected, "the chosen option is selected")
        app.buttons["Cafes, \(thousands)"].tap()
        received("cafes")
        let second = openMenu(2, chosen: "cafes")
        XCTAssertTrue(app.buttons["Cafes, \(thousands)"].isSelected, "the chosen option is selected")
        for (count, label) in [(dozen, "Gates"), (thousands, "Cafes")] {
            // The same start, the same width of words, the same alignment: the
            // count's ends do not move when the choice does. Not where its
            // box ends: iOS 18 makes that as wide as the row or as the words
            // from one opening to the next, and draws the words where they were.
            let drawn = { (entry: String?) in entry?.replacingOccurrences(of: #"-[0-9.]+ "#, with: " ", options: .regularExpression) }
            XCTAssertEqual(drawn(first[count]), drawn(second[count]), "\(count) moved when the choice moved from Gates to Cafes")
            // A subtitle starts where its title starts, drawn from the leading edge.
            let start = { (entry: String?) in entry?.components(separatedBy: "-").first }
            XCTAssertEqual(start(second[count]), start(second[label]), "\(count) does not start where \(label) does")
            XCTAssertTrue(["natural", "left"].contains(second[count]?.components(separatedBy: " ").last ?? ""),
                          "\(count) is not drawn from its leading edge: \(second[count] ?? "missing")")
        }
    }

    /// GAP-451: a disabled option is listed in the system's menu, said to be
    /// disabled, and takes no press; the others do.
    func testADisabledSelectOptionTakesNoPress() {
        launch("select-disabled")
        app.buttons["Category"].tap()
        let cafes = app.buttons["Cafes, \(12.formatted())"]
        XCTAssertTrue(cafes.waitForExistence(timeout: 5), app.debugDescription)
        XCTAssertFalse(cafes.isEnabled)
        XCTAssertTrue(app.buttons["Toilets"].isEnabled)
        cafes.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        if !app.buttons["Toilets"].exists { app.buttons["Category"].tap() }
        XCTAssertTrue(app.buttons["Toilets"].waitForExistence(timeout: 5))
        app.buttons["Toilets"].tap()
        received("toilets")
    }

    /// GAP-617: the option already chosen, chosen again, closes the menu and
    /// tells the app and its analytics nothing, as React's Select; another
    /// option tells both.
    func testTheChosenSelectOptionChosenAgainIsNotTold() {
        launch("select-again")
        chooseFromCategory("Gates")
        chooseFromCategory("Toilets")
        received("select_value_changed|toilets")
    }

    /// In a mixed Select what the binding holds is one of several values, so
    /// choosing it is a choice for all of them, and is told.
    func testAMixedSelectTellsTheOptionItsBindingHolds() {
        launch("select-again-mixed")
        chooseFromCategory("Gates")
        received("select_value_changed|gates")
    }

    private func chooseFromCategory(_ option: String) {
        app.buttons["Category"].tap()
        let item = app.buttons[option]
        XCTAssertTrue(item.waitForExistence(timeout: 5), app.debugDescription)
        item.tap()
        XCTAssertTrue(within(3) { !item.exists }, "the menu stayed open after \(option)")
    }

    /// GAP-437 and GAP-419: an item of the system's menu, and of a context
    /// menu, that is disabled is listed, said to be disabled and takes no
    /// press; a submenu's row does not open. The others do what they did.
    func testADisabledMenuItemTakesNoPress() {
        for scenario in ["menu-disabled", "context-menu-disabled-item"] {
            launch(scenario)
            func open() {
                if scenario == "menu-disabled" { app.buttons["Options"].tap() } else { app.staticTexts["Gate A12"].press(forDuration: 1.2) }
            }
            open()
            let delete = app.buttons["Delete"]
            XCTAssertTrue(delete.waitForExistence(timeout: 5), "\(scenario): the menu opened\n\(app.debugDescription)")
            XCTAssertTrue(delete.isEnabled)
            for name in ["Rename", "Move to"] {
                let row = app.buttons[name]
                XCTAssertTrue(row.exists, "\(scenario): \(name) is not listed")
                XCTAssertFalse(row.isEnabled, "\(scenario): \(name)")
                row.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
                XCTAssertFalse(app.buttons["Level 1"].waitForExistence(timeout: 1), "\(scenario): the submenu opened")
                if !delete.exists { open() }
                XCTAssertTrue(delete.waitForExistence(timeout: 5))
            }
            delete.tap()
            received("Delete")
            app.terminate()
        }
    }

    /// A disabled menu opens nothing; nor does a context menu that is off,
    /// whose view still takes its own press, and which opens once it is on.
    func testAMenuThatIsOffDoesNotOpen() {
        launch("menus-off")
        let options = app.buttons["Options"], gate = app.buttons["Gate A12"], copy = app.buttons["Copy gate"]
        XCTAssertFalse(options.isEnabled)
        options.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        XCTAssertFalse(copy.waitForExistence(timeout: 1), "a disabled menu opened")
        XCTAssertTrue(gate.isEnabled)
        gate.press(forDuration: 1.2)
        XCTAssertFalse(copy.waitForExistence(timeout: 1), "a context menu that is off opened")
        // A press let go after a second is still the button's own.
        let held = app.staticTexts["received-events"].label
        gate.tap()
        received(held == "none" ? "gate" : held + "|gate")
        app.buttons["Turn on"].tap()
        gate.press(forDuration: 1.2)
        XCTAssertTrue(copy.waitForExistence(timeout: 5), "turned on, it does not open")
        copy.tap()
        XCTAssertTrue(within(3) { self.app.staticTexts["received-events"].label.hasSuffix("Copy gate") })
    }

    /// GAP-409: a real sheet's title and close are in its corner, over what
    /// scrolls under them, and the close closes a sheet nothing else does.
    func testASheetsOwnCloseClosesIt() {
        launch("sheet-header")
        app.buttons["Open sheet"].tap()
        let close = app.buttons["Close bottom sheet"], title = app.staticTexts["Reception"]
        XCTAssertTrue(close.waitForExistence(timeout: 5), app.debugDescription)
        XCTAssertTrue(within(3) { close.isHittable })
        XCTAssertEqual(close.frame.midY, title.frame.midY, accuracy: 1)
        // 44, which the system draws a little smaller in a sheet that stands
        // in from the screen's edges, with all the rest in it.
        XCTAssertEqual(close.frame.width, close.frame.height, accuracy: 0.1)
        XCTAssertGreaterThan(close.frame.width, 42)
        let place = close.frame
        app.staticTexts["Desk 5"].swipeUp()
        XCTAssertTrue(close.isHittable && title.isHittable, "they scrolled away with the contents")
        XCTAssertEqual(close.frame.minX, place.minX, accuracy: 1)
        close.tap()
        XCTAssertTrue(close.waitForNonExistence(timeout: 3), "the close did not close the sheet")
    }

    // MARK: Kozmos's own bottom sheet (decision 335)

    private var sheetClose: XCUIElement { app.buttons["Close bottom sheet"] }

    /// The sheet's top as its close, 8 under its line, says it.
    private var sheetTop: CGFloat { sheetClose.frame.minY - 9 }

    private func openSheet(_ kind: String = "own-sheet", file: StaticString = #filePath, line: UInt = #line) {
        launch(kind)
        app.buttons["Open sheet"].tap()
        XCTAssertTrue(sheetClose.waitForExistence(timeout: 5), "no sheet", file: file, line: line)
        settled(file: file, line: line)
    }

    /// Waits until the sheet has stopped: XCUI does not wait for a SwiftUI
    /// animation. At rest it is where it was three tenths of a second before.
    @discardableResult private func settled(file: StaticString = #filePath, line: UInt = #line) -> CGFloat {
        var last = sheetClose.frame.minY, since = Date()
        let still = within(5) {
            let now = sheetClose.frame.minY
            if abs(now - last) > 0.2 { last = now; since = Date() }
            return Date().timeIntervalSince(since) > 0.3
        }
        XCTAssertTrue(still, "the sheet never came to rest", file: file, line: line)
        return sheetTop
    }

    private var mediumTop: CGFloat { app.windows.firstMatch.frame.height / 2 }
    /// 16 under the status bar.
    private var largeTop: CGFloat { statusBar + 16 }
    private var statusBar: CGFloat { CGFloat(Double(app.staticTexts["safe-top"].label) ?? 0) }

    /// From one height of the screen to another, straight, at the screen's
    /// middle or `x` from its start, held before the finger lifts unless flung.
    private func pull(from start: CGFloat, to end: CGFloat, x: CGFloat? = nil, speed: CGFloat = 600, flung: Bool = false) {
        let screen = app.coordinate(withNormalizedOffset: .zero), x = x ?? app.windows.firstMatch.frame.midX - 80
        screen.withOffset(CGVector(dx: x, dy: start)).press(
            forDuration: 0.05, thenDragTo: screen.withOffset(CGVector(dx: x, dy: end)),
            withVelocity: XCUIGestureVelocity(flung ? 2500 : speed), thenHoldForDuration: flung ? 0 : 0.3)
    }

    /// It stands from edge to edge on the screen's foot, over the app's tab bar
    /// and navigation bar, from inside both, and nothing behind it answers.
    func testTheSheetStandsEdgeToEdgeOverTheAppsBars() {
        launch("own-sheet")
        let screen = app.windows.firstMatch.frame, origin = app.coordinate(withNormalizedOffset: .zero)
        let bar = app.buttons["Bar action"].frame, tab = app.buttons["Saved"].frame
        app.buttons["Open sheet"].tap()
        XCTAssertTrue(sheetClose.waitForExistence(timeout: 5), "no sheet")
        settled()
        XCTAssertEqual(screen.width - sheetClose.frame.maxX, 8, accuracy: 0.6, "it stands in from the screen's edge")
        XCTAssertEqual(sheetTop, mediumTop, accuracy: 1, "it is not half the screen")
        XCTAssertFalse(app.buttons["Open sheet"].exists && app.buttons["Open sheet"].isHittable, "the page is still reached")
        origin.withOffset(CGVector(dx: tab.midX, dy: tab.midY)).tap()
        XCTAssertFalse(sheetClose.waitForNonExistence(timeout: 1), "a tap over the tab bar closed the sheet")
        origin.withOffset(CGVector(dx: bar.midX, dy: bar.midY)).tap()
        XCTAssertTrue(sheetClose.waitForNonExistence(timeout: 3), "a tap on the scrim did not close it")
        XCTAssertTrue(within(3) { app.buttons["Open sheet"].isHittable }, "the page did not come back, or its tab changed")
        XCTAssertFalse(app.staticTexts["page-log"].label.contains("bar"), "the navigation bar took the tap")
        received("open|closed")
    }

    /// It follows a finger, comes to rest at the nearest of its heights or at
    /// the one it is flung to, and pulled down past the smallest it closes.
    func testADragTakesTheSheetFromHeightToHeightAndClosesIt() {
        openSheet()
        let top = sheetTop
        pull(from: top + 30, to: top - 60)
        XCTAssertEqual(settled(), mediumTop, accuracy: 1, "a short drag did not go back")
        // A fast one too, where the finger stops before it lifts.
        pull(from: top + 30, to: top - 90, speed: 2500)
        XCTAssertEqual(settled(), mediumTop, accuracy: 1, "a fast drag that stopped was taken for a fling")
        pull(from: top + 30, to: top - 260)
        XCTAssertEqual(settled(), largeTop, accuracy: 1, "a long drag did not take it to the top")
        pull(from: largeTop + 30, to: largeTop + 320)
        XCTAssertEqual(settled(), mediumTop, accuracy: 1, "a drag down did not take it back")
        pull(from: top + 30, to: top - 90, flung: true)
        XCTAssertEqual(settled(), largeTop, accuracy: 1, "a short fling did not take it to the top")
        pull(from: largeTop + 30, to: largeTop + 320)
        settled()
        pull(from: top + 30, to: app.windows.firstMatch.frame.height - 20)
        XCTAssertTrue(sheetClose.waitForNonExistence(timeout: 3), "pulled off the screen it did not close")
        received("open|closed")
    }

    /// Below the tallest height a drag on what scrolls is the sheet's, and the
    /// row it began on is not pressed; at the tallest the contents scroll, and
    /// scroll back before the sheet is pulled.
    func testAScrollInTheSheetAndTheSheetsDragTakeTurns() {
        openSheet()
        let first = app.buttons["Row 1"], foot = app.windows.firstMatch.frame.height - 80
        let under = first.frame.minY - sheetTop
        pull(from: foot, to: foot - 300)
        XCTAssertEqual(settled(), largeTop, accuracy: 1, "a drag on the rows did not grow the sheet")
        XCTAssertEqual(first.frame.minY - sheetTop, under, accuracy: 1, "the drag that grew the sheet scrolled it too")
        XCTAssertEqual(app.staticTexts["sheet-log"].label, "none", "the row the drag began on was pressed")
        pull(from: foot, to: foot - 300)
        XCTAssertEqual(settled(), largeTop, accuracy: 1)
        XCTAssertLessThan(first.exists ? first.frame.minY - sheetTop : -1000, under - 100, "at the top it did not scroll")
        pull(from: foot - 400, to: foot - 300)
        XCTAssertEqual(settled(), largeTop, accuracy: 1, "with rows to scroll back a drag down pulled the sheet")
        for _ in 0..<4 where !(first.exists && abs(first.frame.minY - sheetTop - under) < 1) {
            pull(from: foot - 400, to: foot - 100)
            settled()
        }
        XCTAssertEqual(sheetTop, largeTop, accuracy: 1)
        XCTAssertEqual(first.frame.minY - sheetTop, under, accuracy: 1, "it did not scroll back")
        pull(from: foot - 400, to: foot - 80)
        XCTAssertEqual(settled(), mediumTop, accuracy: 1, "with nothing to scroll back a drag down did not pull the sheet")
        app.buttons["Row 2"].tap()
        XCTAssertTrue(within(3) { app.staticTexts["sheet-log"].label == "row 2" }, "a tap on row 2 said \(app.staticTexts["sheet-log"].label)")
    }

    /// Whose a drag is, is known however slowly it goes: UIKit can ask while it
    /// still calls a slow finger's way nothing, and nothing was the sheet's.
    func testASlowScrollAtTheSheetsTallestIsTheRows() {
        openSheet()
        let first = app.buttons["Row 1"], foot = app.windows.firstMatch.frame.height - 80
        pull(from: foot, to: foot - 300)
        XCTAssertEqual(settled(), largeTop, accuracy: 1)
        for speed in [60.0, 80, 100] {
            let before = first.frame.minY
            pull(from: foot, to: foot - 120, speed: speed)
            XCTAssertEqual(settled(), largeTop, accuracy: 1, "at \(speed)")
            XCTAssertLessThan(first.exists ? first.frame.minY : -1000, before - 80, "at \(speed) the rows did not scroll")
            for _ in 0..<4 where !(first.exists && abs(first.frame.minY - before) < 1) {
                pull(from: foot - 400, to: foot - 250)
                settled()
            }
            XCTAssertEqual(first.frame.minY, before, accuracy: 1)
            XCTAssertEqual(sheetTop, largeTop, accuracy: 1)
        }
    }

    /// One that refuses to be closed gives a little and comes back, from a drag
    /// and from a fling, and its close still closes it.
    func testASheetThatRefusesToCloseComesBack() {
        openSheet("own-sheet-refused")
        let screen = app.windows.firstMatch.frame.height
        for flung in [false, true] {
            pull(from: mediumTop + 30, to: screen - 20, flung: flung)
            XCTAssertEqual(settled(), mediumTop, accuracy: 1, "flung \(flung)")
        }
        app.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: 60, dy: mediumTop - 150)).tap()
        XCTAssertFalse(sheetClose.waitForNonExistence(timeout: 1), "a tap on the scrim closed it")
        sheetClose.tap()
        XCTAssertTrue(sheetClose.waitForNonExistence(timeout: 3))
        received("open|closed")
    }

    /// What takes drags of its own in the sheet keeps them, and the sheet stays.
    func testWhatIsDraggedInTheSheetKeepsItsDrag() {
        openSheet("own-sheet-drags")
        let pad = app.descendants(matching: .any)["Pad"].firstMatch.frame
        pull(from: pad.midY - 30, to: pad.midY + 30)
        XCTAssertEqual(settled(), mediumTop, accuracy: 1, "a drag on the pad moved the sheet")
        XCTAssertEqual(app.staticTexts["pad-log"].label, "Pad 0 60")
        let slider = app.sliders["Volume"].frame
        app.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: slider.midX, dy: slider.midY)).press(
            forDuration: 0.05, thenDragTo: app.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: slider.maxX - 10, dy: slider.midY + 40)),
            withVelocity: 600, thenHoldForDuration: 0.3)
        XCTAssertEqual(settled(), mediumTop, accuracy: 1, "a drag on the slider moved the sheet")
        XCTAssertGreaterThan(Int(app.staticTexts["volume-log"].label.dropFirst(7)) ?? 0, 80)
    }

    /// A field at the foot of what it holds is over the keyboard, which lifts
    /// the sheet and lets it down again.
    func testTheKeyboardLiftsTheSheetAndLetsItDown() {
        openSheet("own-sheet-field")
        let field = app.textFields["Note"]
        for _ in 0..<3 where !field.isHittable { pull(from: app.windows.firstMatch.frame.height - 80, to: 300); settled() }
        let rest = sheetTop
        field.tap()
        let keyboard = app.keyboards.firstMatch
        XCTAssertTrue(keyboard.waitForExistence(timeout: 5), "no keyboard")
        XCTAssertTrue(within(3) { field.isHittable && field.frame.maxY <= keyboard.frame.minY }, "the field is under the keyboard: \(field.frame), \(keyboard.frame)")
        field.typeText("Lift")
        XCTAssertEqual(field.value as? String, "Lift")
        XCTAssertGreaterThanOrEqual(settled(), largeTop - 1, "it stands over the status bar")
        field.typeText("\n")
        XCTAssertTrue(keyboard.waitForNonExistence(timeout: 5))
        XCTAssertEqual(settled(), rest, accuracy: 1, "it did not go back")
    }

    /// Its grip is a control: a press takes the sheet to its next height, which
    /// is its value.
    func testTheSheetsGripChangesItsHeight() {
        openSheet()
        let grip = app.descendants(matching: .any).matching(NSPredicate(format: "label == 'Sheet height'")).firstMatch
        XCTAssertTrue(grip.exists, "the grip is not heard")
        XCTAssertEqual(grip.value as? String, "Half height")
        assertTouchTarget(grip)
        grip.tap()
        XCTAssertEqual(settled(), largeTop, accuracy: 1)
        XCTAssertEqual(grip.value as? String, "Expanded")
        grip.tap()
        XCTAssertEqual(settled(), mediumTop, accuracy: 1)
    }

    /// From inside the sheet: another sheet, a menu, a dialog and a select
    /// open over it and leave it as it was, and `dismiss` closes it.
    func testWhatOpensFromInsideTheSheetStandsOverIt() {
        openSheet("own-sheet-over")
        app.buttons["Open another"].tap()
        let another = app.buttons["Close another"]
        XCTAssertTrue(another.waitForExistence(timeout: 3), "no sheet over the sheet")
        XCTAssertTrue(within(3) { another.isHittable })
        XCTAssertFalse(app.buttons["Ask"].isHittable, "the first sheet is still reached")
        another.tap()
        XCTAssertTrue(another.waitForNonExistence(timeout: 3))
        XCTAssertTrue(within(3) { app.buttons["Ask"].isHittable }, "the first sheet did not come back")
        app.buttons["More"].tap()
        XCTAssertTrue(app.buttons["Share"].waitForExistence(timeout: 3), "no menu")
        app.buttons["Share"].tap()
        XCTAssertTrue(within(3) { app.staticTexts["sheet-log"].label == "Share" })
        app.buttons["Ask"].tap()
        XCTAssertTrue(app.buttons["Close dialog"].waitForExistence(timeout: 3), "no dialog")
        app.buttons["Close dialog"].tap()
        XCTAssertTrue(app.buttons["Close dialog"].waitForNonExistence(timeout: 3))
        app.buttons["Colour"].tap()
        XCTAssertTrue(app.buttons["Blue"].waitForExistence(timeout: 3), "no list of colours")
        app.buttons["Blue"].tap()
        XCTAssertTrue(within(3) { app.buttons["Colour"].value as? String == "Blue" }, "the select kept nothing")
        app.buttons["Leave by dismiss"].tap()
        XCTAssertTrue(sheetClose.waitForNonExistence(timeout: 3), "`dismiss` did not close it")
        received("open|closed")
    }

    /// A field's own list and a date's month open over the sheet and give it
    /// what is chosen.
    func testAFieldsListAndACalendarOpenInTheSheet() {
        openSheet("own-sheet-pickers")
        let field = app.textFields["From"]
        field.tap()
        field.typeText("sec")
        let row = app.buttons["Security"]
        XCTAssertTrue(row.waitForExistence(timeout: 3), "no list")
        XCTAssertTrue(within(3) { row.isHittable }, "the list is under something")
        row.tap()
        XCTAssertTrue(within(3) { app.staticTexts["sheet-log"].label == "security" }, app.staticTexts["sheet-log"].label)
        app.buttons["Visit date"].tap()
        let day = app.buttons["Monday, May 25, 2026"]
        XCTAssertTrue(day.waitForExistence(timeout: 3), "no month")
        XCTAssertTrue(within(3) { day.isHittable }, "the month is under something")
        day.tap()
        XCTAssertTrue(within(3) { app.staticTexts["sheet-log"].label == "security|dated" }, app.staticTexts["sheet-log"].label)
        XCTAssertTrue(sheetClose.exists, "the sheet went with it")
        received("open")
    }

    /// Escape in a Search in it that holds words clears it; the next closes it.
    func testEscapeInOurSheetsSearchClearsItAndKeepsTheSheet() {
        escapeInPresentation("search-escape-own-sheet")
    }

    /// GAP-453: a collapsible sidebar's width moves between its two; any other
    /// sidebar's jumps, as it did, and so does this one's under Reduce Motion.
    func testACollapsibleSidebarsWidthMoves() {
        for (scenario, how) in [("sidebar-collapsible", "moved"), ("sidebar-still", "at once"), ("sidebar-reduced", "at once")] {
            launch(scenario)
            let width = app.staticTexts["sidebar-width"]
            // A busy machine may draw no width in the 0.15 s between the two,
            // so a move is asked for again, four times at most. One that jumps
            // has none to draw however often it is asked.
            var seen: [String: Set<String>] = [:]
            for _ in 0..<(how == "moved" ? 4 : 1) where seen.count < 2 || seen.values.contains(where: { !$0.contains(how) }) {
                for (press, room) in [("Collapse", "95"), ("Expand", "223")] {
                    app.buttons[press].tap()
                    XCTAssertTrue(within(3) { width.label.hasPrefix("\(room), ") }, "\(scenario), \(press): it is \(width.label)")
                    seen[press, default: []].insert(String(width.label.dropFirst(room.count + 2)))
                }
            }
            for (press, ways) in seen { XCTAssertTrue(ways.contains(how), "\(scenario), \(press): only \(ways.sorted())") }
            app.terminate()
        }
    }

    /// GAP-458: a column's name sorts from 14 above and below its words, and
    /// from its arrow, and says so; and GAP-601: a checkbox takes a press from
    /// the row's edge to the first words, which keep their own.
    func testATableIsSortedByItsNameAndItsBoxesReachToTheWords() {
        launch("table-sorting")
        let name = app.buttons["Floor"]
        XCTAssertTrue(name.waitForExistence(timeout: 5), app.debugDescription)
        XCTAssertEqual(name.value as? String, "Not sorted")
        XCTAssertGreaterThanOrEqual(name.frame.height, 44)
        let middle = name.frame.midY
        tap(atX: name.frame.minX + 10, y: middle - 20)
        received("ascending")
        XCTAssertEqual(name.value as? String, "Sorted ascending")
        tap(atX: name.frame.maxX - 10, y: middle + 20)
        received("ascending|descending")
        XCTAssertEqual(name.value as? String, "Sorted descending")

        func box(_ name: String) -> XCUIElement { app.descendants(matching: .any)[name].firstMatch }
        let roof = app.buttons["Roof"], hall = app.buttons["Hall"], edge = box("Select Hall").frame.minX
        XCTAssertEqual(hall.frame.minX - edge, 52, accuracy: 1, "16 to the box, 20 of it, 16 to the words")
        XCTAssertFalse(box("Select Roof").isEnabled)
        tap(atX: edge + 26, y: roof.frame.midY)
        tap(atX: edge + 2, y: hall.frame.midY)
        received("ascending|descending|[Hall]")
        tap(atX: hall.frame.minX - 3, y: hall.frame.midY)
        received("ascending|descending|[Hall]|[]")
        tap(atX: hall.frame.minX + 3, y: hall.frame.midY)
        received("ascending|descending|[Hall]|[]|Hall")
        box("Select all rows").tap()
        received("ascending|descending|[Hall]|[]|Hall|[Hall+Roof]")
    }

    /// GAP-467: a press asks the app which rows are open. It answers, and what
    /// it closed leaves the selection; it refuses, and nothing moves.
    func testATreesPressAsksTheAppWhichRowsAreOpen() {
        for scenario in ["tree-held", "tree-refused"] {
            launch(scenario)
            let row = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'West Wing'")).firstMatch, cafe = app.buttons["Cafe"], picked = app.staticTexts["tree-picked"]
            XCTAssertTrue(row.waitForExistence(timeout: 5), app.debugDescription)
            XCTAssertFalse(cafe.exists)
            row.tap()
            received("asked west")
            if scenario == "tree-refused" {
                XCTAssertFalse(cafe.waitForExistence(timeout: 1), "it opened by itself")
                XCTAssertEqual(row.value as? String, "Collapsed")
                XCTAssertEqual(picked.label, "cafe+west")
            } else {
                XCTAssertTrue(cafe.waitForExistence(timeout: 3))
                XCTAssertEqual(row.value as? String, "Expanded")
                XCTAssertEqual(picked.label, "cafe+west")
                row.tap()
                received("asked west|asked none")
                XCTAssertTrue(within(3) { !cafe.exists })
                XCTAssertTrue(within(3) { picked.label.isEmpty }, "a closed row's own are still selected: \(picked.label)")
            }
            app.terminate()
        }
    }

    /// GAP-467: a press on an action is not the row's; nor is one between two of
    /// them, or on one that is disabled. The chevron at the end is the row's.
    func testATreesActionsTakeTheirOwnPress() {
        launch("tree-actions")
        let row = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'West Wing'")).firstMatch
        let show = app.buttons["Show"], delete = app.buttons["Delete"], lock = app.buttons["Lock"], cafe = app.buttons["Cafe"]
        XCTAssertTrue(show.waitForExistence(timeout: 5), app.debugDescription)
        XCTAssertEqual(show.frame.width, 44, accuracy: 0.5)
        XCTAssertEqual(delete.frame.minX, show.frame.maxX, accuracy: 0.5)
        show.tap()
        received("show")
        delete.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        lock.tap()
        received("show|lock")
        // The system gives a press this near a button to the button.
        tap(atX: (delete.frame.maxX + lock.frame.minX) / 2, y: lock.frame.midY)
        XCTAssertFalse(cafe.waitForExistence(timeout: 1), "a press between two actions was the row's")
        let before = app.staticTexts["received-events"].label
        XCTAssertFalse(before.contains("picked"))
        tap(atX: lock.frame.maxX + 16, y: lock.frame.midY)
        received(before + "|picked")
        XCTAssertTrue(cafe.waitForExistence(timeout: 3), "the chevron is not the row's")
        row.tap()
        XCTAssertTrue(within(3) { !cafe.exists }, "the row's own press did not close it")
        received(before + "|picked")
    }

    /// Hidden, they are listed and a finger's press where they stand is the
    /// row's, which selects it and shows them.
    func testATreesHiddenActionsAreTheRowsUntilItIsSelected() {
        launch("tree-actions-auto")
        let show = app.buttons["Show"]
        XCTAssertTrue(show.waitForExistence(timeout: 5), "hidden, they are not there for VoiceOver\n\(app.debugDescription)")
        let place = show.frame
        tap(atX: place.midX, y: place.midY)
        received("picked")
        XCTAssertTrue(app.buttons["Cafe"].waitForExistence(timeout: 3), "the press was not the row's")
        tap(atX: place.midX, y: place.midY)
        received("picked|show")
    }

    /// GAP-403: a second press leaves the open section open; another's opens it
    /// and closes the first.
    func testAnAccordionThatKeepsOneOpen() {
        launch("accordion-stays-open")
        let hours = app.staticTexts["Nine to five"], access = app.staticTexts["Lifts at both ends"]
        XCTAssertTrue(hours.waitForExistence(timeout: 5), app.debugDescription)
        app.buttons["Opening hours"].coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        XCTAssertFalse(hours.waitForNonExistence(timeout: 1), "a second press closed it")
        app.buttons["Step-free access"].tap()
        XCTAssertTrue(access.waitForExistence(timeout: 3))
        XCTAssertTrue(within(3) { !hours.exists })
    }

    /// `received` itself: a callback the app reports a second after the touch
    /// is waited for. Read once, it was "none".
    func testACallbackTheAppReportsLateIsWaitedFor() {
        launch("late-callback")
        for expected in ["late", "late|late"] {
            app.buttons["Report later"].tap()
            received(expected)
        }
    }

    // MARK: GAP-648: what a part tells analytics of, in the real app

    /// A choice in a field's list is one event, before the app hears of it;
    /// a route's field leaves its place out, as on the web.
    func testAChoiceInAFieldsListIsOneEvent() {
        launch("combobox-overlay-keys", arguments: ["-analytics"])
        app.textFields["From"].tap()
        let lobby = app.buttons["Lobby"]
        XCTAssertTrue(lobby.waitForExistence(timeout: 3))
        lobby.tap()
        received("Combobox option_selected value=lobby|select lobby")

        launch("route-location", arguments: ["-analytics"])
        app.buttons["Open options"].tap()
        let place = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Lobby'")).firstMatch
        XCTAssertTrue(place.waitForExistence(timeout: 3))
        place.tap()
        afterTouch { app.staticTexts["received-events"].label.contains("select lobby") }
        XCTAssertEqual(callbacks { !$0.contains("select lobby") }.filter { !$0.hasPrefix("query") }, ["Combobox option_selected", "select lobby"])

        launch("multiselect", arguments: ["-analytics"])
        app.buttons["Open options"].tap()
        let lift = app.buttons["Lift"]
        XCTAssertTrue(lift.waitForExistence(timeout: 3))
        // Chosen from the start, a press of its row lets it go.
        lift.tap()
        received("values none|MultiSelect option_removed value=lift")
        lift.tap()
        received("values none|MultiSelect option_removed value=lift|values lift|MultiSelect option_selected value=lift")
    }

    /// A press on the scrim, a drag to the foot and a press beside it close a
    /// dialog, a drawer and a sheet, and each says so once, before the app is
    /// asked; `dismiss` in the sheet is the app's own and says nothing. One
    /// that refuses them says nothing until its close.
    func testAnOverlayTheVisitorClosesSaysSoOnce() {
        launch("overlays-refused", arguments: ["-analytics"])
        let title = app.staticTexts["Leave the route?"], levels = app.staticTexts["Levels"], body = app.staticTexts["Sheet body"]
        app.buttons["Open dismissible dialog"].tap()
        XCTAssertTrue(title.waitForExistence(timeout: 3))
        tapAbove()
        XCTAssertTrue(title.waitForNonExistence(timeout: 2))
        var told = "Dialog dialog_closed"
        received(told)
        app.buttons["Open dialog"].tap()
        XCTAssertTrue(title.waitForExistence(timeout: 3))
        tapAbove()
        received(told)
        app.buttons["Close dialog"].tap()
        told += "|Dialog dialog_closed"
        XCTAssertTrue(title.waitForNonExistence(timeout: 2))
        received(told)

        app.buttons["Open dismissible drawer"].tap()
        XCTAssertTrue(levels.waitForExistence(timeout: 3))
        app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.2)).tap()
        XCTAssertTrue(levels.waitForNonExistence(timeout: 2))
        told += "|Drawer drawer_closed"
        received(told)

        app.buttons["Open dismissible sheet"].tap()
        XCTAssertTrue(body.waitForExistence(timeout: 3))
        dragSheetDown(body)
        XCTAssertTrue(body.waitForNonExistence(timeout: 2))
        told += "|Drawer drawer_closed"
        received(told)
        app.buttons["Open sheet"].tap()
        XCTAssertTrue(body.waitForExistence(timeout: 3))
        dragSheetDown(body)
        app.buttons["Close sheet"].tap()
        XCTAssertTrue(body.waitForNonExistence(timeout: 2))
        received(told)

        launch("own-sheet-over", arguments: ["-analytics"])
        app.buttons["Open sheet"].tap()
        XCTAssertTrue(sheetClose.waitForExistence(timeout: 5), "no sheet")
        settled()
        app.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: 60, dy: mediumTop - 150)).tap()
        XCTAssertTrue(sheetClose.waitForNonExistence(timeout: 3))
        received("open|Drawer drawer_closed|closed")
        app.buttons["Open sheet"].tap()
        XCTAssertTrue(sheetClose.waitForExistence(timeout: 5), "no sheet")
        settled()
        app.buttons["Leave by dismiss"].tap()
        XCTAssertTrue(sheetClose.waitForNonExistence(timeout: 3))
        received("open|Drawer drawer_closed|closed|open|closed")
    }

    /// A picker's day is its calendar's, and then its own, as on the web; the
    /// day it has already is no change of its own. A time is the picker's.
    func testAPickersChoiceIsItsCalendarsAndThenItsOwn() {
        continueAfterFailure = true
        launch("date-picker", arguments: ["-analytics"])
        let field = app.buttons["Visit date"]
        field.tap()
        let next = app.buttons["Wednesday, May 27, 2026"]
        XCTAssertTrue(next.waitForExistence(timeout: 3), "the calendar never opened")
        next.tap()
        XCTAssertTrue(gone(next))
        let first = "open|Calendar date_selected value=2026-05-27|DatePicker date_selected value=2026-05-27|value 2026-05-27T12:00:00Z|close"
        received(first)
        field.tap()
        XCTAssertTrue(next.waitForExistence(timeout: 3))
        next.tap()
        XCTAssertTrue(gone(next))
        received(first + "|open|Calendar date_selected value=2026-05-27|value 2026-05-27T12:00:00Z|close")

        launch("date-picker-mixed", arguments: ["-analytics"])
        field.tap()
        let held = app.buttons["Monday, May 25, 2026"]
        XCTAssertTrue(held.waitForExistence(timeout: 3))
        held.tap()
        XCTAssertTrue(gone(held))
        received("open|Calendar date_selected value=2026-05-25|DatePicker date_selected value=2026-05-25|value 2026-05-25T12:00:00Z|close")

        launch("date-range-picker", arguments: ["-analytics"])
        app.buttons["Start date"].tap()
        let start = app.buttons["Thursday, May 21, 2026"]
        XCTAssertTrue(start.waitForExistence(timeout: 3))
        start.tap()
        app.buttons["Wednesday, May 27, 2026"].tap()
        XCTAssertTrue(gone(start))
        received(["open", "Calendar date_range_changed start=2026-05-21", "DateRangePicker date_range_changed end= start=2026-05-21",
                  "range 2026-05-21T12:00:00Z none",
                  "Calendar date_range_changed end=2026-05-27 start=2026-05-21", "DateRangePicker date_range_changed end=2026-05-27 start=2026-05-21",
                  "range 2026-05-21T12:00:00Z 2026-05-27T12:00:00Z", "close"].joined(separator: "|"))

        launch("time-picker", arguments: ["-analytics"])
        app.buttons["Opens at"].tap()
        let late = app.buttons["21:30"]
        XCTAssertTrue(late.waitForExistence(timeout: 3))
        late.tap()
        XCTAssertTrue(gone(late))
        let time = "open|TimePicker time_selected value=21:30|time 2026-05-25T21:30:00Z|close"
        received(time)
        app.buttons["Opens at"].tap()
        XCTAssertTrue(late.waitForExistence(timeout: 3))
        late.tap()
        XCTAssertTrue(gone(late))
        received(time + "|open|time 2026-05-25T21:30:00Z|close")
    }

    /// The system draws the menus, and presses their rows.
    func testASystemMenusItemIsSentAsTheMenusItIsIn() {
        continueAfterFailure = true
        launch("menu-external", arguments: ["-analytics"])
        app.buttons["Help"].tap()
        let shortcuts = app.buttons["Keyboard shortcuts"]
        XCTAssertTrue(shortcuts.waitForExistence(timeout: 3))
        shortcuts.tap()
        received("Menu menu_item_selected|Keyboard shortcuts")

        launch("context-menu-external", arguments: ["-analytics"])
        app.staticTexts["Gate A12"].press(forDuration: 1)
        XCTAssertTrue(shortcuts.waitForExistence(timeout: 3))
        shortcuts.tap()
        received("ContextMenu menu_item_selected|Keyboard shortcuts")

        launch("menu-submenu", arguments: ["-analytics"])
        app.buttons["Options"].tap()
        let more = app.buttons["Move to"]
        XCTAssertTrue(more.waitForExistence(timeout: 3))
        more.tap()
        let level = app.buttons["Level 1"]
        XCTAssertTrue(level.waitForExistence(timeout: 3))
        received("none")
        level.tap()
        received("Menu menu_item_selected|Level 1")

        launch("split-button", arguments: ["-analytics"])
        app.buttons["Save"].tap()
        received("SplitButton split_button_main_clicked|save")
        app.buttons["More options"].tap()
        let copy = app.buttons["Save a copy"]
        XCTAssertTrue(copy.waitForExistence(timeout: 3))
        copy.tap()
        received("SplitButton split_button_main_clicked|save|Menu menu_item_selected|SplitButton split_button_menu_item_clicked label=Save a copy|copy")
    }

    /// The keyboard's Send is the bar's Send: one press of it is told, and
    /// words that are none are sent by neither.
    func testTheKeyboardsSendIsToldAsTheBarsButtons() {
        launch("ai-input-bar", arguments: ["-analytics"])
        let field = app.textFields["Ask the assistant"]
        XCTAssertTrue(field.waitForExistence(timeout: 3))
        field.tap()
        field.typeText("  \n")
        received("none")
        field.tap()
        field.typeText("Where is gate 7\n")
        let press = "Button button_clicked disabled=false emotion=null variant=default"
        received("\(press)|submit Where is gate 7")
        field.tap()
        field.typeText("And gate 8")
        app.buttons.matching(NSPredicate(format: "label == %@", "Send")).element.tap()
        received("\(press)|submit Where is gate 7|\(press)|submit And gate 8")
    }

    // MARK: A toast's time and its swipe (decision 343)

    private var toastWords: XCUIElement { app.staticTexts["Place saved"] }

    private func showToast(_ scenario: String, file: StaticString = #filePath, line: UInt = #line) {
        launch(scenario)
        app.buttons["Show"].tap()
        XCTAssertTrue(toastWords.waitForExistence(timeout: 3), "no toast", file: file, line: line)
        // It has arrived.
        var last = toastWords.frame, since = Date()
        XCTAssertTrue(within(3) {
            let now = toastWords.frame
            if now != last { last = now; since = Date() }
            return Date().timeIntervalSince(since) > 0.3
        }, "it never came to rest", file: file, line: line)
    }

    /// How many seconds each toast was there, by the app's clock.
    private var toastsLasted: [Double] {
        let label = app.staticTexts["toast-lasted"].label
        return label == "none" ? [] : label.components(separatedBy: "|").compactMap(Double.init)
    }

    /// How far the toast has been left and right of its place.
    private var toastMoved: (left: Int, right: Int) {
        let ends = app.staticTexts["toast-moved"].label.components(separatedBy: " ").compactMap(Int.init)
        return ends.count == 2 ? (ends[0], ends[1]) : (0, 0)
    }

    /// From a place on `part` as far as `by`, held before the finger lifts
    /// unless flung.
    private func dragToast(from part: XCUIElement, by: CGVector, speed: CGFloat = 400, flung: Bool = false) {
        let frame = part.frame
        let start = app.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: frame.midX, dy: frame.midY))
        start.press(forDuration: 0.05, thenDragTo: start.withOffset(by), withVelocity: XCUIGestureVelocity(flung ? 2000 : speed), thenHoldForDuration: flung ? 0 : 0.3)
    }

    /// The width of the screen less 16 on each side.
    private var toastWidth: CGFloat { app.windows.firstMatch.frame.width - 32 }

    func testAToastStaysWhileItIsHeldAndGoesOnItsTimeLeft() {
        showToast("toast")
        toastWords.press(forDuration: 5)
        XCTAssertTrue(toastWords.exists, "it went from under the finger: \(toastsLasted)")
        XCTAssertTrue(toastWords.waitForNonExistence(timeout: 5), "let go, it never went")
        // Its own three seconds, and the five it was held.
        XCTAssertEqual(toastsLasted.first ?? 0, 8.3, accuracy: 0.6)
        app.buttons["Show"].tap()
        XCTAssertTrue(within(8) { self.toastsLasted.count == 2 }, "the next one never went")
        XCTAssertEqual(toastsLasted.last ?? 0, 3, accuracy: 0.4, "one nobody touches is there for its time")
        received("shown|gone|shown|gone")
    }

    /// One toast held stops every toast's time, as the web's and Compose's.
    func testAToastStaysWhileAnotherIsHeld() {
        launch("toast")
        app.buttons["Show older"].tap()
        let older = app.staticTexts["Older"]
        XCTAssertTrue(older.waitForExistence(timeout: 3))
        app.buttons["Show"].tap()
        XCTAssertTrue(toastWords.waitForExistence(timeout: 3))
        older.press(forDuration: 5)
        XCTAssertTrue(toastWords.exists, "it went while the other was held: \(toastsLasted)")
        XCTAssertTrue(toastWords.waitForNonExistence(timeout: 5), "let go, it never went")
        XCTAssertTrue(older.exists)
    }

    func testAToastsTimeStopsWhileTheAppIsAway() {
        showToast("toast")
        XCUIDevice.shared.press(.home)
        XCTAssertTrue(app.wait(for: .runningBackground, timeout: 5) || app.state == .runningBackgroundSuspended)
        Thread.sleep(forTimeInterval: 4)
        app.activate()
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: 5))
        XCTAssertTrue(within(1) { toastWords.exists }, "it went while nobody could see it: \(toastsLasted)")
        XCTAssertTrue(within(6) { self.toastsLasted.count == 1 }, "back, it never went")
        XCTAssertGreaterThan(toastsLasted.first ?? 0, 6.5)
    }

    /// The first one's time was still running, and closed the second.
    func testAToastShownAgainHasItsWholeTime() {
        showToast("toast")
        app.buttons["Dismiss notification"].tap()
        XCTAssertTrue(within(3) { self.toastsLasted.count == 1 })
        app.buttons["Show"].tap()
        XCTAssertTrue(within(8) { self.toastsLasted.count == 2 }, "the second never went")
        XCTAssertLessThan(toastsLasted.first ?? 9, 2.9, "the first went by itself: this proves nothing")
        XCTAssertEqual(toastsLasted.last ?? 0, 3, accuracy: 0.4)
    }

    /// Past half its width, or flung a little way, it leaves the way it is
    /// swiped: to the inline end.
    func testASwipeToTheEndSendsAToastAway() {
        for (scenario, end) in [("toast-stays", 1.0), ("toast-rtl", -1.0)] {
            for flung in [false, true] {
                showToast(scenario)
                dragToast(from: toastWords, by: CGVector(dx: end * (flung ? 90 : toastWidth * 0.6), dy: 6), flung: flung)
                XCTAssertTrue(toastWords.waitForNonExistence(timeout: 3), "\(scenario), flung \(flung): it is still there")
                received("shown|gone")
                app.buttons["Show"].tap()
                XCTAssertTrue(toastWords.waitForExistence(timeout: 3), "\(scenario): no other")
                XCTAssertTrue(within(3) { abs(self.toastWords.frame.midX - self.app.windows.firstMatch.frame.midX) < self.toastWidth / 2 },
                              "\(scenario): the next one is not in its place")
                app.terminate()
            }
        }
    }

    /// Less than half its width it follows the finger and comes back; the other
    /// way, up and down it does not move.
    func testAShortDragOfAToastSpringsBack() {
        for (scenario, end) in [("toast-stays", 1.0), ("toast-rtl", -1.0)] {
            showToast(scenario)
            let rest = toastWords.frame
            for (name, by) in [("the other way", CGVector(dx: -end * 200, dy: 0)), ("up", CGVector(dx: end * 20, dy: -200)),
                               ("down", CGVector(dx: end * 5, dy: 60))] {
                dragToast(from: toastWords, by: by)
                XCTAssertTrue(toastWords.exists, "\(scenario), \(name): it went")
                XCTAssertEqual(toastMoved.right - toastMoved.left, 0, accuracy: 1, "\(scenario), \(name)")
            }
            // Slow, as below: a busy machine lost 25 of the 120 on 1 Jan 2027.
            dragToast(from: toastWords, by: CGVector(dx: end * 120, dy: 0), speed: 80)
            XCTAssertTrue(within(3) { self.toastWords.exists && self.toastWords.frame == rest }, "\(scenario): it is at \(toastWords.frame), not \(rest)")
            let went = end > 0 ? toastMoved.right : -toastMoved.left
            XCTAssertTrue((100...121).contains(went), "\(scenario): the finger went 120 and the toast \(went)")
            XCTAssertEqual(end > 0 ? toastMoved.left : toastMoved.right, 0, accuracy: 1, scenario)
            received("shown")
            app.terminate()
        }
    }

    /// Its buttons take their taps, and a drag that starts on one is the
    /// toast's, which presses nothing.
    func testAToastsButtonsTapAndASwipeFromOnePressesNothing() {
        showToast("toast-stays")
        let undo = app.buttons["Undo"], close = app.buttons["Dismiss notification"]
        undo.tap()
        received("shown|undo")
        // Slow, so a busy machine that hears few of the finger's places loses
        // little of the way before a drag is one.
        dragToast(from: undo, by: CGVector(dx: 60, dy: 0), speed: 80)
        // The finger's 60, less what it goes before a drag is one.
        XCTAssertTrue(within(3) { (40...61).contains(self.toastMoved.right) }, "it went \(toastMoved)")
        received("shown|undo")
        // As fast as a fling, but the finger stops before it lifts.
        dragToast(from: undo, by: CGVector(dx: 90, dy: 0), speed: 2000)
        XCTAssertTrue(toastWords.exists, "a fast drag that stopped was taken for a fling")
        received("shown|undo")
        dragToast(from: undo, by: CGVector(dx: 90, dy: 0), flung: true)
        XCTAssertTrue(toastWords.waitForNonExistence(timeout: 3), "flung from its button it is still there")
        received("shown|undo|gone")
        app.buttons["Show"].tap()
        XCTAssertTrue(close.waitForExistence(timeout: 3))
        close.tap()
        XCTAssertTrue(toastWords.waitForNonExistence(timeout: 3))
        received("shown|undo|gone|shown|gone")
    }

    /// The page under it still scrolls, a swipe on it is not the page's way
    /// back, and one from the screen's edge is.
    func testAToastLeavesThePageItsScrollAndItsWayBack() {
        showToast("toast-stays")
        let row = app.staticTexts["Row 8"], before = row.frame.minY
        row.press(forDuration: 0.05, thenDragTo: app.staticTexts["Row 3"], withVelocity: .slow, thenHoldForDuration: 0.2)
        XCTAssertTrue(within(3) { before - row.frame.minY > 100 }, "the page did not scroll")
        dragToast(from: toastWords, by: CGVector(dx: toastWidth * 0.6, dy: 0))
        XCTAssertTrue(toastWords.waitForNonExistence(timeout: 3))
        XCTAssertTrue(app.buttons["Show"].exists, "the swipe took the page back")
        app.buttons["Show"].tap()
        XCTAssertTrue(toastWords.waitForExistence(timeout: 3))
        let edge = app.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: 1, dy: toastWords.frame.midY))
        edge.press(forDuration: 0.05, thenDragTo: edge.withOffset(CGVector(dx: 300, dy: 0)), withVelocity: .fast, thenHoldForDuration: 0)
        XCTAssertTrue(app.staticTexts["The first page"].waitForExistence(timeout: 3), "the edge did not take the page back")
        received("shown|gone|shown")
    }
}
