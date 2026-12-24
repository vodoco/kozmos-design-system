import SwiftUI
import XCTest
@testable import Kozmos

/// A field in a status (decision 255, the owner's ruling of 13 Dec 2026,
/// Material's convention, on every platform): its label and its message are
/// the status's text role, `semanticsEmotionDangerText`, `AlertText` or
/// `SuccessText`; its typed value stays plain, as at rest; its placeholder
/// and its action icons (the password toggle, the steppers' glyphs) are as at
/// rest; and its edge is the status's step, danger 600, alert 800 or success
/// 800 (decision 250).
///
/// A text field's own value is an AppKit view here, which `ImageRenderer`
/// leaves out: the label, the message, the edge and every other word or
/// glyph are SwiftUI's, and the value's colour is read from the field.
/// Textarea's text view, Search's field, Slider's track and thumb and the
/// menu Select opens from are AppKit's too: their edges, rings, labels and
/// messages are SwiftUI's.
///
/// Textarea, Search, Slider, SegmentedControl and Select take error alone, a
/// flag or words (GAP-375, GAP-377); FileUpload every status (GAP-376).
final class KozmosFieldStatusRolesTests: XCTestCase {
    private struct Status {
        let status: KozmosInputStatus
        let words: Color
        let edge: Color
        let name: String
    }

    private let statuses = [
        Status(status: .warning, words: KozmosColors.semanticsEmotionAlertText,
               edge: KozmosColors.primitivesColorsEmotionalAlert800, name: "warning"),
        Status(status: .success, words: KozmosColors.semanticsEmotionSuccessText,
               edge: KozmosColors.primitivesColorsEmotionalSuccess800, name: "success"),
        Status(status: .error, words: KozmosColors.semanticsEmotionDangerText,
               edge: KozmosColors.primitivesColorsEmotionalDanger600, name: "error"),
    ]

    private let options = [
        KozmosListboxOption(value: "l2", label: "Level 2"),
        KozmosListboxOption(value: "l3", label: "Level 3"),
    ]

    private typealias Draw = (KozmosInputStatus, String?, String?) -> AnyView

    /// Each field, given a status, a label and a message, and whether it
    /// draws its edge in the status. The error-only parts are given the flag
    /// in error and the message as their words.
    @MainActor private var fields: [(name: String, edged: Bool, statuses: [KozmosInputStatus], draw: Draw)] {
        let day = Date(timeIntervalSince1970: 1_769_299_200)
        let all: [KozmosInputStatus] = [.warning, .success, .error]
        return [
            ("Input", true, all, { AnyView(KozmosInput(text: .constant("Level 2"), label: $1, status: $0, helperText: $2)) }),
            ("PasswordInput", true, all, { AnyView(KozmosPasswordInput(text: .constant("lift"), label: $1, status: $0, helperText: $2)) }),
            ("NumberInput", true, all, { AnyView(KozmosNumberInput(value: .constant(2), label: $1, status: $0, helperText: $2)) }),
            ("OTPInput", true, all, { AnyView(KozmosOTPInput(length: 4, value: .constant("12"), label: $1, status: $0, helperText: $2)) }),
            ("Combobox", true, all, { AnyView(KozmosCombobox(options: self.options, label: $1, status: $0, helperText: $2)) }),
            ("MultiSelect", true, all, { AnyView(KozmosMultiSelect(options: self.options, label: $1, status: $0, helperText: $2)) }),
            ("ChipInput", true, all, { AnyView(KozmosChipInput(values: .constant(["Lift"]), label: $1, status: $0, helperText: $2)) }),
            ("ColorPicker", true, all, { AnyView(KozmosColorPicker(label: $1, helperText: $2, status: $0)) }),
            ("DatePicker", true, all, { AnyView(KozmosDatePicker(selection: .constant(day), label: $1 ?? "", helperText: $2, status: $0)) }),
            ("TimePicker", false, all, { AnyView(KozmosTimePicker(selection: .constant(day), label: $1 ?? "", helperText: $2, status: $0)) }),
            ("DateRangePicker", false, all, { AnyView(KozmosDateRangePicker(label: $1, helperText: $2, status: $0)) }),
            ("FieldWrapper", false, all, { AnyView(KozmosFieldWrapper(label: $1, status: $0, helperText: $2) { Text("Level 2") }) }),
            // Select's label and edge are its field's; its message is under
            // the menu it opens from (GAP-377), drawn here without the menu,
            // which ImageRenderer leaves out. Named, it shows its
            // placeholder, so its value cannot stand in for its label;
            // unnamed, its value.
            ("Select", true, [.error], { s, label, message in
                if let message {
                    return AnyView(KozmosSelect(value: "Level 2", placeholder: "Choose a floor", error: s == .error,
                                                errorMessage: message) { EmptyView() })
                }
                return AnyView(KozmosSelectField(value: label == nil ? "Level 2" : nil, placeholder: "Choose a floor", label: label, error: s == .error))
            }),
            ("Textarea", true, [.error], { s, l, m in
                AnyView(KozmosTextarea(text: .constant("Lift"), label: l, error: s == .error, errorMessage: m))
            }),
            ("Search", true, [.error], { s, l, m in
                AnyView(KozmosSearch(text: .constant("Lift"), label: l, error: s == .error, errorMessage: m))
            }),
            ("Slider", true, [.error], { s, l, m in
                AnyView(KozmosSlider(value: .constant(0.4), label: l, error: s == .error, errorMessage: m))
            }),
            // Its chosen option's words are the danger text role in error, as
            // React's: left out of the test with no label and no message.
            ("SegmentedControl", true, [.error], { s, l, m in
                AnyView(KozmosSegmentedControl(selection: .constant(0), items: ["Walk", "Lift"], label: l,
                                               error: s == .error, errorMessage: m))
            }),
            ("FileUpload", true, all, { s, l, m in AnyView(KozmosFileUpload(label: l, helperText: m, status: s)) }),
        ]
    }

