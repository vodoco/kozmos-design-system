#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// How a field and a control look at rest, disabled, read-only and in error,
/// held to the one table the web, iPhone and Android share:
/// `scripts/component-looks/controls.json` (decisions 301, 310 and 311).
///
/// `KozmosLooksTableTestCase` draws each part and reads it. What iPhone cannot
/// follow is named below with why: a new row, or a part that stops drawing one,
/// fails until it is drawn or named.
final class KozmosControlsTableTests: KozmosLooksTableTestCase {
    override class var file: String { "controls.json" }
    override class var notDrawn: [String: String] { reasons }
    private static let reasons: [String: String] = {
        var why: [String: String] = [:]
        func name(_ rows: [String], _ reason: String) { for row in rows { why[row] = reason } }

        name(["Slider track / rest", "Slider track / disabled", "Slider range / rest", "Slider range / disabled", "Slider range / error",
              "Slider thumb / rest", "Slider thumb / disabled", "Slider thumb / error"],
             "the system draws the slider from one colour: testADisabledSliderIsGrey reads it")
        name(["Menu item / rest", "Menu item / disabled", "Menu shortcut / disabled"],
             "the system draws the menu's rows, in a window of its own")
        name(["SegmentedControl / error / edge"], "2 wide where the web has an edge of 1 and a ring of 1 round it: the same line")
        name(["Listbox option / rest / height", "Listbox option / rest / corner", "Listbox option / disabled / height",
              "Listbox option / disabled / corner"], "a row at rest is its list's own ground: the chosen one shows both")
        name(["SegmentedControl one segment / disabled / height", "SegmentedControl one segment / disabled / corner"],
             "a segment that is not chosen has no fill: the chosen one shows both")
        name(["Tabs tab / rest / corner", "Tabs tab / disabled / corner"],
             "a tab that is not chosen has no fill to show a corner: KozmosTabsMetrics has it")
        name(["Calendar day / rest / height", "Calendar day / rest / corner", "Calendar day / disabled / height", "Calendar day / disabled / corner"],
             "a day at rest has no fill: the chosen one shows both")
        for button in ["Calendar month button / rest", "Calendar month button / disabled", "Calendar month button at its limit / disabled",
                       "DateRangePicker month button at its limit / disabled"] {
            name(["\(button) / height", "\(button) / corner"], "it has no plate to show either: KozmosCalendarTests has its box")
        }
        name(["LocationPin featured / disabled / mark"],
             "SwiftUI cannot tell a picture from an icon, and the logo is a picture: the whole of it is dimmed")
        return why
    }()

    // MARK: - The checks

    @MainActor func testTextFieldsAreTheTables() async throws { try await check(Self.fields) }
    @MainActor func testPickersAreTheTables() async throws { try await check(Self.pickers) }
    @MainActor func testChoicesAreTheTables() async throws { try await check(Self.choices) }
    @MainActor func testListsAreTheTables() async throws { try await check(Self.lists) }
    @MainActor func testPlacesAreTheTables() async throws { try await check(Self.places) }

    /// The system's slider takes one colour, its range's: the theme's 600, and
    /// a grey once disabled. Nothing disabled is blue.
    @MainActor func testADisabledSliderIsGrey() async throws {
        let box = CGRect(x: 0, y: 0, width: 240, height: 60)
        for scheme in [ColorScheme.light, .dark] {
            let theme = try DrawnPixels.resolved(KozmosColors.primitivesColorsTheme600, in: scheme)
            let half = (Int(theme.b) - Int(theme.r)) / 2
            func blue(disabled: Bool) async throws -> CGRect? {
                let slider = KozmosSlider(value: .constant(0.6)).disabled(disabled).padding(10)
                    .frame(width: box.width, height: box.height)
                    .background(KozmosColors.primitivesColorsBackground0).environment(\.colorScheme, scheme)
                return try await RenderedPixels.render(slider, size: box.size)
                    .boundingBox(in: box) { r, _, b in Int(b) - Int(r) > half }
            }
            let working = try await blue(disabled: false)
            XCTAssertGreaterThan(working?.width ?? 0, 60, "\(scheme): the range")
            let dead = try await blue(disabled: true)
            XCTAssertNil(dead, "\(scheme): blue in a disabled slider")
        }
    }

