import SwiftUI

/// One drawing for card, itinerary, step and progress. Physical navigation never mirrors for RTL.
struct KozmosDirectionGlyph: View {
    let type: KozmosDirectionKind
    let size: CGFloat
    var body: some View {
        Group {
            switch type.mark {
            case .named(let name):
                KozmosPartMark(name, size: size)
            case .wayfinding(let kind):
                // Solid artwork, filled in the tint at any size.
                KozmosPointrGlyph.wayfinding(kind).map { $0.painted(size: size).frame(width: size, height: size) }
            }
        }
        .environment(\.layoutDirection, .leftToRight)
        .accessibilityHidden(true)
    }
}

/// A direction symbol beside its words (decision 315): 24, in the middle of a
/// box of 32, with nothing behind it. A route's estimate and a step of the
/// directions draw it.
enum KozmosDirectionBox {
    static var symbol: CGFloat { KozmosDimensions.primitivesLayoutSizing300 }
    static var side: CGFloat { KozmosDimensions.primitivesLayoutSizing400 }
    /// From the box to the words, and from a low card's line to the box: 12.
    static var gap: CGFloat { KozmosDimensions.primitivesLayoutSpacing150 }
}

extension View {
    /// The symbol in its box, in the theme's colour. A `KozmosIcon` by itself is
    /// drawn at 24 whatever size it was given; one with no colour of its own
    /// takes the theme's. Another view keeps its size, and so does an icon
    /// inside it, a badge's; one that fills its room fills the 24.
    func kozmosDirectionBox() -> some View {
        environment(\.kozmosIconHostSize, self is KozmosIcon ? KozmosDirectionBox.symbol : nil)
            .environment(\.kozmosIconHostInk, KozmosColors.primitivesColorsTheme600)
            .foregroundColor(KozmosColors.primitivesColorsTheme600)
            .frame(width: KozmosDirectionBox.symbol, height: KozmosDirectionBox.symbol)
            .frame(width: KozmosDirectionBox.side, height: KozmosDirectionBox.side)
            // The words beside it carry the meaning.
            .accessibilityHidden(true)
    }
}
