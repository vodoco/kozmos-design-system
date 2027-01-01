import SnapshotTesting
import SwiftUI
import XCTest
@testable import Kozmos

#if os(iOS)
/// An empty field's hint (its placeholder) is foreground 400, as every
/// field's is on the web, in light and dark (GAP-549). A SwiftUI text field
/// given a title alone draws the system's own hint, about 1.7:1 on white.
/// Disabled, a hint is its field's disabled words' colour, the disabled
/// foreground (decision 301), whole.
///
/// Each field is drawn as an app draws it, in a UIKit window of each theme,
/// with a hint of solid blocks, so the colour read is the ink's and no edge's.
final class KozmosFieldHintColourTests: XCTestCase {
    private static let hint = String(repeating: "\u{2588}", count: 8)
    private static let options = [KozmosListboxOption(value: "a", label: "Alpha")]

    private enum Drawn: CaseIterable { case enabled, disabled, readOnly }

    private struct Field {
        /// The source file that draws the text field, under `Components`.
        let file: String
        var name: String? = nil
        /// It has no disabled or read-only state.
        var only: [Drawn] = Drawn.allCases
        let draw: (Drawn) -> AnyView
    }

    @MainActor private static let fields: [Field] = [
        Field(file: "Input/Input.swift") {
            AnyView(KozmosInput(text: .constant(""), placeholder: hint, disabled: $0 == .disabled, readOnly: $0 == .readOnly))
        },
        Field(file: "Input/Input.swift", name: "Input, mixed") {
            AnyView(KozmosInput(text: .constant(""), disabled: $0 == .disabled, readOnly: $0 == .readOnly, mixed: true, mixedLabel: hint))
        },
        Field(file: "Input/WashedField.swift", only: [.enabled]) { _ in AnyView(KozmosWashedField(text: .constant(""), placeholder: hint)) },
        Field(file: "Input/WashedField.swift", name: "WashedField, multiline", only: [.enabled]) { _ in
            AnyView(KozmosWashedField(text: .constant(""), placeholder: hint, multiline: true))
        },
        Field(file: "PasswordInput/PasswordInput.swift") {
            AnyView(KozmosPasswordInput(text: .constant(""), placeholder: hint, disabled: $0 == .disabled, readOnly: $0 == .readOnly))
        },
        Field(file: "PasswordInput/PasswordInput.swift", name: "PasswordInput, shown") {
            AnyView(KozmosPasswordInput(text: .constant(""), placeholder: hint, disabled: $0 == .disabled, readOnly: $0 == .readOnly,
                                        visible: true))
        },
        Field(file: "NumberInput/NumberInput.swift") {
            AnyView(KozmosNumberInput(value: .constant(nil), placeholder: hint, disabled: $0 == .disabled, readOnly: $0 == .readOnly))
        },
        Field(file: "Search/Search.swift") {
            AnyView(KozmosSearch(text: .constant(""), placeholder: hint, readOnly: $0 == .readOnly).disabled($0 == .disabled))
        },
        Field(file: "SearchBar/SearchBar.swift") {
            AnyView(KozmosSearchBar(text: .constant(""), placeholder: hint, readOnly: $0 == .readOnly).disabled($0 == .disabled))
        },
        Field(file: "SearchBar/SearchBar.swift", name: "SearchBar, focus held") {
            AnyView(FocusHeld(readOnly: $0 == .readOnly).disabled($0 == .disabled))
        },
        Field(file: "Combobox/Combobox.swift") {
            AnyView(KozmosCombobox(options: options, placeholder: hint, disabled: $0 == .disabled, readOnly: $0 == .readOnly))
        },
        Field(file: "MultiSelect/MultiSelect.swift") {
            AnyView(KozmosMultiSelect(options: options, placeholder: hint, disabled: $0 == .disabled, readOnly: $0 == .readOnly))
        },
        Field(file: "ChipInput/ChipInput.swift") {
            AnyView(KozmosChipInput(values: .constant([]), placeholder: hint, disabled: $0 == .disabled, readOnly: $0 == .readOnly))
        },
        Field(file: "Textarea/Textarea.swift") {
            AnyView(KozmosTextarea(text: .constant(""), placeholder: hint, readOnly: $0 == .readOnly).disabled($0 == .disabled))
        },
        Field(file: "ColorPicker/ColorPicker.swift") {
            AnyView(KozmosColorPicker(value: .constant(""), disabled: $0 == .disabled, readOnly: $0 == .readOnly, placeholder: hint,
                                      showPickerPanel: false))
        },
        Field(file: "AIInputBar/AIInputBar.swift", only: [.enabled, .disabled]) {
            AnyView(KozmosAIInputBar(text: .constant(""), onSubmit: { _ in }, placeholder: hint, disabled: $0 == .disabled))
        },
        Field(file: "RoutingInputGroup/RoutePoints.swift", only: [.enabled]) { _ in
            AnyView(KozmosRoutingInputGroup(points: [KozmosRoutePoint(id: "stop", value: "", placeholder: hint)], editingPointId: "stop",
                                            onPointChange: { _, _ in }, onEditPoint: { _ in }))
        },
        Field(file: "WayfindingCard/WayfindingCard.swift", only: [.enabled]) { _ in
            AnyView(KozmosWayfindingInputRow(originValue: .constant(""), destinationValue: .constant(""),
                                          originPlaceholder: hint, destinationPlaceholder: hint, onSwap: {}))
        },
    ]

