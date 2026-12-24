import SwiftUI

/// React's FloatingActionButton variants that SwiftUI draws: `.default`, the
/// theme fill with the theme foreground on it (decision 59), and
/// `.secondary`, the neutral fill, the neutral emotion's Primary Buttons
/// tokens with their ink, as React's `secondary` is (decision 61).
public enum KozmosFloatingActionButtonVariant {
    case `default`
    case secondary
}

/// React's FloatingActionButton sizes that SwiftUI draws: `.default`, 56
/// across, as React's `default` and `icon` are, and `.sm`, 48, as React's
/// `sm` is. Both are larger than the 44 touch target.
public enum KozmosFloatingActionButtonSize {
    case `default`
    case sm
}

/// The prominent action over a screen. Disabled with SwiftUI's `.disabled`,
/// it is drawn from the disabled pair (decision 197): the pair's fill under
/// its foreground, not at half. It still takes no touch, and VoiceOver hears
/// it dimmed.
public struct KozmosFloatingActionButton: View {
    let action: () -> Void
    let iconName: String
    let accessibilityLabel: String?
    let variant: KozmosFloatingActionButtonVariant
    let size: KozmosFloatingActionButtonSize
    @Environment(\.isEnabled) private var isEnabled

    /// - Parameters:
    ///   - iconName: A Kozmos icon's name, a plus by default. A name Kozmos
    ///     does not know draws the SF Symbol of that name, for an app's own.
    ///   - accessibilityLabel: What VoiceOver calls the button, as React's
    ///     `aria-label`: "Add place". Unset, the system's word for the icon
    ///     where it has one, "Add" for a plus, and a caller's
    ///     `.accessibilityLabel` still names it.
    ///   - variant: The theme fill by default; `.secondary` is the neutral fill.
    ///   - size: 56 by default; `.sm` is 48.
    public init(
        iconName: String = "plus",
        accessibilityLabel: String? = nil,
        variant: KozmosFloatingActionButtonVariant = .default,
        size: KozmosFloatingActionButtonSize = .default,
        action: @escaping () -> Void
    ) {
        self.iconName = iconName
        self.accessibilityLabel = accessibilityLabel
        self.variant = variant
        self.size = size
        self.action = action
    }

    /// The button's side: React's `h-14 w-14` and `h-12 w-12`.
    var side: CGFloat {
        size == .sm ? KozmosDimensions.primitivesLayoutSizing600 : KozmosDimensions.primitivesLayoutSizing700
    }

    /// The icon's side, React's `h-6 w-6`.
    static let glyphSide: CGFloat = 24

    /// The emotion whose Primary Buttons tokens fill it at rest, pressed and
    /// focused, as IconButton's filled variants are.
    var fillEmotion: KozmosButtonEmotion {
        variant == .secondary ? .neutral : .themed
    }

    public var body: some View {
        Button(action: action) {
            KozmosButtonInteractionReader { isPressed, isFocused in
                KozmosGivenMark(iconName, size: Self.glyphSide, growsWith: .title2, upTo: 32, symbolFont: KozmosTypography.title2)
                    .foregroundColor(isEnabled
                        ? KozmosFillStates.foreground(fillEmotion, isPressed: isPressed, isFocused: isFocused)
                        : KozmosColors.semanticsDisabledForeground)
                    .frame(width: side, height: side)
                    // Decision 59: a prominent fill is the theme fill, and its mark the
                    // theme foreground; pressed and focused, the themed button's tokens.
                    // The secondary is the neutral emotion's, as React's is.
                    .background(isEnabled
                        ? KozmosFillStates.background(fillEmotion, isPressed: isPressed, isFocused: isFocused)
                        : KozmosColors.semanticsDisabledFill)
                    .clipShape(Circle())
                    .kozmosElevation(KozmosShadows.semanticsElevationOverlay)
            }
        }
        .buttonStyle(KozmosFillButtonStyle(hoverShape: Circle()))
        .modifier(KozmosFloatingActionButtonName(name: accessibilityLabel))
    }
}

/// The button's name when one is given; unset, nothing, so the symbol's own
/// name and a caller's `.accessibilityLabel` read as they did.
private struct KozmosFloatingActionButtonName: ViewModifier {
    let name: String?

    func body(content: Content) -> some View {
        if let name {
            content.accessibilityLabel(Text(name))
        } else {
            content
        }
    }
}
// Usage usually involves overlaying this on a ZStack
