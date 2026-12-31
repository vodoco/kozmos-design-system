import SwiftUI
import XCTest

@testable import Kozmos

/// GAP-430: React's IconButton `emotion`, Button's own rule (decision 61).
final class KozmosIconButtonEmotionTests: XCTestCase {
    private func variants() -> [(KozmosIconButtonVariant, KozmosButtonVariant)] {
        [(.default, .default), (.destructive, .destructive), (.secondary, .secondary), (.outline, .outline), (.ghost, .ghost), (.link, .link)]
    }

    /// An icon button is drawn in what a Button of its variant and emotion
    /// is: a filled one's fill, and an outline's, a ghost's and a link's words.
    @MainActor func testItIsDrawnAsAButtonOfItsEmotionIs() throws {
        for scheme in [ColorScheme.light, .dark] {
            for (variant, button) in variants() {
                for emotion in [KozmosButtonEmotion.themed, .neutral, .success, .danger, .informative, .alert] {
                    let name = "\(variant) \(emotion) \(scheme)", look = KozmosButtonLook(variant: button, emotion: emotion)
                    let drawn = try DrawnPixels.draw(KozmosIconButton(iconName: "plus", variant: variant, emotion: emotion) {}
                        .background(KozmosColors.primitivesColorsBackground0).environment(\.colorScheme, scheme))
                    func at(_ x: CGFloat, _ y: CGFloat, is colour: Color, _ what: String, _ tolerance: Int = 2) throws {
                        let want = try DrawnPixels.resolved(colour, in: scheme), pixel = drawn.pixel(at: CGPoint(x: x, y: y))
                        XCTAssertTrue(DrawnPixels.matches(want, tolerance: tolerance)(pixel.r, pixel.g, pixel.b, pixel.a), "\(name): \(what) is \(pixel), not \(want)")
                    }
                    let filled = look.fillEmotion != nil
                    try at(10, 22, is: filled ? look.background(disabled: false) : KozmosColors.primitivesColorsBackground0, "the fill")
                    // The plus's bar, 16 in the middle of the 44.
                    try at(18, 22, is: look.foreground(disabled: false), "the plus", 12)
                    if variant == .outline { try at(22, 0.25, is: look.edge(disabled: false), "the edge") }
                }
            }
        }
    }

    @MainActor func testGlassTakesNoneAndNoneIsAsItWas() throws {
        func draw(_ variant: KozmosIconButtonVariant, _ emotion: KozmosButtonEmotion?) throws -> DrawnPixels {
            try DrawnPixels.draw(KozmosIconButton(iconName: "plus", variant: variant, emotion: emotion) {}.environment(\.colorScheme, .light))
        }
        XCTAssertLessThanOrEqual(try XCTUnwrap(draw(.glass, .danger).largestDifference(from: draw(.glass, nil))), 2)
        for (variant, own) in [(KozmosIconButtonVariant.default, KozmosButtonEmotion.themed), (.destructive, .danger), (.secondary, .neutral), (.outline, .themed), (.ghost, .themed)] {
            let old = try DrawnPixels.draw(KozmosIconButton(iconName: "plus", variant: variant) {}.environment(\.colorScheme, .light))
            XCTAssertLessThanOrEqual(try XCTUnwrap(draw(variant, own).largestDifference(from: old)), 2, "\(variant) is \(own) unless it is told")
        }
    }
}
