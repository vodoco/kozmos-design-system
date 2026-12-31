#if os(iOS)
import SwiftUI
import UIKit
import XCTest

@testable import Kozmos

/// GAP-455: React's SplitButton `variant` and `size`.
final class KozmosSplitButtonVariantTests: XCTestCase {
    private func split(_ variant: KozmosButtonVariant = .default, _ size: KozmosButtonSize = .default) -> KozmosSplitButton {
        KozmosSplitButton(label: "Publish", mainAction: {}, menuItems: [("Save draft", {})], variant: variant, size: size)
    }
    @MainActor private func size(_ view: some View) -> CGSize {
        UIHostingController(rootView: view).sizeThatFits(in: CGSize(width: 390, height: 200))
    }
    @MainActor private func draw(_ view: some View, _ scheme: ColorScheme) async throws -> (RenderedPixels, CGSize) {
        let box = size(view)
        return (try await RenderedPixels.render(view.background(KozmosColors.primitivesColorsBackground0).environment(\.colorScheme, scheme), size: box), box)
    }

    /// Both halves take a Button's own colours for the variant, and the line
    /// between them its words' at 32 %.
    @MainActor func testBothHalvesAreDrawnAsAButtonOfTheVariantIs() async throws {
        for scheme in [ColorScheme.light, .dark] {
            let page = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground0, in: scheme)
            for variant in [KozmosButtonVariant.default, .destructive, .secondary, .subtle, .outline, .ghost, .link] {
                for disabled in [false, true] {
                    let name = "\(variant) \(scheme), disabled \(disabled)", look = KozmosButtonLook(variant: variant)
                    let (drawn, box) = try await draw(split(variant).disabled(disabled), scheme)
                    let laid = try DrawnPixels.draw(Rectangle().fill(look.background(disabled: disabled)).frame(width: 4, height: 4)
                        .background(KozmosColors.primitivesColorsBackground0).environment(\.colorScheme, scheme)).pixel(at: CGPoint(x: 2, y: 2))
                    let ink = try DrawnPixels.resolved(look.foreground(disabled: disabled), in: scheme)
                    let line = box.width - 45 + 0.5
                    for (what, x) in [("the action", CGFloat(6)), ("the menu", box.width - 6)] {
                        let c = drawn.color(at: CGPoint(x: x, y: 22))
                        XCTAssertLessThanOrEqual(abs(Int(c.r) - Int(laid.r)) + abs(Int(c.g) - Int(laid.g)) + abs(Int(c.b) - Int(laid.b)), 6, "\(name): \(what) is \(c), not \(laid)")
                    }
                    let seam = drawn.color(at: CGPoint(x: line, y: 22))
                    for (got, from, to) in [(seam.r, laid.r, ink.r), (seam.g, laid.g, ink.g), (seam.b, laid.b, ink.b)] {
                        XCTAssertEqual(Double(got), Double(from) + 0.32 * (Double(to) - Double(from)), accuracy: 6, "\(name): the line is \(seam) on \(laid) in \(ink)")
                    }
                    let words = drawn.count(in: CGRect(x: 12, y: 10, width: line - 24, height: 24)) { r, g, b in
                        abs(Int(r) - Int(ink.r)) <= 4 && abs(Int(g) - Int(ink.g)) <= 4 && abs(Int(b) - Int(ink.b)) <= 4
                    }
                    XCTAssertGreaterThan(words, 40, "\(name): the words")
                    // One line round the pair, or none at all: an outline's own; and
                    // round a ghost and a link, which have no fill, a thin pale one
                    // (decision 327). A disabled ghost has the disabled fill.
                    let edge = try DrawnPixels.resolved(look.edge(disabled: disabled), in: scheme)
                    let pale = try DrawnPixels.resolved(KozmosColors.semanticsBorderSubtle, in: scheme)
                    let isPale = variant == .link || (variant == .ghost && !disabled)
                    let want = variant == .outline ? edge : isPale ? pale : laid
                    for (place, x, y) in [("over the action", line - 20, CGFloat(0.4)), ("under the action", line - 20, box.height - 0.4),
                                           ("over the menu", line + 22, 0.4), ("under the menu", line + 22, box.height - 0.4),
                                           ("the near end", 0.5, 22), ("the far end", box.width - 0.5, 22)] {
                        let c = drawn.color(at: CGPoint(x: x, y: y))
                        XCTAssertLessThanOrEqual(abs(Int(c.r) - Int(want.r)) + abs(Int(c.g) - Int(want.g)) + abs(Int(c.b) - Int(want.b)), 6, "\(name): the edge \(place) is \(c), not \(want)")
                    }
                    XCTAssertEqual(page.a, 255)
                }
            }
        }
    }

    /// A size is the room beside the words; every one is 44 tall, and its
    /// menu 44 wide.
    @MainActor func testASizeIsTheRoomBesideTheWords() async throws {
        let normal = size(split())
        for (one, beside) in [(KozmosButtonSize.sm, CGFloat(12)), (.default, 16), (.lg, 32), (.icon, 16)] {
            let box = size(split(.default, one))
            XCTAssertEqual(box.height, 44, "\(one)")
            XCTAssertEqual(box.width - normal.width, 2 * (beside - 16), accuracy: 0.5, "\(one)")
            try await inspectAccessibility(split(.outline, one)) { window in
                for button in accessibilityElements(window) where button.accessibilityTraits.contains(.button) {
                    XCTAssertGreaterThanOrEqual(button.accessibilityFrame.width, 43.5, "\(one): \(button.accessibilityLabel ?? "")")
                    XCTAssertGreaterThanOrEqual(button.accessibilityFrame.height, 43.5, "\(one): \(button.accessibilityLabel ?? "")")
                }
            }
        }
    }

    @MainActor func testWithNeitherItIsAsItWas() throws {
        let old = KozmosSplitButton(label: "Publish", mainAction: {}, menuItems: [("Save draft", {})])
        XCTAssertEqual(old.variant, .default)
        XCTAssertEqual(old.size, .default)
        XCTAssertEqual(KozmosSplitButton(label: "Publish", mainAction: {}, items: [.action("Save draft", action: {})]).variant, .default)
        XCTAssertEqual(KozmosSplitButton(label: "Publish", mainAction: {}) { Text("Save draft") }.size, .default)
    }
}
#endif
