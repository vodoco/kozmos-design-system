#if os(macOS)
import AppKit
import SwiftUI
import XCTest
@testable import Kozmos

/// A Kozmos button draws no system bezel on a Mac. A Button with no style
/// takes SwiftUI's automatic one, which is borderless on iOS and AppKit's
/// bordered push button on macOS and Mac-idiom Catalyst: a grey box with
/// padding of its own round the part, making it bigger. Every ghost,
/// outline, link and glass Button and IconButton took it until 15 Dec 2026,
/// so TourStep's close sat in a grey box in the card's corner.
///
/// Drawn in a window, as an app draws them, where AppKit draws its own
/// controls; `ImageRenderer` draws some of them differently and some not at
/// all. Each part is on white with 20 round it, and must be its own size
/// there, with nothing drawn in it but its mark or words, and the outline's
/// edge, in their own colours.
final class KozmosButtonMacBezelTests: XCTestCase {
    private static let margin: CGFloat = 20

    /// The part in a window on white, `margin` round it: what is drawn, in
    /// points, and the part's own frame in it.
    @MainActor private func host<V: View>(_ part: V) async throws -> (DrawnPixels, CGRect) {
        let hosting = NSHostingView(rootView: part
            .padding(Self.margin)
            .background(Color.white)
            .environment(\.colorScheme, .light))
        hosting.frame = CGRect(origin: .zero, size: hosting.fittingSize)
        let window = NSWindow(contentRect: hosting.frame, styleMask: [.borderless], backing: .buffered, defer: false)
        // AppKit draws its controls by the window's appearance, which follows
        // the Mac's own light or dark: pinned, so the drawing is the same at night.
        window.appearance = NSAppearance(named: .aqua)
        window.isReleasedWhenClosed = false
        window.contentView = hosting
        window.orderFront(nil)
        defer { window.close() }
        for _ in 0..<4 {
            hosting.layoutSubtreeIfNeeded()
            try await Task.sleep(nanoseconds: 50_000_000)
        }
        let rep = try XCTUnwrap(hosting.bitmapImageRepForCachingDisplay(in: hosting.bounds))
        hosting.cacheDisplay(in: hosting.bounds, to: rep)
        let drawn = try DrawnPixels(try XCTUnwrap(rep.cgImage), scale: CGFloat(rep.pixelsWide) / hosting.bounds.width)
        return (drawn, hosting.bounds.insetBy(dx: Self.margin, dy: Self.margin))
    }

    private static let white: (r: UInt8, g: UInt8, b: UInt8, a: UInt8) = (255, 255, 255, 255)

    /// Where an IconButton's circle and a Button's rounded rectangle draw
    /// their edge, in the part's frame.
    private static let onTheCircle: (CGRect, CGPoint) -> Bool = { frame, p in
        let distance = frame.width / 2 - hypot(p.x - frame.midX, p.y - frame.midY)
        return distance > -1 && distance < 2.5
    }
    private static let onTheRoundedRectangle: (CGRect, CGPoint) -> Bool = { frame, p in
        let radius = KozmosDimensions.semanticsRadiusControl
        let across = p.x < frame.minX + radius || p.x > frame.maxX - radius
        let down = p.y < frame.minY + radius || p.y > frame.maxY - radius
        // In a corner, how far inside the arc; elsewhere, inside the nearest side.
        let distance = across && down
            ? radius - hypot(p.x - min(max(p.x, frame.minX + radius), frame.maxX - radius),
                             p.y - min(max(p.y, frame.minY + radius), frame.maxY - radius))
            : min(p.x - frame.minX, frame.maxX - p.x, p.y - frame.minY, frame.maxY - p.y)
        return distance > -1 && distance < 2.5
    }

    /// What is wrong with a part drawn in a window: its size, and anything in
    /// it but its ink, and its edge where `onEdge` says its outline is.
    @MainActor private func problems<V: View>(_ name: String, _ part: V, size want: CGSize?, height: CGFloat,
                                              edge: Color? = nil,
                                              onEdge: (CGRect, CGPoint) -> Bool = KozmosButtonMacBezelTests.onTheRoundedRectangle) async throws -> [String] {
        let (drawn, frame) = try await host(part)
        var found: [String] = []
        if let want, frame.size != want {
            found.append("\(name) is \(frame.width) by \(frame.height), not its own \(want.width) by \(want.height)")
        }
        if frame.height != height {
            found.append("\(name) is \(frame.height) tall, not its own \(height)")
        }
        let ink = try DrawnPixels.resolved(KozmosColors.componentsSecondaryButtonsThemedButtonForegroundContentIdle, in: .light)
        var inside = drawn.strays(in: frame, ground: Self.white, inks: [ink])
        if let edge {
            // What is not ink may be the outline's edge, where its outline is.
            let edgeColour = try DrawnPixels.resolved(edge, in: .light)
            let notEdge = Set(drawn.strays(in: frame, ground: Self.white, inks: [ink, edgeColour]).map { "\($0.point)" })
            inside = inside.filter { !onEdge(frame, $0.point) || notEdge.contains("\($0.point)") }
        }
        if !inside.isEmpty {
            let first = inside[0]
            found.append(String(format: "%@ draws %d pixels that are not its own, first #%02X%02X%02X at %.1f,%.1f",
                                name, inside.count, first.colour.r, first.colour.g, first.colour.b, first.point.x, first.point.y))
        }
        return found
    }

