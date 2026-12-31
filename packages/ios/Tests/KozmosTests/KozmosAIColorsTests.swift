#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// The assistant's six colours in one place (GAP-532, GAP-529): the ring of
/// its round button, the edge and the icon of an `.ai` button.
final class KozmosAIColorsTests: XCTestCase {
    typealias Ink = (r: UInt8, g: UInt8, b: UInt8, a: UInt8)

    static let schemes: [ColorScheme] = [.light, .dark]
    static let directions: [LayoutDirection] = [.leftToRight, .rightToLeft]

    /// Every ground a mark stands on: the page, the muted fill, the hover fill
    /// and the pale theme fill of a selected item.
    private static let grounds: [(String, Color)] = [
        ("the page", KozmosColors.primitivesColorsBackground0), ("muted", KozmosColors.primitivesColorsBackground100),
        ("the hover fill", KozmosColors.semanticsHoverFill), ("theme 0", KozmosColors.primitivesColorsTheme0),
    ]

    @MainActor static func draw(_ view: some View, _ scheme: ColorScheme = .light, _ direction: LayoutDirection = .leftToRight) throws -> DrawnPixels {
        let page = view.background(KozmosColors.primitivesColorsBackground0)
        return try DrawnPixels.draw(page.environment(\.colorScheme, scheme).environment(\.layoutDirection, direction))
    }

    static func apart(_ one: Ink, _ other: Ink) -> Int {
        abs(Int(one.r) - Int(other.r)) + abs(Int(one.g) - Int(other.g)) + abs(Int(one.b) - Int(other.b))
    }

    private static func light(_ colour: [Double]) -> Double {
        let line = colour.map { value -> Double in
            let part = value / 255
            return part <= 0.03928 ? part / 12.92 : pow((part + 0.055) / 1.055, 2.4)
        }
        return 0.2126 * line[0] + 0.7152 * line[1] + 0.0722 * line[2]
    }

    /// The least contrast colours have with a ground, all the way from each to
    /// the next.
    @MainActor private static func least(_ colours: [Color], on ground: Color, _ scheme: ColorScheme) throws -> Double {
        let stops = try colours.map { colour -> [Double] in
            let ink = try DrawnPixels.resolved(colour, in: scheme)
            return [Double(ink.r), Double(ink.g), Double(ink.b)]
        }
        let under = try DrawnPixels.resolved(ground, in: scheme)
        let below = light([Double(under.r), Double(under.g), Double(under.b)])
        var least = 21.0
        for place in 0..<(stops.count - 1) {
            for step in 0...10 {
                let share = Double(step) / 10
                let mixed = zip(stops[place], stops[place + 1]).map { $0 + ($1 - $0) * share }
                let over = light(mixed)
                least = min(least, (max(over, below) + 0.05) / (min(over, below) + 0.05))
            }
        }
        return least
    }

    // MARK: the colours

    @MainActor func testEveryColourAlongAMarkReadsThreeToOneOnEveryGround() throws {
        XCTAssertEqual(KozmosAIColors.onMark.count, 6)
        for scheme in Self.schemes {
            var worst = 21.0
            for (name, ground) in Self.grounds {
                let contrast = try Self.least(KozmosAIColors.onMark, on: ground, scheme)
                XCTAssertGreaterThanOrEqual(contrast, 3, "\(name), \(scheme)")
                worst = min(worst, contrast)
            }
            // The web's own, 3.23 and 4.71: the same colours, mixed the same.
            XCTAssertEqual(worst, scheme == .light ? 3.23 : 4.71, accuracy: 0.06, "\(scheme)")
        }
        // Pure, they do not: the ink in them is what makes them read.
        XCTAssertLessThan(try Self.least(KozmosAIColors.round, on: KozmosColors.primitivesColorsBackground0, .light), 2.5)
    }

    /// The ring is drawn from the shared colours exactly as it was from its
    /// own list.
    @MainActor func testTheRoundButtonsRingIsAsItWas() throws {
        let was: [Color] = [
            KozmosColors.semanticsDataRed, KozmosColors.semanticsDataYellow, KozmosColors.primitivesColorsEmotionalSuccess500,
            KozmosColors.semanticsDataTeal, KozmosColors.semanticsDataBlue, KozmosColors.semanticsDataPurple, KozmosColors.semanticsDataRed,
        ]
        for scheme in Self.schemes {
            for angle in [0.0, 90, 200] {
                let old = Circle().fill(AngularGradient(colors: was, center: .center)).frame(width: 48, height: 48)
                    .rotationEffect(.degrees(angle)).environment(\.layoutDirection, .leftToRight)
                let difference = try Self.draw(KozmosAISearchRing(angle: angle), scheme).largestDifference(from: Self.draw(old, scheme))
                XCTAssertEqual(difference, 0, "\(scheme), \(angle)")
            }
        }
    }

