#if os(iOS)
import SwiftUI
import UIKit
import XCTest
@testable import Kozmos

/// A part disabled from outside, by SwiftUI's own `.disabled(true)`, looks as
/// it does with its own `disabled: true`.
///
/// Kozmos does it itself: a settings row disables the control it is given.
/// A part that reads only its argument looks available there and takes no
/// tap. The system's plain button style dimmed such a part at least; the
/// style most of these parts have now leaves a disabled label as it is drawn,
/// and so does the system's borderless one, for a label Kozmos colours.
///
/// Each part is drawn three ways, in light and in dark: enabled, with its
/// argument, and disabled from outside. The last two are the same picture,
/// and not the first. A part with no argument is read for the disabled grey,
/// and for none of what it was drawn in enabled. VoiceOver hears it dimmed.
final class KozmosDisabledFromOutsideTests: XCTestCase {
    private static let page = Color(.sRGB, red: 0.5, green: 0.5, blue: 0.5, opacity: 1)

    /// One state of a part: how to draw it, given its own argument.
    private struct State {
        let name: String
        let size: CGSize
        /// Drawn in a window that has settled, for a part that measures the
        /// window it is in.
        let live: Bool
        /// Whether its controls can be read here: a scroll view hands a unit
        /// test none of what it holds, enabled or not.
        let readable: Bool
        let draw: @MainActor (Bool) -> AnyView

        init<V: View>(_ name: String, height: CGFloat = 160, live: Bool = false, readable: Bool = true, _ draw: @escaping @MainActor (Bool) -> V) {
            self.name = name; self.size = CGSize(width: 340, height: height); self.live = live; self.readable = readable
            self.draw = { AnyView(draw($0)) }
        }
    }

    @MainActor private func picture(_ state: State, argument: Bool, outside: Bool, _ scheme: ColorScheme) async throws -> RenderedPixels {
        let view = state.draw(argument).disabled(outside).padding(16)
            .frame(width: state.size.width, height: state.size.height)
            .background(Self.page).ignoresSafeArea().environment(\.colorScheme, scheme)
        guard state.live else { return try await RenderedPixels.render(view, size: state.size) }
        let window = UIWindow(frame: CGRect(origin: .zero, size: state.size))
        window.rootViewController = UIHostingController(rootView: view)
        window.makeKeyAndVisible()
        await settle()
        defer { window.isHidden = true }
        return try RenderedPixels(UIGraphicsImageRenderer(bounds: window.bounds).image { window.layer.render(in: $0.cgContext) },
                                  pointWidth: state.size.width)
    }

    @MainActor private func settle() async {
        for _ in 0..<10 { try? await Task.sleep(nanoseconds: 30_000_000) }
    }

    @MainActor private func check(_ states: [State], file: StaticString = #filePath, line: UInt = #line) async throws {
        var problems: [String] = []
        for state in states {
            for scheme in [ColorScheme.light, .dark] {
                let enabled = try await picture(state, argument: false, outside: false, scheme)
                let argument = try await picture(state, argument: true, outside: false, scheme)
                let outside = try await picture(state, argument: false, outside: true, scheme)
                let apart = try XCTUnwrap(outside.differingPixels(from: argument, tolerance: 2))
                if apart > 0 { problems.append("\(state.name), \(scheme): \(apart) pixels are not those of its own `disabled`") }
                let changed = try XCTUnwrap(outside.differingPixels(from: enabled, tolerance: 2))
                if changed < 40 { problems.append("\(state.name), \(scheme): only \(changed) pixels are not the enabled ones") }
            }
            if state.readable { problems += try await heard(state) }
        }
        XCTAssertEqual(problems, [], "\n" + problems.joined(separator: "\n"), file: file, line: line)
    }

    /// A part with no argument of its own, disabled from outside: its words and
    /// marks are the disabled grey, and nothing is in full ink or in the
    /// theme's colour.
    @MainActor private func checkGrey(_ states: [State], in region: CGRect? = nil, file: StaticString = #filePath, line: UInt = #line) async throws {
        var problems: [String] = []
        for state in states {
            for scheme in [ColorScheme.light, .dark] {
                let enabled = try await picture(state, argument: false, outside: false, scheme)
                let outside = try await picture(state, argument: false, outside: true, scheme)
                func count(_ colour: Color, _ drawn: RenderedPixels) throws -> Int {
                    let want = try DrawnPixels.resolved(colour, in: scheme)
                    return drawn.count(in: region ?? CGRect(origin: .zero, size: state.size)) { r, g, b in
                        abs(Int(r) - Int(want.r)) <= 3 && abs(Int(g) - Int(want.g)) <= 3 && abs(Int(b) - Int(want.b)) <= 3
                    }
                }
                let lively = [KozmosInk.default, KozmosColors.primitivesColorsTheme600,
                              KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle]
                let changed = try XCTUnwrap(outside.differingPixels(from: enabled, tolerance: 2))
                if changed < 40 { problems.append("\(state.name), \(scheme): only \(changed) pixels are not the enabled ones") }
                let left = try lively.reduce(0) { try $0 + count($1, outside) }
                if left > 0 { problems.append("\(state.name), \(scheme): \(left) pixels are drawn as they are enabled") }
                let grey = try count(KozmosDisabledLook.ink, outside)
                if grey < 40 { problems.append("\(state.name), \(scheme): \(grey) pixels in the disabled grey") }
            }
            if state.readable { problems += try await heard(state) }
        }
        XCTAssertEqual(problems, [], "\n" + problems.joined(separator: "\n"), file: file, line: line)
    }

