#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// React's Heading takes Text's `color`: default, muted, primary, destructive
/// and white. SwiftUI's KozmosHeading drew foreground/100 alone (decision 269,
/// the owner's ruling of 20 Dec 2026; GAP-428). It takes a `tone`, mapped as
/// KozmosText's is: `.muted` is muted, `.brand` primary (theme 600),
/// `.danger` destructive (the danger text role) and `.onEmphasis` white.
///
/// Each tone is KozmosText's colour for it, React's colour for muted,
/// primary, destructive and white; `.default` is foreground/100, where
/// React's default Text is foreground/0 (GAP-520, older than this ruling).
///
/// Each heading is drawn over a mid grey that none of the five is, and found
/// by its absence: drawn again with its words as spaces, so the pixels that
/// differ are its glyphs. Their core, the pixel furthest in luminance from
/// the grey, is the words' colour, and it must be nearer its own tone's
/// swatch than any other tone's, light and dark.
final class KozmosHeadingToneTests: XCTestCase {
    private let size = CGSize(width: 320, height: 80)
    private let words = "Level 2"
    private typealias RGB = (r: UInt8, g: UInt8, b: UInt8)
    private let tones: [KozmosTextTone] = [.default, .muted, .brand, .danger, .onEmphasis]

    private func scene(_ tone: KozmosTextTone, _ scheme: ColorScheme, blank: Bool = false) -> some View {
        ZStack {
            Color(red: 0.5, green: 0.5, blue: 0.5)
            KozmosHeading(blank ? String(repeating: " ", count: words.count) : words, level: .h2, tone: tone)
        }
        .frame(width: size.width, height: size.height)
        .environment(\.colorScheme, scheme)
    }

    private static func luminance(_ c: RGB) -> Double {
        0.2126 * Double(c.r) + 0.7152 * Double(c.g) + 0.0722 * Double(c.b)
    }

    private static func distance(_ a: RGB, _ b: RGB) -> Int {
        abs(Int(a.r) - Int(b.r)) + abs(Int(a.g) - Int(b.g)) + abs(Int(a.b) - Int(b.b))
    }

    /// The colour a heading in `tone` is drawn in, at its glyphs' core.
    @MainActor private func core(_ tone: KozmosTextTone, _ scheme: ColorScheme) async throws -> RGB? {
        let drawn = try await RenderedPixels.render(scene(tone, scheme), size: size)
        let blanked = try await RenderedPixels.render(scene(tone, scheme, blank: true), size: size)
        var best: (RGB, Double)?
        for py in 0..<drawn.height {
            for px in 0..<drawn.width {
                let point = CGPoint(x: (CGFloat(px) + 0.5) / drawn.scale, y: (CGFloat(py) + 0.5) / drawn.scale)
                let (a, b) = (drawn.color(at: point), blanked.color(at: point))
                guard Self.distance(a, b) > 24 else { continue }
                let away = abs(Self.luminance(a) - Self.luminance(b))
                if best == nil || away > best!.1 { best = (a, away) }
            }
        }
        return best?.0
    }

    @MainActor func testEachToneIsKozmosTextsColourInBothAppearances() async throws {
        var wrong: [String] = []
        for scheme in [ColorScheme.light, .dark] {
            let centre = CGPoint(x: size.width / 2, y: size.height / 2)
            var swatches: [KozmosTextTone: RGB] = [:]
            for tone in tones {
                // A solid page: muted is foreground/400 there (decision 48).
                swatches[tone] = try await RenderedPixels.render(
                    tone.color.environment(\.colorScheme, scheme), size: size).color(at: centre)
            }
            for tone in tones {
                guard let drawn = try await core(tone, scheme) else {
                    wrong.append("\(tone), \(scheme): the heading drew nothing")
                    continue
                }
                let nearest = tones.min { Self.distance(drawn, swatches[$0]!) < Self.distance(drawn, swatches[$1]!) }!
                if nearest != tone {
                    wrong.append("\(tone), \(scheme): drew (\(drawn.r), \(drawn.g), \(drawn.b)), nearest \(nearest)'s swatch")
                }
            }
        }
        XCTAssertTrue(wrong.isEmpty, wrong.joined(separator: "; "))
    }
}
#endif