    @MainActor private func draw<V: View>(_ view: V, in scheme: ColorScheme) throws -> DrawnPixels {
        try DrawnPixels.draw(
            view
                .frame(width: 320)
                .padding(8)
                .background(KozmosColors.primitivesColorsBackground0)
                .environment(\.colorScheme, scheme)
        )
    }

    @MainActor private func count(_ drawn: DrawnPixels, _ colour: Color, in scheme: ColorScheme, tolerance: Int) throws -> Int {
        let ink = try DrawnPixels.resolved(colour, in: scheme)
        return drawn.count(in: CGRect(origin: .zero, size: drawn.size), where: DrawnPixels.matches(ink, tolerance: tolerance))
    }

    #if os(iOS)
    @MainActor private func hostedCount<V: View>(_ view: V, _ colour: Color, in scheme: ColorScheme) async throws -> Int {
        let size = CGSize(width: 336, height: 120)
        let ink = DrawnPixels.matches(try DrawnPixels.resolved(colour, in: scheme))
        let drawn = try await RenderedPixels.render(
            view.padding(8).frame(width: size.width, height: size.height)
                .background(KozmosColors.primitivesColorsBackground0)
                .environment(\.colorScheme, scheme),
            size: size)
        return drawn.count(in: CGRect(origin: .zero, size: size)) { ink($0, $1, $2, 255) }
    }
    #endif

    /// The label alone, then the message alone, each in the status's text
    /// role; the edge in the status's step.
    @MainActor func testEveryFieldsLabelAndMessageAreTheTextRoleAndItsEdgeItsStep() async throws {
        var wrong: [String] = []
        for scheme in [ColorScheme.light, .dark] {
            let theme = scheme == .dark ? "dark" : "light"
            for field in fields {
                for status in statuses where field.statuses.contains(status.status) {
                    let labelled = try draw(field.draw(status.status, "Floor", nil), in: scheme)
                    let label = try count(labelled, status.words, in: scheme, tolerance: 12)
                    if label <= 10 {
                        wrong.append("\(field.name), \(status.name), \(theme): \(label) pixels of the text role in its label")
                    }
                    do {
                        let messaged = try draw(field.draw(status.status, nil, "Check this value."), in: scheme)
                        let message = try count(messaged, status.words, in: scheme, tolerance: 12)
                        if message <= 10 {
                            wrong.append("\(field.name), \(status.name), \(theme): \(message) pixels of the text role in its message")
                        }
                    }
                    if field.edged {
                        var edge = try count(labelled, status.edge, in: scheme, tolerance: 6)
                        #if os(iOS)
                        // OTPInput's one text field lies over its cells, and
                        // ImageRenderer draws an iOS text field as an opaque
                        // box: its cells' edges, which are drawn inside them,
                        // are read from a hosted picture.
                        if field.name == "OTPInput" {
                            edge = try await hostedCount(field.draw(status.status, nil, nil), status.edge, in: scheme)
                        }
                        #endif
                        if edge <= 10 {
                            wrong.append("\(field.name), \(status.name), \(theme): \(edge) pixels of its edge's step")
                        }
                    }
                }
            }
        }
        XCTAssertEqual(wrong, [], "fields whose label, message or edge are not decision 255's")
    }