    @MainActor func testGhostOutlineAndLinkIconButtonsDrawNoBezelOnAMac() async throws {
        var found: [String] = []
        let side = CGSize(width: 44, height: 44)
        found += try await problems("a ghost IconButton", KozmosIconButton(iconName: "plus", variant: .ghost, action: {}),
                                    size: side, height: 44)
        found += try await problems("a link IconButton", KozmosIconButton(iconName: "plus", variant: .link, action: {}),
                                    size: side, height: 44)
        found += try await problems("an outline IconButton", KozmosIconButton(iconName: "plus", variant: .outline, action: {}),
                                    size: side, height: 44, edge: KozmosColors.componentsSecondaryButtonsThemedButtonForegroundContentIdle,
                                    onEdge: Self.onTheCircle)
        found += try await problems("a close IconButton", KozmosIconButton(closeMarkSize: 16, variant: .ghost, action: {}),
                                    size: side, height: 44)
        XCTAssertTrue(found.isEmpty, found.joined(separator: "\n"))
    }

    @MainActor func testGhostOutlineAndLinkButtonsDrawNoBezelOnAMac() async throws {
        var found: [String] = []
        found += try await problems("a ghost Button", KozmosButton("Skip", variant: .ghost, action: {}), size: nil, height: 44)
        found += try await problems("a link Button", KozmosButton("Skip", variant: .link, action: {}), size: nil, height: 44)
        found += try await problems("an outline Button", KozmosButton("Skip", variant: .outline, action: {}), size: nil, height: 44,
                                    edge: KozmosColors.componentsSecondaryButtonsThemedButtonForegroundContentIdle)
        found += try await problems("a ghost Button with an icon",
                                    KozmosButton("Share", variant: .ghost, leadingIconName: "share-07", action: {}),
                                    size: nil, height: 44)
        XCTAssertTrue(found.isEmpty, found.joined(separator: "\n"))
    }

    /// What is wrong with `part` beside `label`, both drawn in a window: a
    /// part that is its label and nothing else draws as the label does,
    /// the same size and every pixel within a few levels.
    @MainActor private func differences<A: View, B: View>(_ name: String, _ part: A, drawsAs label: B) async throws -> [String] {
        let (drawn, frame) = try await host(part)
        let (alone, own) = try await host(label)
        guard frame.size == own.size, let largest = drawn.largestDifference(from: alone) else {
            return ["\(name) is \(frame.width) by \(frame.height), where its label alone is \(own.width) by \(own.height)"]
        }
        return largest > 8 ? ["\(name) draws more than its label: a pixel differs from the label's by \(largest) levels"] : []
    }

    /// A Menu's trigger is its label and nothing round it, as iOS draws it.
    /// A Mac draws SwiftUI's automatic Menu as AppKit's pull-down button, a
    /// bezel and an indicator round a label it draws at its own size: until
    /// 15 Dec 2026 KozmosMenu, a Select's field and the LanguageSwitcher sat
    /// in that chrome on a Mac. KozmosMenu's title is in the tint, as iOS's
    /// Menu draws it.
    @MainActor func testMenuTriggersDrawTheirLabelAndNothingElseOnAMac() async throws {
        var found: [String] = []
        let tint = Color(red: 0.8, green: 0.1, blue: 0.1)
        found += try await differences("KozmosMenu",
                                       KozmosMenu(title: "Options", items: ["One"], onSelect: { _ in }).tint(tint),
                                       drawsAs: Text("Options").foregroundStyle(tint))
        found += try await differences("KozmosMenu under a bordered style",
                                       KozmosMenu(title: "Options", items: ["One"], onSelect: { _ in })
                                           .tint(tint).buttonStyle(.bordered).menuStyle(.borderlessButton),
                                       drawsAs: Text("Options").foregroundStyle(tint))
        for variant in KozmosSelectVariant.allCases {
            let width: CGFloat? = variant == .ghost ? nil : 200
            found += try await differences("a \(variant) Select",
                                           KozmosSelect(value: "Level 2", placeholder: "Choose", variant: variant) {
                                               Button("Level 1") {}
                                           }.frame(width: width),
                                           drawsAs: KozmosSelectField(value: "Level 2", placeholder: "Choose", variant: variant)
                                               .frame(width: width))
        }
        let languages = [KozmosLanguageOption(id: "en-GB", label: "English (UK)"),
                         KozmosLanguageOption(id: "de-DE", label: "Deutsch")]
        let switcher = KozmosLanguageSwitcher(languages: languages, selectedLocale: "de-DE", onLocaleRequest: { _ in })
        found += try await differences("the LanguageSwitcher", switcher,
                                       drawsAs: KozmosLanguageSwitcherTrigger(state: switcher.state))
        // The picker sets the plain style round its format menu; the menu
        // keeps its label whatever is set round it.
        for (style, menu) in [("plain", AnyView(KozmosColorFormatMenu(format: .constant(.hsl)).buttonStyle(.plain))),
                              ("no", AnyView(KozmosColorFormatMenu(format: .constant(.hsl))))] {
            found += try await differences("the ColorPicker's format menu under \(style) style", menu.frame(width: 70),
                                           drawsAs: KozmosColorFormatMenu.label(.hsl).frame(width: 70))
        }
        XCTAssertTrue(found.isEmpty, found.joined(separator: "\n"))
    }

