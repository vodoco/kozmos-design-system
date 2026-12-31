import SwiftUI

public enum KozmosNavigationItemPlacement {
    case top
    case side
    case rail
}

/// How roomy a top or side item is. A rail item has one size and draws the
/// same with `.compact` as without it: the 64pt compact tile is retired, and
/// a rail item fills its rail (decision 42).
public enum KozmosNavigationItemDensity {
    case `default`
    case compact
}

public enum KozmosNavigationItemContent {
    case label
    case iconLabel
    case iconOnly
    case badge
    case trailing
}

/// How an item's badge is drawn, as React's `badgeVariant` (GAP-504).
public enum KozmosNavigationItemBadgeVariant: Sendable, Hashable, CaseIterable {
    /// A pill after the label. A rail has no room for one and draws none.
    case pill
    /// In a rail, a count on the icon's top corner. It grows away from the
    /// icon, so 3, 12 and 99+ cover the same corner of it.
    case count
    /// In a rail, a dot on the icon's top corner. The badge's words are read
    /// and not drawn.
    case dot
}

/// Whose place an item leads to, as React's `variant` (GAP-529).
public enum KozmosNavigationItemVariant: Sendable, Hashable, CaseIterable {
    case `default`
    /// The assistant's: AISearchButton's colours, still, on the icon, and on
    /// the bar of a selected item in a rail. The label, the badge and every
    /// state are an item's.
    case ai
}

public enum KozmosNavigationItemState {
    case `default`
    case hover
    case selected
    case focus
    case disabled
}

public struct KozmosNavigationItem: View {
    let label: String?
    let placement: KozmosNavigationItemPlacement
    let density: KozmosNavigationItemDensity
    let content: KozmosNavigationItemContent
    let state: KozmosNavigationItemState
    let selected: Bool
    let disabled: Bool
    let focusVisible: Bool
    let variant: KozmosNavigationItemVariant
    let action: () -> Void
    @Environment(\.isEnabled) private var isEnabled
    private let icon: AnyView?
    private let badge: AnyView?
    private let badgeVariant: KozmosNavigationItemBadgeVariant
    private let trailing: AnyView?

    /// - Parameter variant: `.ai` for the assistant's own item (GAP-529): any
    ///   icon you give it takes the assistant's colours, drawn in the
    ///   foreground style, and an image with colours of its own keeps them.
    public init(
        label: String? = nil,
        placement: KozmosNavigationItemPlacement = .side,
        density: KozmosNavigationItemDensity = .default,
        content: KozmosNavigationItemContent = .label,
        state: KozmosNavigationItemState = .default,
        selected: Bool = false,
        disabled: Bool = false,
        focusVisible: Bool = false,
        variant: KozmosNavigationItemVariant = .default,
        action: @escaping () -> Void = {}
    ) {
        self.init(
            label: label,
            placement: placement,
            density: density,
            content: content,
            state: state,
            selected: selected,
            disabled: disabled,
            focusVisible: focusVisible,
            variant: variant,
            icon: nil,
            badge: nil,
            trailing: nil,
            action: action
        )
    }

    public init<Icon: View>(
        label: String? = nil,
        placement: KozmosNavigationItemPlacement = .side,
        density: KozmosNavigationItemDensity = .default,
        content: KozmosNavigationItemContent = .iconLabel,
        state: KozmosNavigationItemState = .default,
        selected: Bool = false,
        disabled: Bool = false,
        focusVisible: Bool = false,
        variant: KozmosNavigationItemVariant = .default,
        action: @escaping () -> Void = {},
        @ViewBuilder icon: () -> Icon
    ) {
        self.init(
            label: label,
            placement: placement,
            density: density,
            content: content,
            state: state,
            selected: selected,
            disabled: disabled,
            focusVisible: focusVisible,
            variant: variant,
            icon: AnyView(icon()),
            badge: nil,
            trailing: nil,
            action: action
        )
    }