    @MainActor private static var all: [Drawing] { fields + pickers + choices + lists + places }

    @MainActor func testEveryRowIsDrawnOrNamed() throws { try accountForEveryRow(Self.all, atLeast: 131) }
}

// MARK: - The parts

extension KozmosControlsTableTests {
    private static let white = "primitives-colors-background-0"
    private static let levels: [KozmosListboxOption] = [.init(value: "1", label: "Level 1"), .init(value: "2", label: "Level 2")]
    private static let us = Locale(identifier: "en_US")
    private static func day(_ day: Int) -> Date {
        var parts = DateComponents()
        parts.year = 2026; parts.month = 12; parts.day = day; parts.hour = 9; parts.minute = 30
        return Calendar(identifier: .gregorian).date(from: parts)!
    }

    /// The four states a field has, and whether each is disabled, read-only
    /// or in error.
    private static let states: [(name: String, off: Bool, read: Bool, wrong: Bool)] = [
        ("rest", false, false, false), ("disabled", true, false, false), ("read-only", false, true, false), ("error", false, false, true),
    ]

    @MainActor static var fields: [Drawing] {
        var all: [Drawing] = []
        for (state, off, read, wrong) in states {
            all.append(draw("Input", state) { KozmosInput(text: .constant("Gate 1"), disabled: off, readOnly: read, error: wrong) })
            if state != "read-only" {
                all.append(draw("PasswordInput", state, mark: .trailing(36)) {
                    KozmosPasswordInput(text: .constant("Gate 1"), disabled: off, error: wrong, defaultVisible: true)
                })
            }
            all.append(draw("Textarea", state, height: 128) {
                KozmosTextarea(text: .constant("Gate 1"), error: wrong, readOnly: read).disabled(off)
            })
            // The field between its two buttons, and the button at its start.
            all.append(draw("NumberInput", state, fillAt: 60, also: steps(state)) {
                KozmosNumberInput(value: .constant(4), disabled: off, readOnly: read, error: wrong)
            })
            all.append(draw("NumberInput step", state, mark: .leading(36), also: ["primitives-colors-foreground-0", "semantics-disabled-foreground"]) {
                KozmosNumberInput(value: .constant(4), disabled: off, readOnly: read, error: wrong)
            })
            all.append(draw("OTPInput", state, width: 300, within: CGRect(x: -2, y: -2, width: 47, height: 60)) {
                KozmosOTPInput(value: .constant("111111"), disabled: off, readOnly: read, error: wrong)
            })
            all.append(draw("Search", state, mark: .leading(24)) {
                KozmosSearch(text: .constant("Gate 1"), error: wrong, readOnly: read).disabled(off)
            })
            all.append(draw("ChipInput", state) {
                KozmosChipInput(values: .constant([]), disabled: off, readOnly: read, error: wrong, initialText: "Gate 1")
            })
        }
        all.append(draw("NumberInput step", "mixed", mark: .leading(36), also: ["primitives-colors-foreground-500"]) {
            KozmosNumberInput(value: .constant(4), mixed: true, mixedLabel: "Mixed")
        })
        all.append(draw("SearchBar", "rest", mark: .leading(24)) { KozmosSearchBar(text: .constant("Gate 1")) })
        all.append(draw("SearchBar", "disabled", words: .leading(130), also: ["primitives-colors-foreground-400"]) {
            KozmosSearchBar(text: .constant("Gate 1")).disabled(true)
        })
        for (state, off, wrong) in [("rest", false, false), ("disabled", true, false), ("error", false, true)] {
            all.append(draw("FileUpload", state, width: 300, height: 190) { KozmosFileUpload(error: wrong).disabled(off) })
        }
        return all
    }

    /// The buttons' marks, beside the number.
    private static func steps(_ state: String) -> [String] {
        state == "read-only" ? ["semantics-disabled-foreground"] : []
    }

