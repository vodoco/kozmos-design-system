#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// Decision 48 for a product's own words (GAP-203): a `KozmosText` with the
/// muted tone reads the surface it sits on, as the parts' muted lines do
/// through `kozmosMutedText()`. On a glass `KozmosSurface` it draws the
/// foreground colour, so it reads at 4.5:1 over any map; on a solid one,
/// foreground/400. React's `Text color="muted"` does the same since #416
/// (`.kozmos-text-muted` reads `--kozmos-surface-muted-foreground`).
///
/// The surface sits over the glass stories' two saturated rooms, the theme's
/// blue and the warning amber. The text is found by its absence: the surface
/// drawn again with the text as spaces, which lay out as it does and draw
/// nothing, so the pixels that differ are its glyphs. The text's colour is
/// their core, the pixel furthest in luminance from what lies behind it, and
/// it is held to whichever of the two swatches, the default ink
/// (foreground/0, decision 284) and foreground/400, it is nearer. Hosted, so the glass's material is drawn as
/// on a device.
final class KozmosTextMutedOnGlassTests: XCTestCase {
    private let size = CGSize(width: 390, height: 200)
    private let words = "Updated 4 min ago · Level 2"

    private typealias RGB = (r: UInt8, g: UInt8, b: UInt8)

    /// Where in the surface the words being read are drawn. With a card in
    /// the surface, the card holds one line and the glass another, and only
    /// the line being read is blanked.
    private enum Spot { case onSurface, inCard, besideCard, inCardOnGuidance }

    /// A muted `KozmosText` at `spot` on a surface of `style`, over the two rooms.
    private func scene(
        _ style: KozmosSurfaceStyle, _ scheme: ColorScheme, _ spot: Spot = .onSurface, blank: Bool = false
    ) -> some View {
        let read = KozmosText(blank ? String(repeating: " ", count: words.count) : words, tone: .muted)
        let other = KozmosText(words, tone: .muted)
        // As wide as the surface, so a card doesn't hug the words: spaces are
        // narrower than letters, and its edges would be read as the text.
        let filled = { (line: KozmosText) in
            line.padding(8).frame(maxWidth: .infinity, alignment: .leading)
        }
        return ZStack(alignment: .top) {
            HStack(spacing: 0) {
                KozmosColors.primitivesColorsTheme600
                KozmosColors.primitivesColorsEmotionalAlert800
            }
            Group {
                switch spot {
                case .onSurface:
                    read
                case .inCard:
                    VStack(alignment: .leading, spacing: 8) {
                        other
                        KozmosCard { filled(read) }
                    }
                case .besideCard:
                    VStack(alignment: .leading, spacing: 8) {
                        read
                        KozmosCard { filled(other) }
                    }
                case .inCardOnGuidance:
                    // A themed manoeuvre card's itinerary is a public slot,
                    // and the guidance's foreground reaches what it holds.
                    KozmosCard { filled(read) }
                        .environment(\.kozmosGuidanceForeground, .white)
                }
            }
            .padding(16)
            .frame(maxWidth: .infinity, alignment: .leading)
            .kozmosSurface(RoundedRectangle(cornerRadius: 20, style: .continuous), style: style)
            .padding(16)
        }
        .frame(width: size.width, height: size.height)
        .environment(\.layoutDirection, .leftToRight)
        .environment(\.colorScheme, scheme)
    }

    @MainActor private func render<V: View>(_ view: V, _ name: String) async throws -> RenderedPixels {
        let pixels = try await RenderedPixels.render(view, size: size)
        let attachment = XCTAttachment(image: pixels.image)
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
        return pixels
    }

    private static func luminance(_ c: RGB) -> Double {
        func channel(_ v: UInt8) -> Double {
            let c = Double(v) / 255
            return c <= 0.04045 ? c / 12.92 : pow((c + 0.055) / 1.055, 2.4)
        }
        return 0.2126 * channel(c.r) + 0.7152 * channel(c.g) + 0.0722 * channel(c.b)
    }

