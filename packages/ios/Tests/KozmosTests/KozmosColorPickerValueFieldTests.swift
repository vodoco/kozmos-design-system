#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// The open colour picker's value boxes are typed in (GAP-615), and what is
/// typed counts as the web counts it. Their names, a finger, a paste, the
/// number pad and its Done are in the interaction host (`…InAColoursBox`).
final class KozmosColorPickerValueFieldTests: XCTestCase {
    private final class App: ObservableObject {
        @Published var value: String
        @Published var alpha = 100.0
        var refuses = false
        /// How long after it is told the app has a colour, in nanoseconds.
        var late: UInt64 = 0
        var told: [String] = []
        var events: [String] = []
        init(_ value: String) { self.value = value }
        var colour: Binding<String> {
            Binding(get: { self.value }, set: { next in
                self.told.append(next)
                if self.refuses { return }
                if self.late == 0 { self.value = next; return }
                Task { @MainActor in
                    try? await Task.sleep(nanoseconds: self.late)
                    self.value = next
                }
            })
        }
    }

    private struct Host: View {
        @ObservedObject var app: App
        var format = KozmosColorPickerFormat.hsl
        var disabled = false
        var readOnly = false
        var body: some View {
            KozmosColorPicker(value: app.colour, alpha: $app.alpha, presets: [], format: format, defaultOpen: true, disabled: disabled, readOnly: readOnly)
                .frame(maxHeight: .infinity, alignment: .top)
                .environment(\.kozmosAnalytics) { event in
                    guard case .string(let value)? = event.properties?["value"] else { return }
                    app.events.append("\(event.eventName) \(value)")
                }
        }
    }

    private func settle() async throws { try await Task.sleep(nanoseconds: 150_000_000) }

    @MainActor private func fields(_ view: UIView) -> [UITextField] {
        (view as? UITextField).map { [$0] } ?? view.subviews.flatMap { fields($0) }
    }

    /// The box at `index`, the opacity's last, from the start of the row.
    @MainActor private func box(_ index: Int, _ window: UIWindow) throws -> UITextField {
        let found = fields(window)
        return try XCTUnwrap(found.indices.contains(index) ? found[index] : nil, "\(found.count) boxes to type in")
    }

    /// Leaves `text` in a box as the keyboard does, the box in the reader's hands.
    @MainActor private func type(_ text: String, _ index: Int, _ window: UIWindow) async throws {
        let field = try box(index, window)
        if !field.isFirstResponder {
            XCTAssertTrue(field.becomeFirstResponder())
            // The part hears of the focus an update later, as from a finger.
            try await settle()
        }
        field.text = text
        // `sendActions` goes through `UIApplication`, which this host has none of.
        for target in field.allTargets {
            for action in field.actions(forTarget: target, forControlEvent: .editingChanged) ?? [] {
                _ = (target as AnyObject).perform(Selector(action), with: field)
            }
        }
        try await settle()
    }

    @MainActor private func leave(_ index: Int, _ window: UIWindow) async throws {
        XCTAssertTrue(try box(index, window).resignFirstResponder())
        try await settle()
    }

    /// Each key counts. One past its end is the end, and stays as it was typed
    /// until the box is left.
    @MainActor func testANumberCountsAsItIsTypedAndIsShownAsItStandsOnceItIsLeft() async throws {
        let app = App("#135BEC")
        try await inspectAccessibility(Host(app: app, format: .rgb)) { window in
            XCTAssertEqual(try (0..<4).map { try box($0, window).text }, ["19", "91", "236", "100"])
            try await type("1", 0, window)
            XCTAssertEqual(app.value, "#015BEC")
            try await type("300", 0, window)
            XCTAssertEqual(app.value, "#FF5BEC")
            XCTAssertEqual(try box(0, window).text, "300")
            try await leave(0, window)
            XCTAssertEqual(try box(0, window).text, "255")
            try await type("0", 2, window)
            XCTAssertEqual(app.value, "#FF5B00")
            XCTAssertEqual(app.events, ["#015BEC", "#FF5BEC", "#FF5B00"].map { "color_changed \($0)" })
        }
    }

