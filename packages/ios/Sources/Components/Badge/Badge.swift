import SwiftUI

public struct KozmosBadge: View {
    let text: String
    let variant: KozmosBadgeVariant
    let size: KozmosBadgeSize
    let counter: String?
    let showCounter: Bool
    let icon: AnyView?

    public enum KozmosBadgeVariant {
        case `default`
        case secondary
        case destructive
        case outline
        case ghost
        case link
        case success
    }

    public enum KozmosBadgeSize {
        case `default`
        case sm
        case lg
        case icon
    }
    
    public init(
        _ text: String,
        variant: KozmosBadgeVariant = .default,
        size: KozmosBadgeSize = .default,
        counter: String? = nil,
        showCounter: Bool = false
    ) {
        self.text = text
        self.variant = variant
        self.size = size
        self.counter = counter
        self.showCounter = showCounter
        self.icon = nil
    }

    /// The same, with an `icon` before the words (GAP-407), 16 square and in
    /// their colour: pass a `KozmosIcon`. Decoration, as the words are the
    /// name; at size `.icon` it is drawn in their place, and they are its
    /// name to VoiceOver.
    public init<Icon: View>(
        _ text: String,
        variant: KozmosBadgeVariant = .default,
        size: KozmosBadgeSize = .default,
        counter: String? = nil,
        showCounter: Bool = false,
        @ViewBuilder icon: () -> Icon
    ) {
        self.text = text
        self.variant = variant
        self.size = size
        self.counter = counter
        self.showCounter = showCounter
        // An empty slot is no icon, and leaves no room for one.
        let icon = icon()
        self.icon = icon is EmptyView ? nil : AnyView(icon)
    }

    public var body: some View {
        if icon != nil, size == .icon {
            badge
                .accessibilityElement(children: .ignore)
                .accessibilityAddTraits(.isImage)
                .accessibilityLabel(text)
        } else {
            badge
        }
    }

    private static let iconSize: CGFloat = 16

    private var badge: some View {
        HStack(spacing: KozmosDimensions.primitivesLayoutSpacing50) {
            if let icon {
                icon
                    .environment(\.kozmosIconHostInk, foregroundColor)
                    .environment(\.kozmosIconHostSize, Self.iconSize)
                    .frame(width: Self.iconSize, height: Self.iconSize)
                    .accessibilityHidden(true)
            }
            if icon == nil || size != .icon {
                Text(text)
                    .kozmosFont(.small, weight: .medium)
            }

            if hasCounter, let counter {
                KozmosCounter(counter, tone: counterTone, fill: counterFill)
            }
        }
            .padding(.leading, leadingPadding)
            .padding(.trailing, trailingPadding + (hasCounter ? 0 : edge))
            .padding(.vertical, 0)
            .frame(minWidth: size == .icon ? minHeight : nil, minHeight: minHeight)
            .background(backgroundColor)
            .foregroundColor(foregroundColor)
            .cornerRadius(KozmosDimensions.semanticsRadiusControl)
            .overlay(
                RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                    .strokeBorder(borderColor, lineWidth: edge)
            )
    }

    /// Chip's scale (decision 93, GAP-147): 28, 32 and 36, as `KozmosChip`'s
    /// sizes; an icon Badge is the default height, square. A status, not a
    /// control: nothing on it changes when pressed or hovered.
    var minHeight: CGFloat {
        switch size {
        case .sm: return 28
        case .default, .icon: return 32
        case .lg: return 36
        }
    }

    /// An icon at the start and a counter at the end sit concentric with the
    /// Badge's round ends (decision 238): as far from the end as from the top
    /// and bottom, (height − 16) / 2 and (height − 20) / 2. Words keep the
    /// size's padding.
    private var leadingPadding: CGFloat {
        icon == nil || size == .icon ? horizontalPadding + edge : (minHeight - Self.iconSize) / 2
    }

    private var trailingPadding: CGFloat {
        hasCounter ? (minHeight - KozmosCounter.height(.default)) / 2 : horizontalPadding
    }

    /// The outline's line, drawn inside the Badge: the words start their
    /// padding in from it, as the web's border puts them.
    private var edge: CGFloat { variant == .outline ? 1 : 0 }

    private var horizontalPadding: CGFloat {
        switch size {
        case .sm: return KozmosDimensions.primitivesLayoutSpacing150
        case .default: return KozmosDimensions.primitivesLayoutSpacing200
        case .lg: return KozmosDimensions.primitivesLayoutSpacing400
        case .icon: return 0
        }
    }

    /// Destructive is React's recipe (`packages/react/src/recipes/badge.ts`,
    /// decision 256): `bg-destructive`, the danger fill, danger 600, under
    /// foreground/1000; it was the Button's danger fill, danger 700. Success,
    /// SwiftUI's own, is the success fill, success 800, under the same
    /// foreground, as the destructive fill pairs (the audit of 13 Dec: white
    /// on Data.Teal read 3.74:1). White on them in light, black in dark:
    /// 5.19:1 and 6.19:1 on danger 600, 5.02:1 and 15.31:1 on success 800.
    ///
    /// Secondary and outline are React's recipe too (decision 256, extended
    /// on 13 Dec), read through to the token: secondary `bg-secondary
    /// text-secondary-foreground`, background/200 under foreground/0 (it was
    /// the neutral Button's fill, background/300 in the dark); outline
    /// `border border-input bg-background` under the page's words,
    /// foreground/0 on background/0, edged in the input edge (it was theme 700
    /// words and edge on no fill).
    ///
    /// Ghost and link are words alone: the page's, and a link's theme 600
    /// with no line under it, which a Badge is not (it goes nowhere).
    private var backgroundColor: Color {
        switch variant {
        case .default:
            return KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle
        case .secondary:
            return KozmosColors.primitivesColorsBackground200
        case .destructive:
            return KozmosColors.primitivesColorsEmotionalDanger600
        case .success:
            return KozmosColors.primitivesColorsEmotionalSuccess800
        case .outline:
            return KozmosColors.primitivesColorsBackground0
        case .ghost, .link:
            return Color.clear
        }
    }

    private var foregroundColor: Color {
        switch variant {
        case .default:
            return KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle
        case .secondary, .outline, .ghost:
            return KozmosInk.default
        case .destructive, .success:
            return KozmosColors.primitivesColorsForeground1000
        case .link:
            return KozmosColors.primitivesColorsTheme600
        }
    }

    private var borderColor: Color {
        variant == .outline ? KozmosColors.semanticsBorderInput : Color.clear
    }

    private var hasCounter: Bool {
        size != .icon && showCounter && counter != nil
    }

    /// On a default Badge, itself the theme fill, the counter inverts — the
    /// theme foreground with its number in the fill, white in both
    /// appearances — as FloorSelector's count does on its selected level
    /// (Olcay, 2026-10-07). The inverse tone was background/0, a black pill
    /// on the fill in the dark. Every other variant keeps its tone: on a
    /// secondary Badge the inverse too, the page's ground, as the neutral
    /// pill is the Badge's own fill in the light and was not seen on it.
    private var counterFill: KozmosInkedFill? {
        guard variant == .default else { return nil }
        return KozmosInkedFill(
            fill: KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle,
            ink: KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle
        )
    }

    private var counterTone: KozmosCounterTone {
        switch variant {
        case .default, .secondary, .destructive, .success:
            return .inverse
        case .outline, .ghost, .link:
            return .neutral
        }
    }
}