    /// SplitButton's menu half is a half of its own, as iOS draws it: the
    /// theme fill the whole height of the button, its chevron on it, and
    /// nothing else; a Mac drew a pull-down button 24 tall inside it.
    @MainActor func testSplitButtonsMenuHalfIsItsOwnHalfOnAMac() async throws {
        let (drawn, frame) = try await host(KozmosSplitButton(label: "Directions", mainAction: {}))
        let fill = try DrawnPixels.resolved(KozmosFillStates.background(.themed, isPressed: false, isFocused: false), in: .light)
        let ink = try DrawnPixels.resolved(KozmosFillStates.foreground(.themed, isPressed: false, isFocused: false), in: .light)
        // The half's last 36 points: the chevron with 16 round it is wider.
        let half = CGRect(x: frame.maxX - 36, y: frame.minY, width: 36, height: frame.height)
        let pixels = Int(half.width * drawn.scale) * Int(half.height * drawn.scale)
        let filled = drawn.count(in: half, where: DrawnPixels.matches(fill, tolerance: 3))
        // Most of the half: the pull-down drew none of it (0 of 1728). The
        // chevron and the rounded end take the rest, a little more on macOS
        // 26 (74 %) than 27 (over 75 %); what else is drawn, the strays below
        // say exactly.
        XCTAssertGreaterThan(Double(filled) / Double(pixels), 0.6,
                             "the menu half is the theme fill over \(filled) of its \(pixels) pixels")
        // The fill, its chevron, and its rounded end against the white.
        let strays = drawn.strays(in: half, ground: fill, inks: [ink, Self.white])
        XCTAssertTrue(strays.isEmpty, "the menu half draws \(strays.count) pixels that are not its own, first \(strays.first.map { "\($0.colour) at \($0.point)" } ?? "")")
    }

    /// The stepper's or the eye's mark, in the square at the field's end:
    /// the colour the part sets on the button, on the field's ground.
    @MainActor private func markProblems<V: View>(_ name: String, _ part: V, ground: Color, mark: Color) async throws -> [String] {
        let (drawn, frame) = try await host(part.frame(width: 240))
        // Inside the 44 square at the end, clear of its edge and the field's rounded corner.
        let square = CGRect(x: frame.maxX - 34, y: frame.minY + 10, width: 24, height: 24)
        let groundColour = try DrawnPixels.resolved(ground, in: .light)
        let markColour = try DrawnPixels.resolved(mark, in: .light)
        var found: [String] = []
        // At least half way from the ground to the mark's colour: at one pixel
        // to the point a 1.33 line lies over two rows, two thirds of each, so
        // no pixel need be the colour itself. The strays below hold the hue.
        let (from, to) = (Int(groundColour.r), Int(markColour.r))
        let marked = drawn.count(in: square) { r, _, _, a in a > 240 && 2 * abs(Int(r) - from) >= abs(to - from) }
        if marked < 4 { found.append("\(name): its mark is not drawn in its colour (\(marked) pixels)") }
        let strays = drawn.strays(in: square, ground: groundColour, inks: [markColour])
        if let first = strays.first {
            found.append(String(format: "%@ draws %d pixels in another colour, first #%02X%02X%02X", name, strays.count,
                                first.colour.r, first.colour.g, first.colour.b))
        }
        return found
    }