    /// Emptied for another number, a box waits, and the colour with it: "19"
    /// emptied to type "200" took the red away and brought it back, and the app
    /// and its analytics were told both. Left empty, it is what it was.
    @MainActor func testAnEmptiedNumberWaits() async throws {
        for (format, index, stands, alone) in [(KozmosColorPickerFormat.rgb, 0, "19", "#145BEC"), (.hsl, 2, "50", KozmosColorPicker.hex(HSLColor(h: 220, s: 85, l: 20))), (.hsl, 3, "100", nil)] as [(KozmosColorPickerFormat, Int, String, String?)] {
            let app = App("#135BEC")
            try await inspectAccessibility(Host(app: app, format: format)) { window in
                for text in ["", "."] {
                    try await type(text, index, window)
                    XCTAssertEqual(try box(index, window).text, text, "as it was typed")
                    try await leave(index, window)
                    XCTAssertEqual(try box(index, window).text, stands, "left with no number in it")
                }
                XCTAssertEqual(app.told + app.events, [], "\(format) \(index)")
                XCTAssertEqual(app.alpha, 100)
                try await type("", index, window)
                try await type("20", index, window)
                XCTAssertEqual(app.told, [alone].compactMap { $0 }, "the number alone")
                XCTAssertEqual(app.events, [alone].compactMap { $0 }.map { "color_changed \($0)" })
                XCTAssertEqual(app.alpha, alone == nil ? 20 : 100)
            }
        }
    }

    /// The hue, the saturation and the lightness go through what is held, so
    /// a black and a grey keep them, and the opacity is its own.
    @MainActor func testAHuesNumberIsHeldOnAGreyAndTheOpacityIsItsOwn() async throws {
        let app = App("#808080")
        try await inspectAccessibility(Host(app: app)) { window in
            try await type("300", 0, window)
            XCTAssertEqual(try box(0, window).text, "300")
            XCTAssertEqual(app.value, "#808080")
            XCTAssertEqual(app.events, [], "the colour is the same")
            try await type("50", 1, window)
            XCTAssertEqual(app.value, KozmosColorPicker.hex(HSLColor(h: 300, s: 50, l: 50)))
            XCTAssertEqual(try box(0, window).text, "300")
            try await type("400", 0, window)
            try await leave(0, window)
            XCTAssertEqual(try box(0, window).text, "360")
            let colour = app.value, told = app.events
            try await type("4", 3, window)
            XCTAssertEqual(app.alpha, 4)
            try await type("140", 3, window)
            XCTAssertEqual(app.alpha, 100)
            try await leave(3, window)
            XCTAssertEqual(try box(3, window).text, "100")
            XCTAssertEqual(app.value, colour)
            XCTAssertEqual(app.events, told, "the opacity is no colour, as with its slider")
        }
    }

    /// Three digits or six, with the sign or without, count as they are typed;
    /// half of one counts nothing, and is gone once the box is left.
    @MainActor func testAHexCountsOnceItIsWhole() async throws {
        let app = App("#135BEC")
        try await inspectAccessibility(Host(app: app, format: .hex)) { window in
            XCTAssertEqual(try box(0, window).text, "#135BEC")
            try await type("#0b", 0, window)
            XCTAssertEqual(try box(0, window).text, "#0B", "in capitals")
            XCTAssertEqual(app.told, [])
            try await type("#0b3", 0, window)
            XCTAssertEqual(app.told, ["#00BB33"])
            XCTAssertEqual(try box(0, window).text, "#0B3", "left at three")
            try await type("ff8800", 0, window)
            XCTAssertEqual(app.told, ["#00BB33", "#FF8800"])
            XCTAssertEqual(try box(0, window).text, "FF8800")
            try await leave(0, window)
            XCTAssertEqual(try box(0, window).text, "#FF8800")
            try await type("#FF88", 0, window)
            try await leave(0, window)
            XCTAssertEqual(try box(0, window).text, "#FF8800", "half of one is dropped")
            XCTAssertEqual(app.events, ["color_changed #00BB33", "color_changed #FF8800"])
        }
    }

    /// A box shows the colour that stands: one the app sets while the box is
    /// typed in, and once it is left its own where the app refused what was typed.
    @MainActor func testABoxFollowsAColourThatIsNotTheOneTyped() async throws {
        let app = App("#135BEC")
        try await inspectAccessibility(Host(app: app, format: .rgb)) { window in
            try await type("", 0, window)
            app.value = "#286EFF"
            try await settle()
            XCTAssertEqual(try box(0, window).text, "40", "the app's own")
            app.value = "#006EFF"
            try await settle()
            XCTAssertEqual(try box(0, window).text, "0", "what was typed is forgotten")
            app.refuses = true
            try await type("77", 0, window)
            XCTAssertEqual(app.told.last, "#4D6EFF")
            XCTAssertEqual(try box(0, window).text, "77", "refused, which looks as one that is late")
            try await leave(0, window)
            XCTAssertEqual(try box(0, window).text, "0", "until the box is left")
        }
    }