    private static func contrast(_ a: RGB, _ b: RGB) -> Double {
        let (la, lb) = (luminance(a), luminance(b))
        return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)
    }

    private static func distance(_ a: RGB, _ b: RGB) -> Int {
        abs(Int(a.r) - Int(b.r)) + abs(Int(a.g) - Int(b.g)) + abs(Int(a.b) - Int(b.b))
    }

    private func describe(_ c: RGB) -> String { "(\(c.r), \(c.g), \(c.b))" }

    /// The text's core colour, what lies behind its least contrasting pixel,
    /// their ratio and how many pixels differ; nil if nothing does.
    private func glyphs(_ drawn: RenderedPixels, _ blanked: RenderedPixels) -> (core: RGB, behind: RGB, ratio: Double, pixels: Int)? {
        var found: [(RGB, RGB)] = []
        for py in 0..<drawn.height {
            for px in 0..<drawn.width {
                let point = CGPoint(x: (CGFloat(px) + 0.5) / drawn.scale, y: (CGFloat(py) + 0.5) / drawn.scale)
                let (a, b) = (drawn.color(at: point), blanked.color(at: point))
                if max(abs(Int(a.r) - Int(b.r)), abs(Int(a.g) - Int(b.g)), abs(Int(a.b) - Int(b.b))) > 24 {
                    found.append((a, b))
                }
            }
        }
        guard let core = found.max(by: {
            abs(Self.luminance($0.0) - Self.luminance($0.1)) < abs(Self.luminance($1.0) - Self.luminance($1.1))
        }) else { return nil }
        let worst = found.min(by: { Self.contrast(core.0, $0.1) < Self.contrast(core.0, $1.1) })!
        return (core.0, worst.1, Self.contrast(core.0, worst.1), found.count)
    }

    /// Reads the muted text at `spot` on `style` in both appearances: the
    /// colour it drew, and which swatch it is nearer. On glass it is the
    /// foreground colour, unless a solid card lies between them.
    @MainActor private func reads(_ style: KozmosSurfaceStyle, _ spot: Spot = .onSurface) async throws -> [String] {
        var wrong: [String] = []
        for scheme in [ColorScheme.light, .dark] {
            let centre = CGPoint(x: size.width / 2, y: size.height / 2)
            let ink = try await render(
                KozmosInk.default.environment(\.colorScheme, scheme),
                "gap-203-ink-swatch-\(scheme)").color(at: centre)
            let muted = try await render(
                KozmosColors.primitivesColorsForeground400.environment(\.colorScheme, scheme),
                "gap-203-muted-swatch-\(scheme)").color(at: centre)
            let name = "gap-203-muted-text-\(style)-\(spot)-\(scheme)"
            let drawn = try await render(scene(style, scheme, spot), name)
            let blanked = try await render(scene(style, scheme, spot, blank: true), "\(name)-blank")
            guard let read = glyphs(drawn, blanked) else {
                wrong.append("\(style), \(spot), \(scheme): the text drew nothing")
                continue
            }
            let (toInk, toMuted) = (Self.distance(read.core, ink), Self.distance(read.core, muted))
            print("GAP-203 iOS, muted KozmosText on \(style), \(spot), \(scheme): \(describe(read.core)), \(read.pixels) pixels, \(String(format: "%.2f", read.ratio)):1 over \(describe(read.behind)); foreground/100 \(describe(ink)) is \(toInk) away, foreground/400 \(describe(muted)) \(toMuted)")
            if style == .glass && spot != .inCard && spot != .inCardOnGuidance {
                if toInk >= toMuted {
                    wrong.append("glass, \(spot), \(scheme): drew \(describe(read.core)), nearer foreground/400 \(describe(muted)) than the default ink \(describe(ink))")
                }
                if read.ratio < 4.5 {
                    wrong.append("glass, \(spot), \(scheme): \(String(format: "%.2f", read.ratio)):1 over \(describe(read.behind)), under 4.5:1")
                }
            } else if toMuted >= toInk {
                wrong.append("\(style), \(spot), \(scheme): drew \(describe(read.core)), nearer the default ink \(describe(ink)) than foreground/400 \(describe(muted))")
            }
        }
        return wrong
    }

    /// On glass, muted text is the foreground colour, light and dark, and
    /// reads at 4.5:1 over either room.
    @MainActor func testOnGlassAMutedKozmosTextDrawsTheForegroundColour() async throws {
        let wrong = try await reads(.glass)
        XCTAssertTrue(wrong.isEmpty, wrong.joined(separator: "; "))
    }

    /// The guard: on a solid surface it keeps foreground/400, light and dark.
    @MainActor func testOnASolidSurfaceAMutedKozmosTextKeepsForeground400() async throws {
        let wrong = try await reads(.solid)
        XCTAssertTrue(wrong.isEmpty, wrong.joined(separator: "; "))
    }

    /// A `KozmosCard` is a solid surface of its own, wherever it sits, as
    /// React's `.kozmos-card` resets the glass's muted colour: on glass, the
    /// card's muted words keep foreground/400, as `KozmosCardDescription`
    /// beside them does, and the glass doesn't reach through it.
    @MainActor func testOnASolidCardOnGlassAMutedKozmosTextKeepsForeground400() async throws {
        let wrong = try await reads(.glass, .inCard)
        XCTAssertTrue(wrong.isEmpty, wrong.joined(separator: "; "))
    }

    /// The same goes for the guidance: a card in a themed manoeuvre card's
    /// itinerary is solid, so its muted words keep foreground/400 rather than
    /// the guidance's white, which on the card's own white can't be seen.
    @MainActor func testOnASolidCardInGuidanceAMutedKozmosTextKeepsForeground400() async throws {
        let wrong = try await reads(.solid, .inCardOnGuidance)
        XCTAssertTrue(wrong.isEmpty, wrong.joined(separator: "; "))
    }

    /// The positive control for the card: the same scene, glass and card, and
    /// the line beside the card is on glass, so it draws the foreground
    /// colour. Without this, the card's test would pass in a scene that was
    /// never glass, and a card that reset its parent would too.
    @MainActor func testBesideASolidCardOnGlassAMutedKozmosTextDrawsTheForegroundColour() async throws {
        let wrong = try await reads(.glass, .besideCard)
        XCTAssertTrue(wrong.isEmpty, wrong.joined(separator: "; "))
    }
}
#endif
