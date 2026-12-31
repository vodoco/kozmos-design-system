#if os(iOS)
import SwiftUI
import XCTest

@testable import Kozmos

/// GAP-416: a colour's description, its format and its panel held or heard by
/// the app, an empty colour's hint, and a field with no panel whose hex is
/// typed. As Compose's `KozmosColorPickerOptionsTest`.
final class KozmosColorPickerOptionsTests: XCTestCase {
    fileprivate final class App: ObservableObject {
        @Published var value = "#135BEC"
        @Published var format = KozmosColorPickerFormat.hsl
        @Published var listens = true
        @Published var open = false
        var refuses = false
        var formats: [KozmosColorPickerFormat] = []
        var opens: [Bool] = []
        var colours: [String] = []

        var typed: Binding<String> {
            Binding(get: { self.value }, set: { self.colours.append($0); if !self.refuses { self.value = $0 } })
        }
    }

    private struct Host<Picker: View>: View {
        @ObservedObject var app: App
        @ViewBuilder let picker: (App) -> Picker
        var body: some View { picker(app).frame(maxHeight: .infinity, alignment: .top) }
    }

    @MainActor private func textFields(in view: UIView) -> [UITextField] {
        (view as? UITextField).map { [$0] } ?? view.subviews.flatMap { textFields(in: $0) }
    }

    @MainActor private func type(_ text: String, in window: UIWindow) async throws {
        let field = try XCTUnwrap(textFields(in: window).first, "no text field")
        if field.text != text { field.text = text }
        // `sendActions` goes through `UIApplication`, which this host has none
        // of: each of the field's own targets is told itself.
        for target in field.allTargets {
            for action in field.actions(forTarget: target, forControlEvent: .editingChanged) ?? [] {
                _ = (target as AnyObject).perform(Selector(action), with: field)
            }
        }
        try await settle()
    }

    private func settle() async throws { try await Task.sleep(nanoseconds: 150_000_000) }

    @MainActor func testADescriptionIsBetweenTheLabelAndTheField() async throws {
        let drawn = DrawnTexts.read(KozmosColorPicker(value: .constant("#135BEC"), label: "Brand", status: .error, description: "Used on buttons."), width: 328)
        XCTAssertEqual(drawn.map(\.words), ["Brand", "Used on buttons.", "#135BEC"])
        XCTAssertEqual(drawn[1].baselines[0] - drawn[0].baselines[0], 26, accuracy: 0.7)
        XCTAssertEqual(drawn[2].baselines[0] - drawn[1].baselines[0], 38, accuracy: 0.7, "6 under it, in the middle of its 44")
    }

    /// The panel follows the app's format only where the app hears of the visitor's.
    @MainActor func testTheVisitorsFormatIsHeardAndTheAppsFollowed() async throws {
        let app = App()
        let host = Host(app: app) { app in
            KozmosColorPicker(value: .constant("#135BEC"), format: app.format, defaultOpen: true,
                              onFormatChange: app.listens ? { app.formats.append($0) } : nil)
        }
        try await inspectAccessibility(host, size: CGSize(width: 390, height: 700)) { window in
            @MainActor func shown() throws -> String? { try accessibilityElement(named: "Color format", in: window).accessibilityValue }
            XCTAssertEqual(try shown(), "HSL")
            app.format = .rgb
            try await settle()
            XCTAssertEqual(try shown(), "RGB", "the app's is followed")
            XCTAssertEqual(app.formats, [], "and is not the visitor's")
            app.listens = false
            try await settle()
            app.format = .hex
            try await settle()
            XCTAssertEqual(try shown(), "RGB", "unheard, it is only where it starts")
        }
        // The visitor's, as the system's menu writes it: a menu opens in no test host.
        let picker = KozmosColorPicker(format: .hsl, onFormatChange: { app.formats.append($0) })
        picker.chosenFormat.wrappedValue = .hsl
        XCTAssertEqual(app.formats, [], "the one it has is no change")
        picker.chosenFormat.wrappedValue = .hex
        XCTAssertEqual(app.formats, [.hex])
    }