    /// The number pad for a number; for a hex, letters in capitals, with
    /// nothing corrected or suggested.
    @MainActor func testEachBoxBringsItsKeyboard() async throws {
        for (format, count) in [(KozmosColorPickerFormat.hsl, 4), (.rgb, 4), (.hex, 2)] {
            try await inspectAccessibility(Host(app: App("#135BEC"), format: format)) { window in
                XCTAssertEqual(fields(window).count, count, "\(format)")
                for (index, field) in fields(window).enumerated() {
                    let hex = format == .hex && index == 0
                    XCTAssertEqual(field.keyboardType, hex ? .asciiCapable : .numberPad, "\(format) \(index)")
                    XCTAssertEqual(field.autocorrectionType, .no)
                    if hex { XCTAssertEqual(field.autocapitalizationType, .allCharacters) }
                    XCTAssertEqual(field.textAlignment, .center)
                }
            }
        }
    }

    /// Disabled they are fields that take nothing; read only, words to be read.
    @MainActor func testDisabledBoxesAreDimmedAndReadOnlyOnesAreWords() async throws {
        try await inspectAccessibility(Host(app: App("#135BEC"), disabled: true)) { window in
            XCTAssertEqual(fields(window).map(\.isEnabled), [false, false, false, false])
            XCTAssertFalse(try box(0, window).becomeFirstResponder())
        }
        try await inspectAccessibility(Host(app: App("#135BEC"), readOnly: true)) { window in
            XCTAssertEqual(fields(window).count, 0)
            for (name, value) in ["Hue value": "220", "Saturation value": "85", "Lightness value": "50", "Opacity value": "100"] {
                let box = try accessibilityElement(named: name, in: window)
                XCTAssertEqual(box.accessibilityValue, value)
                XCTAssertTrue(box.accessibilityTraits.contains(.staticText), name)
            }
        }
    }

    /// The page goes on for a box to end 8 over the keyboard, or over the foot
    /// of what it scrolls in: never back, and never past its own end.
    func testHowFarABoxIsBroughtOverTheKeyboard() {
        for (box, keyboard, foot, content, far) in [(560, 518, 800, 2000, 50), (510, 518, 800, 2000, 0), (300, 518, 800, 2000, 0), (485, 518, 483, 2000, 10),
                                                    (560, 518, 800, 540, 40), (560, 518, 800, 510, 10), (560, 518, 800, 400, 0)] as [(CGFloat, CGFloat, CGFloat, CGFloat, CGFloat)] {
            XCTAssertEqual(KozmosOverKeyboard.distance(box: box, keyboard: keyboard, view: 100...foot, offset: 82, content: content), far, "\(box), \(keyboard), \(foot), \(content)")
        }
    }

    // MARK: What counts

    func testWhatANumbersBoxHoldsAndCounts() {
        let kind = KozmosColorValueKind.number(most: 255)
        for (typed, held, counts) in [("19", "19", "19"), ("", "", nil), ("007", "007", "7"), ("256", "256", "255"), ("12.6", "12.6", "13"), ("12,4", "12,4", "12"), ("12.", "12.", "12"), (".", ".", nil), (".5", ".5", "1"), ("1.2.6", "1.26", "1"), ("-7", "7", "7"),
                                      ("85%", "85", "85"), ("red", "", nil), ("٢٢٠", "٢٢٠", "220"), ("٢٫٦", "٢٫٦", "3"), ("99999999999999999999999", "99999999999999999999999", "255")] as [(String, String, String?)] {
            XCTAssertEqual(kind.held(typed), held, typed)
            XCTAssertEqual(kind.counted(kind.held(typed)), counts, typed)
        }
    }

    /// As Chromium and WebKit step a number's input from 0 to 255.
    func testWhatAnArrowMakesOfANumbersBox() {
        let kind = KozmosColorValueKind.number(most: 255)
        for (text, up, down) in [("19", "20", "18"), ("255", nil, "254"), ("0", "1", nil), ("", "1", "0"), ("500", nil, "255"), ("12.6", "13", "12"), ("٢٢٠", "221", "219")] as [(String, String?, String?)] {
            XCTAssertEqual(kind.stepped(text, up: true), up, "up from \(text)")
            XCTAssertEqual(kind.stepped(text, up: false), down, "down from \(text)")
        }
        XCTAssertNil(KozmosColorValueKind.hex.stepped("#135BEC", up: true))
    }