    /// - Parameter badgeVariant: How the badge is drawn (GAP-504): `.count` or
    ///   `.dot` on the icon's top corner in a rail, read after the label,
    ///   "Alerts, 12". Anywhere else it is the pill, whatever this says.
    public init<Icon: View, Badge: View>(
        label: String? = nil,
        placement: KozmosNavigationItemPlacement = .side,
        density: KozmosNavigationItemDensity = .default,
        state: KozmosNavigationItemState = .default,
        selected: Bool = false,
        disabled: Bool = false,
        focusVisible: Bool = false,
        badgeVariant: KozmosNavigationItemBadgeVariant = .pill,
        variant: KozmosNavigationItemVariant = .default,
        action: @escaping () -> Void = {},
        @ViewBuilder icon: () -> Icon,
        @ViewBuilder badge: () -> Badge
    ) {
        self.init(
            label: label,
            placement: placement,
            density: density,
            content: .badge,
            state: state,
            selected: selected,
            disabled: disabled,
            focusVisible: focusVisible,
            variant: variant,
            icon: AnyView(icon()),
            badge: AnyView(badge()),
            badgeVariant: badgeVariant,
            trailing: nil,
            action: action
        )
    }

    public init<Icon: View, Trailing: View>(
        label: String? = nil,
        placement: KozmosNavigationItemPlacement = .side,
        density: KozmosNavigationItemDensity = .default,
        state: KozmosNavigationItemState = .default,
        selected: Bool = false,
        disabled: Bool = false,
        focusVisible: Bool = false,
        variant: KozmosNavigationItemVariant = .default,
        action: @escaping () -> Void = {},
        @ViewBuilder icon: () -> Icon,
        @ViewBuilder trailing: () -> Trailing
    ) {
        self.init(
            label: label,
            placement: placement,
            density: density,
            content: .trailing,
            state: state,
            selected: selected,
            disabled: disabled,
            focusVisible: focusVisible,
            variant: variant,
            icon: AnyView(icon()),
            badge: nil,
            trailing: AnyView(trailing()),
            action: action
        )
    }

    private init(
        label: String?,
        placement: KozmosNavigationItemPlacement,
        density: KozmosNavigationItemDensity,
        content: KozmosNavigationItemContent,
        state: KozmosNavigationItemState,
        selected: Bool,
        disabled: Bool,
        focusVisible: Bool,
        variant: KozmosNavigationItemVariant,
        icon: AnyView?,
        badge: AnyView?,
        badgeVariant: KozmosNavigationItemBadgeVariant = .pill,
        trailing: AnyView?,
        action: @escaping () -> Void
    ) {
        self.label = label
        self.placement = placement
        self.density = density
        self.content = content
        self.state = state
        self.selected = selected
        self.disabled = disabled
        self.focusVisible = focusVisible
        self.variant = variant
        self.icon = icon
        self.badge = badge
        self.badgeVariant = badgeVariant
        self.trailing = trailing
        self.action = action
    }