    /// With no label and no message, a field in a status draws nothing in the
    /// status's text role: its value, its password toggle, its steppers'
    /// glyphs, its chevron and its placeholder are as at rest. DateRangePicker
    /// is left out: its two ends carry labels of their own, "Start" and
    /// "End", which are the role; so is SegmentedControl, whose chosen
    /// option's words are, as React's.
    @MainActor func testWithNoLabelAndNoMessageAFieldDrawsNothingInTheTextRole() throws {
        var wrong: [String] = []
        for scheme in [ColorScheme.light, .dark] {
            let theme = scheme == .dark ? "dark" : "light"
            for field in fields where !["DateRangePicker", "SegmentedControl"].contains(field.name) {
                for status in statuses where field.statuses.contains(status.status) {
                    let drawn = try draw(field.draw(status.status, nil, nil), in: scheme)
                    let words = try count(drawn, status.words, in: scheme, tolerance: 12)
                    if words > 3 {
                        wrong.append("\(field.name), \(status.name), \(theme): \(words) pixels of the text role with no label and no message")
                    }
                }
            }
        }
        XCTAssertEqual(wrong, [], "fields that draw something other than the label and the message in the status's text role")
    }

    /// A SegmentedControl in error words its chosen option in the danger text
    /// role, as React's `data-[state=on]:text-destructive-text` does, with
    /// no label and no message (GAP-375); at rest, foreground 0.
    @MainActor func testASegmentedControlInErrorWordsItsChosenOptionInTheDangerTextRole() throws {
        var wrong: [String] = []
        for scheme in [ColorScheme.light, .dark] {
            let theme = scheme == .dark ? "dark" : "light"
            for (name, view) in [
                ("the flag", KozmosSegmentedControl(selection: .constant(0), items: ["Walk", "Lift"], error: true)),
                ("words", KozmosSegmentedControl(selection: .constant(0), items: ["Walk", "Lift"], errorMessage: "Choose one.")),
            ] {
                XCTAssertTrue(view.inError, "\(name) does not put it in error")
                // The words drawn with the message are the message's: count
                // the option's alone, under a frame that ends at the track.
                let drawn = try draw(view.frame(height: 40, alignment: .top).clipped(), in: scheme)
                let words = try count(drawn, KozmosColors.semanticsEmotionDangerText, in: scheme, tolerance: 12)
                if words <= 10 { wrong.append("\(name), \(theme): \(words) pixels of the danger text role in the chosen option") }
            }
            let rest = try draw(KozmosSegmentedControl(selection: .constant(0), items: ["Walk", "Lift"]), in: scheme)
            let words = try count(rest, KozmosColors.semanticsEmotionDangerText, in: scheme, tolerance: 12)
            if words > 3 { wrong.append("at rest, \(theme): \(words) pixels of the danger text role") }
            // Its label is the role too, past the chosen option's words.
            let flagged = try count(
                try draw(KozmosSegmentedControl(selection: .constant(0), items: ["Walk", "Lift"], error: true), in: scheme),
                KozmosColors.semanticsEmotionDangerText, in: scheme, tolerance: 12)
            let labelled = try count(
                try draw(KozmosSegmentedControl(selection: .constant(0), items: ["Walk", "Lift"], label: "Floor", error: true), in: scheme),
                KozmosColors.semanticsEmotionDangerText, in: scheme, tolerance: 12)
            if labelled <= flagged + 10 {
                wrong.append("labelled, \(theme): \(labelled) pixels of the danger text role, \(flagged) without the label")
            }
        }
        XCTAssertEqual(wrong, [], "a SegmentedControl in error whose chosen option is not the danger text role")
    }