    @MainActor static var pickers: [Drawing] {
        var all: [Drawing] = []
        for (state, off, read, wrong) in states {
            let status: KozmosInputStatus = wrong ? .error : .default
            if state != "read-only" {
                all.append(draw("Select", state, mark: .trailing(30)) {
                    KozmosSelect(value: "Level 1", placeholder: "Choose", disabled: off, error: wrong) {
                        KozmosSelectItem(value: "1", label: "Level 1", selection: .constant("1"))
                    }
                })
            }
            all.append(draw("Combobox", state, mark: .trailing(30)) {
                KozmosCombobox(value: .constant("1"), inputValue: .constant("Level 1"), options: levels, disabled: off, readOnly: read, error: wrong)
            })
            all.append(draw("MultiSelect", state, mark: .trailing(30), also: read ? ["semantics-border-subtle"] : []) {
                // Read only, its words are its chips'.
                KozmosMultiSelect(selectedValues: .constant(read ? ["1"] : []), searchValue: .constant("Gate 1"), options: levels,
                                  disabled: off, readOnly: read, error: wrong)
            })
            all.append(draw("DatePicker", state, mark: .leading(24)) {
                KozmosDatePicker(selection: .constant(day(10)), status: status, disabled: off, readOnly: read, locale: us)
            })
            all.append(draw("DateRangePicker", state, width: 330, height: 120, within: CGRect(x: -4, y: -4, width: 166, height: 90), mark: .leading(24)) {
                KozmosDateRangePicker(startDate: .constant(day(10)), endDate: .constant(day(14)), disabled: off, readOnly: read, status: status, locale: us)
            })
            all.append(draw("TimePicker", state, mark: .leading(24)) {
                KozmosTimePicker(selection: .constant(day(10)), status: status, disabled: off, readOnly: read, locale: us)
            })
            // Its swatch is the colour it holds.
            all.append(draw("ColorPicker", state, mark: .trailing(30), skip: CGRect(x: 8, y: 8, width: 28, height: 28)) {
                KozmosColorPicker(value: .constant("#135BEC"), disabled: off, readOnly: read, status: status)
            })
        }
        let chip = CGRect(x: 7, y: 7, width: 130, height: 30)
        for (state, off, read) in [("disabled", true, false), ("read-only", false, true)] {
            all.append(draw("MultiSelect chip", state, width: 300, within: chip, mark: .trailing(20)) {
                KozmosMultiSelect(selectedValues: .constant(["1"]), options: levels, disabled: off, readOnly: read)
            })
            all.append(draw("ChipInput chip", state, width: 300, within: chip, mark: .trailing(20)) {
                KozmosChipInput(values: .constant(["Level 1"]), disabled: off, readOnly: read)
            })
        }
        return all
    }