    /// A colour set on a button from outside wins on a Mac, as iOS's
    /// borderless style lets it: NumberInput's steppers are foreground/0,
    /// and foreground/500 while they wait (mixed) or are disabled, and
    /// PasswordInput's eye is foreground/400, and foreground/500 read only.
    /// Kozmos's borderless style put the tint over them on a Mac.
    @MainActor func testAColourSetRoundABorderlessButtonWinsOnAMac() async throws {
        var found: [String] = []
        found += try await markProblems("NumberInput's stepper", KozmosNumberInput(value: .constant(4)),
                                        ground: KozmosColors.primitivesColorsBackground0, mark: KozmosColors.primitivesColorsForeground0)
        found += try await markProblems("a mixed NumberInput's stepper", KozmosNumberInput(value: .constant(4), mixed: true),
                                        ground: KozmosColors.primitivesColorsBackground0, mark: KozmosColors.primitivesColorsForeground500)
        found += try await markProblems("a disabled NumberInput's stepper", KozmosNumberInput(value: .constant(4), disabled: true),
                                        ground: KozmosColors.primitivesColorsBackground100, mark: KozmosColors.primitivesColorsForeground500)
        found += try await markProblems("PasswordInput's eye", KozmosPasswordInput(text: .constant("secret")),
                                        ground: KozmosColors.primitivesColorsBackground0, mark: KozmosColors.primitivesColorsForeground400)
        found += try await markProblems("a read-only PasswordInput's eye", KozmosPasswordInput(text: .constant("secret"), readOnly: true),
                                        ground: KozmosColors.primitivesColorsBackground100, mark: KozmosColors.primitivesColorsForeground500)
        XCTAssertTrue(found.isEmpty, found.joined(separator: "\n"))
    }

    /// Kozmos's calendar (decision 258), its pickers' fields and
    /// TimePicker's rows set their own button styles: alone, the calendar is
    /// React's size (seven 36 days 4 apart, a pointer's spacing), which a
    /// bezel round its days or its month buttons would grow; under a
    /// bordered style set round them, each draws as it does alone.
    @MainActor func testTheCalendarAndThePickersDrawNoBezelOnAMac() async throws {
        var found: [String] = []
        let day = Date(timeIntervalSince1970: 1_779_710_400) // 25 May 2026, 12:00 UTC
        let english = Locale(identifier: "en-US")
        let calendar = KozmosCalendar(selection: .constant(day), locale: english, today: day)
        let (_, frame) = try await host(calendar)
        if frame.size != CGSize(width: 276, height: 304) {
            found.append("KozmosCalendar is \(frame.width) by \(frame.height), not React's 276 by 304")
        }
        found += try await differences("KozmosCalendar under a bordered style", calendar.buttonStyle(.bordered), drawsAs: calendar)
        let range = KozmosCalendar(range: .constant(KozmosDateRangeValue(start: day)), locale: english, months: 2, today: day)
        found += try await differences("a range under a bordered style", range.buttonStyle(.bordered), drawsAs: range)
        let date = KozmosDatePicker(selection: .constant(day), label: "Visit date", locale: english).frame(width: 240)
        found += try await differences("DatePicker's field under a bordered style", date.buttonStyle(.bordered), drawsAs: date)
        let time = KozmosTimePicker(selection: .constant(day), label: "Opens at", locale: english).frame(width: 240)
        found += try await differences("TimePicker's field under a bordered style", time.buttonStyle(.bordered), drawsAs: time)
        let rows = KozmosTimeRows(
            options: KozmosTimeOption.list(step: 3600, first: 9 * 60, last: 11 * 60, locale: english, hourCycle: nil),
            selected: 10 * 60, active: nil, choose: { _ in }
        ).frame(width: 240)
        found += try await differences("TimePicker's rows under a bordered style", rows.buttonStyle(.bordered), drawsAs: rows)
        XCTAssertTrue(found.isEmpty, found.joined(separator: "\n"))
    }

    /// The same Button's width with and without a style round it: a bezel
    /// adds its own padding, so the part is its own width only when it sets
    /// its style itself.
    @MainActor func testAButtonIsItsOwnWidthWhateverStyleIsSetRoundIt() async throws {
        let own = try await host(KozmosButton("Skip", variant: .ghost, action: {})).1
        let underPlain = try await host(KozmosButton("Skip", variant: .ghost, action: {}).buttonStyle(.plain)).1
        let underBordered = try await host(KozmosButton("Skip", variant: .ghost, action: {}).buttonStyle(.bordered)).1
        XCTAssertEqual(own.size, underPlain.size, "a ghost Button's size under the plain style")
        XCTAssertEqual(own.size, underBordered.size, "a ghost Button's size under the bordered style: it keeps its own")
    }
}
#endif
