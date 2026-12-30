#if os(iOS)
import SwiftUI
import UIKit
import XCTest
@testable import Kozmos

/// A button in a card's corner follows the card's curve (decision 313): the
/// same gap over it and beside it, and that gap is the card's corner less the
/// button's. The card's contents stand 16 in, and its title's first line is
/// level with the button. One rule (`KozmosCorner`), so one test, over every
/// part that has one, read from what is drawn, as the web's
/// `CornerButtons.spec.tsx` reads it.
final class KozmosCornerButtonTests: XCTestCase {
    static let window = CGSize(width: 402, height: 760)
    static let short = "Gate 12"
    static let long = "Northfield Artisan Bakery, Coffee Roastery and Reading Room by the harbour"

    /// The corner whose curve is read: a drawer's at the screen's edge is square.
    enum Curve { case topEnd, topStart, bottomEnd }

    struct Part {
        let name: String
        var curve = Curve.topEnd
        /// Whether the title is the first text drawn, or has a mark before it.
        var contentsAt: CGFloat = 16
        /// The last thing in the card is its main button.
        var foot = true
        /// The corner's button has an edge of its own: it is no bare cross.
        var outlined = false
        /// The card's line round the corner that is read. A fixed drawer has
        /// one only on the edge that faces the page.
        var line: CGFloat = 1
        let view: (_ title: String, _ closes: Bool) -> AnyView
    }

    @MainActor private static func main(_ words: String = "Done") -> some View {
        KozmosButton(words, fillsWidth: true) {}
    }

    /// A part of its own, 16 from the window's edges.
    @MainActor private static func card(_ view: some View) -> AnyView {
        AnyView(view.padding(16).frame(maxHeight: .infinity, alignment: .top))
    }

    @MainActor static func drawer(_ side: KozmosDrawerSide, _ placement: KozmosDrawerPlacement, _ title: String, _ closes: Bool) -> AnyView {
        AnyView(KozmosDrawer(isPresented: .constant(true), side: side, placement: placement, title: title,
                             description: "Nine layers are drawn.", showsCloseButton: closes) { main() })
    }

    @MainActor static func place(_ presentation: KozmosPOIDetailPanel.Presentation, _ title: String, _ closes: Bool,
                                 actions: [KozmosPOIAction] = [.favourite, .bookmark, .navigate]) -> AnyView {
        card(KozmosPOIDetailPanel(
            poi: KozmosPOIPresentation(id: "a", name: title, floorLabel: "Level 1", actions: actions),
            actionLabels: [.navigate: "Go", .favourite: "Favourite", .bookmark: "Bookmark"], onAction: { _, _ in },
            onClose: closes ? {} : nil, presentation: presentation, content: { main() }))
    }

