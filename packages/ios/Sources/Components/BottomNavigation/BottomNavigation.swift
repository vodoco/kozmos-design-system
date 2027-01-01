import SwiftUI

public struct KozmosBottomNavigation: View {
    @Binding var selection: Int
    let items: [(icon: String, title: String)]
    let onSelect: (Int) -> Void
    @Environment(\.kozmosAnalytics) private var trackEvent
    let inset: Bool

    /// - Parameter inset: 8 between the bar's top line and its tiles, so a
    ///   selected tile's fill clears the line (GAP-245), as React's `inset`.
    ///   Off by default: the tiles meet the line.
    public init(
        selection: Binding<Int>,
        items: [(icon: String, title: String)],
        inset: Bool = false,
        onSelect: @escaping (Int) -> Void = { _ in }
    ) {
        self._selection = selection
        self.items = items
        self.inset = inset
        self.onSelect = onSelect
    }

    public var body: some View {
        HStack(spacing: KozmosDimensions.primitivesLayoutSpacing50) {
            ForEach(items.indices, id: \.self) { index in
                KozmosBottomNavigationTile(
                    title: items[index].title,
                    icon: items[index].icon,
                    selected: selection == index,
                    action: {
                        trackEvent(KozmosAnalyticsEvent(eventName: "bottom_nav_item_clicked", component: "BottomNavigation", properties: ["label": items[index].title]))
                        selection = index
                        onSelect(index)
                    }
                )
                .accessibilityAddTraits(selection == index ? .isSelected : [])
            }
        }
        // As tall as the tallest, so every tile fills the bar.
        .fixedSize(horizontal: false, vertical: true)
        .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing100)
        .padding(.top, inset ? KozmosDimensions.primitivesLayoutSpacing100 : 0)
        .background(KozmosColors.primitivesColorsBackground0)
        .overlay(
            KozmosSeparator(),
            alignment: .top
        )
    }
}

/// The bar's own tile (decision 42). It was KozmosNavigationItem's compact
/// rail tile until the rail took the dashboard side menu's design; the bar
/// keeps a tile of its own: its share of the bar's width and 64 tall, an icon
/// of 20 over a caption2 label on 14pt lines, a selected one on the muted fill.
private struct KozmosBottomNavigationTile: View {
    let title: String
    let icon: String
    let selected: Bool
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            VStack(spacing: KozmosDimensions.primitivesLayoutSpacing50) {
                KozmosGivenMark(icon, size: 20)
                    .frame(width: 24, height: 24)

                Text(title)
                    .kozmosFont(.tiny, weight: .medium)
                    .kozmosLines(2)
                    .truncationMode(.tail)
                    .multilineTextAlignment(.center)
            }
            .padding(KozmosDimensions.primitivesLayoutSpacing75)
            .frame(maxWidth: .infinity, minHeight: 64, maxHeight: .infinity)
            .background(selected ? KozmosColors.primitivesColorsBackground100 : Color.clear)
            // Selected, theme 600, the theme's text role (decision 59).
            .kozmosInk(selected ? KozmosColors.primitivesColorsTheme600 : KozmosInk.default)
            .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
            // The whole tile takes a tap: on its clear fill an unselected
            // tile took one only on its icon and label.
            .contentShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
        }
        .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)))
        // Selected is said by the selected state the bar gives the tile,
        // which VoiceOver says in the person's language, as React's tile is
        // aria-current. The tile also had the value "Selected", English in
        // every language, said after it.
        .accessibilityLabel(title)
    }
}
