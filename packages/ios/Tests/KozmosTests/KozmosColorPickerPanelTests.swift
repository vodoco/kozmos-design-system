#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// The open colour picker as the web's was rebuilt (GAP-525): the hue and the
/// opacity on tracks painted with what they choose, the square's handle a
/// ring, the format, the values and the palette in boxes of 36, and a hue
/// that is held while the colour has none (GAP-604).
final class KozmosColorPickerPanelTests: XCTestCase {
    private typealias Ink = (r: UInt8, g: UInt8, b: UInt8)

    private final class App: ObservableObject {
        @Published var value: String
        @Published var alpha = 100.0
        var told: [String] = []
        init(_ value: String) { self.value = value }
        var colour: Binding<String> { Binding(get: { self.value }, set: { self.told.append($0); self.value = $0 }) }
    }

    private struct Host: View {
        @ObservedObject var app: App
        var presets: [String] = []
        var body: some View {
            KozmosColorPicker(value: app.colour, alpha: $app.alpha, presets: presets, defaultOpen: true)
                .frame(maxHeight: .infinity, alignment: .top)
        }
    }

    private static func near(_ a: Ink, _ b: Ink, _ most: Int) -> Bool {
        abs(Int(a.r) - Int(b.r)) <= most && abs(Int(a.g) - Int(b.g)) <= most && abs(Int(a.b) - Int(b.b)) <= most
    }

    private func settle() async throws { try await Task.sleep(nanoseconds: 150_000_000) }

    // MARK: The hue

    @MainActor private func slider(_ name: String, _ window: UIWindow) throws -> NSObject {
        try XCTUnwrap(accessibilityElements(window).first { $0.accessibilityTraits.contains(.adjustable) && $0.accessibilityLabel == name },
                      describeAccessibility(window))
    }
    @MainActor private func hue(_ window: UIWindow) throws -> NSObject { try slider("Hue", window) }

    /// Nothing a hex says of a grey is its hue: what was chosen is held.
    func testAColoursHueIsReadFromItAndAGreysIsHeld() {
        let blue = HSLColor(h: 220, s: 85, l: 50)
        XCTAssertEqual(HSLColor.held(by: "#135BEC", chosen: nil), HSLColor(h: 220, s: 85, l: 50))
        for (grey, light) in [("#000000", 0.0), ("#808080", 50), ("#FFFFFF", 100)] {
            XCTAssertEqual(HSLColor.held(by: grey, chosen: blue), HSLColor(h: 220, s: 0, l: light), grey)
            XCTAssertEqual(HSLColor.held(by: grey, chosen: nil), HSLColor(h: 0, s: 0, l: light), "\(grey), with none chosen")
        }
        XCTAssertEqual(HSLColor.held(by: "#FF0000", chosen: HSLColor(h: 360, s: 100, l: 50)).h, 360, "the end of the track is not its start")
        XCTAssertEqual(HSLColor.held(by: "#000000", chosen: HSLColor(h: 220, s: 85, l: 0)), HSLColor(h: 220, s: 85, l: 0), "black, by its lightness")
        XCTAssertEqual(HSLColor.held(by: "#00FF00", chosen: blue), HSLColor(h: 120, s: 100, l: 50), "another colour is read afresh")
        // Each step of the hue is a step, on a dark colour whose hex holds fewer.
        for h in 0...360 {
            let dark = HSLColor(h: Double(h), s: 30, l: 4)
            XCTAssertEqual(HSLColor.held(by: KozmosColorPicker.hex(dark), chosen: dark), dark)
        }
    }

    /// The thumb goes where it is taken on a grey, whose colour does not change.
    @MainActor func testTheHueMovesOnAGrey() async throws {
        let app = App("#808080")
        try await inspectAccessibility(Host(app: app), size: CGSize(width: 390, height: 700)) { window in
            XCTAssertEqual(try hue(window).accessibilityValue, "0")
            for _ in 0..<3 { try hue(window).accessibilityIncrement(); try await settle() }
            XCTAssertEqual(try hue(window).accessibilityValue, "108")
            XCTAssertEqual(app.value, "#808080")
        }
    }