    // MARK: Button

    /// 2 of the ring's own colours on every side, from red at the right,
    /// clockwise in every language, and the page inside them.
    @MainActor func testAnAIButtonsEdgeIsTheRingsColoursTwoWide() throws {
        for scheme in Self.schemes {
            for direction in Self.directions {
                let say = "\(scheme), \(direction)"
                let drawn = try Self.draw(KozmosButton("Summarise", variant: .ai) {}, scheme, direction)
                try assertRing(drawn, scheme, say)
            }
        }
    }

    @MainActor private func assertRing(_ drawn: DrawnPixels, _ scheme: ColorScheme, _ say: String, file: StaticString = #filePath, line: UInt = #line) throws {
        let page = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground0, in: scheme)
        let red = try DrawnPixels.resolved(KozmosColors.semanticsDataRed, in: scheme)
        let teal = try DrawnPixels.resolved(KozmosColors.semanticsDataTeal, in: scheme)
        let width = drawn.size.width, height = drawn.size.height
        XCTAssertLessThan(Self.apart(drawn.pixel(at: CGPoint(x: width - 1, y: height / 2)), red), 40, "\(say): not red at the right", file: file, line: line)
        XCTAssertLessThan(Self.apart(drawn.pixel(at: CGPoint(x: 1, y: height / 2)), teal), 40, "\(say): not teal at the left", file: file, line: line)
        let sides: [(String, (CGFloat) -> CGPoint)] = [
            ("top", { CGPoint(x: width / 3, y: $0) }), ("bottom", { CGPoint(x: width / 3, y: height - $0) }),
            ("left", { CGPoint(x: $0, y: height / 2) }), ("right", { CGPoint(x: width - $0, y: height / 2) }),
        ]
        for (side, at) in sides {
            let inside: [Bool] = [0.75, 1.75, 2.75, 3.75].map { Self.apart(drawn.pixel(at: at($0)), page) > 60 }
            XCTAssertEqual(inside, [true, true, false, false], "\(say): the \(side)", file: file, line: line)
        }
    }

    /// The words in the ordinary ink, at every size a ghost's size, and no
    /// emotion.
    @MainActor func testAnAIButtonIsAGhostInTheOrdinaryInk() throws {
        for size in [KozmosButtonSize.default, .sm, .lg, .icon] {
            func side(_ variant: KozmosButtonVariant) -> CGSize {
                UIHostingController(rootView: KozmosButton("Go", variant: variant, size: size, leadingIconName: "stars-01") {}).sizeThatFits(in: CGSize(width: 390, height: 200))
            }
            XCTAssertEqual(side(.ai), side(.ghost), "\(size)")
        }
        for scheme in Self.schemes {
            let drawn = try Self.draw(KozmosButton("Summarise", variant: .ai) {}, scheme)
            let ink = try DrawnPixels.resolved(KozmosInk.default, in: scheme)
            let words = drawn.count(in: CGRect(x: 8, y: 8, width: drawn.size.width - 16, height: 28), where: DrawnPixels.matches(ink, tolerance: 8))
            XCTAssertGreaterThan(words, 40, "\(scheme): the words are not in the ink")
            let danger = try Self.draw(KozmosButton("Summarise", variant: .ai, emotion: .danger) {}, scheme)
            XCTAssertEqual(danger.largestDifference(from: drawn), 0, "\(scheme): it took an emotion")
        }
    }

    /// Red at the icon's bottom left, blue to purple at its top right, in every
    /// language.
    @MainActor func testAnAIButtonsIconTakesTheColours() throws {
        for direction in Self.directions {
            let drawn = try Self.draw(KozmosButton("Summarise", variant: .ai, leadingIconName: "stars-01") {}, .light, direction)
            // 20 wide, 16 in from the button's reading side.
            let left = direction == .leftToRight ? 16 : drawn.size.width - 36
            assertColoured(drawn, CGRect(x: left, y: 12, width: 20, height: 20), "\(direction)")
            let icon = try Self.draw(KozmosIconButton(iconName: "stars-01", variant: .ai) {}, .light, direction)
            assertColoured(icon, CGRect(x: 14, y: 14, width: 16, height: 16), "an icon button, \(direction)")
        }
    }

    static func isRed(_ r: UInt8, _ g: UInt8, _ b: UInt8, _ a: UInt8) -> Bool { a > 200 && Int(r) > Int(b) + 80 && Int(r) > Int(g) + 40 }
    /// The far half of the colours, blue to purple: an icon of lines has none
    /// in the corner itself.
    static func isBlueToPurple(_ r: UInt8, _ g: UInt8, _ b: UInt8, _ a: UInt8) -> Bool { a > 200 && Int(b) > Int(g) + 40 && Int(b) > Int(r) + 20 }

    private func assertColoured(_ drawn: DrawnPixels, _ icon: CGRect, _ say: String, file: StaticString = #filePath, line: UInt = #line) {
        let half = icon.width / 2
        let start = CGRect(x: icon.minX, y: icon.midY, width: half, height: half), end = CGRect(x: icon.midX, y: icon.minY, width: half, height: half)
        XCTAssertGreaterThan(drawn.count(in: start, where: Self.isRed), 2, "\(say): no red at its bottom left", file: file, line: line)
        XCTAssertGreaterThan(drawn.count(in: end, where: Self.isBlueToPurple), 2, "\(say): no blue or purple at its top right", file: file, line: line)
        XCTAssertEqual(drawn.count(in: end, where: Self.isRed), 0, "\(say): red at its top right", file: file, line: line)
    }

    /// Disabled it is a disabled ghost, with no edge and a grey icon.
    @MainActor func testDisabledItIsTheOneGreyWithoutAnEdge() throws {
        for scheme in Self.schemes {
            let ai = try Self.draw(KozmosButton("Summarise", variant: .ai, isDisabled: true, leadingIconName: "stars-01") {}, scheme)
            let ghost = try Self.draw(KozmosButton("Summarise", variant: .ghost, isDisabled: true, leadingIconName: "stars-01") {}, scheme)
            XCTAssertEqual(ai.largestDifference(from: ghost), 0, "\(scheme)")
            let outside = try Self.draw(KozmosButton("Summarise", variant: .ai, leadingIconName: "stars-01") {}.disabled(true), scheme)
            XCTAssertEqual(outside.largestDifference(from: ghost), 0, "disabled from outside, \(scheme)")
            let icon = try Self.draw(KozmosIconButton(iconName: "stars-01", variant: .ai, isDisabled: true) {}, scheme)
            let plain = try Self.draw(KozmosIconButton(iconName: "stars-01", variant: .ghost, isDisabled: true) {}, scheme)
            XCTAssertEqual(icon.largestDifference(from: plain), 0, "an icon button, \(scheme)")
        }
    }

    /// Loading, it keeps its edge and shows the arc every button shows, in the
    /// colour of its words, and after it the icon in the assistant's.
    @MainActor func testLoadingItShowsEveryButtonsSpinnerInItsEdge() throws {
        for scheme in Self.schemes {
            let drawn = try Self.draw(KozmosButton("Summarise", variant: .ai, isLoading: true, leadingIconName: "stars-01") {}, scheme)
            try assertRing(drawn, scheme, "loading, \(scheme)")
            // The spinner from 16 to 32, the icon from 40 to 60, then the words.
            for (from, to) in [(6, 36), (64, drawn.size.width - 6)] as [(CGFloat, CGFloat)] {
                let coloured = drawn.count(in: CGRect(x: from, y: 6, width: to - from, height: 32)) { r, g, b, _ in Int(max(r, g, b)) - Int(min(r, g, b)) > 50 }
                XCTAssertEqual(coloured, 0, "\(scheme): colours from \(from) to \(to), on the spinner or the words")
            }
            assertColoured(drawn, CGRect(x: 40, y: 12, width: 20, height: 20), "loading, \(scheme)")
            let ink = try DrawnPixels.resolved(KozmosInk.default, in: scheme)
            XCTAssertGreaterThan(drawn.count(in: CGRect(x: 14, y: 10, width: 22, height: 24), where: DrawnPixels.matches(ink, tolerance: 30)), 8, "\(scheme): no spinner")
        }
    }

    // MARK: IconButton and SplitButton

    @MainActor func testAnIconButtonWearsTheEdgeAsAButtonDoes() throws {
        for scheme in Self.schemes {
            try assertRing(Self.draw(KozmosIconButton(iconName: "stars-01", variant: .ai) {}, scheme), scheme, "\(scheme)")
        }
    }

    /// One edge round the pair, and none between its halves; none when it is
    /// disabled.
    @MainActor func testASplitButtonWearsOneEdgeRoundItsHalves() async throws {
        func split(_ variant: KozmosButtonVariant) -> KozmosSplitButton {
            KozmosSplitButton(label: "Summarise", mainAction: {}, menuItems: [("Translate", {})], variant: variant)
        }
        func isColoured(_ r: UInt8, _ g: UInt8, _ b: UInt8) -> Bool { Int(max(r, g, b)) - Int(min(r, g, b)) > 50 }
        for scheme in Self.schemes {
            let box = UIHostingController(rootView: split(.ai)).sizeThatFits(in: CGSize(width: 390, height: 200))
            func draw(_ view: some View) async throws -> RenderedPixels {
                try await RenderedPixels.render(view.background(KozmosColors.primitivesColorsBackground0).environment(\.colorScheme, scheme), size: box)
            }
            let drawn = try await draw(split(.ai))
            let round: [CGPoint] = [
                CGPoint(x: 1, y: 22), CGPoint(x: box.width - 1, y: 22), CGPoint(x: 40, y: 1), CGPoint(x: 40, y: box.height - 1),
                CGPoint(x: box.width - 22, y: 1), CGPoint(x: box.width - 22, y: box.height - 1),
            ]
            for point in round {
                let colour = drawn.color(at: point)
                XCTAssertTrue(isColoured(colour.r, colour.g, colour.b), "\(scheme): no edge at \(point): \(colour)")
            }
            // The words' half, the line between the two and 10 past it: the
            // arrow after that has the colours, in a test of its own.
            let inside = drawn.count(in: CGRect(x: 8, y: 8, width: box.width - 42, height: box.height - 16)) { r, g, b in isColoured(r, g, b) }
            XCTAssertEqual(inside, 0, "\(scheme): an edge between the halves, or words in the colours")
            let off = try await draw(split(.ai).disabled(true))
            let left = off.count(in: CGRect(origin: .zero, size: box)) { r, g, b in isColoured(r, g, b) }
            XCTAssertEqual(left, 0, "\(scheme): disabled, it keeps its edge")
        }
    }

    /// The arrow is an icon, and takes the colours as one: teal at its left,
    /// blue at its right, in every language. Disabled it is a ghost's grey.
    @MainActor func testASplitButtonsArrowTakesTheColours() async throws {
        func split(_ variant: KozmosButtonVariant) -> KozmosSplitButton {
            KozmosSplitButton(label: "Summarise", mainAction: {}, menuItems: [("Translate", {})], variant: variant)
        }
        for scheme in Self.schemes {
            let words = try DrawnPixels.resolved(KozmosInk.default, in: scheme)
            for direction in Self.directions {
                let say = "\(scheme), \(direction)"
                let box = UIHostingController(rootView: split(.ai)).sizeThatFits(in: CGSize(width: 390, height: 200))
                func draw(_ view: some View) async throws -> RenderedPixels {
                    let page = view.background(KozmosColors.primitivesColorsBackground0).environment(\.colorScheme, scheme)
                    return try await RenderedPixels.render(page.environment(\.layoutDirection, direction), size: box)
                }
                func isInk(_ r: UInt8, _ g: UInt8, _ b: UInt8) -> Bool { Self.apart((r, g, b, 255), words) < 60 }
                // 16 square, in the middle of the 44 of the menu's half.
                let arrow = CGRect(x: direction == .leftToRight ? box.width - 30 : 14, y: 14, width: 16, height: 16)
                let start = CGRect(x: arrow.minX, y: arrow.minY, width: 8, height: 16), end = CGRect(x: arrow.midX, y: arrow.minY, width: 8, height: 16)
                let drawn = try await draw(split(.ai))
                XCTAssertEqual(drawn.count(in: arrow) { r, g, b in isInk(r, g, b) }, 0, "\(say): the arrow is in the words' ink")
                XCTAssertGreaterThan(drawn.count(in: start) { r, g, b in Int(g) > Int(r) + 50 }, 4, "\(say): no green or teal at its left")
                XCTAssertGreaterThan(drawn.count(in: end) { r, g, b in Int(b) > Int(r) + 50 && Int(b) > Int(g) + 30 }, 4, "\(say): no blue at its right")
                // As it was on every other button, and grey on a disabled one.
                let ghost = try await draw(split(.ghost)), off = try await draw(split(.ai).disabled(true)), plain = try await draw(split(.ghost).disabled(true))
                func coloured(_ pixels: RenderedPixels) -> Int { pixels.count(in: arrow) { r, g, b in Int(max(r, g, b)) - Int(min(r, g, b)) > 50 } }
                XCTAssertGreaterThan(coloured(ghost), 4, "\(say): a ghost's arrow is the theme's")
                XCTAssertEqual(coloured(off), 0, "\(say): disabled, the arrow keeps the colours")
                for step in 0..<32 {
                    let at = CGPoint(x: arrow.minX + CGFloat(step) / 2, y: arrow.minY + 6 + CGFloat(step % 8) / 2)
                    let one = off.color(at: at), other = plain.color(at: at)
                    XCTAssertEqual([one.r, one.g, one.b], [other.r, other.g, other.b], "\(say): disabled, not a ghost's at \(at)")
                }
            }
        }
    }
}
#endif
