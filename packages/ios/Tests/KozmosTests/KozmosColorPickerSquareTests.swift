#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// The open colour picker's square works (GAP-615): what a finger on it picks,
/// and what VoiceOver has of it. The finger, the scroll and the sheet round it,
/// and the keyboard are in the interaction host
/// (`testTheColourSquare…`), where a touch is a touch.
final class KozmosColorPickerSquareTests: XCTestCase {
    private final class App: ObservableObject {
        @Published var value: String
        var told: [String] = []
        var events: [String] = []
        init(_ value: String) { self.value = value }
        var colour: Binding<String> { Binding(get: { self.value }, set: { self.told.append($0); self.value = $0 }) }
    }

    private struct Host<Picker: View>: View {
        @ObservedObject var app: App
        @ViewBuilder let picker: (Binding<String>) -> Picker
        var body: some View {
            picker(app.colour).frame(maxHeight: .infinity, alignment: .top)
                .environment(\.kozmosAnalytics) { event in
                    guard case .string(let value)? = event.properties?["value"] else { return }
                    app.events.append("\(event.eventName) \(value)")
                }
        }
    }

    private static let name = "Choose saturation and lightness"
    private static func colour(_ h: Double, _ s: Double, _ l: Double) -> String { KozmosColorPicker.hex(HSLColor(h: h, s: s, l: l)) }

    private func settle() async throws { try await Task.sleep(nanoseconds: 150_000_000) }

    @MainActor private func act(_ name: String, _ element: NSObject) async throws {
        let action = try XCTUnwrap((element.accessibilityCustomActions ?? []).first { $0.name == name },
                                   "no action \(name): \((element.accessibilityCustomActions ?? []).map(\.name))")
        if let handler = action.actionHandler {
            XCTAssertTrue(handler(action))
        } else {
            _ = (action.target as AnyObject).perform(action.selector, with: action)
        }
        try await settle()
    }

    // MARK: VoiceOver

    /// One element: its adjust is the saturation, by ten, and it stops at the
    /// ends, where nothing is told.
    @MainActor func testVoiceOverAdjustsTheSquaresSaturation() async throws {
        let app = App("#135BEC")
        try await inspectAccessibility(Host(app: app) { KozmosColorPicker(value: $0, presets: [], defaultOpen: true) }) { window in
            @MainActor func square() throws -> NSObject { try accessibilityElement(named: Self.name, in: window) }
            XCTAssertEqual(try square().accessibilityValue, "85 percent saturation, 50 percent lightness")
            XCTAssertTrue(try square().accessibilityTraits.contains(.adjustable))
            for saturation in [95, 100, 100] {
                try square().accessibilityIncrement()
                try await settle()
                XCTAssertEqual(try square().accessibilityValue, "\(saturation) percent saturation, 50 percent lightness")
            }
            try square().accessibilityDecrement()
            try await settle()
            XCTAssertEqual(try square().accessibilityFrame.size, CGSize(width: 390 - 26, height: 144), "its ring is no part of it")
            let colours = [Self.colour(220, 95, 50), Self.colour(220, 100, 50), Self.colour(220, 90, 50)]
            XCTAssertEqual(app.told, colours)
            XCTAssertEqual(app.events, colours.map { "color_changed \($0)" })
        }
    }

