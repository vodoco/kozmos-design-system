import SwiftUI

/// A single browsable category cell.
///
/// Mirrors the React `CategoryTile`: the tile owns presentation and selection
/// semantics only. Category identity, labels, counts, and selected state are
/// supplied by the consuming app through `KozmosCategoryPresentation`. A
/// `resultCount` draws as the system's counter at the icon square's
/// top-right; `resultCountLabel` is its spoken form and draws nothing. A
/// `tint` — the category's colours, as the chosen-category field wears
/// them — takes the icon, the selection's stroke and the counter's fill and
/// ink; the square stays neutral.
public struct KozmosCategoryTile<Icon: View>: View {
    @Environment(\.kozmosAnalytics) private var trackEvent

    private let category: KozmosCategoryPresentation
    private let tint: KozmosCategoryTint?
    private let isDisabled: Bool
    private let onSelect: (String) -> Void
    private let icon: Icon

    public init(
        category: KozmosCategoryPresentation,
        tint: KozmosCategoryTint? = nil,
        isDisabled: Bool = false,
        onSelect: @escaping (String) -> Void,
        @ViewBuilder icon: () -> Icon
    ) {
        self.category = category
        self.tint = tint
        self.isDisabled = isDisabled
        self.onSelect = onSelect
        self.icon = icon()
    }

    private var disabled: Bool { category.disabled || isDisabled }
    @Environment(\.isEnabled) private var isEnabled

    /// Drawn disabled: by its category or its own argument, or from outside.
    private var drawsDisabled: Bool { disabled || !isEnabled }

    /// The category's accent, or with no tint the theme's 600, an icon and a
    /// border on a surface (decision 59); disabled, neither (decision 301).
    private var accent: Color {
        drawsDisabled ? KozmosDisabledLook.ink : tint?.accent ?? KozmosColors.primitivesColorsTheme600
    }

    private var squareFill: Color {
        guard category.selected else { return KozmosColors.primitivesColorsBackground0 }
        return drawsDisabled ? KozmosDisabledLook.fill : accent.opacity(0.05)
    }

    private var squareEdge: Color {
        if drawsDisabled { return KozmosDisabledLook.edge }
        return category.selected ? accent : KozmosColors.semanticsBorderSubtle
    }

    public var body: some View {
        Button {
            trackEvent(
                KozmosAnalyticsEvent(
                    eventName: "category_selected",
                    component: "CategoryTile",
                    properties: ["categoryId": category.id]
                )
            )
            onSelect(category.id)
        } label: {
            VStack(spacing: KozmosDimensions.primitivesLayoutSpacing75) {
                // The icon's square: 64, radius Control, the container edge;
                // the selection shows on it. The label sits under it.
                icon
                    .frame(width: KozmosDimensions.primitivesLayoutSizing300, height: KozmosDimensions.primitivesLayoutSizing300)
                    .foregroundColor(accent)
                    // A KozmosIcon takes the accent too, as React's icon is
                    // currentColor and Compose's follows LocalContentColor: it
                    // kept its own foreground/100.
                    .environment(\.kozmosIconHostInk, accent)
                    .frame(width: KozmosDimensions.primitivesLayoutSizing800, height: KozmosDimensions.primitivesLayoutSizing800)
                    .background(squareFill)
                    .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl, style: .continuous))
                    .overlay(
                        RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl, style: .continuous)
                            .strokeBorder(squareEdge, lineWidth: 1)
                    )
                    // Chosen, a ring of a fifth of the accent goes round the
                    // edge, as the web's.
                    .overlay {
                        if category.selected && !drawsDisabled {
                            RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl + 1, style: .continuous)
                                .strokeBorder(accent.opacity(0.2), lineWidth: 1)
                                .padding(-1)
                        }
                    }
                    // The count: the system's counter, brand tone, at the
                    // square's top-right, four beyond its edges so the icon
                    // stays clear. The spoken form is the presentation's
                    // `resultCountLabel`, the tile's accessibility value.
                    .overlay(alignment: .topTrailing) {
                        if let count = category.resultCount {
                            // Two text sizes up and no further, as the icon
                            // button's: the square does not grow, and a
                            // larger pill covers the icon.
                            KozmosCounter("\(count)", tone: .brand, fill: drawsDisabled ? KozmosDisabledLook.count : tint?.fill)
                                .dynamicTypeSize(...DynamicTypeSize.xxLarge)
                                // Padding, not an offset, which would be to
                                // the right in every language.
                                .padding([.top, .trailing], -KozmosDimensions.primitivesLayoutSpacing50)
                        }
                    }
                    .accessibilityHidden(true)

                Text(category.label)
                    .kozmosFont(.tiny)
                    .foregroundColor(KozmosFieldLook.words(disabled: drawsDisabled))
                    .multilineTextAlignment(.center)
                    // A CJK name gets a third line, so a long word shows
                    // whole rather than cut (decision 78, GAP-010).
                    .lineLimit(kozmosCategoryLabelLineLimit(category.label))
                    .fixedSize(horizontal: false, vertical: true)
                    // The tile's whole width, and 3 past it at each side, which
                    // keeps "Accessibility" whole in a phone's narrowest panels.
                    .padding(.horizontal, -3)
            }
            .frame(maxWidth: .infinity)
            .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing50)
            .contentShape(Rectangle())
        }
        // Disabled, it draws itself in the disabled colours: the plain style
        // drew it at half.
        .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: Rectangle()))
        .disabled(disabled)
        .accessibilityLabel(category.label)
        .accessibilityValue(category.resultCountLabel ?? "")
        .accessibilityAddTraits(category.selected ? [.isButton, .isSelected] : .isButton)
    }
}

public extension KozmosCategoryTile where Icon == EmptyView {
    init(
        category: KozmosCategoryPresentation,
        tint: KozmosCategoryTint? = nil,
        isDisabled: Bool = false,
        onSelect: @escaping (String) -> Void
    ) {
        self.init(category: category, tint: tint, isDisabled: isDisabled, onSelect: onSelect) {
            EmptyView()
        }
    }
}

/// Three lines for a category name in Han, kana or Hangul, which break
/// between characters, so a long word shows whole (decision 78, GAP-010); two
/// for every other script.
func kozmosCategoryLabelLineLimit(_ label: String) -> Int {
    label.unicodeScalars.contains { scalar in
        switch scalar.value {
        case 0x1100...0x11FF, 0x2E80...0x2FDF, 0x3000...0x30FF, 0x3100...0x31FF,
             0x3400...0x4DBF, 0x4E00...0x9FFF, 0xAC00...0xD7AF, 0xF900...0xFAFF,
             0xFF00...0xFFEF:
            return true
        default:
            return false
        }
    } ? 3 : 2
}
