import SwiftUI

/// How a map view sits in its page, as React's MapView `variant` (GAP-187).
public enum KozmosMapViewVariant: Equatable, Sendable, CaseIterable {
    /// A map in a page: rounded corners, a hairline edge, and at least 400
    /// tall. The default.
    case framed
    /// A map that fills its container edge to edge, as a full-screen shell
    /// draws one: no edge, no corners, and no 400 floor, so it is exactly as
    /// tall as its container lets it be.
    case fill
}

/// The map's frame: its fill, under the map a product draws in it.
///
/// `variant` is React's: `.framed`, the default, a map in a page, and
/// `.fill`, a map edge to edge in its container (GAP-187). Either way what
/// is drawn in it is clipped to it.
public struct KozmosMapView<Content: View>: View {
    let variant: KozmosMapViewVariant
    let mapLabel: String
    let content: () -> Content

    /// - Parameter mapLabel: The map's name, "Map" by default, as React's
    ///   `mapLabel` names its region (decision 271): the map and what is
    ///   drawn in it are one container of that name.
    public init(
        variant: KozmosMapViewVariant = .framed,
        mapLabel: String = "Map",
        @ViewBuilder content: @escaping () -> Content = { EmptyView() }
    ) {
        self.variant = variant
        self.mapLabel = mapLabel
        self.content = content
    }

    /// The corners' radius: the control radius framed, none filling.
    var cornerRadius: CGFloat {
        variant == .framed ? KozmosDimensions.semanticsRadiusControl : 0
    }

    /// The edge's colour: background 300, a hairline, framed; none filling.
    var edgeColor: Color { variant == .framed ? KozmosColors.primitivesColorsBackground300 : .clear }

    /// The least height: 400 framed, as React's `min-h-[400px]`; none filling.
    var minHeight: CGFloat? { variant == .framed ? 400 : nil }

    public var body: some View {
        ZStack {
            KozmosColors.primitivesColorsBackground200

            content()
        }
        .clipShape(RoundedRectangle(cornerRadius: cornerRadius))
        .overlay(
            RoundedRectangle(cornerRadius: cornerRadius)
                .strokeBorder(edgeColor, lineWidth: 1)
        )
        .frame(minHeight: minHeight)
        .kozmosNamedRegion(mapLabel)
    }
}

#Preview("Framed") {
    KozmosMapView()
        .padding()
}

#Preview("Fill") {
    KozmosMapView(variant: .fill)
        .ignoresSafeArea()
}
