import SwiftUI
import XCTest
@testable import Kozmos

/// A field's status colours, as React's field recipe draws them (decision
/// 250, GAP-373). Its words in a status, the label and the message, are the
/// emotion's text role: `text-destructive-text`, `text-warning-text` and
/// `text-success-text`, danger 700, and success and alert 900 in light,
/// success 600 and alert 500 in dark. Its edge is `border-destructive`,
/// `border-warning` and `border-success`: danger 600, alert 800 and success
/// 800. SwiftUI drew both in each ramp's 600, which as words read 2.8:1
/// (success) and 1.9:1 (alert) on white.
///
/// Each field is drawn in each status, light and dark, and must draw its
/// words in the role and, where it draws a status edge, the edge in its step.
/// A text field's own value is an AppKit view here, which `ImageRenderer`
/// leaves out: the label, the message and the edge are SwiftUI's.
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

    /// Each field, given a status, and whether it draws its edge in it.
    @MainActor private var fields: [(name: String, edged: Bool, draw: (KozmosInputStatus) -> AnyView)] {
        let message = "Check this value."
        let day = Date(timeIntervalSince1970: 1_769_299_200)
        return [
            ("Input", true, { AnyView(KozmosInput(text: .constant("Level 2"), label: "Floor", status: $0, helperText: message)) }),
            ("PasswordInput", true, { AnyView(KozmosPasswordInput(text: .constant("lift"), label: "Password", status: $0, helperText: message)) }),
            ("NumberInput", true, { AnyView(KozmosNumberInput(value: .constant(2), label: "Floor", status: $0, helperText: message)) }),
            ("OTPInput", true, { AnyView(KozmosOTPInput(length: 4, value: .constant("12"), label: "Code", status: $0, helperText: message)) }),
            ("Combobox", true, { AnyView(KozmosCombobox(options: self.options, label: "Floor", status: $0, helperText: message)) }),
            ("MultiSelect", true, { AnyView(KozmosMultiSelect(options: self.options, label: "Floors", status: $0, helperText: message)) }),
            ("ChipInput", true, { AnyView(KozmosChipInput(values: .constant(["Lift"]), label: "Tags", status: $0, helperText: message)) }),
            ("ColorPicker", true, { AnyView(KozmosColorPicker(label: "Colour", helperText: message, status: $0)) }),
            ("DatePicker", true, { AnyView(KozmosDatePicker(selection: .constant(day), label: "Date", helperText: message, status: $0)) }),
            ("DateRangePicker", false, { AnyView(KozmosDateRangePicker(label: "Dates", helperText: message, status: $0)) }),
            ("FieldWrapper", false, { AnyView(KozmosFieldWrapper(label: "Floor", status: $0, helperText: message) { Text("Level 2") }) }),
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

    @MainActor func testEveryFieldDrawsItsStatusWordsInTheTextRoleAndItsEdgeInReactsStep() throws {
        var wrong: [String] = []
        for scheme in [ColorScheme.light, .dark] {
            let theme = scheme == .dark ? "dark" : "light"
            for field in fields {
                for status in statuses {
                    let drawn = try draw(field.draw(status.status), in: scheme)
                    let words = try count(drawn, status.words, in: scheme, tolerance: 12)
                    if words <= 10 {
                        wrong.append("\(field.name), \(status.name), \(theme): \(words) pixels of its words' text role")
                    }
                    if field.edged {
                        let edge = try count(drawn, status.edge, in: scheme, tolerance: 6)
                        if edge <= 10 {
                            wrong.append("\(field.name), \(status.name), \(theme): \(edge) pixels of its edge's step")
                        }
                    }
                }
            }
        }
        XCTAssertEqual(wrong, [], "fields whose status words or edge are not React's")
    }

    /// Words in error elsewhere in a form: a required mark, a Switch's label
    /// and a Text in the danger tone are the danger text role, as React's
    /// `kozmos-field-required`, its control labels in error and
    /// `color="destructive"` are. Text's success and warning tones are their
    /// text roles too.
    @MainActor func testTheFormsOtherStatusWordsAreTheTextRoles() throws {
        var wrong: [String] = []
        for scheme in [ColorScheme.light, .dark] {
            let theme = scheme == .dark ? "dark" : "light"
            let parts: [(String, AnyView, Color)] = [
                ("Label's required mark", AnyView(KozmosLabel("Floor", required: true).font(.system(size: 28))), KozmosColors.semanticsEmotionDangerText),
                ("FieldWrapper's required mark", AnyView(KozmosFieldWrapper(label: "Floor", required: true) { Text("Level 2") }), KozmosColors.semanticsEmotionDangerText),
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