    /// Every control a part disabled from outside has is heard dimmed.
    @MainActor private func heard(_ state: State) async throws -> [String] {
        var problems: [String] = []
        try await inspectAccessibility(state.draw(false).disabled(true).frame(width: 340)) { window in
            var controls: [NSObject] = []
            for _ in 0..<10 where controls.isEmpty {
                controls = accessibilityNodes(window).filter {
                    $0 is UITextField || $0.accessibilityTraits.contains(.button) || $0.accessibilityTraits.contains(.notEnabled)
                }
                if controls.isEmpty { await settle() }
            }
            if controls.isEmpty { problems.append("\(state.name): no control is heard\n\(describeAccessibility(window))") }
            problems += controls
                .filter { ($0 as? UITextField)?.isEnabled ?? !$0.accessibilityTraits.contains(.notEnabled) }
                .map { "\(state.name): \($0.accessibilityLabel ?? "a field") is heard as enabled" }
        }
        return problems
    }

    // MARK: The parts

    private static let day = Date(timeIntervalSince1970: 1_769_299_200)

    @MainActor func testACheckbox() async throws {
        try await check([
            State("off") { KozmosCheckbox(checked: .constant(false), label: "Step-free", description: "Lifts only", disabled: $0) },
            State("on") { KozmosCheckbox(checked: .constant(true), label: "Step-free", disabled: $0) },
            State("mixed") { KozmosCheckbox(checked: .constant(.indeterminate), label: "Step-free", disabled: $0) },
        ])
    }

    @MainActor func testASwitch() async throws {
        try await check([
            State("off") { KozmosSwitch(checked: .constant(false), label: "Live location", description: "While open", disabled: $0, showStateLabel: true) },
            State("on") { KozmosSwitch(checked: .constant(true), label: "Live location", disabled: $0) },
            State("mixed") { KozmosSwitch(checked: .constant(false), label: "Live location", disabled: $0, mixed: true) },
            State("with a reset") { KozmosSwitch(checked: .constant(true), label: "Live location", disabled: $0, onResetMixed: {}) },
        ])
    }

    @MainActor func testARadio() async throws {
        try await check([
            State("chosen") { KozmosRadioGroupItem(value: "a", label: "Quickest", description: "Two lifts", selection: .constant("a"), disabled: $0) },
            State("not chosen") { KozmosRadioGroupItem(value: "a", label: "Quickest", selection: .constant("b"), disabled: $0) },
            State("a chosen card") {
                KozmosRadioGroupItem(value: "a", label: "Quickest", description: "Two lifts", variant: .card, selection: .constant("a"), disabled: $0)
            },
            State("a chosen tile") {
                KozmosRadioGroupItem(value: "a", label: "Quickest", variant: .tile, selection: .constant("a"), disabled: $0) { KozmosIcon("map-pin") }
            },
            State("a group with a reset", height: 220) { disabled in
                KozmosRadioGroup(onResetMixed: {}, disabled: disabled) {
                    KozmosRadioGroupItem(value: "a", label: "Quickest", selection: .constant("a"))
                    KozmosRadioGroupItem(value: "b", label: "Step-free", selection: .constant("a"))
                }
            },
        ])
    }

    @MainActor func testASegmentedControl() async throws {
        try await check([
            State("at rest") { KozmosSegmentedControl(selection: .constant(0), items: ["List", "Map"], disabled: $0) },
            State("with a reset") { KozmosSegmentedControl(selection: .constant(0), items: ["List", "Map"], disabled: $0, label: "View", onResetMixed: {}) },
        ])
    }

    @MainActor func testAListbox() async throws {
        try await check([
            State("with an action", height: 260, readable: false) {
                KozmosListbox(options: [KozmosListboxOption(value: "a", label: "Overview", description: "Whole level", trailing: "Plan"),
                                        KozmosListboxOption(value: "b", label: "Gates")],
                              selectedValues: .constant(["a"]), disabled: $0,
                              actions: [KozmosPickerAction(id: "new", label: "New view") {}])
            },
        ])
    }

