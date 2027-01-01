import SwiftUI
import XCTest
@testable import Kozmos

#if os(iOS)
/// The words of a field that is typed in stand at its start edge, the right in
/// an app that reads right to left, whatever language they are in, as every
/// browser draws them on the web. UIKit's own way follows the words: an English
/// name typed into an Arabic app stood at the left, across the field from its
/// own hint.
///
/// Each field is drawn in a window, and what is read is where its ink is.
final class KozmosFieldEdgeTests: XCTestCase {
    private static let english = "Lobby"
    private static let arabic = "\u{645}\u{637}\u{627}\u{631}"
    private static let hint = "Search"

    private struct Field {
        /// The source file that draws the text field, under `Components`.
        let file: String
        var name: String? = nil
        /// What is typed in it, where it takes no other: a number, a colour.
        var typed: String? = nil
        var hasHint = true
        /// Given the words typed, and the hint.
        let draw: (String, String) -> AnyView
    }

    @MainActor private static let fields: [Field] = [
        Field(file: "Input/Input.swift") { AnyView(KozmosInput(text: .constant($0), placeholder: $1)) },
        Field(file: "Input/WashedField.swift") { AnyView(KozmosWashedField(text: .constant($0), placeholder: $1)) },
        Field(file: "Input/WashedField.swift", name: "WashedField, multiline") {
            AnyView(KozmosWashedField(text: .constant($0), placeholder: $1, multiline: true))
        },
        Field(file: "PasswordInput/PasswordInput.swift") { AnyView(KozmosPasswordInput(text: .constant($0), placeholder: $1)) },
        Field(file: "PasswordInput/PasswordInput.swift", name: "PasswordInput, shown") {
            AnyView(KozmosPasswordInput(text: .constant($0), placeholder: $1, visible: true))
        },
        Field(file: "NumberInput/NumberInput.swift", typed: "12") {
            AnyView(KozmosNumberInput(value: .constant(Double($0)), placeholder: $1, showSteppers: false))
        },
        Field(file: "Search/Search.swift") { AnyView(KozmosSearch(text: .constant($0), placeholder: $1)) },
        Field(file: "SearchBar/SearchBar.swift") { AnyView(KozmosSearchBar(text: .constant($0), placeholder: $1)) },
        Field(file: "Combobox/Combobox.swift") { AnyView(KozmosCombobox(inputValue: .constant($0), options: [], placeholder: $1)) },
        Field(file: "MultiSelect/MultiSelect.swift") {
            AnyView(KozmosMultiSelect(searchValue: .constant($0), options: [], placeholder: $1))
        },
        Field(file: "ChipInput/ChipInput.swift") {
            AnyView(KozmosChipInput(values: .constant([]), placeholder: $1, inputValue: .constant($0)))
        },
        Field(file: "Textarea/Textarea.swift") { AnyView(KozmosTextarea(text: .constant($0), placeholder: $1)) },
        Field(file: "ColorPicker/ColorPicker.swift", typed: "#FF0000") {
            AnyView(KozmosColorPicker(value: .constant($0), placeholder: $1, showPickerPanel: false))
        },
        Field(file: "AIInputBar/AIInputBar.swift") {
            AnyView(KozmosAIInputBar(text: .constant($0), onSubmit: { _ in }, placeholder: $1))
        },
        Field(file: "RoutingInputGroup/RoutePoints.swift") {
            AnyView(KozmosRoutingInputGroup(points: [KozmosRoutePoint(id: "stop", value: "", placeholder: $1)], editingPointId: "stop", query: $0,
                                            onPointChange: { _, _ in }, onEditPoint: { _ in }))
        },
        Field(file: "WayfindingCard/WayfindingCard.swift") {
            AnyView(KozmosWayfindingInputRow(originValue: .constant($0), destinationValue: .constant($0),
                                          originPlaceholder: $1, destinationPlaceholder: $1, onSwap: {}))
        },
    ]

    @MainActor func testRightToLeftEveryFieldsWordsStandAtTheRight() throws {
        try check(.rightToLeft)
    }