    /// Its actions move either way, and are offered in this order.
    @MainActor func testVoiceOversActionsMoveTheSquareEitherWay() async throws {
        let app = App("#135BEC")
        try await inspectAccessibility(Host(app: app) { KozmosColorPicker(value: $0, presets: [], defaultOpen: true) }) { window in
            @MainActor func square() throws -> NSObject { try accessibilityElement(named: Self.name, in: window) }
            XCTAssertEqual(try (square().accessibilityCustomActions ?? []).map(\.name), ["Lighter", "Darker", "More saturated", "Less saturated"])
            for (action, value) in [("Lighter", "85 percent saturation, 60"), ("Darker", "85 percent saturation, 50"), ("Darker", "85 percent saturation, 40"),
                                    ("More saturated", "95 percent saturation, 40"), ("More saturated", "100 percent saturation, 40"),
                                    ("More saturated", "100 percent saturation, 40"), ("Less saturated", "90 percent saturation, 40")] {
                try await act(action, square())
                XCTAssertEqual(try square().accessibilityValue, "\(value) percent lightness", action)
            }
            XCTAssertEqual(app.value, Self.colour(220, 90, 40))
            XCTAssertEqual(app.events.count, 6, "one for each that changed the colour: \(app.events)")
        }
    }

    /// The hue is held where the colour has none (GAP-604), and the saturation
    /// where black and white have none: what was chosen comes back.
    @MainActor func testTheSquareHoldsWhatBlackAndWhiteCannot() async throws {
        let app = App("#135BEC")
        try await inspectAccessibility(Host(app: app) { KozmosColorPicker(value: $0, presets: [], defaultOpen: true) }) { window in
            @MainActor func square() throws -> NSObject { try accessibilityElement(named: Self.name, in: window) }
            for _ in 0..<5 { try await act("Lighter", square()) }
            XCTAssertEqual(app.value, "#FFFFFF")
            let told = app.events.count
            try await act("Less saturated", square())
            XCTAssertEqual(try square().accessibilityValue, "75 percent saturation, 100 percent lightness", "white is moved on")
            XCTAssertEqual(app.events.count, told, "and nobody is told of a colour that is the same")
            try await act("Darker", square())
            XCTAssertEqual(app.value, Self.colour(220, 75, 90))
            // A grey the app sets: the hue that was shown colours it.
            app.value = "#808080"
            try await settle()
            try await act("More saturated", square())
            XCTAssertEqual(app.value, Self.colour(220, 10, 50))
        }
    }

    @MainActor func testADisabledOrReadOnlySquareIsReadAndTakesNothing() async throws {
        for (state, disabled, readOnly, outside) in [("disabled", true, false, false), ("read only", false, true, false), ("disabled round it", false, false, true)] {
            let app = App("#135BEC")
            try await inspectAccessibility(Host(app: app) {
                KozmosColorPicker(value: $0, presets: [], defaultOpen: true, disabled: disabled, readOnly: readOnly).disabled(outside)
            }) { window in
                let square = try accessibilityElement(named: Self.name, in: window)
                XCTAssertEqual(square.accessibilityValue, "85 percent saturation, 50 percent lightness", state)
                XCTAssertTrue(square.accessibilityTraits.contains(.notEnabled), state)
                XCTAssertEqual((square.accessibilityCustomActions ?? []).map(\.name), [], state)
                square.accessibilityIncrement()
                square.accessibilityDecrement()
                try await settle()
                XCTAssertEqual(app.told, [], state)
            }
        }
    }

    // MARK: Where a finger points

    /// React's `colorPickerAreaPoint`: whole hundredths of the square, the
    /// lightness from its foot, held to its edges when the finger leaves it.
    func testAFingerPicksTheHundredthItIsOn() {
        let size = CGSize(width: 312, height: 144)
        for (x, y, s, l) in [(0, 144, 0, 0), (312, 0, 100, 100), (156, 72, 50, 50), (78, 36, 25, 75), (234, 108, 75, 25), (1.5, 72, 0, 50), (1.6, 72, 1, 50),
                             (-40, -40, 0, 100), (400, 400, 100, 0)] as [(CGFloat, CGFloat, Double, Double)] {
            let place = KozmosColorSquare.place(CGPoint(x: x, y: y), in: size)
            XCTAssertEqual([place.s, place.l], [s, l], "\(x), \(y)")
        }
        XCTAssertEqual([KozmosColorSquare.place(.zero, in: .zero).s], [0], "a square with no size")
    }