    @MainActor func testOpeningAndClosingAreHeardHeldOrNot() async throws {
        for held in [false, true] {
            let app = App()
            let host = Host(app: app) { app in
                KozmosColorPicker(value: .constant("#135BEC"), label: "Brand",
                                  open: held ? Binding(get: { app.open }, set: { app.open = $0 }) : nil, onOpenChange: { app.opens.append($0) })
            }
            try await inspectAccessibility(host, size: CGSize(width: 390, height: 700)) { window in
                @MainActor func field() throws -> NSObject {
                    try XCTUnwrap(accessibilityElements(window).first { $0.accessibilityLabel == "Brand" && $0.accessibilityTraits.contains(.button) })
                }
                @MainActor func panel() -> Bool { accessibilityElements(window).contains { $0.accessibilityLabel == "Color format" } }
                XCTAssertFalse(panel())
                XCTAssertTrue(try field().accessibilityActivate())
                try await settle()
                XCTAssertTrue(panel())
                XCTAssertEqual(try field().accessibilityHint, "Closes the color picker")
                XCTAssertTrue(try field().accessibilityActivate())
                try await settle()
                XCTAssertFalse(panel())
                XCTAssertEqual(app.opens, [true, false], "held \(held)")
                guard held else { return }
                app.open = true
                try await settle()
                XCTAssertTrue(panel(), "the app opens it")
                XCTAssertEqual(app.opens, [true, false], "which it need not be told")
            }
        }
        // Held shut by an app that does not act on what it hears.
        let app = App()
        try await inspectAccessibility(Host(app: app) { KozmosColorPicker(label: "Brand", open: .constant(false), onOpenChange: $0.opensHeard) }) { window in
            let field = try XCTUnwrap(accessibilityElements(window).first { $0.accessibilityLabel == "Brand" && $0.accessibilityTraits.contains(.button) })
            XCTAssertTrue(field.accessibilityActivate())
            try await settle()
            XCTAssertEqual(app.opens, [true])
            XCTAssertFalse(accessibilityElements(window).contains { $0.accessibilityLabel == "Color format" })
        }
    }

