import SwiftUI
import XCTest
@testable import Kozmos

/// FeedbackCard's two headings, the question and the thanks, are
/// foreground/0, as React's `text-foreground` and Figma's are. SwiftUI drew
/// both in foreground/100 until 13 Dec 2026.
///
/// Each heading is found by its absence: the view drawn again with its words
/// as spaces, which lay out as they do and draw nothing, so the pixels that
/// differ are its glyphs. A glyph's core is the words' own colour, so a
/// heading in foreground/0 draws pixels of it, where one in foreground/100
/// (#17191C in light, #E8E6E3 in dark) draws none.
final class KozmosFeedbackHeadingTests: XCTestCase {
    /// The pixels `words` draws in `view`, each as drawn.
    @MainActor private func glyphs<V: View>(
        _ scheme: ColorScheme, _ words: String, _ view: (String) -> V
    ) throws -> [(r: UInt8, g: UInt8, b: UInt8, a: UInt8)] {
        let page = KozmosColors.primitivesColorsBackground0
        let drawn = try DrawnPixels.draw(
            view(words).frame(width: 340).background(page).environment(\.colorScheme, scheme))
        let blank = try DrawnPixels.draw(
            view(String(repeating: " ", count: words.count)).frame(width: 340).background(page)
                .environment(\.colorScheme, scheme))
        XCTAssertEqual(drawn.size, blank.size, "the words as spaces lay out as the words do")
        var found: [(r: UInt8, g: UInt8, b: UInt8, a: UInt8)] = []
        for y in 0..<drawn.height {
            for x in 0..<drawn.width {
                let at = CGPoint(x: (CGFloat(x) + 0.5) / drawn.scale, y: (CGFloat(y) + 0.5) / drawn.scale)
                let pixel = drawn.pixel(at: at)
                if pixel != blank.pixel(at: at) { found.append(pixel) }
            }
        }
        return found
    }

    /// A question of two lines has both in the card's middle, as the web's
    /// and as the words under it. The short one stood at the long one's start.
    @MainActor func testAQuestionOfTwoLinesIsInTheMiddle() throws {
        let drawn = try DrawnPixels.draw(KozmosFeedbackCard(title: "How was your journey?\nOK").frame(width: 340)
            .background(KozmosColors.primitivesColorsBackground0).environment(\.colorScheme, .light))
        let ink = DrawnPixels.matches(try DrawnPixels.resolved(KozmosColors.primitivesColorsForeground0, in: .light), tolerance: 60)
        // The card's 25, then lines of 28.
        for (line, y) in [("the first", CGFloat(25)), ("the second", 53)] {
            let words = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 30, y: y + 2, width: 280, height: 24), where: ink), "\(line) line is not drawn")
            XCTAssertEqual(words.midX, 170, accuracy: 1.5, "\(line) line")
        }
    }

    @MainActor func testTheQuestionAndTheThanksAreForegroundZero() throws {
        var wrong: [String] = []
        for scheme in [ColorScheme.light, .dark] {
            let foreground = try DrawnPixels.resolved(KozmosColors.primitivesColorsForeground0, in: scheme)
            let headings: [(String, [(r: UInt8, g: UInt8, b: UInt8, a: UInt8)])] = [
                ("the question", try glyphs(scheme, "Rate your experience") { KozmosFeedbackCard(title: $0) }),
                ("the thanks", try glyphs(scheme, "Thank you for the feedback!") { KozmosFeedbackThanks(message: $0) }),
            ]
            for (name, pixels) in headings {
                let core = pixels.filter { DrawnPixels.matches(foreground, tolerance: 2)($0.r, $0.g, $0.b, $0.a) }.count
                if pixels.count < 200 { wrong.append("\(scheme) \(name): \(pixels.count) pixels drawn, too few to be its words") }
                if core < 20 { wrong.append("\(scheme) \(name): \(core) of its \(pixels.count) pixels are foreground/0") }
            }
        }
        XCTAssertEqual(wrong, [], "a FeedbackCard heading that is not React's foreground/0")
    }
}