    /// A double tap of VoiceOver's is a finger at the element's own point: that
    /// is where the ring is, in every corner, so it moves nothing.
    @MainActor func testADoubleTapOnTheSquareIsWhereTheRingIs() async throws {
        for (s, l) in [(85, 50), (0, 0), (100, 100), (0, 100), (100, 0), (37, 63)] as [(Double, Double)] {
            let app = App(Self.colour(220, 85, 50))
            try await inspectAccessibility(ZStack { KozmosColorSquare(hsl: HSLColor(h: 220, s: s, l: l), hue: .blue, corner: 3, enabled: true, labels: .init(), moved: { _ in }) }
                .frame(width: 312).environmentObject(app)) { window in
                let square = try accessibilityElement(named: Self.name, in: window)
                let frame = square.accessibilityFrame, point = square.accessibilityActivationPoint
                XCTAssertTrue(frame.contains(point), "\(s), \(l): \(point) is not in \(frame)")
                let place = KozmosColorSquare.place(CGPoint(x: point.x - frame.minX, y: point.y - frame.minY), in: frame.size)
                XCTAssertEqual([place.s, place.l], [s, l])
            }
        }
    }

    // MARK: Its words and its ring

    @MainActor func testTheSquaresWordsAreTheApps() async throws {
        let labels = KozmosColorPickerLabels(area: "Sättigung und Helligkeit", areaValue: { "Sättigung \($0), Helligkeit \($1)" }, lighter: "Heller",
                                             darker: "Dunkler", moreSaturated: "Kräftiger", lessSaturated: "Blasser", done: "Fertig")
        let picker = KozmosColorPicker(value: .constant("#135BEC"), presets: [], defaultOpen: true, labels: labels).frame(maxHeight: .infinity, alignment: .top)
        try await inspectAccessibility(picker) { window in
            let square = try accessibilityElement(named: "Sättigung und Helligkeit", in: window)
            XCTAssertEqual(square.accessibilityValue, "Sättigung 85, Helligkeit 50")
            XCTAssertEqual((square.accessibilityCustomActions ?? []).map(\.name), ["Heller", "Dunkler", "Kräftiger", "Blasser"])
        }
    }

    /// The keyboard's ring, as every control's: 2 of the page's ground round
    /// the square, then 2 of theme 600.
    @MainActor func testTheKeyboardsRingIsRoundTheSquare() async throws {
        for scheme in [ColorScheme.light, .dark] {
            var square = KozmosColorSquare(hsl: HSLColor(h: 220, s: 85, l: 50), hue: .blue, corner: 3, enabled: true, labels: .init(), moved: { _ in })
            func drawn() async throws -> RenderedPixels {
                try await RenderedPixels.render(square.frame(width: 312).padding(20).background(Color(red: 1, green: 1, blue: 0)).environment(\.colorScheme, scheme),
                                                size: CGSize(width: 352, height: 184))
            }
            let ground = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground0, in: scheme)
            let ring = try DrawnPixels.resolved(KozmosColors.primitivesColorsTheme600, in: scheme)
            let page = try await drawn().color(at: CGPoint(x: 100, y: 17))
            square.ringShown = true
            let with = try await drawn()
            for (far, want) in [(1, (ground.r, ground.g, ground.b)), (3, (ring.r, ring.g, ring.b)), (5, page)] as [(CGFloat, (r: UInt8, g: UInt8, b: UInt8))] {
                for point in [CGPoint(x: 100, y: 20 - far), CGPoint(x: 100, y: 164 + far), CGPoint(x: 20 - far, y: 90), CGPoint(x: 332 + far, y: 90)] {
                    let found = with.color(at: point)
                    XCTAssertTrue([(found.r, want.r), (found.g, want.g), (found.b, want.b)].allSatisfy { abs(Int($0) - Int($1)) <= 12 },
                                  "\(scheme), \(far) from the square: \(found), not \(want)")
                }
            }
        }
    }
}
#endif