    /// A text field's typed value, which `ImageRenderer` leaves out, read from
    /// the field: as at rest in every status, OTPInput's digits too.
    @MainActor func testATextFieldsTypedValueIsAsAtRestInEveryStatus() throws {
        let values: [(String, (KozmosInputStatus) -> Color)] = [
            ("Input", { KozmosInput(text: .constant("Level 2"), status: $0).textColor }),
            ("PasswordInput", { KozmosPasswordInput(text: .constant("lift"), status: $0).textColor }),
            ("Combobox", { KozmosCombobox(options: self.options, status: $0).textColor }),
            ("MultiSelect", { KozmosMultiSelect(options: self.options, status: $0).textColor }),
            ("ChipInput", { KozmosChipInput(values: .constant(["Lift"]), status: $0).textColor }),
            ("OTPInput", { KozmosOTPInput(length: 4, value: .constant("12"), status: $0).textColor }),
        ]
        var wrong: [String] = []
        for scheme in [ColorScheme.light, .dark] {
            for (name, value) in values {
                let rest = try DrawnPixels.resolved(value(.default), in: scheme)
                for status in statuses {
                    let drawn = try DrawnPixels.resolved(value(status.status), in: scheme)
                    if drawn != rest {
                        wrong.append("\(name), \(status.name), \(scheme): its value is \(drawn), at rest \(rest)")
                    }
                }
            }
        }
        XCTAssertEqual(wrong, [], "typed values that take the status")
    }

    /// Words in a status elsewhere in a form: a required mark, the label of a
    /// Checkbox, a Radio or a Switch in error, and a Text in the danger tone
    /// are the danger text role, as React's `kozmos-field-required`, its
    /// control labels in error and `color="destructive"` are. Text's success
    /// and warning tones are their text roles too, and so is a route
    /// option's warning.
    @MainActor func testTheFormsOtherStatusWordsAreTheTextRoles() throws {
        var wrong: [String] = []
        for scheme in [ColorScheme.light, .dark] {
            let theme = scheme == .dark ? "dark" : "light"
            let parts: [(String, AnyView, Color)] = [
                ("Label's required mark", AnyView(KozmosLabel("Floor", required: true).font(.system(size: 28))), KozmosColors.semanticsEmotionDangerText),
                ("FieldWrapper's required mark", AnyView(KozmosFieldWrapper(label: "Floor", required: true) { Text("Level 2") }), KozmosColors.semanticsEmotionDangerText),
                ("Checkbox's label in error", AnyView(KozmosCheckbox(checked: .constant(false), label: "Step-free routes", error: true)), KozmosColors.semanticsEmotionDangerText),
                ("Switch's label in error", AnyView(KozmosSwitch(checked: .constant(false), label: "Step-free routes", error: true)), KozmosColors.semanticsEmotionDangerText),
                ("Text, danger", AnyView(KozmosText("Level 2 is closed", tone: .danger)), KozmosColors.semanticsEmotionDangerText),
                ("Text, warning", AnyView(KozmosText("Level 2 is closed", tone: .warning)), KozmosColors.semanticsEmotionAlertText),
                ("Text, success", AnyView(KozmosText("Level 2 is open", tone: .success)), KozmosColors.semanticsEmotionSuccessText),
                ("RouteOptionCard's warning", AnyView(KozmosRouteOptionCard(option: KozmosRouteOptionPresentation(
                    id: "quickest", label: "Quickest", durationSeconds: 60, durationLabel: "1 min",
                    distanceMetres: 80, distanceLabel: "80 m", preference: .quickest,
                    warning: "Lift access is temporarily unavailable."), onSelect: { _ in })), KozmosColors.semanticsEmotionAlertText),
            ]
            for (name, view, role) in parts {
                let drawn = try draw(view, in: scheme)
                let words = try count(drawn, role, in: scheme, tolerance: 12)
                if words <= 6 { wrong.append("\(name), \(theme): \(words) pixels of its text role") }
            }
        }
        XCTAssertEqual(wrong, [], "status words not in their text role")
    }
}