    /// In capitals, as the web's, in the hint's grey, where a value starts.
    @MainActor func testAnEmptyValueShowsThePlaceholderInItsGrey() async throws {
        for (panel, readOnly) in [(true, false), (true, true), (false, false), (false, true)] {
            func picker(_ value: String) -> some View {
                KozmosColorPicker(value: .constant(value), readOnly: readOnly, placeholder: "Pick a colour", showPickerPanel: panel)
            }
            let words = DrawnTexts.read(picker(""), width: 328)
            XCTAssertEqual(words.map(\.words), ["PICK A COLOUR"], "panel \(panel), read only \(readOnly)")
            let value = DrawnTexts.read(picker("#0B357F"), width: 328)
            XCTAssertEqual(value.map(\.words), ["#0B357F"], "not over a value")
            let hint = try XCTUnwrap(words.first)
            XCTAssertEqual(hint.x, 48, accuracy: 0.5, "where a value starts")
            XCTAssertEqual(hint.size, 14, accuracy: 0.05)
            func extent(_ value: String) async throws -> CGRect {
                let drawn = try await RenderedPixels.render(
                    picker(value).background(Color.white).environment(\.colorScheme, .light), size: CGSize(width: 328, height: 44))
                return try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 40, y: 6, width: 200, height: 32)) { r, g, b in r < 150 && g < 150 && b < 150 })
            }
            let hinted = try await extent("")
            XCTAssertEqual(hinted.midY, 22, accuracy: 1, "in the middle of its 44")
            for scheme in [ColorScheme.light, .dark] where !readOnly {
                let grey = try rgb(KozmosColors.primitivesColorsForeground400, scheme)
                let drawn = try await RenderedPixels.render(picker("").environment(\.colorScheme, scheme), size: CGSize(width: 328, height: 44))
                let found = drawn.count(in: CGRect(x: 48, y: 8, width: 120, height: 28)) { near($0, $1, $2, grey, 6) }
                XCTAssertGreaterThan(found, 20, "\(scheme), panel \(panel)")
            }
        }
        // Said as it was given; the typed field's is read in the interaction host.
        try await inspectAccessibility(KozmosColorPicker(value: .constant(""), label: "Brand", placeholder: "Pick a colour")) { window in
            XCTAssertTrue(accessibilityElements(window).contains { $0.accessibilityLabel == "Brand" && $0.accessibilityValue == "Pick a colour" })
        }
        XCTAssertEqual(DrawnTexts.read(KozmosColorPicker(value: .constant("")), width: 328).map(\.words), ["#135BEC"], "none given, as it was")
    }

    /// The same field in every state the control table holds it in, but for the chevron.
    @MainActor func testWithoutItsPanelItIsAFieldOfItsHex() async throws {
        for scheme in [ColorScheme.light, .dark] {
            for (disabled, readOnly, status) in [(false, false, KozmosInputStatus.default), (true, false, .default), (false, true, .default), (false, false, .error)] {
                func drawn(_ panel: Bool) async throws -> RenderedPixels {
                    try await RenderedPixels.render(
                        KozmosColorPicker(value: .constant("#1051E8"), disabled: disabled, readOnly: readOnly, status: status, showPickerPanel: panel)
                            .background(KozmosColors.primitivesColorsBackground0).environment(\.colorScheme, scheme),
                        size: CGSize(width: 328, height: 44))
                }
                let with = try await drawn(true), without = try await drawn(false)
                let one = try DrawnPixels(XCTUnwrap(with.image.cgImage), scale: with.scale)
                let other = try DrawnPixels(XCTUnwrap(without.image.cgImage), scale: without.scale)
                let name = "\(scheme), disabled \(disabled), read only \(readOnly), \(status)"
                // Its edge, fill, swatch and words, pixel for pixel but for the letters' own edges.
                for x in stride(from: CGFloat(0.5), to: 296, by: 1) where x < 46 || x > 120 {
                    for y in stride(from: CGFloat(0.5), to: 44, by: 1) {
                        let a = one.pixel(at: CGPoint(x: x, y: y)), b = other.pixel(at: CGPoint(x: x, y: y))
                        guard a.r != b.r || a.g != b.g || a.b != b.b else { continue }
                        return XCTFail("\(name): \(a) is \(b) at \(x), \(y)")
                    }
                }
                let field = one.pixel(at: CGPoint(x: 280, y: 22))
                func marks(_ pixels: RenderedPixels) -> Int {
                    pixels.count(in: CGRect(x: 298, y: 12, width: 20, height: 20)) { !near($0, $1, $2, (field.r, field.g, field.b), 20) }
                }
                XCTAssertGreaterThan(marks(with), 10, name)
                XCTAssertEqual(marks(without), 0, "the chevron is gone, \(name)")
            }
        }
        let open = DrawnTexts.read(KozmosColorPicker(value: .constant("#1051E8"), defaultOpen: true, showPickerPanel: false))
        XCTAssertEqual(open.map(\.words), ["#1051E8"], "nor a panel held open")
    }

    @MainActor func testItsHexIsTypedAndAWholeColourIsHeard() async throws {
        let app = App()
        try await inspectAccessibility(Host(app: app) { KozmosColorPicker(value: $0.typed, showPickerPanel: false) }) { window in
            @MainActor func shown() throws -> String { try XCTUnwrap(textFields(in: window).first?.text) }
            XCTAssertEqual(try shown(), "#135BEC")
            try await type("#0b", in: window)
            XCTAssertEqual(try shown(), "#0B", "half a colour stays in the field, in capitals")
            XCTAssertEqual(app.colours, [])
            try await type("#0b3", in: window)
            XCTAssertEqual(app.colours, ["#00BB33"], "three digits are a colour")
            XCTAssertEqual(try shown(), "#0B3", "and are left at three")
            let field = try XCTUnwrap(textFields(in: window).first)
            let second = try XCTUnwrap(field.position(from: field.beginningOfDocument, offset: 2))
            XCTAssertTrue(field.becomeFirstResponder())
            // The part hears of the focus an update later, as it does from a finger.
            try await settle()
            field.selectedTextRange = field.textRange(from: second, to: second)
            field.insertText("c")
            try await type(XCTUnwrap(field.text), in: window)
            XCTAssertEqual(try shown(), "#0cB3")
            XCTAssertEqual(field.selectedTextRange.map { field.offset(from: field.beginningOfDocument, to: $0.start) }, 3, "where it was typed")
            XCTAssertTrue(field.resignFirstResponder())
            try await settle()
            XCTAssertEqual(try shown(), "#0CB3", "in capitals once it is left")
            app.value = "#9A6700"
            try await settle()
            XCTAssertEqual(try shown(), "#9A6700", "the app's own colour is shown")
            app.refuses = true
            try await type("#FFFFFF", in: window)
            XCTAssertEqual(app.colours.last, "#FFFFFF")
            XCTAssertEqual(try shown(), "#9A6700", "one the app refuses is not")
            app.refuses = false
            try await type("#0b", in: window)
            app.value = "#1051E8"
            try await settle()
            app.value = "#9A6700"
            try await settle()
            XCTAssertEqual(try shown(), "#9A6700", "what was typed over a colour that has gone is gone too")
        }
        // Disabled or read only, there is no field to type in.
        try await inspectAccessibility(VStack { KozmosColorPicker(disabled: true, showPickerPanel: false); KozmosColorPicker(readOnly: true, showPickerPanel: false) }) { window in
            XCTAssertEqual(textFields(in: window).map(\.isEnabled), [false])
        }
    }

    private func near(_ r: UInt8, _ g: UInt8, _ b: UInt8, _ colour: (UInt8, UInt8, UInt8), _ tolerance: Int) -> Bool {
        abs(Int(r) - Int(colour.0)) <= tolerance && abs(Int(g) - Int(colour.1)) <= tolerance && abs(Int(b) - Int(colour.2)) <= tolerance
    }

    @MainActor private func rgb(_ colour: Color, _ scheme: ColorScheme) throws -> (UInt8, UInt8, UInt8) {
        let drawn = try DrawnPixels.draw(Rectangle().fill(colour).frame(width: 4, height: 4).environment(\.colorScheme, scheme))
        let pixel = drawn.pixel(at: CGPoint(x: 2, y: 2))
        return (pixel.r, pixel.g, pixel.b)
    }
}

private extension KozmosColorPickerOptionsTests.App {
    func opensHeard(_ open: Bool) { opens.append(open) }
}
#endif