    private struct FocusHeld: View {
        let readOnly: Bool
        @FocusState private var focused: Bool
        var body: some View {
            KozmosSearchBar(text: .constant(""), placeholder: KozmosFieldHintColourTests.hint, focused: $focused, readOnly: readOnly)
        }
    }

    @MainActor func testEveryFieldsHintIsForeground400() async throws {
        try await check(.enabled, KozmosColors.primitivesColorsForeground400)
    }

    @MainActor func testAReadOnlyFieldsHintIsForeground400() async throws {
        try await check(.readOnly, KozmosColors.primitivesColorsForeground400)
    }

    @MainActor func testADisabledFieldsHintIsItsDisabledWordsColour() async throws {
        try await check(.disabled, KozmosColors.semanticsDisabledForeground)
    }

    /// A field added to the package is added here too, so none is left with
    /// the system's hint: each source file that makes a text field is one the
    /// tests above draw. OTPInput's cells have no hint, nor have the colour
    /// picker's values: an empty one is 0. FieldState's draws a read-only
    /// password's dots, and an empty one's hint is a `Text`, drawn above.
    func testEveryTextFieldInThePackageIsReadHere() async throws {
        let components = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
            .appendingPathComponent("../../Sources/Components").standardizedFileURL
        let makes = try NSRegularExpression(pattern: #"\b(TextField|SecureField|TextEditor|UITextField|UITextView)(\(|\s*\{)"#)
        var files: Set<String> = []
        let sources = try XCTUnwrap(FileManager.default.enumerator(at: components, includingPropertiesForKeys: nil))
        for case let file as URL in sources where file.pathExtension == "swift" && !file.lastPathComponent.hasSuffix(".figma.swift") {
            let source = try String(contentsOf: file, encoding: .utf8)
            if makes.firstMatch(in: source, range: NSRange(source.startIndex..., in: source)) != nil {
                files.insert(file.standardizedFileURL.path.replacingOccurrences(of: components.path + "/", with: ""))
            }
        }
        let read = await Set(Self.fields.map(\.file))
        XCTAssertEqual(files.subtracting(read).sorted(), ["ColorPicker/ColorPickerValueField.swift", "FieldWrapper/FieldState.swift", "OTPInput/OTPInput.swift"], "text fields whose hint no test reads")
        XCTAssertEqual(read.subtracting(files).sorted(), [], "files that make no text field")
    }

    /// ChipInput's is a UIKit field, whose hint is set once: it follows the
    /// theme while it is on screen, and the field's disabled state.
    @MainActor func testChipInputsHintFollowsTheThemeAndTheDisabledStateWhileShown() throws {
        let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 320, height: 80))
        defer { window.isHidden = true }
        let host = UIHostingController(rootView: AnyView(EmptyView()))
        window.rootViewController = host
        window.isHidden = false
        for (theme, disabled) in [(UIUserInterfaceStyle.light, false), (.dark, false), (.dark, true), (.light, true), (.light, false)] {
            window.overrideUserInterfaceStyle = theme
            host.rootView = AnyView(KozmosChipInput(values: .constant([]), placeholder: Self.hint, disabled: disabled).frame(width: 320))
            window.layoutIfNeeded()
            RunLoop.main.run(until: Date().addingTimeInterval(0.2))
            let image = UIGraphicsImageRenderer(bounds: window.bounds).image { window.layer.render(in: $0.cgContext) }
            let drawn = try Self.ink(RenderedPixels(image, pointWidth: 320))
            let token = disabled ? KozmosColors.semanticsDisabledForeground : KozmosColors.primitivesColorsForeground400
            XCTAssertTrue(Self.near(drawn, Self.rgb(token, theme)),
                          "\(theme == .dark ? "dark" : "light")\(disabled ? ", disabled" : ""): \(Self.hex(drawn)), not \(Self.hex(Self.rgb(token, theme)))")
        }
    }

    // MARK: - Reading

    @MainActor private func check(_ state: Drawn, _ colour: Color) async throws {
        var wrong: [String] = []
        for theme in [UIUserInterfaceStyle.light, .dark] {
            for field in Self.fields where field.only.contains(state) {
                let size = CGSize(width: 320, height: 200)
                let host = UIHostingController(rootView: field.draw(state).padding(8).frame(width: size.width, height: size.height))
                host.overrideUserInterfaceStyle = theme
                let strategy = Snapshotting<UIViewController, UIImage>.image(size: size, traits: UITraitCollection(userInterfaceStyle: theme))
                let image = await withCheckedContinuation { done in strategy.snapshot(host).run { done.resume(returning: $0) } }
                let drawn = try Self.ink(RenderedPixels(image, pointWidth: size.width))
                let expected = Self.rgb(colour, theme)
                if !Self.near(drawn, expected) {
                    let name = field.name ?? (field.file as NSString).lastPathComponent.replacingOccurrences(of: ".swift", with: "")
                    wrong.append("\(name), \(theme == .dark ? "dark" : "light"): \(Self.hex(drawn)), not \(Self.hex(expected))")
                }
            }
        }
        XCTAssertEqual(wrong, [], "hints not in Kozmos's colour")
    }

    /// The hint's ink: the commonest colour in the middle of its blocks, the
    /// widest run of one colour that is no field's or page's.
    private static func ink(_ pixels: RenderedPixels) -> [Int] {
        var found: [[Int]: Int] = [:]
        _ = pixels.count(in: CGRect(x: 0, y: 0, width: 1000, height: 1000)) { r, g, b in
            found[[Int(r), Int(g), Int(b)], default: 0] += 1
            return false
        }
        // The page and the fields' own fills are near white or near black.
        return found.filter { ($0.key.max() ?? 0) < 232 && ($0.key.max() ?? 0) > 60 }.max { $0.value < $1.value }?.key ?? [0, 0, 0]
    }

    private static func rgb(_ colour: Color, _ theme: UIUserInterfaceStyle) -> [Int] {
        var (r, g, b, a): (CGFloat, CGFloat, CGFloat, CGFloat) = (0, 0, 0, 0)
        UIColor(colour).resolvedColor(with: UITraitCollection(userInterfaceStyle: theme)).getRed(&r, green: &g, blue: &b, alpha: &a)
        return [r, g, b].map { Int(($0 * 255).rounded()) }
    }

    private static func near(_ a: [Int], _ b: [Int]) -> Bool { zip(a, b).allSatisfy { abs($0 - $1) <= 3 } }
    private static func hex(_ c: [Int]) -> String { "#" + c.map { String(format: "%02x", $0) }.joined() }
}
#endif