    @MainActor func testANavigationItem() async throws {
        try await check([
            State("a row") { KozmosNavigationItem(label: "Home, with a longer name", disabled: $0) },
            State("a selected row") { KozmosNavigationItem(label: "Home", selected: true, disabled: $0) },
            State("a selected rail item") { KozmosNavigationItem(label: "Home", placement: .rail, selected: true, disabled: $0) },
        ])
    }

    @MainActor func testAnInput() async throws {
        try await check([
            State("empty") { KozmosInput(text: .constant(""), label: "Name", placeholder: "Gate or shop", disabled: $0) },
            State("with a copy") { KozmosInput(text: .constant("KZ-1"), disabled: $0, action: .copy()) },
            State("with a pressed toggle") {
                KozmosInput(text: .constant("KZ-1"), disabled: $0,
                            action: .toggle(label: "Lock", icon: Image(systemName: "lock"), isPressed: .constant(true)))
            },
            State("with an edit") { KozmosInput(text: .constant("KZ-1"), disabled: $0, action: .edit(label: "Edit") {}) },
            State("with a reset") { KozmosInput(text: .constant("KZ-1"), disabled: $0, onResetMixed: {}) },
        ])
    }

    @MainActor func testAColourPicker() async throws {
        try await check([
            State("closed") { KozmosColorPicker(label: "Brand", helperText: "As printed", disabled: $0) },
            State("open", height: 720) { KozmosColorPicker(label: "Brand", defaultOpen: true, disabled: $0) },
        ])
    }

    @MainActor func testADateField() async throws {
        try await check([
            State("with a value") { KozmosDatePicker(selection: .constant(Self.day), label: "Visit", disabled: $0) },
            State("with a reset") { KozmosDatePicker(selection: .constant(Self.day), label: "Visit", disabled: $0, onResetMixed: {}) },
        ])
    }

    @MainActor func testATimeField() async throws {
        try await check([
            State("with a value") { KozmosTimePicker(selection: .constant(Self.day), label: "Opens", disabled: $0) },
        ])
    }

    @MainActor func testADateRange() async throws {
        try await check([
            State("with its summary", height: 220) {
                KozmosDateRangePicker(startDate: .constant(Self.day), endDate: .constant(Self.day), label: "Stay", disabled: $0,
                                      showsCalendarPreview: true, onResetMixed: {})
            },
        ])
    }

    @MainActor func testAPasswordInput() async throws {
        try await check([
            State("empty") { KozmosPasswordInput(text: .constant(""), label: "Code", placeholder: "Door code", disabled: $0) },
            State("shown") { KozmosPasswordInput(text: .constant("lift"), label: "Code", disabled: $0, visible: true) },
        ])
    }

    @MainActor func testANumberInput() async throws {
        try await check([
            State("with steppers and a unit") { KozmosNumberInput(value: .constant(2), label: "Width", disabled: $0, unit: "m") },
            State("with a reset") { KozmosNumberInput(value: .constant(2), label: "Width", disabled: $0, onResetMixed: {}) },
        ])
    }

    @MainActor func testAChip() async throws {
        try await check([
            State("chosen") { KozmosChip(text: "Cafés", selected: true, disabled: $0, action: {}) },
            State("with a remove") { KozmosChip(text: "Cafés", disabled: $0, onRemove: {}) },
        ])
    }

    @MainActor func testAnAssistantsInputBar() async throws {
        try await check([
            State("empty") { KozmosAIInputBar(text: .constant(""), onSubmit: { _ in }, disabled: $0, onVoiceStart: {}) },
            State("with words") { KozmosAIInputBar(text: .constant("Where is gate 12?"), onSubmit: { _ in }, disabled: $0) },
        ])
    }

    /// A result's own word for disabled is unavailable: its row is grey. A
    /// name in another language is heard through an element of its own.
    @MainActor func testAResult() async throws {
        func card(_ disabled: Bool, _ language: String?) -> some View {
            KozmosPOIResultCard(
                poi: KozmosPOIPresentation(id: "a", name: "Gate 12", categoryLabel: "Gate", floorLabel: "Level 1"),
                result: KozmosPOIResultPresentation(poiId: "a", resultIndex: 0, available: !disabled, nameLanguage: language),
                onSelect: { _ in })
        }
        try await check([
            State("at rest") { card($0, nil) },
            State("named in another language") { card($0, "de") },
        ])
    }