    @MainActor func testTheHueReachesTheEndOfItsTrackAndStays() async throws {
        let app = App("#FF00FF")
        try await inspectAccessibility(Host(app: app), size: CGSize(width: 390, height: 700)) { window in
            XCTAssertEqual(try hue(window).accessibilityValue, "300")
            for _ in 0..<2 { try hue(window).accessibilityIncrement(); try await settle() }
            XCTAssertEqual(try hue(window).accessibilityValue, "360")
            XCTAssertEqual(app.value, "#FF0000")
        }
    }

    /// A preset that is a grey, and a grey from the app, keep the hue the
    /// slider shows, never moved or moved; another colour from the app wins.
    @MainActor func testAGreyKeepsTheHueWhateverChoseItAndAnotherColourWins() async throws {
        let app = App("#135BEC")
        try await inspectAccessibility(Host(app: app, presets: ["#808080"]), size: CGSize(width: 390, height: 800)) { window in
            XCTAssertEqual(try hue(window).accessibilityValue, "220")
            XCTAssertTrue(try accessibilityElement(named: "Use #808080", in: window).accessibilityActivate())
            try await settle()
            XCTAssertEqual(app.value, "#808080")
            XCTAssertEqual(try hue(window).accessibilityValue, "220", "a grey preset")
            app.value = "#00FF00"
            try await settle()
            XCTAssertEqual(try hue(window).accessibilityValue, "120", "the app's own colour")
            app.value = "#000000"
            try await settle()
            XCTAssertEqual(try hue(window).accessibilityValue, "120", "the app's own black")
        }
    }

    /// VoiceOver moves the hue and the opacity by a tenth, as it did, and the
    /// app is told whole numbers.
    @MainActor func testVoiceOverMovesTheHueAndTheOpacityByATenth() async throws {
        let app = App("#135BEC")
        try await inspectAccessibility(Host(app: app), size: CGSize(width: 390, height: 700)) { window in
            try hue(window).accessibilityIncrement()
            try await settle()
            XCTAssertEqual(try hue(window).accessibilityValue, "256")
            try slider("Opacity", window).accessibilityDecrement()
            try await settle()
            XCTAssertEqual(app.alpha, 90)
            XCTAssertEqual(try slider("Opacity", window).accessibilityValue, "90%")
        }
    }

    // MARK: What is drawn

    /// The open picker 338 wide, 20 in on a white page.
    @MainActor private func draw(_ value: String, alpha: Double = 100, format: KozmosColorPickerFormat = .hsl, disabled: Bool = false,
                                 rtl: Bool = false, _ scheme: ColorScheme = .light) async throws -> RenderedPixels {
        try await RenderedPixels.render(
            KozmosColorPicker(value: .constant(value), alpha: .constant(alpha), presets: ["#010203"], format: format, defaultOpen: true, disabled: disabled)
                .frame(width: 338).padding(20)
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                .background(KozmosColors.primitivesColorsBackground0)
                .environment(\.layoutDirection, rtl ? .rightToLeft : .leftToRight).environment(\.colorScheme, scheme),
            size: CGSize(width: 378, height: 640))
    }

    /// Where the panel's parts stand, from the field's top, 20 down: the
    /// panel 52 under it, its square 12 inside its line and 144 tall, and each slider a
    /// label of 20, 6 and a thumb of 20.
    private static let square = CGRect(x: 33, y: 20 + 52 + 13, width: 312, height: 144)
    private static let hueTrack = square.maxY + 12 + 26 + 10
    private static let opacityTrack = hueTrack + 10 + 12 + 26 + 10
    private static let values = opacityTrack + 10 + 16
    private static let palette = values + 36 + 12
    private static let presets = palette + 36 + 12

    /// The middle of the track `along` it, from half a thumb in to half a thumb in.
    private func track(_ drawn: RenderedPixels, _ y: CGFloat, _ along: CGFloat) -> Ink {
        drawn.color(at: CGPoint(x: Self.square.minX + 10 + (Self.square.width - 20) * along, y: y))
    }

