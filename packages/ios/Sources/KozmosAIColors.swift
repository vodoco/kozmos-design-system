import SwiftUI
#if canImport(UIKit)
import UIKit
#elseif canImport(AppKit)
import AppKit
#endif

/// The assistant's colours, in one place: AISearchButton's ring, and the edge
/// and the icon of an `.ai` button (GAP-532), draw from it.
enum KozmosAIColors {
    /// The six, from the system's own data colours and its success green, each
    /// with how much of it is drawn on a mark. The rest is ink: on white the
    /// yellow, the green and the teal are too pale for one. So mixed, every
    /// colour along a mark reads 3 to 1 or more on the page, the muted and
    /// hover fills and theme 0, in light and dark.
    private static let six: [(color: Color, share: Double)] = [
        (KozmosColors.semanticsDataRed, 1),
        (KozmosColors.semanticsDataYellow, 0.85),
        (KozmosColors.primitivesColorsEmotionalSuccess500, 0.7),
        (KozmosColors.semanticsDataTeal, 0.95),
        (KozmosColors.semanticsDataBlue, 1),
        (KozmosColors.semanticsDataPurple, 1),
    ]

    /// Pure, and back to the first: what goes round a button.
    static let round: [Color] = six.map(\.color) + [six[0].color]
    /// As a mark takes them.
    static let onMark: [Color] = six.map { mixed($0.color, share: $0.share) }
    /// As words take them, more ink in the pale ones than a mark needs: every
    /// colour a word is drawn in reads 4.6 to 1 or more on a bubble, in light
    /// and dark. The web's `kozmos-ai-activity` mixes the same.
    static let onWords: [Color] = zip(six, [1, 0.8, 0.64, 0.87, 1, 1]).map { mixed($0.color, share: $1) }

    /// How wide the edge is, inside the button's own.
    static let edgeWidth: CGFloat = 2
    /// How far in from two of its corners an icon's colours start and end, of
    /// its side: few icons draw nearer.
    private static let inset: CGFloat = 0.125

    /// The colours round a middle, clockwise from its right. Draw it in a
    /// left-to-right environment, or it turns round with the language.
    static let ring = AngularGradient(colors: round, center: .center)

    /// The colours across an icon, from its bottom left to its top right, the
    /// way a sparkle leans, whichever way the language runs: SwiftUI turns no
    /// gradient of these round.
    static let mark = LinearGradient(colors: onMark, startPoint: UnitPoint(x: inset, y: 1 - inset), endPoint: UnitPoint(x: 1 - inset, y: inset))

    /// `share` of a colour and the rest ink, mixed as the web's `color-mix(in
    /// srgb)` mixes them, in the light and in the dark.
    private static func mixed(_ color: Color, share: Double) -> Color {
        func mix(_ one: [CGFloat], _ ink: [CGFloat]) -> [CGFloat] { zip(one, ink).map { $0 * CGFloat(share) + $1 * CGFloat(1 - share) } }
        #if canImport(UIKit)
        let one = UIColor(color), ink = UIColor(KozmosInk.default)
        func parts(_ color: UIColor, _ traits: UITraitCollection) -> [CGFloat] {
            var red: CGFloat = 0, green: CGFloat = 0, blue: CGFloat = 0, alpha: CGFloat = 0
            color.resolvedColor(with: traits).getRed(&red, green: &green, blue: &blue, alpha: &alpha)
            return [red, green, blue]
        }
        return Color(UIColor { traits in
            let mixed = mix(parts(one, traits), parts(ink, traits))
            return UIColor(red: mixed[0], green: mixed[1], blue: mixed[2], alpha: 1)
        })
        #elseif canImport(AppKit)
        let one = NSColor(color), ink = NSColor(KozmosInk.default)
        return Color(NSColor(name: nil, dynamicProvider: { appearance in
            var mixed: [CGFloat] = [0, 0, 0]
            appearance.performAsCurrentDrawingAppearance {
                let parts = [one, ink].map { color -> [CGFloat] in
                    let color = color.usingColorSpace(.sRGB) ?? .black
                    return [color.redComponent, color.greenComponent, color.blueComponent]
                }
                mixed = mix(parts[0], parts[1])
            }
            return NSColor(srgbRed: mixed[0], green: mixed[1], blue: mixed[2], alpha: 1)
        }))
        #else
        return color
        #endif
    }
}

/// The assistant's edge: its colours round a shape, 2 wide and inside it, and
/// still. It takes no room and no press.
struct KozmosAIEdge<S: InsettableShape>: View {
    let shape: S

    var body: some View {
        shape
            .strokeBorder(KozmosAIColors.ring, lineWidth: KozmosAIColors.edgeWidth)
            .environment(\.layoutDirection, .leftToRight)
            .allowsHitTesting(false)
            .accessibilityHidden(true)
    }
}

private struct KozmosIconTakesAIColorsKey: EnvironmentKey {
    static let defaultValue = false
}

extension EnvironmentValues {
    /// Whether a `KozmosIcon` of no colour of its own takes the assistant's,
    /// inside a part that wears them.
    var kozmosIconTakesAIColors: Bool {
        get { self[KozmosIconTakesAIColorsKey.self] }
        set { self[KozmosIconTakesAIColorsKey.self] = newValue }
    }
}

/// Draws the icon inside in the assistant's colours: whatever takes the
/// foreground style, a Kozmos icon, an SF Symbol, a template image or an app's
/// own shape. An image with colours of its own keeps them. With an `ink` in
/// their place, a disabled part's grey, it is drawn in that.
struct KozmosAIMark: ViewModifier {
    var ink: Color?

    func body(content: Content) -> some View {
        content
            .foregroundStyle(ink.map { AnyShapeStyle($0) } ?? AnyShapeStyle(KozmosAIColors.mark))
            .environment(\.kozmosIconTakesAIColors, ink == nil)
    }
}
