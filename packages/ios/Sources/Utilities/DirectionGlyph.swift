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