    /// These colours as a window's picture has them in a gradient, which is
    /// not to the letter: red is 255, 38, 0.
    @MainActor private func drawn(_ inks: [Ink]) async throws -> [Ink] {
        let row = HStack(spacing: 0) {
            ForEach(inks.indices, id: \.self) { i in
                let ink = Color(.sRGB, red: Double(inks[i].r) / 255, green: Double(inks[i].g) / 255, blue: Double(inks[i].b) / 255, opacity: 1)
                LinearGradient(colors: [ink, ink, .clear], startPoint: .leading, endPoint: .trailing).frame(width: 10, height: 10)
            }
        }
        let drawn = try await RenderedPixels.render(row, size: CGSize(width: CGFloat(inks.count) * 10, height: 10))
        return inks.indices.map { drawn.color(at: CGPoint(x: CGFloat($0) * 10 + 3, y: 5)) }
    }

    /// Every hue along the hue's, and nothing to all of the colour along the
    /// opacity's, over the page's ground: from the right where it is read from
    /// there, and as they are when disabled.
    @MainActor func testTheTracksArePaintedWithWhatTheyChoose() async throws {
        for scheme in [ColorScheme.light, .dark] {
            let ground = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground0, in: scheme)
            func blend(_ over: UInt8, _ under: UInt8, _ part: CGFloat) -> UInt8 { UInt8((CGFloat(over) * part + CGFloat(under) * (1 - part)).rounded()) }
            let hues = try await self.drawn([(255, 0, 0), (255, 255, 0), (0, 255, 0), (0, 255, 255), (0, 0, 255), (255, 0, 255), (255, 0, 0)])
            let parts: [CGFloat] = [0.25, 0.5, 1]
            let reds: [Ink] = parts.map { (blend(hues[0].r, ground.r, $0), blend(hues[0].g, ground.g, $0), blend(hues[0].b, ground.b, $0)) }
            for (state, disabled, rtl) in [("at rest", false, false), ("disabled", true, false), ("right to left", false, true)] {
                // Both thumbs at the start: red, and nothing of it.
                let drawn = try await draw("#FF0000", alpha: 0, disabled: disabled, rtl: rtl, scheme)
                let at = "\(state), \(scheme)"
                for (index, hue) in hues.enumerated().dropFirst() {
                    let place = CGFloat(index) / 6, found = track(drawn, Self.hueTrack, rtl ? 1 - place : place)
                    XCTAssertTrue(Self.near(found, hue, 12), "\(at): hue \(index) is \(found), not \(hue)")
                }
                for (part, want) in zip(parts, reds) {
                    let found = track(drawn, Self.opacityTrack, rtl ? 1 - part : part)
                    XCTAssertTrue(Self.near(found, want, 12), "\(at): opacity \(part) is \(found), not \(want)")
                }
            }
        }
    }

    /// The colour shows inside the handle: a ring of 20, 2 of the page's ground
    /// with 1 of the input's line round it, on the colour's own point.
    @MainActor func testTheSquaresHandleIsARingOnItsColour() async throws {
        for scheme in [ColorScheme.light, .dark] {
            // Hue 0, saturation 50, lightness 50.
            let drawn = try await draw("#BF4040", scheme)
            let middle = CGPoint(x: Self.square.midX, y: Self.square.midY)
            let ground = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground0, in: scheme)
            let line = try DrawnPixels.resolved(KozmosColors.semanticsBorderInput, in: scheme)
            for (dx, dy) in [(1, 0), (-1, 0), (0, 1), (0, -1)] as [(CGFloat, CGFloat)] {
                func at(_ far: CGFloat) -> Ink { drawn.color(at: CGPoint(x: middle.x + dx * far, y: middle.y + dy * far)) }
                XCTAssertTrue(Self.near(at(9), (ground.r, ground.g, ground.b), 12), "\(scheme): the ring is \(at(9))")
                XCTAssertTrue(Self.near(at(10.5), (line.r, line.g, line.b), 24), "\(scheme): the line round it is \(at(10.5))")
                XCTAssertTrue(Self.near(at(0), at(6), 24), "\(scheme): nothing between the middle and the ring")
            }
            // The square's own colour, half way along and half way down.
            let red = try await self.drawn([(255, 0, 0)])[0]
            let own: Ink = (UInt8((Int(red.r) + 255) / 4), UInt8((Int(red.g) + 255) / 4), UInt8((Int(red.b) + 255) / 4))
            XCTAssertTrue(Self.near(drawn.color(at: middle), own, 12), "\(scheme): inside it is \(drawn.color(at: middle)), not \(own)")
        }
    }

    /// The boxes of a line of them, by the line they are drawn in.
    @MainActor private func boxes(_ drawn: RenderedPixels, at y: CGFloat, _ scheme: ColorScheme = .light) throws -> [CGRect] {
        let line = try DrawnPixels.resolved(KozmosColors.semanticsBorderInput, in: scheme)
        return drawn.shapes(in: CGRect(x: 0, y: y - 2, width: 378, height: 40)) { Self.near(($0, $1, $2), (line.r, line.g, line.b), 24) }
            .filter { $0.height > 30 && $0.width > 40 }.sorted { $0.minX < $1.minX }
    }

    /// One row that fills the width: the format 72, the values sharing the
    /// rest, 8 apart, and the palette as tall under them.
    @MainActor func testTheFormatTheValuesAndThePaletteAreBoxesOfThirtySix() async throws {
        for (format, widths) in [(.hsl, [72, 52, 52, 52, 52]), (.rgb, [72, 52, 52, 52, 52]), (.hex, [72, 138, 86])] as [(KozmosColorPickerFormat, [CGFloat])] {
            for rtl in [false, true] {
                let drawn = try await draw("#135BEC", format: format, rtl: rtl)
                let row = try boxes(drawn, at: Self.values), state = "\(format), right to left \(rtl): \(row)"
                XCTAssertEqual(row.count, widths.count, state)
                for (box, width) in zip(rtl ? row.reversed() : row, widths) { XCTAssertEqual(box.width, width, accuracy: 0.5, state) }
                for (one, next) in zip(row, row.dropFirst()) { XCTAssertEqual(next.minX - one.maxX, 8, accuracy: 0.5, state) }
                let palette = try XCTUnwrap(boxes(drawn, at: Self.palette).first, "no palette")
                for box in row + [palette] { XCTAssertEqual(box.height, 36, accuracy: 0.34, state) }
                XCTAssertEqual(row[0].minY, Self.values, accuracy: 0.5, state)
                XCTAssertEqual(palette.minY, Self.palette, accuracy: 0.5, state)
                XCTAssertEqual(palette.width, 312, accuracy: 0.5, state)
            }
        }
        let drawn = try await draw("#135BEC")
        let preset = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 33, y: Self.palette + 40, width: 32, height: 60)) { Self.near(($0, $1, $2), (1, 2, 3), 4) })
        XCTAssertEqual(preset.minY - 1, Self.presets, accuracy: 0.5, "the first preset 12 under the palette")
    }

    @MainActor func testTheOpacityIsANumberAlone() {
        for (alpha, words) in [(100, "100"), (39.6, "40"), (0, "0"), (140, "100")] as [(Double, String)] {
            let drawn = DrawnTexts.read(KozmosColorPicker(value: .constant("#135BEC"), alpha: .constant(alpha), presets: [], defaultOpen: true), width: 338).map(\.words)
            XCTAssertTrue(drawn.contains(words), "\(alpha): \(drawn)")
            XCTAssertFalse(drawn.contains { $0.contains("%") }, "\(alpha): \(drawn)")
        }
    }

    // MARK: Its lists

    /// The format and the palette are the phone's Select, each named.
    @MainActor func testTheFormatAndThePaletteAreLists() async throws {
        try await inspectAccessibility(Host(app: App("#135BEC")), size: CGSize(width: 390, height: 700)) { window in
            for (name, chosen) in [("Color format", "HSL"), ("Color palette", "Kozmos Design System 2.0")] {
                let list = try accessibilityElement(named: name, in: window)
                XCTAssertEqual(list.accessibilityValue, chosen)
                XCTAssertTrue(list.accessibilityTraits.contains(.button), name)
                XCTAssertEqual(list.accessibilityFrame.height, 44, accuracy: 0.5, "\(name) takes a finger in 44")
            }
        }
    }

    /// VoiceOver hears what each value is, in the web's words: "220" alone said
    /// nothing. Read only, where they are words; the fields' are read in the
    /// interaction host.
    @MainActor func testEachValueHasItsName() async throws {
        for (format, values) in [
            (.hsl, ["Hue value": "220", "Saturation value": "85", "Lightness value": "50", "Opacity value": "100"]),
            (.rgb, ["Red value": "19", "Green value": "91", "Blue value": "236", "Opacity value": "100"]),
            (.hex, ["Hex value": "#135BEC", "Opacity value": "100"]),
        ] as [(KozmosColorPickerFormat, [String: String])] {
            let picker = KozmosColorPicker(value: .constant("#135BEC"), presets: [], format: format, defaultOpen: true, readOnly: true)
                .frame(maxHeight: .infinity, alignment: .top)
            try await inspectAccessibility(picker, size: CGSize(width: 390, height: 700)) { window in
                for (name, value) in values {
                    let box = try accessibilityElement(named: name, in: window)
                    XCTAssertEqual(box.accessibilityValue, value, name)
                    XCTAssertTrue(box.accessibilityTraits.contains(.staticText), name)
                }
            }
        }
    }

    /// `color_changed` tells the colour that was chosen, to an app that has yet
    /// to put it in its binding too. It told the one before it.
    @MainActor func testTheEventTellsTheColourThatWasChosen() async throws {
        var chosen: [String] = [], told: [String] = []
        let picker = KozmosColorPicker(value: Binding(get: { "#135BEC" }, set: { chosen.append($0) }), presets: ["#808080"], defaultOpen: true)
            .frame(maxHeight: .infinity, alignment: .top)
            .environment(\.kozmosAnalytics) { event in
                if event.eventName == "color_changed", case .string(let value)? = event.properties?["value"] { told.append(value) }
            }
        try await inspectAccessibility(picker) { window in
            XCTAssertTrue(try accessibilityElement(named: "Use #808080", in: window).accessibilityActivate())
            try await settle()
            XCTAssertEqual(chosen, ["#808080"])
            XCTAssertEqual(told, chosen)
        }
    }

    /// What VoiceOver moves the hue to is told at once, and a grey, which has
    /// no hue to lose, tells nothing.
    @MainActor func testTheHueTellsAColourOnlyWhenItIsAnother() async throws {
        for (colour, colours) in [("#135BEC", [256.0, 292].map { KozmosColorPicker.hex(HSLColor(h: $0, s: 85, l: 50)) }), ("#808080", [])] {
            let app = App(colour)
            var told: [String] = []
            let host = Host(app: app).environment(\.kozmosAnalytics) { event in
                if event.eventName == "color_changed", case .string(let value)? = event.properties?["value"] { told.append(value) }
            }
            try await inspectAccessibility(host, size: CGSize(width: 390, height: 700)) { window in
                for _ in 0..<2 { try hue(window).accessibilityIncrement(); try await settle() }
                XCTAssertEqual(try hue(window).accessibilityValue, colour == "#808080" ? "72" : "292")
                XCTAssertEqual(told, colours, colour)
                XCTAssertEqual(app.told, colours, "\(colour): the app hears what its analytics do")
            }
        }
    }

    /// A finger's colour is the last it chose, and none when it goes back to
    /// the one it began from, whoever chose another since.
    func testAFingersColourIsTheOneItEndsOn() {
        let press = KozmosColorPress()
        XCTAssertNil(press.end())
        press.hold("#000001", over: "#000000")
        press.hold("#000002", over: "#000001")
        XCTAssertEqual(press.end(), "#000002")
        press.hold("#000003", over: "#000002")
        press.hold("#000002", over: "#000003")
        XCTAssertNil(press.end(), "back where it was")
        press.hold("#000002", over: "#000009")
        XCTAssertEqual(press.end(), "#000002", "from another colour the same one is a change")
    }

    /// Chosen again, the option that is chosen tells nothing.
    @MainActor func testTheOptionAlreadyChosenTellsNothing() {
        var told: [String] = []
        let list = KozmosColorPanelSelect(name: "Color format", chosen: "HSL", options: ["HEX", "RGB", "HSL"]) { told.append($0) }
        list.selection.wrappedValue = "HSL"
        XCTAssertEqual(told, [])
        list.selection.wrappedValue = "RGB"
        XCTAssertEqual(told, ["RGB"])
    }
}
#endif
