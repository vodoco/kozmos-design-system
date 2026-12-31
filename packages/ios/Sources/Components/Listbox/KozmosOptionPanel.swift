import SwiftUI

/// How a list of options is laid out, whoever opens it: Listbox's own and
/// the ones Combobox, MultiSelect and TimePicker open draw from here, as the
/// web's do from one class.
enum KozmosOptionPanel {
    /// From the panel's edge to its rows.
    static var inset: CGFloat { KozmosDimensions.primitivesLayoutSpacing150 }
    /// Between two rows of a list a field opens.
    static var apart: CGFloat { KozmosDimensions.primitivesLayoutSpacing25 }
    /// Between two rows of a list of its own.
    static var apartAlone: CGFloat { KozmosDimensions.primitivesLayoutSpacing50 }

    /// The panel's corners less its inset, 16 - 12, so the two curves share a
    /// centre.
    static var row: RoundedRectangle {
        RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl - inset)
    }
}

extension View {
    /// The room over and under a panel's rows, given to the scroll view that
    /// holds them: a row brought into view stops that far from the panel's
    /// edge, where one whose rows held the room themselves put it on the edge
    /// (GAP-599). The rows start and end as they did.
    func kozmosOptionRoom(_ room: CGFloat = KozmosOptionPanel.inset) -> some View {
        safeAreaInset(edge: .top, spacing: 0) { Color.clear.frame(height: room).allowsHitTesting(false).accessibilityHidden(true) }
            .safeAreaInset(edge: .bottom, spacing: 0) { Color.clear.frame(height: room).allowsHitTesting(false).accessibilityHidden(true) }
    }

    /// The panel's surface, edge and shadow. A list inside a popover has the
    /// popover's shadow and casts none of its own.
    @ViewBuilder func kozmosOptionPanel(casts: Bool = true) -> some View {
        let shape = RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
        let panel = background(KozmosColors.primitivesColorsBackground0)
            .clipShape(shape)
            .overlay(shape.strokeBorder(KozmosColors.semanticsBorderSubtle, lineWidth: 1))
        if casts {
            panel.kozmosElevation(KozmosShadows.semanticsElevationOverlay)
        } else {
            panel
        }
    }
}
