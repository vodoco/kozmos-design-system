#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// The colour picker's own words, each in the app's language (GAP-623). A text
/// field says nothing in this process, so what the fields to type in are
/// called, with Done and the two lists opened, is in the interaction host
/// (`testTheColourPickersWordsAreTheApps`).
final class KozmosColorPickerLabelsTests: XCTestCase {
    /// Each its own name after an "Ω", so that one said in another's place is
    /// seen, and one left in English.
    private static let omega = KozmosColorPickerLabels(
        area: "Ωarea", areaValue: { "ΩareaValue \($0) \($1)" }, lighter: "Ωlighter", darker: "Ωdarker", moreSaturated: "ΩmoreSaturated",
        lessSaturated: "ΩlessSaturated", done: "Ωdone", field: "Ωfield", show: "Ωshow", hide: "Ωhide", hue: "Ωhue", opacity: "Ωopacity",
        format: "Ωformat", palette: "Ωpalette", hexValue: "ΩhexValue", redValue: "ΩredValue", greenValue: "ΩgreenValue",
        blueValue: "ΩblueValue", hueValue: "ΩhueValue", saturationValue: "ΩsaturationValue", lightnessValue: "ΩlightnessValue",
        opacityValue: "ΩopacityValue", preset: { "Ωpreset \($0)" }
    )

    private struct Host: View {
        let format: KozmosColorPickerFormat
        let open: Bool
        let readOnly: Bool
        var panel = true
        var body: some View {
            KozmosColorPicker(value: .constant("#135BEC"), paletteLabel: "ΩpaletteLabel", presets: ["#1492A6"], format: format, defaultOpen: open, readOnly: readOnly,
                              readOnlyLabel: "ΩreadOnlyLabel", required: true, requiredLabel: "ΩrequiredLabel", showPickerPanel: panel,
                              labels: KozmosColorPickerLabelsTests.omega)
                .frame(maxHeight: .infinity, alignment: .top)
        }
    }

    /// All that VoiceOver is given to say, but for what stands for a colour or
    /// a number and the names of the formats.
    @MainActor private func words(_ host: Host) async throws -> Set<String> {
        var said: [String?] = []
        try await inspectAccessibility(host) { window in
            for element in accessibilityElements(window) {
                said += [element.accessibilityLabel, element.accessibilityValue, element.accessibilityHint]
                said += (element.accessibilityCustomActions ?? []).map(\.name)
            }
        }
        return Set(said.compactMap { $0 }.flatMap { $0.components(separatedBy: CharacterSet(charactersIn: ".,")) }
            .map { $0.trimmingCharacters(in: .whitespaces) }
            .filter { $0.range(of: "^(|#[0-9A-F]{6}|[0-9 %]+|HEX|RGB|HSL)$", options: .regularExpression) == nil })
    }

    @MainActor func testNothingIsSaidThatIsNotInTheAppsWords() async throws {
        var heard: Set<String> = []
        for format in KozmosColorPickerFormat.listed {
            for (open, readOnly) in [(true, false), (true, true), (false, false), (false, true)] {
                let said = try await words(Host(format: format, open: open, readOnly: readOnly))
                XCTAssertEqual(said.filter { !$0.hasPrefix("Ω") }, [], "\(format), \(open ? "open" : "closed")\(readOnly ? ", read only" : "")")
                heard.formUnion(said)
            }
        }
        // Every word there is, one added later too, and no other.
        let given = Mirror(reflecting: Self.omega).children.compactMap(\.label).filter { $0 != "done" }.map { name in
            name == "areaValue" ? "ΩareaValue 85 50" : name == "preset" ? "Ωpreset #1492A6" : "Ω\(name)"
        }
        XCTAssertEqual(heard.sorted(), (given + ["ΩpaletteLabel", "ΩreadOnlyLabel", "ΩrequiredLabel"]).sorted())
    }

    /// The field without a panel has its name alone.
    @MainActor func testTheFieldWithoutAPanelIsInTheAppsWords() async throws {
        let said = try await words(Host(format: .hex, open: true, readOnly: true, panel: false))
        XCTAssertEqual(said, ["Ωfield", "ΩrequiredLabel", "ΩreadOnlyLabel"])
    }

    /// With none of its own words given, the web's, and a label is the field's name.
    @MainActor func testTheFieldSaysWhatAPressDoes() async throws {
        for (label, name) in [(nil, "Color"), ("Brand", "Brand")] as [(String?, String)] {
            for (open, hint) in [(false, "Show color picker"), (true, "Hide color picker")] {
                let picker = KozmosColorPicker(value: .constant("#135BEC"), label: label, presets: [], defaultOpen: open).frame(maxHeight: .infinity, alignment: .top)
                try await inspectAccessibility(picker) { window in
                    let field = try XCTUnwrap(accessibilityElements(window).first { $0.accessibilityTraits.contains(.button) })
                    XCTAssertEqual([field.accessibilityLabel, field.accessibilityValue, field.accessibilityHint], [name, "#135BEC", hint])
                }
            }
        }
    }
}
#endif