    @MainActor static var parts: [Part] {
        [
            Part(name: "place", outlined: true) { place(.inline, $0, $1) },
            Part(name: "place, panel", outlined: true) { place(.panel, $0, $1) },
            Part(name: "setup", outlined: true) { title, _ in
                card(KozmosRouteSetupPanel(ready: true, title: title, presentation: .standalone, onContinue: {}, onClose: {}) {
                    KozmosText("From the main entrance", style: .subheadline)
                })
            },
            Part(name: "wayfinding") { title, closes in
                card(KozmosWayfindingCard(title: title, onClose: closes ? {} : nil) { main("Start") })
            },
            Part(name: "saved place", contentsAt: 16 + 48 + 16, foot: false) { title, closes in
                card(KozmosSaveLocationCard(title: title, description: "Level 2, Row C", isSaved: true,
                                            onSaveToggle: {}, onRouteToLocation: {}, onEditNote: closes ? {} : nil))
            },
            Part(name: "summary", outlined: true) { title, closes in
                card(KozmosRouteSummary(destination: title, locationText: "Terminal 2, Level 1", durationText: "6 min",
                                        onEndRoute: closes ? {} : nil, progress: { EmptyView() }, actions: { KozmosButton("Next") {} }))
            },
            Part(name: "dialog") { title, closes in
                AnyView(KozmosDialog(isPresented: .constant(true), title: title, description: "Its places and routes go with it.",
                                     primaryActionTitle: "Delete", showsCloseButton: closes, onPrimaryAction: {}))
            },
            Part(name: "dialog, title alone") { title, closes in
                AnyView(KozmosDialog(isPresented: .constant(true), title: title, primaryActionTitle: "Delete",
                                     showsCloseButton: closes, onPrimaryAction: {}))
            },
            Part(name: "drawer, top", curve: .bottomEnd, line: 0) { drawer(.top, .fixed, $0, $1) },
            Part(name: "drawer, bottom", line: 0) { drawer(.bottom, .fixed, $0, $1) },
            Part(name: "drawer, left", foot: false, line: 0) { drawer(.left, .fixed, $0, $1) },
            Part(name: "drawer, right", curve: .topStart, foot: false, line: 0) { drawer(.right, .fixed, $0, $1) },
            Part(name: "drawer, inline") { drawer(.right, .inline, $0, $1) },
            Part(name: "tour") { title, closes in
                card(KozmosTourStep(title: "Open a site", tourLabel: title, body: "Each site in this client is listed here.",
                                    onNext: {}, onClose: closes ? {} : nil).environment(\.kozmosTourMotion, false))
            },
            Part(name: "tour, title alone") { title, closes in
                card(KozmosTourStep(title: title, body: "Each site in this client is listed here.",
                                    onNext: {}, onClose: closes ? {} : nil).environment(\.kozmosTourMotion, false))
            },
        ]
    }

    // MARK: Reading

    struct Drawn {
        let pixels: RenderedPixels
        /// Inside the card's 1 edge, where its corner's gap is measured from.
        let inner: CGRect
        let rightToLeft: Bool

        /// A box as the reader meets it: from the card's inner start and top.
        func start(_ box: CGRect) -> CGFloat { rightToLeft ? inner.maxX - box.maxX : box.minX - inner.minX }
        func end(_ box: CGRect) -> CGFloat { rightToLeft ? box.minX - inner.minX : inner.maxX - box.maxX }

        /// The card's end corner, `width` by `height`.
        func corner(_ width: CGFloat, _ height: CGFloat) -> CGRect {
            CGRect(x: rightToLeft ? inner.minX : inner.maxX - width, y: inner.minY, width: width, height: height)
        }
    }

    /// The part on a red page, so the card's white is told from it. A scrim
    /// darkens the page, never the card.
    @MainActor static func draw(_ view: some View, rightToLeft: Bool = false, at textSize: DynamicTypeSize = .large,
                                scheme: ColorScheme = .light) async throws -> Drawn {
        let page = view.frame(width: window.width, height: window.height)
            .background(Color(.sRGB, red: 1, green: 0, blue: 0)).ignoresSafeArea()
            .environment(\.colorScheme, scheme).environment(\.layoutDirection, rightToLeft ? .rightToLeft : .leftToRight)
            .dynamicTypeSize(textSize)
        let pixels = try await RenderedPixels.render(page, size: window)
        let inner = try XCTUnwrap(pixels.boundingBox(in: CGRect(origin: .zero, size: window)) { r, g, b in r > 252 && g > 252 && b > 252 }, "no card")
        return Drawn(pixels: pixels, inner: inner, rightToLeft: rightToLeft)
    }

    /// The button in the card's corner, 44 round a bare cross, or its own box.
    static func button(_ drawn: Drawn) -> CGRect? {
        let region = drawn.corner(76, 90)
        let shapes = drawn.pixels.shapes(in: region, where: RenderedPixels.isInk)
            // The page past the card's own curve reaches the region's corner,
            // and words or a neighbour its far side.
            .filter { drawn.end($0) > 0.4 && $0.minY > drawn.inner.minY + 0.4 && $0.width > 5 && $0.height > 5
                && (drawn.rightToLeft ? $0.maxX < region.maxX - 0.4 : $0.minX > region.minX + 0.4) && $0.maxY < region.maxY - 0.4 }
        // The topmost one near the end is the button's: its edge, or its mark.
        guard let box = shapes.filter({ drawn.end($0) < 45 }).min(by: { $0.minY < $1.minY }) else { return nil }
        return box.height >= 40 ? box : CGRect(x: box.midX - 22, y: box.midY - 22, width: 44, height: 44)
    }

