import SwiftUI
import XCTest
@testable import Kozmos

/// Disabled, a part keeps its status, as React's does: React's FieldWrapper
/// draws the label and the message from the status alone and never reads
/// `disabled` (`fieldLabelClass`, `fieldMessageClass`), and disabled dims the
/// field itself, each part as React dims it.
///
/// - Search is filled background 100, `disabled:bg-muted`, its edge the
///   input border at rest and danger 600 in error.
/// - FileUpload's drop area is filled background 100 and drawn at four
///   fifths, its edge the status's, as React's `bg-muted opacity-80`; its
///   button is the disabled outline Button, the status's edge giving way to
///   the Button's own, as React's disabled outline wins over
///   `border-destructive`.
///
/// Input and the fields drawn with its colours (PasswordInput, NumberInput,
/// OTPInput, Combobox, MultiSelect, ChipInput, ColorPicker and the date,
/// time and date range pickers) are held to the same: none of React's reads
/// `disabled` for its label or its message (`peer-disabled` dims only a
/// checkbox's, a radio's and a switch's words, `.kozmos-label`).
///
/// SwiftUI drew a disabled part's label and message in foreground 500, so a
/// disabled field in a status said it in grey; Search stayed background 0;
/// FileUpload drew its drop area as enabled, and the status's edge over its
/// disabled Button. Search's query and Slider's track are AppKit's here,
/// which `ImageRenderer` leaves out.
final class KozmosFieldDisabledStatusTests: XCTestCase {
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

    private typealias Draw = (KozmosInputStatus, String?, String?) -> AnyView

    /// Each part N3 gave a status, disabled. The error-only parts are given
    /// the flag in error and the message as their words. Select's label is
    /// its field's, and its message is under the menu ImageRenderer leaves
    /// out, so each is drawn on its own.
    ///
    /// Each closure is typed `Draw` on its own, and Input's family is appended
    /// after: as one literal of untyped closures joined to a `map` by `+`,
    /// Xcode 26.6's type checker (CI's) gave up on it ("unable to type-check
    /// this expression in reasonable time"), which Xcode 27 does not.
    @MainActor private var parts: [(name: String, statuses: [KozmosInputStatus], draw: Draw)] {
        let all: [KozmosInputStatus] = [.warning, .success, .error]
        let search: Draw = { s, l, m in
            AnyView(KozmosSearch(text: .constant(""), label: l, error: s == .error, errorMessage: m).disabled(true))
        }
        let slider: Draw = { s, l, m in
            AnyView(KozmosSlider(value: .constant(0.4), label: l, error: s == .error, errorMessage: m).disabled(true))
        }
        let segmented: Draw = { s, l, m in
            AnyView(KozmosSegmentedControl(selection: .constant(0), items: ["Walk", "Lift"], disabled: true, label: l,
                                           error: s == .error, errorMessage: m))
        }
        let select: Draw = { s, l, m in
            if let m {
                return AnyView(KozmosSelect(value: "Level 2", placeholder: "Choose a floor", disabled: true,
                                            error: s == .error, errorMessage: m) { EmptyView() })
            }
            return AnyView(KozmosSelectField(value: nil, placeholder: "Choose a floor", label: l, disabled: true,
                                             error: s == .error))
        }
        let fileUpload: Draw = { s, l, m in
            AnyView(KozmosFileUpload(label: l, helperText: m, status: s).disabled(true))
        }
        var parts: [(name: String, statuses: [KozmosInputStatus], draw: Draw)] = [
            ("Search", [.error], search),
            ("Slider", [.error], slider),
            ("SegmentedControl", [.error], segmented),
            ("Select", [.error], select),
            ("FileUpload", all, fileUpload),
        ]
        for member in inputFamily {
            parts.append((name: member.name, statuses: all, draw: member.draw))
        }
        return parts
    }

