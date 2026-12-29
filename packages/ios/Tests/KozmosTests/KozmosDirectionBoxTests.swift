import SwiftUI
import XCTest
@testable import Kozmos

/// A direction symbol has no circle behind it (decision 315): it is 24, in the
/// theme's colour, in the middle of a box of 32, in a route's estimate and in a
/// step of the directions. Read from what is drawn, inside the card's 1 line.
final class KozmosDirectionBoxTests: XCTestCase {
    private struct Case {
        let name: String
        /// From the card's line to the box, and the card's height with its line.
        let inset: CGFloat
        let height: CGFloat
        let view: AnyView
    }

    @MainActor private func cases<Icon: View>(_ icon: Icon) -> [Case] {
        [
            Case(name: "estimate", inset: 16, height: 82,
                 view: AnyView(KozmosRouteSummary(etaText: "4 min", distanceText: "280 m") { icon })),
            Case(name: "estimate with End", inset: 12, height: 66,
                 view: AnyView(KozmosRouteSummary(etaText: "4 min", distanceText: "280 m", onEndRoute: {}) { icon })),
        ]
    }

    @MainActor private var step: Case {
        Case(name: "step", inset: 12, height: 66,
             view: AnyView(KozmosDirectionStep(type: .straight, instruction: "Head north", distance: "100 m")))
    }

    /// Its words are one line: as tall as one with its distance, as the web's.
    @MainActor private var shortStep: Case {
        Case(name: "step of one line", inset: 12, height: 66,
             view: AnyView(KozmosDirectionStep(type: .straight, instruction: "Head north")))
    }

    /// `view` in a card as wide as a phone leaves it, alone on nothing.
    @MainActor private func draw(_ view: some View, _ scheme: ColorScheme, rightToLeft: Bool = false) throws -> DrawnPixels {
        try DrawnPixels.draw(view.frame(width: 370)
            .environment(\.layoutDirection, rightToLeft ? .rightToLeft : .leftToRight)
            .environment(\.colorScheme, scheme), scale: 2)
    }

    /// The symbol's own shape at 24, as the part should draw it.
    @MainActor private func artwork(_ name: String, _ scheme: ColorScheme) throws -> CGRect {
        let theme = try DrawnPixels.resolved(KozmosColors.primitivesColorsTheme600, in: scheme)
        let alone = try DrawnPixels.draw(KozmosIcon(name, size: .lg, color: .primary).environment(\.colorScheme, scheme), scale: 2)
        return try XCTUnwrap(alone.boundingBox(where: DrawnPixels.matches(theme, tolerance: 40)))
    }

    /// Where the circle of 40 was there is the card and nothing else, round the
    /// symbol. Its tint was the symbol's own colour at a tenth, so this
    /// compares with the card, not with a blend of the two.
    @MainActor func testNothingIsFilledBehindTheSymbol() throws {
        for scheme in [ColorScheme.light, .dark] {
            for one in cases(KozmosIcon("bus", size: .lg, color: .primary)) + [step] {
                let drawn = try draw(one.view, scheme)
                let ground = DrawnPixels.matches(drawn.pixel(at: CGPoint(x: 185, y: 4)), tolerance: 2)
                let middle = CGPoint(x: 1 + one.inset + 16, y: drawn.size.height / 2)
                for step in 0..<16 {
                    let angle = Double(step) * .pi / 8
                    // Outside the symbol's 24 and inside the circle's 40.
                    for reach in [17.5, 19.0] {
                        let at = CGPoint(x: middle.x + reach * cos(angle), y: middle.y + reach * sin(angle))
                        let p = drawn.pixel(at: at)
                        XCTAssertTrue(ground(p.r, p.g, p.b, p.a), "\(p) at \(at) is not the card, \(one.name), \(scheme)")
                    }
                }
            }
        }
    }