    /// How round a corner is, from how far in its curve is along the diagonal.
    static func radius(_ pixels: RenderedPixels, corner: CGPoint, dx: CGFloat, dy: CGFloat, until matches: (UInt8, UInt8, UInt8) -> Bool) -> CGFloat {
        var at: CGFloat = 0.17
        while at < 20 {
            let c = pixels.color(at: CGPoint(x: corner.x + dx * at, y: corner.y + dy * at))
            if matches(c.r, c.g, c.b) { break }
            at += 1 / 6
        }
        return at / (1 - 0.5.squareRoot())
    }

    /// The card's corner, its line counted.
    static func cardRadius(_ drawn: Drawn, _ curve: Curve, line: CGFloat) -> CGFloat {
        let inner = drawn.inner
        let end = curve != .topStart, right = end != drawn.rightToLeft, top = curve != .bottomEnd
        return radius(drawn.pixels, corner: CGPoint(x: right ? inner.maxX : inner.minX, y: top ? inner.minY : inner.maxY),
                      dx: right ? -1 : 1, dy: top ? 1 : -1) { r, g, b in r > 246 && g > 246 && b > 246 } + line
    }

    /// The middle of a text's first line, from the window's top.
    static func middle(_ text: DrawnText) -> CGFloat {
        let font = UIFont.systemFont(ofSize: text.size)
        return text.baselines[0] - (font.ascender + font.descender) / 2
    }

    @MainActor static func title(_ view: some View, _ words: String, at textSize: DynamicTypeSize = .large) throws -> DrawnText {
        let texts = DrawnTexts.read(view, width: window.width, height: window.height, at: textSize)
        return try XCTUnwrap(texts.first { $0.words.hasPrefix(String(words.prefix(6))) }, "no \(words) in \(texts)")
    }

    static func isMain(_ r: UInt8, _ g: UInt8, _ b: UInt8) -> Bool { RenderedPixels.isTheme(r, g, b) }

    // MARK: The rule

    /// The card's corner is 24, the button 8 from its top and 8 from its side,
    /// the title level with it, and the contents 16 in.
    @MainActor func testTheButtonFollowsTheCardsCorner() async throws {
        var wrong: [String] = []
        for part in Self.parts {
            for rightToLeft in [false, true] {
                let view = part.view(Self.short, true)
                let name = part.name + (rightToLeft ? ", right to left" : "")
                let drawn = try await Self.draw(view, rightToLeft: rightToLeft)
                guard let button = Self.button(drawn) else { wrong.append("\(name): no button in the corner"); continue }
                func expect(_ what: String, _ found: CGFloat, _ wanted: CGFloat, _ within: CGFloat = 0.7) {
                    if abs(found - wanted) > within { wrong.append(String(format: "%@: %@ %.1f, not %g", name, what, found, wanted)) }
                }
                let top = button.minY - drawn.inner.minY, side = drawn.end(button)
                let card = Self.cardRadius(drawn, part.curve, line: part.line)
                let title = try Self.title(view, Self.short)
                let level = Self.middle(title) - button.midY
                expect("the card's corner is", card, 24, 1.5)
                expect("over the button is", top, 8)
                expect("beside the button is", side, 8)
                expect("the title's middle, from the button's, is", level, 0, 1)
                if part.outlined {
                    let corner = CGPoint(x: rightToLeft ? button.minX : button.maxX, y: button.minY)
                    expect("the button's corner is", Self.radius(drawn.pixels, corner: corner, dx: rightToLeft ? 1 : -1, dy: 1, until: RenderedPixels.isInk), 16, 2)
                }
                if !rightToLeft { expect("the contents are in by", title.x - drawn.inner.minX, part.contentsAt) }
                var foot: CGFloat = .nan
                if let main = drawn.pixels.boundingBox(in: drawn.inner.insetBy(dx: 2, dy: 2).offsetBy(dx: 0, dy: 56), where: Self.isMain), part.foot {
                    foot = drawn.inner.maxY - main.maxY
                    expect("under the last button is", foot, 16)
                    expect("the main button ends", drawn.end(main), 16)
                }
                print(String(format: "corner | %@ | R %.1f | top %.1f side %.1f | level %.1f | x %.1f | foot %.1f | height %.1f", name, card, top, side,
                             level, title.x - drawn.inner.minX, foot, drawn.inner.height + 2))
            }
        }
        XCTAssertEqual(wrong, [])
    }

