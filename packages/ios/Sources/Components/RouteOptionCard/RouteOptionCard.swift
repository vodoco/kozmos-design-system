import SwiftUI

/// Not in the SDK yet, so use it only when it is asked for by name.
///
/// A selectable route option.
///
/// Mirrors the React `RouteOptionCard`. The card never changes its own selected
/// state — it reports selection and re-renders from the supplied presentation.
public struct KozmosRouteOptionCard<Icon: View>: View {
    private let option: KozmosRouteOptionPresentation
    private let isDisabled: Bool
    private let onSelect: (String) -> Void
    private let icon: Icon?
    /// Kozmos's own mark for the preference, in place of `icon`: it grows with
    /// the name beside it, which an `Image` of it would not.
    private var mark: KozmosPartMark?
    /// Set by `asTallAsItsRow()`.
    private var fillsHeight = false

    /// As tall as the tallest of the options beside it, its foot at its own
    /// foot, as the web's grid stretches them.
    func asTallAsItsRow() -> Self {
        var card = self
        card.fillsHeight = true
        return card
    }

    public init(
        option: KozmosRouteOptionPresentation,
        isDisabled: Bool = false,
        onSelect: @escaping (String) -> Void,
        @ViewBuilder icon: () -> Icon
    ) {
        self.option = option
        self.isDisabled = isDisabled
        self.onSelect = onSelect
        self.icon = icon()
    }

    private var disabled: Bool { !option.available || isDisabled }
    @Environment(\.isEnabled) private var isEnabled

    /// Drawn disabled: its option not available, its own argument, or from
    /// outside.
    private var drawsDisabled: Bool { disabled || !isEnabled }

    /// `enabled`, or the disabled grey: every word and mark is in it.
    private func ink(_ enabled: Color) -> Color { drawsDisabled ? KozmosDisabledLook.ink : enabled }

    private var surface: Color {
        drawsDisabled && option.selected ? KozmosDisabledLook.fill : KozmosColors.primitivesColorsBackground0
    }

    /// The contents from the card's frame: 12 inside its line, which is drawn
    /// inside it. Chosen, the second line is inside the first and nothing moves.
    private var inset: CGFloat { KozmosDimensions.primitivesLayoutSpacing150 + 1 }

    private var accessibilityDescription: String {
        [option.label, option.durationLabel, option.distanceLabel, option.warning]
            .compactMap { $0 }
            .joined(separator: ", ")
    }

    public var body: some View {
        Button {
            onSelect(option.id)
        } label: {
            // The name at the card's top, the time and the distance at its
            // foot, as the web's `justify-between`.
            KozmosHeadAndFoot(minHeight: 96 - 2 * inset, fillsHeight: fillsHeight,
                              spacing: KozmosDimensions.primitivesLayoutSpacing150) {
                HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                    if let mark {
                        mark.foregroundColor(ink(KozmosColors.primitivesColorsTheme600))
                    } else if let icon {
                        // Theme 600 on a surface (decision 59), a KozmosIcon
                        // as well: it kept its own foreground/100.
                        icon
                            .foregroundColor(ink(KozmosColors.primitivesColorsTheme600))
                            .environment(\.kozmosIconHostInk, ink(KozmosColors.primitivesColorsTheme600))
                            .accessibilityHidden(true)
                    }

                    Text(option.label)
                        .kozmosFont(.small, weight: .semibold)
                        .kozmosLines()
                        .truncationMode(.tail)
                }

                VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                    HStack(alignment: .bottom) {
                        Text(option.durationLabel)
                            .kozmosFont(.titleTight, weight: .semibold)

                        Spacer(minLength: KozmosDimensions.primitivesLayoutSpacing150)

                        Text(option.distanceLabel)
                            .kozmosFont(.caption)
                            .foregroundColor(ink(KozmosColors.primitivesColorsForeground400))
                    }

                    if let warning = option.warning {
                        Text(warning)
                            .kozmosFont(.caption)
                            // The alert text role, as React's is (decision 250).
                            .foregroundColor(ink(KozmosColors.semanticsEmotionAlertText))
                            .fixedSize(horizontal: false, vertical: true)
                    }
                }
            }
            .foregroundColor(ink(KozmosInk.default))
            // 96 with its padding, as the web's; inside it, the card was 120.
            .padding(inset)
            .frame(maxWidth: .infinity, alignment: .leading)
            // A card of its own: the background colour, and the chosen one
            // the theme's 5% tint on it. The tint lay over nothing, so on a
            // glass sheet the map showed through the chosen option while the
            // others stood opaque.
            .background(
                surface
                    .overlay(option.selected && !drawsDisabled ? KozmosColors.primitivesColorsTheme600.opacity(0.05) : Color.clear)
            )
            .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusContainer, style: .continuous))
            .overlay(
                RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusContainer, style: .continuous)
                    .strokeBorder(
                        option.selected && !drawsDisabled
                            ? KozmosColors.primitivesColorsTheme600
                            : KozmosColors.semanticsBorderSubtle,
                        lineWidth: option.selected && !drawsDisabled ? 2 : 1
                    )
            )
        }
        // Disabled, it draws itself in the disabled colours: the plain style
        // drew it at half.
        .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusContainer, style: .continuous)))
        .disabled(disabled)
        .accessibilityLabel(accessibilityDescription)
        .accessibilityAddTraits(option.selected ? [.isButton, .isSelected] : .isButton)
    }
}

public extension KozmosRouteOptionCard where Icon == Image {
    /// Draws Kozmos's mark for the option's routing preference: a clock, the
    /// wheelchair or the sliders, as React's card does.
    init(
        option: KozmosRouteOptionPresentation,
        isDisabled: Bool = false,
        onSelect: @escaping (String) -> Void
    ) {
        self.init(option: option, isDisabled: isDisabled, onSelect: onSelect) {
            KozmosIcon.image("route")
        }
        switch option.preference {
        case .quickest: mark = KozmosPartMark("clock", size: 16, growsWith: .subheadline)
        case .stepFree: mark = KozmosPartMark("accessibility", size: 16, growsWith: .subheadline)
        case .custom: mark = KozmosPartMark(part: "Sliders01", size: 16, growsWith: .subheadline)
        }
    }
}

/// Two rows, one at the top and one at the foot of at least `minHeight`, with
/// the room to spare between them; longer rows make it taller. Two rows round
/// a `Spacer` would also take all the height a taller parent offers, which
/// this does only with `fillsHeight`.
private struct KozmosHeadAndFoot: Layout {
    let minHeight: CGFloat
    let fillsHeight: Bool
    let spacing: CGFloat

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let rows = subviews.map { $0.sizeThatFits(ProposedViewSize(width: proposal.width, height: nil)) }
        let tall = rows.map(\.height).reduce(0, +) + spacing * CGFloat(max(0, rows.count - 1))
        let offered = fillsHeight ? proposal.height.flatMap { $0.isFinite ? $0 : nil } ?? 0 : 0
        return CGSize(width: rows.map(\.width).max() ?? 0, height: max(minHeight, tall, offered))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let room = ProposedViewSize(width: bounds.width, height: nil)
        subviews.first?.place(at: bounds.origin, anchor: .topLeading, proposal: room)
        guard subviews.count > 1 else { return }
        subviews[subviews.count - 1].place(at: CGPoint(x: bounds.minX, y: bounds.maxY), anchor: .bottomLeading, proposal: room)
    }
}