    @MainActor func testTheSymbolIs24InTheMiddleOf32() throws {
        for scheme in [ColorScheme.light, .dark] {
            let theme = try DrawnPixels.resolved(KozmosColors.primitivesColorsTheme600, in: scheme)
            // An icon the app sized for the old circle, in no colour of its own.
            for (icon, one) in cases(KozmosIcon("bus")).map({ ("bus", $0) }) + [("arrow-up", step), ("arrow-up", shortStep)] {
                for rightToLeft in [false, true] {
                    let what = "\(one.name), \(scheme)\(rightToLeft ? ", right to left" : "")"
                    let drawn = try draw(one.view, scheme, rightToLeft: rightToLeft)
                    let card = CGRect(x: 0, y: 0, width: 370, height: drawn.size.height)
                    // The box, by its inset, in the middle of the card's height.
                    let start = 1 + one.inset
                    let box = CGRect(x: rightToLeft ? 370 - start - 32 : start, y: card.midY - 16, width: 32, height: 32)
                    let around = box.insetBy(dx: -4, dy: -4)
                    let symbol = try XCTUnwrap(drawn.boundingBox(in: around, where: DrawnPixels.matches(theme, tolerance: 40)),
                                               "no symbol in the theme's colour, \(what)")
                    let expected = try artwork(icon, scheme)
                    XCTAssertEqual(symbol.width, expected.width, accuracy: 0.75, "the symbol is not 24, \(what)")
                    XCTAssertEqual(symbol.height, expected.height, accuracy: 0.75, "the symbol is not 24, \(what)")
                    XCTAssertEqual(symbol.minX - box.minX, 4 + expected.minX, accuracy: 0.75, "across its box, \(what)")
                    XCTAssertEqual(symbol.minY - box.minY, 4 + expected.minY, accuracy: 0.75, "down its box, \(what)")
                }
            }
        }
    }

    /// The words start 12 after the box, and the card's height is its words'
    /// and its padding's.
    @MainActor func testTheWordsStart12AfterTheBoxAndTheHeightsHold() throws {
        for one in cases(KozmosIcon("bus", size: .lg)) + [step, shortStep] {
            let drawn = try draw(one.view, .light)
            XCTAssertEqual(drawn.size.height, one.height, accuracy: 1, one.name)
            let from = 1 + one.inset + 32
            let words = try XCTUnwrap(drawn.boundingBox(
                in: CGRect(x: from, y: 6, width: 100, height: drawn.size.height - 12)) { r, g, b, a in a > 200 && r < 90 && g < 90 && b < 90 }, one.name)
            XCTAssertEqual(words.minX - from, 12, accuracy: 1.75, "the words after the box, \(one.name)")
        }
    }

    /// An app's own view keeps its size in the middle of the box; one that
    /// fills what it is given fills the symbol's 24.
    @MainActor func testAnAppsOwnViewIsDrawnAtItsSizeAndAFillingOneAt24() throws {
        func magenta(_ r: UInt8, _ g: UInt8, _ b: UInt8, _ a: UInt8) -> Bool { a > 200 && r > 200 && g < 60 && b > 200 }
        let colour = Color(red: 1, green: 0, blue: 1)
        for (name, icon, side) in [("filling", AnyView(colour), CGFloat(24)), ("18 of its own", AnyView(colour.frame(width: 18, height: 18)), 18)] {
            for one in cases(icon) {
                let drawn = try draw(one.view, .light)
                let box = try XCTUnwrap(drawn.boundingBox(where: magenta), one.name)
                XCTAssertEqual(box.width, side, accuracy: 0.5, "\(name), \(one.name)")
                XCTAssertEqual(box.height, side, accuracy: 0.5, "\(name), \(one.name)")
                XCTAssertEqual(box.midX, 1 + one.inset + 16, accuracy: 0.5, "\(name), \(one.name)")
                XCTAssertEqual(box.midY, drawn.size.height / 2, accuracy: 0.5, "\(name), \(one.name)")
            }
        }
    }

    /// An icon inside an app's own view is part of that view: a badge's 16 is
    /// 16 there, as it is anywhere else. Only an icon passed by itself is sized.
    @MainActor func testAnIconInsideAnAppsOwnViewKeepsItsSize() throws {
        let small = KozmosIcon("bus", size: .sm, color: .destructive)
        let ink = try DrawnPixels.resolved(KozmosIconColor.destructive.swiftUIColor, in: .light)
        let red = DrawnPixels.matches(ink, tolerance: 40)
        let alone = try DrawnPixels.draw(small.environment(\.colorScheme, .light), scale: 2)
        let expected = try XCTUnwrap(alone.boundingBox(where: red))
        let badges: [(String, [Case])] = [
            ("in a stack", cases(ZStack { Circle().stroke(Color.gray); small }.frame(width: 24, height: 24))),
            ("with a ground of its own", cases(small.padding(4).background(Color.gray.opacity(0.2)))),
        ]
        for (name, estimates) in badges {
            for one in estimates {
                let drawn = try draw(one.view, .light)
                let symbol = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 0, y: 0, width: 60, height: drawn.size.height), where: red), one.name)
                XCTAssertEqual(symbol.width, expected.width, accuracy: 0.75, "\(name), \(one.name)")
                XCTAssertEqual(symbol.height, expected.height, accuracy: 0.75, "\(name), \(one.name)")
            }
        }
    }
}