    /// An app that is late with a colour has not refused it: what was typed
    /// stays over each of the box's own, and gives way to another.
    func testWhatWasTypedIsShownUntilTheColourIsAnother() {
        let typed = KozmosTypedColorValue(text: "012", stood: ["220", "0", "1", "12"])
        for standing in ["220", "1", "12"] { XCTAssertEqual(KozmosTypedColorValue.shown(typed, standing: standing), "012") }
        XCTAssertEqual(KozmosTypedColorValue.shown(typed, standing: "40"), "40")
        XCTAssertEqual(KozmosTypedColorValue.shown(nil, standing: "19"), "19")
    }

    /// The same with an app that answers a while after each key.
    @MainActor func testKeysAreKeptWhereTheAppIsLateWithTheColour() async throws {
        let app = App("#135BEC")
        app.late = 400_000_000
        try await inspectAccessibility(Host(app: app, format: .rgb)) { window in
            for text in ["1", "12", "120"] {
                try await type(text, 0, window)
                XCTAssertEqual(try box(0, window).text, text)
            }
            for _ in 0..<6 {
                try await settle()
                XCTAssertEqual(try box(0, window).text, "120")
            }
            XCTAssertEqual(app.value, "#785BEC")
            XCTAssertEqual(app.told, ["#015BEC", "#0C5BEC", "#785BEC"])
        }
    }

    /// Typed back to what it was before such an app has answered, the colour is
    /// told again: the app would stay at the one between.
    @MainActor func testAColourThatGoesBackIsToldWhereTheAppIsLateWithIt() async throws {
        let app = App("#135BEC")
        app.late = 400_000_000
        try await inspectAccessibility(Host(app: app)) { window in
            try await type("22", 0, window)
            try await type("220", 0, window)
            for _ in 0..<5 { try await settle() }
            try await leave(0, window)
            let between = KozmosColorPicker.hex(HSLColor(h: 22, s: 85, l: 50))
            XCTAssertEqual(app.told, [between, "#135BEC"])
            XCTAssertEqual(app.events, [between, "#135BEC"].map { "color_changed \($0)" })
            XCTAssertEqual(try box(0, window).text, "220")
        }
    }

    /// A small letter typed within a hex waits for the box to be left, and one
    /// at its end is put in capitals at once.
    func testALetterTypedWithinAHexIsWithinIt() {
        for (text, before, within) in [("#0cB3", "#0B3", true), ("#0B3c", "#0B3", false), ("#0b", "#135BEC", false), ("ff8800", "#135BEC", false), ("c#0B3", "#0B3", true),
                                       ("#13BEC", "#135BEC", true), ("#135BE", "#135BEC", false), ("", "#135BEC", false)] {
            XCTAssertEqual(KozmosColorValueField.isWithin(text, before), within, "\(text) from \(before)")
        }
    }

    func testWhatAHexBoxHoldsAndCounts() {
        for (typed, held, counts) in [("#0b3", "#0B3", "#00BB33"), ("0b3", "0B3", "#00BB33"), ("ff8800", "FF8800", "#FF8800"), (" #FF8800 ", " #FF8800 ", "#FF8800"),
                                      ("#0B", "#0B", nil), ("#FF88", "#FF88", nil), ("", "", nil), ("#GGG", "#GGG", nil)] as [(String, String, String?)] {
            XCTAssertEqual(KozmosColorValueKind.hex.held(typed), held)
            XCTAssertEqual(KozmosColorValueKind.hex.counted(held), counts, typed)
        }
    }
}
#elseif os(macOS)
import AppKit
import SwiftUI
import XCTest
@testable import Kozmos

final class KozmosColorPickerValueFieldTests: XCTestCase {
    /// A Mac's own field has a bezel and a ground, which stood over each value.
    @MainActor func testAMacDrawsNoBezelOverAValue() {
        let view = NSHostingView(rootView: KozmosColorPicker(value: .constant("#135BEC"), presets: [], defaultOpen: true))
        let window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 352, height: 620), styleMask: [.borderless], backing: .buffered, defer: false)
        window.isReleasedWhenClosed = false
        window.contentView = view
        defer { window.close() }
        view.layoutSubtreeIfNeeded()
        RunLoop.main.run(until: Date().addingTimeInterval(0.2))
        func fields(_ view: NSView) -> [NSTextField] { view.subviews.flatMap { [$0 as? NSTextField].compactMap { $0 } + fields($0) } }
        let boxes = fields(view).filter { ["220", "85", "50", "100"].contains($0.stringValue) }
        XCTAssertEqual(Set(boxes.map(\.stringValue)), ["220", "85", "50", "100"])
        for box in boxes { XCTAssertFalse(box.isBezeled || box.isBordered || box.drawsBackground, box.stringValue) }
    }
}
#endif