    @MainActor func testLeftToRightEveryFieldsWordsStandAtTheLeft() throws {
        try check(.leftToRight)
    }

    /// NumberInput's number between its steppers stays in the middle.
    @MainActor func testANumberBetweenItsSteppersIsInTheMiddle() throws {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let (room, ink) = try XCTUnwrap(drawn(AnyView(KozmosNumberInput(value: .constant(12))), direction))
            XCTAssertEqual(ink.midX, room.midX, accuracy: 2, "\(direction)")
        }
    }

    /// A field added to the package is added here too. OTPInput's cells draw
    /// their own digits. A value of the colour picker's is in the middle of
    /// its box, which `KozmosColorPickerValueFieldTests` reads. FieldState's
    /// draws a read-only password's dots alone, whose place
    /// `KozmosPasswordInputReadOnlyTests` reads, right to left too.
    @MainActor func testEveryTextFieldInThePackageIsReadHere() throws {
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
        let read = Set(Self.fields.map(\.file))
        XCTAssertEqual(files.subtracting(read).sorted(), ["ColorPicker/ColorPickerValueField.swift", "FieldWrapper/FieldState.swift", "OTPInput/OTPInput.swift"], "text fields whose words' edge no test reads")
    }

    // MARK: - Reading

    @MainActor private func check(_ direction: LayoutDirection) throws {
        var wrong: [String] = []
        // Before iOS 26 a text area is left to itself.
        for field in Self.fields where Self.alignsByLayout || field.file != "Textarea/Textarea.swift" {
            let name = field.name ?? (field.file as NSString).lastPathComponent.replacingOccurrences(of: ".swift", with: "")
            var cases = [(field.typed ?? Self.english, "", "English"), ("", Self.hint, "an English hint"),
                         ("", Self.arabic, "an Arabic hint")]
            if field.typed == nil, direction == .rightToLeft || Self.alignsByLayout { cases.append((Self.arabic, "", "Arabic")) }
            for (typed, hint, what) in cases {
                guard let (room, ink) = drawn(field.draw(typed, hint), direction) else {
                    wrong.append("\(name), \(what): nothing drawn")
                    continue
                }
                if ink.width > 80 { wrong.append("\(name), \(what): ink \(Int(ink.width)) wide is not the words alone") }
                // UITextView keeps 5 beside its words, and a letter a little of its own.
                let off = direction == .rightToLeft ? room.maxX - ink.maxX : ink.minX - room.minX
                if off > 8 { wrong.append("\(name), \(what): \(Int(off)) from the start edge") }
            }
        }
        XCTAssertEqual(wrong, [])
    }

    /// Before iOS 26 an Arabic value in an app that reads left to right goes by
    /// its own direction.
    private static var alignsByLayout: Bool {
        if #available(iOS 26.0, *) { return true } else { return false }
    }

    /// Where the first text field of `view` is in its window, and the ink in
    /// it, clear of its box's own line: ChipInput's field is as tall as the box.
    @MainActor private func drawn(_ view: AnyView, _ direction: LayoutDirection) -> (room: CGRect, ink: CGRect)? {
        let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 360, height: 200))
        defer { window.isHidden = true }
        window.overrideUserInterfaceStyle = .light
        window.rootViewController = UIHostingController(
            rootView: view.padding(8).frame(width: 360, height: 200).environment(\.layoutDirection, direction))
        window.isHidden = false
        window.layoutIfNeeded()
        RunLoop.main.run(until: Date().addingTimeInterval(0.05))
        func find(_ view: UIView) -> UIView? {
            view is UITextField || view is UITextView ? view : view.subviews.lazy.compactMap(find).first
        }
        guard let field = find(window) else { return nil }
        let room = field.convert(field.bounds, to: window)
        let image = UIGraphicsImageRenderer(bounds: window.bounds).image { window.layer.render(in: $0.cgContext) }
        guard let ink = try? RenderedPixels(image, pointWidth: 360).boundingBox(in: room.insetBy(dx: 0, dy: 4), where: { r, g, b in max(r, g, b) < 170 })
        else { return nil }
        return (room, ink)
    }
}
#endif