    /// ToggleButton has no argument of its own.
    @MainActor func testAToggleButton() async throws {
        try await checkGrey([
            State("off") { _ in KozmosToggleButton(isOn: .constant(false), label: "Step-free", iconName: "check") },
            State("on") { _ in KozmosToggleButton(isOn: .constant(true), label: "Step-free") },
            State("on, outlined") { _ in KozmosToggleButton(isOn: .constant(true), label: "Step-free", variant: .outline) },
            State("mixed") { _ in KozmosToggleButton(isOn: .constant(false), label: "Step-free", mixed: true) },
        ])
        // Its reset goes, as the web's does.
        let reset = State("with a reset") { _ in KozmosToggleButton(isOn: .constant(true), label: "Step-free", onResetMixed: {}) }
        let alone = State("on") { _ in KozmosToggleButton(isOn: .constant(true), label: "Step-free") }
        let given = try await picture(reset, argument: false, outside: true, .light)
        let want = try await picture(alone, argument: false, outside: true, .light)
        XCTAssertEqual(try XCTUnwrap(given.differingPixels(from: want, tolerance: 2)), 0, "its reset is still offered")
    }

    /// A toast's action is grey, as the web's; its words are not.
    @MainActor func testAToastsAction() async throws {
        let toast = State("toast", height: 220, readable: false) { _ in
            KozmosToast(isPresented: .constant(true), title: "Saved", actionTitle: "Undo", showsCloseButton: false, onAction: {})
        }
        // The toast's end, clear of its title, whose ink is the action's.
        try await checkGrey([toast], in: CGRect(x: 200, y: 0, width: 140, height: 220))
        for scheme in [ColorScheme.light, .dark] {
            let ink = try DrawnPixels.resolved(KozmosInk.default, in: scheme)
            let off = try await picture(toast, argument: false, outside: true, scheme)
            let title = off.count(in: CGRect(x: 0, y: 0, width: 200, height: 220)) { r, g, b in
                abs(Int(r) - Int(ink.r)) <= 6 && abs(Int(g) - Int(ink.g)) <= 6 && abs(Int(b) - Int(ink.b)) <= 6
            }
            XCTAssertGreaterThan(title, 40, "\(scheme): its title went grey with its action")
        }
    }

    /// Previous and Next have no argument either: grey, as the numbered
    /// links beside them.
    @MainActor func testAPaginationsPreviousAndNext() async throws {
        try await checkGrey([
            State("previous") { _ in KozmosPaginationPrevious {} },
            State("next") { _ in KozmosPaginationNext {} },
        ])
    }

    /// The selector has no argument of its own: disabled from outside, every
    /// level looks as one that is closed.
    @MainActor func testAFloorSelector() async throws {
        func floors(_ closed: Bool) -> [KozmosFloorPresentation] {
            ["3", "2", "1"].map { KozmosFloorPresentation(id: $0, label: "Level \($0)", shortLabel: $0, disabled: closed) }
        }
        try await check([
            State("a vertical list", height: 220) { KozmosFloorSelector(floors: floors($0), selectedFloor: .constant("2")) },
            State("a horizontal list") { KozmosFloorSelector(floors: floors($0), selectedFloor: .constant("2"), variant: .horizontalList) },
            State("a stepper", height: 220) { KozmosFloorSelector(floors: floors($0), selectedFloor: .constant("2"), variant: .compactStepper) },
            State("the switcher's open column", height: 300, live: true) {
                KozmosFloorSelector(floors: floors($0), selectedFloor: .constant("2"), variant: .collapsible, expanded: true)
            },
        ])
    }

    @MainActor func testAnAISearchButton() async throws {
        let on = State("on", live: true) { _ in KozmosAISearchButton {} }
        let enabled = try await picture(on, argument: false, outside: false, .light)
        let outside = try await picture(on, argument: false, outside: true, .light)
        XCTAssertGreaterThan(try XCTUnwrap(outside.differingPixels(from: enabled, tolerance: 2)), 40)
        let heard = try await heard(on)
        XCTAssertEqual(heard, [])
    }

    /// Where Kozmos disables a control from outside itself: a disabled row's
    /// control looks as one with its own argument.
    @MainActor func testASettingsRowsControl() async throws {
        var problems: [String] = []
        for scheme in [ColorScheme.light, .dark] {
            for on in [true, false] {
                func row(_ own: Bool) -> State {
                    State("row") { _ in
                        KozmosSettingsRow("Live location", disabled: true) { KozmosSwitch(checked: .constant(on), disabled: own) }
                    }
                }
                let given = try await picture(row(false), argument: false, outside: false, scheme)
                let own = try await picture(row(true), argument: false, outside: false, scheme)
                let apart = try XCTUnwrap(given.differingPixels(from: own, tolerance: 2))
                if apart > 0 { problems.append("\(on ? "on" : "off"), \(scheme): \(apart) pixels are not a disabled switch's") }
            }
        }
        XCTAssertEqual(problems, [], "\n" + problems.joined(separator: "\n"))
    }
}
#endif