    @MainActor static var choices: [Drawing] {
        var all: [Drawing] = []
        let mark = CGRect(x: -4, y: -4, width: 30, height: 60)
        for (state, on, off, wrong) in [("rest", false, false, false), ("disabled", false, true, false), ("disabled-on", true, true, false), ("error", false, false, true)] {
            all.append(draw("Checkbox", state, within: mark, words: .after) {
                KozmosCheckbox(checked: .constant(on), label: "Level 1", disabled: off, error: wrong)
            })
            all.append(draw("Radio", state, within: mark, words: .after) {
                KozmosRadioGroupItem(value: "a", label: "Level 1", selection: .constant(on ? "a" : ""), disabled: off, error: wrong)
            })
            all.append(draw("Radio card", state, height: 130, words: .trailing(170), mark: .leading(36), also: ["semantics-border-input"]) {
                KozmosRadioGroupItem(value: "a", label: "Level 1", variant: .card, selection: .constant(on ? "a" : ""), disabled: off, error: wrong)
            })
            all.append(draw("Radio tile", state, height: 160, mark: .trailing(30), also: ["primitives-colors-background-200"]) {
                KozmosRadioGroupItem(value: "a", label: "Level 1", variant: .tile, selection: .constant(on ? "a" : ""), disabled: off, error: wrong)
            })
            all.append(draw("Switch", state, within: CGRect(x: -4, y: -4, width: 54, height: 60), fillAt: on ? 6 : -8, words: .after) {
                KozmosSwitch(checked: .constant(on), label: "Level 1", disabled: off, error: wrong)
            })
        }
        all.append(draw("Chip", "rest") { KozmosChip(text: "Cafes") {} })
        for (state, on) in [("disabled", false), ("disabled-on", true)] {
            all.append(draw("Chip", state, mark: .leading(16)) {
                KozmosChip(text: "Cafes", variant: .brand, emotion: .success, selected: on, disabled: true, icon: { KozmosIcon("marker-pin-01", size: .sm) }, action: {})
            })
        }
        // The middle one of three: the track's corners are round its ends.
        let list = CGRect(x: 94, y: 2, width: 112, height: 48)
        for (state, off, wrong) in [("rest", false, false), ("disabled", true, false), ("error", false, true)] {
            all.append(draw("SegmentedControl", state, words: .trailing(110), also: ["primitives-colors-background-0", "primitives-colors-background-200", "primitives-colors-foreground-0", "semantics-emotion-danger-text"]) {
                KozmosSegmentedControl(selection: .constant(0), items: ["List", "Map"], disabled: off, fullWidth: true, error: wrong)
            })
            if !wrong {
                all.append(draw("SegmentedControl chosen", state, width: 300, within: list) {
                    KozmosSegmentedControl(selection: .constant(1), items: ["List", "Map", "Both"], disabled: off, fullWidth: true)
                })
            }
        }
        // An option disabled alone, on the track beside the chosen one.
        all.append(draw("SegmentedControl one segment", "disabled", width: 300, within: CGRect(x: 104, y: 2, width: 92, height: 48),
                        on: "primitives-colors-background-100") {
            KozmosSegmentedControl(value: .constant("list"), items: [
                .init(value: "list", label: "List"), .init(value: "map", label: "Map", disabled: true), .init(value: "both", label: "Both"),
            ], fullWidth: true)
        })
        for (state, on, off) in [("rest", false, false), ("disabled", false, true), ("disabled-on", true, true)] {
            all.append(draw("ToggleButton", state, mark: .leading(24)) {
                KozmosToggleButton(isOn: .constant(on), label: "Labels", iconName: "marker-pin-01").disabled(off)
            })
        }
        all.append(draw("Rating star", "rest", within: CGRect(x: 0, y: 0, width: 220, height: 44)) { KozmosRating(value: .constant(5)) })
        all.append(draw("Rating star", "read-only", within: CGRect(x: 0, y: 0, width: 140, height: 24)) { KozmosRating(value: .constant(5), readOnly: true) })
        return all
    }

    @MainActor static var lists: [Drawing] {
        var all: [Drawing] = []
        for (state, on, off) in [("rest", false, false), ("disabled", false, true), ("disabled-on", true, true)] {
            all.append(draw("Listbox option", state, height: 80, on: on ? nil : white, mark: .trailing(30)) {
                KozmosListbox(options: [KozmosListboxOption(value: "1", label: "Level 1", disabled: off)], selectedValues: .constant(on ? ["1"] : []),
                              embedded: true)
            })
        }
        for (state, off) in [("rest", false), ("disabled", true)] {
            all.append(draw("Tabs tab", state, height: 90, within: CGRect(x: 124, y: 8, width: 100, height: 30), on: "primitives-colors-background-100") {
                KozmosTabs(selection: .constant("l")) {
                    KozmosTabsList {
                        KozmosTabsTrigger(value: "l", title: "List", selection: .constant("l"))
                        KozmosTabsTrigger(value: "m", title: "Map", selection: .constant("l")).disabled(off)
                    }
                }
            })
            all.append(draw("NavigationItem", state, within: CGRect(x: 0, y: 0, width: 240, height: 48), on: white) {
                KozmosNavigationItem(label: "Places", disabled: off) { KozmosIcon("marker-pin-01") }
            })
            all.append(draw("NavigationItem rail", state, width: 90, height: 110, within: CGRect(x: 0, y: 0, width: 90, height: 78), on: white) {
                KozmosNavigationItem(label: "Places", placement: .rail, content: .iconLabel, disabled: off) { KozmosIcon("marker-pin-01", size: .lg) }
            })
            all.append(draw("Tree row", state, within: CGRect(x: 0, y: 0, width: 240, height: 46), on: white) {
                KozmosTree(nodes: [KozmosTreeNode(id: "1", value: "Gate 1", meta: "Level 1", isDisabled: off)], divided: false)
            })
        }
        for (state, on) in [("disabled", false), ("disabled-on", true)] {
            all.append(draw("Tree check", state, within: CGRect(x: 0, y: 0, width: 60, height: 46), on: white) {
                KozmosTree(nodes: [KozmosTreeNode(id: "1", value: "Gate 1", isDisabled: true)], divided: false, selectionMode: .multiple,
                           selection: .constant(on ? ["1"] : []), checkable: true, checkRule: .independent)
            })
        }
        // December 2026: the 10th is in its second week, the 24th in its fourth.
        let weeks = CGRect(x: 0, y: 200, width: 330, height: 40)
        all.append(draw("Calendar day", "rest", width: 330, height: 400, within: weeks, on: white) { calendar() })
        all.append(draw("Calendar day", "disabled", width: 330, height: 400, within: weeks, on: white) { calendar(disabled: true) })
        all.append(draw("Calendar day", "disabled-on", width: 330, height: 400, within: CGRect(x: 158, y: 110, width: 40, height: 46), on: white) { calendar(disabled: true) })
        let buttons = CGRect(x: 230, y: 0, width: 100, height: 36)
        all.append(draw("Calendar month button", "rest", width: 330, height: 400, within: buttons, on: white) { calendar() })
        all.append(draw("Calendar month button", "disabled", width: 330, height: 400, within: buttons, on: white) { calendar(disabled: true) })
        all.append(draw("Calendar month button at its limit", "disabled", width: 330, height: 400, within: buttons, on: white) {
            KozmosCalendar(selection: .constant(day(10)), minimumDate: day(1), maximumDate: day(31), locale: us, today: day(29))
        })
        all.append(draw("DateRangePicker month button at its limit", "disabled", width: 330, height: 400, within: buttons, on: white) {
            KozmosCalendar(range: .constant(KozmosDateRangeValue(start: day(10), end: day(14))), minimumDate: day(1), maximumDate: day(31),
                           locale: us, today: day(29))
        })
        return all
    }