    /// Input's family, disabled, `m` its helper text, in the status's role.
    @MainActor private var inputFamily: [(name: String, draw: Draw)] {
        [
            ("Input", { s, l, m in AnyView(KozmosInput(text: .constant(""), label: l, disabled: true, status: s, helperText: m)) }),
            ("PasswordInput", { s, l, m in
                AnyView(KozmosPasswordInput(text: .constant(""), label: l, disabled: true, status: s, helperText: m))
            }),
            ("NumberInput", { s, l, m in
                AnyView(KozmosNumberInput(value: .constant(nil), label: l, disabled: true, status: s, helperText: m))
            }),
            ("OTPInput", { s, l, m in
                AnyView(KozmosOTPInput(length: 4, value: .constant(""), label: l, disabled: true, status: s, helperText: m))
            }),
            ("Combobox", { s, l, m in
                AnyView(KozmosCombobox(options: [], label: l, placeholder: "", disabled: true, status: s, helperText: m))
            }),
            ("MultiSelect", { s, l, m in
                AnyView(KozmosMultiSelect(options: [], label: l, placeholder: "", disabled: true, status: s, helperText: m))
            }),
            ("ChipInput", { s, l, m in
                AnyView(KozmosChipInput(values: .constant([]), label: l, disabled: true, status: s, helperText: m))
            }),
            ("ColorPicker", { s, l, m in AnyView(KozmosColorPicker(label: l, helperText: m, disabled: true, status: s)) }),
            ("DatePicker", { s, l, m in
                AnyView(KozmosDatePicker(selection: .constant(Date(timeIntervalSince1970: 1_769_299_200)), label: l ?? "",
                                         helperText: m, status: s, disabled: true))
            }),
            ("TimePicker", { s, l, m in
                AnyView(KozmosTimePicker(selection: .constant(Date(timeIntervalSince1970: 1_769_299_200)), label: l ?? "",
                                         helperText: m, status: s, disabled: true))
            }),
            ("DateRangePicker", { s, l, m in
                AnyView(KozmosDateRangePicker(label: l, helperText: m, disabled: true, status: s))
            }),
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
        return count(drawn, ink, tolerance: tolerance)
    }

    private func count(_ drawn: DrawnPixels, _ ink: (r: UInt8, g: UInt8, b: UInt8, a: UInt8), tolerance: Int) -> Int {
        drawn.count(in: CGRect(origin: .zero, size: drawn.size), where: DrawnPixels.matches(ink, tolerance: tolerance))
    }

    /// `ink` drawn at `opacity` over `ground`, as a part drawn at that opacity
    /// over the page puts it.
    private func blend(_ ink: (r: UInt8, g: UInt8, b: UInt8, a: UInt8), _ opacity: Double,
                       over ground: (r: UInt8, g: UInt8, b: UInt8, a: UInt8)) -> (r: UInt8, g: UInt8, b: UInt8, a: UInt8) {
        func mix(_ a: UInt8, _ b: UInt8) -> UInt8 { UInt8((Double(a) * opacity + Double(b) * (1 - opacity)).rounded()) }
        return (mix(ink.r, ground.r), mix(ink.g, ground.g), mix(ink.b, ground.b), 255)
    }

    /// The label alone, then the message alone, each in the status's text
    /// role while disabled; at rest the label is the field's words,
    /// the default ink, foreground/0, as React's `text-foreground` label is,
    /// disabled or not (decision 284).
    @MainActor func testADisabledPartKeepsItsStatusInItsLabelAndItsMessage() throws {
        var wrong: [String] = []
        for scheme in [ColorScheme.light, .dark] {
            let theme = scheme == .dark ? "dark" : "light"
            for part in parts {
                for status in statuses where part.statuses.contains(status.status) {
                    let label = try count(draw(part.draw(status.status, "Floor", nil), in: scheme), status.words, in: scheme, tolerance: 12)
                    if label <= 10 { wrong.append("\(part.name), \(status.name), \(theme): \(label) pixels of the text role in its label") }
                    let message = try count(draw(part.draw(status.status, nil, "Check this value."), in: scheme), status.words,
                                            in: scheme, tolerance: 12)
                    if message <= 10 { wrong.append("\(part.name), \(status.name), \(theme): \(message) pixels of the text role in its message") }
                }
                let atRest = try count(draw(part.draw(.default, "Floor", nil), in: scheme), KozmosInk.default,
                                       in: scheme, tolerance: 12)
                if atRest <= 10 { wrong.append("\(part.name), at rest, \(theme): \(atRest) pixels of the default ink in its label") }
            }
        }
        XCTAssertEqual(wrong, [], "disabled parts whose label or message is not their status's")
    }

    /// Disabled at rest, Input's family draws its helper text in foreground
    /// 400, as enabled and as React's: what the helper adds of it, the field
    /// drawing its own (a placeholder, a mark) with it or without.
    @MainActor func testADisabledFieldsHelperTextIsForeground400AsAtRest() throws {
        var wrong: [String] = []
        for scheme in [ColorScheme.light, .dark] {
            let theme = scheme == .dark ? "dark" : "light"
            for part in inputFamily {
                let with = try count(draw(part.draw(.default, nil, "Use the floor's code."), in: scheme),
                                     KozmosColors.primitivesColorsForeground400, in: scheme, tolerance: 12)
                let without = try count(draw(part.draw(.default, nil, nil), in: scheme),
                                        KozmosColors.primitivesColorsForeground400, in: scheme, tolerance: 12)
                if with - without <= 10 { wrong.append("\(part.name), \(theme): \(with - without) pixels of foreground 400 in its helper text") }
            }
        }
        XCTAssertEqual(wrong, [], "disabled fields whose helper text is not foreground 400")
    }

    /// Disabled, Search is filled background 100 with its edge as enabled.
    @MainActor func testADisabledSearchIsFilledMutedAndKeepsItsEdge() throws {
        var wrong: [String] = []
        for scheme in [ColorScheme.light, .dark] {
            let theme = scheme == .dark ? "dark" : "light"
            for inError in [false, true] {
                let drawn = try draw(KozmosSearch(text: .constant("Gate 99"), label: "Destination", error: inError).disabled(true), in: scheme)
                // A 320 by 44 field less what AppKit's text field covers is
                // some 27000 pixels of fill at 2x; enabled, none.
                let fill = try count(drawn, KozmosColors.primitivesColorsBackground100, in: scheme, tolerance: 3)
                if fill < 15000 { wrong.append("\(inError ? "in error" : "at rest"), \(theme): \(fill) pixels of background 100, its fill") }
                let edgeColour = inError ? KozmosColors.primitivesColorsEmotionalDanger600 : KozmosColors.semanticsBorderInput
                let edge = try count(drawn, edgeColour, in: scheme, tolerance: 6)
                if edge < 400 { wrong.append("\(inError ? "in error" : "at rest"), \(theme): \(edge) pixels of its edge") }
            }
        }
        XCTAssertEqual(wrong, [], "a disabled Search that is not React's")
    }

    /// Disabled, the drop area is filled background 100 and drawn at four
    /// fifths, its edge the status's at four fifths; the button form is the
    /// disabled outline Button, with none of the status's edge.
    @MainActor func testADisabledFileUploadIsReactsInEachStatus() throws {
        var wrong: [String] = []
        for scheme in [ColorScheme.light, .dark] {
            let theme = scheme == .dark ? "dark" : "light"
            let ground = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground0, in: scheme)
            let muted = blend(try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground100, in: scheme), 0.8, over: ground)
            for status in statuses {
                let area = try draw(KozmosFileUpload(status: status.status).disabled(true), in: scheme)
                let fill = count(area, muted, tolerance: 3)
                // A 320 by 144 drop area is some 46000 points, 184000 pixels at 2x.
                if fill < 60000 { wrong.append("drop area, \(status.name), \(theme): \(fill) pixels of background 100 at four fifths") }
                let edgeInk = try DrawnPixels.resolved(status.edge, in: scheme)
                let edge = count(area, blend(edgeInk, 0.8, over: ground), tolerance: 10)
                if edge <= 40 { wrong.append("drop area, \(status.name), \(theme): \(edge) pixels of its status's edge at four fifths") }

                let button = try draw(KozmosFileUpload(variant: .button, status: status.status).disabled(true), in: scheme)
                let statusEdge = try count(button, status.edge, in: scheme, tolerance: 8)
                if statusEdge > 3 { wrong.append("button, \(status.name), \(theme): \(statusEdge) pixels of the status's edge on the disabled Button") }
                let own = try count(button, KozmosColors.semanticsDisabledForeground, in: scheme, tolerance: 8)
                if own <= 40 { wrong.append("button, \(status.name), \(theme): \(own) pixels of the disabled Button's own edge and words") }
            }
        }
        XCTAssertEqual(wrong, [], "a disabled FileUpload that is not React's")
    }
}