    /// Long words wrap 12 before the button, which stays whole in its corner.
    @MainActor func testALongTitleWrapsBeforeTheButton() async throws {
        var wrong: [String] = []
        for part in Self.parts {
            for rightToLeft in [false, true] {
                let view = part.view(Self.long, true), name = part.name + (rightToLeft ? ", right to left" : "")
                let drawn = try await Self.draw(view, rightToLeft: rightToLeft)
                guard let button = Self.button(drawn) else { wrong.append("\(name): no button in the corner"); continue }
                let title = try Self.title(view, Self.long)
                if title.baselines.count < 2 { wrong.append("\(name): the title does not wrap") }
                if abs(button.minY - drawn.inner.minY - 8) > 0.7 || abs(drawn.end(button) - 8) > 0.7 {
                    wrong.append(String(format: "%@: the button is %.1f and %.1f in", name, button.minY - drawn.inner.minY, drawn.end(button)))
                }
                if abs(Self.middle(title) - button.midY) > 1 { wrong.append(String(format: "%@: the first line is %.1f off the button", name, Self.middle(title) - button.midY)) }
                // The place's heart and bookmark stand before its close.
                if part.name.hasPrefix("place") { continue }
                let before = CGRect(x: rightToLeft ? button.maxX + 0.5 : button.minX - 11, y: button.minY, width: 10.5, height: 44)
                if let ink = drawn.pixels.boundingBox(in: before, where: RenderedPixels.isInk) { wrong.append("\(name): words in the 12 before the button, \(ink)") }
            }
        }
        XCTAssertEqual(wrong, [])
    }

    /// With no close a title starts where it does with one.
    @MainActor func testWithNoCloseTheTitleStartsInTheSamePlace() async throws {
        for part in Self.parts where part.name.hasPrefix("dialog") || part.name.hasPrefix("drawer") || part.name == "tour, title alone" {
            var middles: [CGFloat] = []
            for closes in [true, false] {
                let view = part.view(Self.short, closes)
                let inner = try await Self.draw(view).inner
                middles.append(Self.middle(try Self.title(view, Self.short)) - inner.minY)
            }
            XCTAssertEqual(middles[1], middles[0], accuracy: 0.5, part.name)
            XCTAssertEqual(middles[1], 30, accuracy: 1, part.name)
        }
    }

    /// The gaps hold at every text size but the accessibility ones, where a
    /// title's line is taller than the button and the button stays level with it.
    @MainActor func testTheGapsHoldAtLargerText() async throws {
        var wrong: [String] = []
        for textSize in [DynamicTypeSize.xSmall, .xxxLarge] {
            for part in Self.parts where !part.outlined {
                let drawn = try await Self.draw(part.view(Self.short, true), at: textSize)
                guard let button = Self.button(drawn) else { wrong.append("\(part.name), \(textSize): no button"); continue }
                let top = button.minY - drawn.inner.minY, side = drawn.end(button)
                if abs(top - 8) > 0.8 || abs(side - 8) > 0.8 { wrong.append(String(format: "%@, %@: %.1f and %.1f", part.name, "\(textSize)", top, side)) }
            }
        }
        XCTAssertEqual(wrong, [])
    }
}
#endif