    @MainActor private static func calendar(disabled: Bool = false) -> KozmosCalendar {
        KozmosCalendar(selection: .constant(day(10)), locale: us, disabled: disabled, today: day(29))
    }

    @MainActor static var places: [Drawing] {
        var all: [Drawing] = []
        let states = [("rest", false, false), ("disabled", false, true), ("disabled-on", true, true)]
        for (state, on, off) in states {
            all.append(draw("CategoryTile", state, width: 100, height: 140, within: CGRect(x: -2, y: -2, width: 104, height: 76), words: .below) {
                KozmosCategoryTile(category: .init(id: "c", label: "Cafes", iconName: nil, selected: on, disabled: off), onSelect: { _ in }) {
                    KozmosIcon("marker-pin-01", size: .lg)
                }
            })
            // The distance is muted beside the time.
            all.append(draw("RouteOptionCard", state, width: 220, height: 160, also: off ? [] : ["primitives-colors-foreground-400"]) {
                KozmosRouteOptionCard(option: .init(
                    id: "q", label: "Quickest", durationSeconds: 240, durationLabel: "4 min", distanceMetres: 300, distanceLabel: "300 m",
                    preference: .quickest, selected: on, available: !off, warning: off ? "Closed at 22:00" : nil)) { _ in }
            })
            all.append(draw("LocationPin", state, width: 80, height: 100, across: true) {
                KozmosLocationPin(label: "4", number: 4, selected: on, isDisabled: off, onSelect: {})
            })
        }
        all.append(draw("LocationPin featured", "disabled", width: 80, height: 120, within: CGRect(x: -2, y: -2, width: 48, height: 48)) {
            KozmosLocationPin(label: "A", featured: true, isDisabled: true, onSelect: {}, markerContent: AnyView(KozmosIcon("marker-pin-01")))
        })
        for (state, off) in [("rest", false), ("disabled", true)] {
            all.append(draw("Toast action", state, width: 330, height: 140, within: CGRect(x: 222, y: 30, width: 70, height: 48), on: white) {
                KozmosToast(isPresented: .constant(true), title: "Saved", actionTitle: "Undo", showsCloseButton: false, autoDismissAfter: nil) {}
                    .frame(height: 100).disabled(off)
            })
            all.append(draw("Accordion trigger", state, width: 260, height: 90) {
                KozmosAccordion(variant: .boxed) {
                    KozmosAccordionItem(disabled: off) { KozmosAccordionTrigger(value: "1", title: "Level 1", selection: .constant(nil)) }
                }
            })
        }
        return all
    }
}
#endif