    public var body: some View {
        Button(action: action) {
            Group {
                if placement == .rail {
                    railContent
                } else {
                    rowContent
                }
            }
            .padding(contentPadding)
            .frame(minHeight: minHeight)
            .background(backgroundColor)
            .foregroundColor(foregroundColor)
            // A KozmosIcon in the item is drawn in the item's colour, as
            // React's icon is currentColor and Compose's follows
            // LocalContentColor: it kept its own foreground/100.
            .environment(\.kozmosIconHostInk, foregroundColor)
            .clipShape(shape)
            // The whole item takes a tap: on its clear fill an idle item took
            // one only on its icon and label.
            .contentShape(shape)
            // The selected rail item's 2pt bar, down its trailing edge: the
            // right, and the left in a right-to-left layout.
            .overlay(alignment: .trailing) {
                if placement == .rail && isSelected && !isDisabled {
                    Rectangle()
                        .fill(variant == .ai ? AnyShapeStyle(KozmosAIColors.bar) : AnyShapeStyle(KozmosColors.primitivesColorsTheme600))
                        .frame(width: 2)
                }
            }
            // A rail item rings its focus inside itself: it fills a rail that
            // scrolls, which would clip a ring drawn across its edge.
            .overlay(
                shape.inset(by: placement == .rail ? 1 : 0)
                    .stroke(focusRingColor, lineWidth: isFocusVisible ? 2 : 0)
            )
        }
        // A disabled item draws its words in the disabled grey: the plain
        // style drew that at half again.
        .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: shape))
        // Inside `.disabled`, which what stands in for the item is under too.
        .modifier(KozmosNavigationItemName(label: label, mark: markOnIcon ? badge : nil, action: action))
        .disabled(isDisabled)
        // The selected item has the platform's selected state, which
        // VoiceOver says in the person's language, as React's item is
        // aria-current. It had the value "Selected", English in every
        // language, and no state.
        .accessibilityAddTraits(isSelected ? .isSelected : [])
    }

    /// The icon in the item's own colour, or in the assistant's.
    @ViewBuilder private var inkedIcon: some View {
        if variant == .ai {
            icon.modifier(KozmosAIMark(ink: isDisabled ? foregroundColor : nil))
        } else {
            icon
        }
    }

    private var rowContent: some View {
        HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            if shouldRenderIcon {
                inkedIcon
                    .frame(width: 20, height: 20)
            }

            if shouldRenderLabel, let label = label {
                Text(label)
                    .kozmosFont(.small, weight: .medium)
                    .kozmosLines()
                    .truncationMode(.tail)
                    .frame(
                        maxWidth: placement == .side ? .infinity : nil,
                        alignment: .leading
                    )
            }

            if shouldRenderBadge, let badge = badge {
                badge
                    .kozmosFont(.captionOnLabel, weight: .medium)
                    .padding(.horizontal, 6)
                    .frame(minHeight: 20)
                    .background(KozmosColors.primitivesColorsBackground0)
                    .clipShape(Capsule())
                    .overlay(Capsule().strokeBorder(KozmosColors.primitivesColorsBackground200, lineWidth: 1))
            }

            if shouldRenderTrailing, let trailing = trailing {
                trailing
                    .foregroundColor(KozmosFieldLook.muted(disabled: isDisabled))
                    .environment(\.kozmosIconHostInk, KozmosFieldLook.muted(disabled: isDisabled))
            }
        }
    }

    // Decision 42: the dashboard side menu's item. It fills its rail, a 96pt
    // one, and grows with its label: a 24pt icon 6pt above a regular caption2
    // label (11pt at the default text size) on 14pt lines, up to two, as
    // React's is 11px on 14px.
    private var railContent: some View {
        VStack(spacing: 6) {
            if shouldRenderIcon {
                inkedIcon
                    .frame(width: 24, height: 24)
                    .overlay(alignment: badgeVariant == .dot ? .topTrailing : .topLeading) { iconMark }
            }

            if shouldRenderLabel, let label = label {
                Text(label)
                    .kozmosFont(.tiny)
                    .kozmosLines(2)
                    .truncationMode(.tail)
                    .multilineTextAlignment(.center)
            }
        }
        .frame(maxWidth: .infinity)
    }

    /// The badge on a rail item's icon (GAP-504). A count is Counter's small
    /// brand pill round the badge, hung from the icon's corner by its leading
    /// edge, 16 along and 8 down over it, so a longer one grows away from the
    /// icon. It grows with the reader's text size two sizes up and no further,
    /// as IconButton's does: the icon does not grow, and a larger pill would
    /// cover it. A dot is 8, 2 past the corner. An empty badge draws neither.
    /// The stack is always there: an overlay places what is inside a condition
    /// by its frame, not by its guides, and draws an empty badge's pill.
    private var iconMark: some View {
        ZStack {
            if markOnIcon, let badge {
                if badgeVariant == .dot {
                    badge
                        .hidden()
                        .frame(width: 8, height: 8)
                        .background(isDisabled ? foregroundColor : KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle)
                        .clipShape(Circle())
                } else {
                    badge
                        .kozmosFont(.tiny, weight: .semibold)
                        .monospacedDigit()
                        .lineLimit(1)
                        .padding(.horizontal, 5)
                        .frame(minWidth: 18, minHeight: 18)
                        .background(isDisabled ? KozmosDisabledLook.fill : KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle)
                        .foregroundColor(isDisabled ? KozmosDisabledLook.ink : KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle)
                        .clipShape(Capsule())
                }
            }
        }
        .dynamicTypeSize(...DynamicTypeSize.xxLarge)
        .fixedSize()
        .alignmentGuide(.leading) { _ in -16 }
        .alignmentGuide(.trailing) { $0[.trailing] - 2 }
        .alignmentGuide(.top) { badgeVariant == .dot ? 2 : $0[.bottom] - 8 }
        .allowsHitTesting(false)
    }

    /// A count or a dot stands on the icon: in a rail, where both are drawn.
    private var markOnIcon: Bool {
        placement == .rail && badgeVariant != .pill && shouldRenderIcon && shouldRenderBadge
    }

    private var isSelected: Bool {
        selected || state == .selected
    }

    /// By its own argument or state, or from outside it.
    private var isDisabled: Bool {
        disabled || state == .disabled || !isEnabled
    }

    private var isFocusVisible: Bool {
        focusVisible || state == .focus
    }

    private var shouldRenderIcon: Bool {
        content != .label && icon != nil
    }

    private var shouldRenderLabel: Bool {
        content != .iconOnly
    }

    private var shouldRenderBadge: Bool {
        content == .badge && badge != nil
    }

    private var shouldRenderTrailing: Bool {
        content == .trailing && trailing != nil
    }

    /// A rail item grows with its label; top and side items are 44 at least.
    /// No placement has a width of its own: a rail item fills its rail.
    private var minHeight: CGFloat? {
        placement == .rail ? nil : 44
    }

    private var contentPadding: EdgeInsets {
        if placement == .rail {
            return EdgeInsets(top: 16, leading: 8, bottom: 16, trailing: 8)
        }

        let horizontal = density == .compact ? 10.0 : 12.0
        return EdgeInsets(top: 8, leading: horizontal, bottom: 8, trailing: horizontal)
    }

    /// A rail item is square, so its selected bar runs the whole height of
    /// its trailing edge.
    private var shape: RoundedRectangle {
        RoundedRectangle(cornerRadius: placement == .rail ? 0 : KozmosDimensions.semanticsRadiusControl)
    }

    private var backgroundColor: Color {
        // Disabled, its words are grey and it stands on nothing, selected or
        // not.
        if isDisabled { return Color.clear }
        // Selected, a rail item is on theme/0, the lightest theme step: with
        // theme/600 on it, a pair the contrast contract holds at 4.5:1 in
        // both themes. Theme/500 is one colour in both, and on dark theme/0
        // it would be 2.9:1.
        if placement == .rail && isSelected {
            return KozmosColors.primitivesColorsTheme0
        }
        // Selected keeps background/100, as React's does: its theme 600 label
        // reads 3.83:1 on the dark hover fill: the owner's ruling of 9 Nov
        // (decision 173; contrast-contract.json's hoverFillExceptions).
        if isSelected || state == .focus {
            return KozmosColors.primitivesColorsBackground100
        }
        // Hovered, the hover fill: background/100 in light, one step further
        // in dark, where background/100 is 1.19:1 on the page (GAP-228,
        // decision 173).
        if state == .hover {
            return KozmosColors.semanticsHoverFill
        }
        return Color.clear
    }

    private var foregroundColor: Color {
        if isDisabled {
            // A rail's item rests in the disabled grey's own shade, so
            // disabled it takes the next paler one (decision 301).
            return placement == .rail ? KozmosDisabledLook.quietInk : KozmosDisabledLook.ink
        }
        if placement == .rail {
            return isSelected ? KozmosColors.primitivesColorsTheme600 : KozmosColors.primitivesColorsForeground400
        }
        // Theme-coloured text and rings on a surface are theme 600, as
        // React's (decision 59); 500 read 3.13:1 on a dark sheet.
        if isSelected {
            return KozmosColors.primitivesColorsTheme600
        }
        return KozmosInk.default
    }

    private var focusRingColor: Color {
        isFocusVisible ? KozmosColors.primitivesColorsTheme600 : Color.clear
    }
}

/// What VoiceOver hears an item called: its label, and after it the badge on
/// its icon, "Alerts, 12" (GAP-504), whatever views the badge is.
private struct KozmosNavigationItemName: ViewModifier {
    let label: String?
    let mark: AnyView?
    let action: () -> Void

    func body(content: Content) -> some View {
        if let mark {
            content.accessibilityRepresentation {
                Button(action: action) {
                    HStack {
                        Text(label ?? "")
                        mark
                    }
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                }
            }
        } else {
            content.accessibilityLabel(label ?? "")
        }
    }
}
