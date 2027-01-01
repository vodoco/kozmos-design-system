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
    let emotion: KozmosButtonEmotion?
    let isLoading: Bool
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
    ///   - emotion: Decides the fill over the `variant`, as Button's does
    ///     (decision 61, GAP-426).
    ///   - isLoading: The spinner in the icon's place, and no press. It is
    ///     busy, not unavailable: it keeps its size and its own colours, and
    ///     VoiceOver its name, as `KozmosIconButton` does.
    public init(
        iconName: String = "plus",
        accessibilityLabel: String? = nil,
        variant: KozmosFloatingActionButtonVariant = .default,
        size: KozmosFloatingActionButtonSize = .default,
        emotion: KozmosButtonEmotion? = nil,
        isLoading: Bool = false,
        action: @escaping () -> Void
    ) {
        self.iconName = iconName
        self.accessibilityLabel = accessibilityLabel
        self.variant = variant
        self.size = size
        self.emotion = emotion
        self.isLoading = isLoading
        self.action = action
    }

    @KozmosGenericClick private var tellClick

    /// The button's side: React's `h-14 w-14` and `h-12 w-12`.
    var side: CGFloat {
        size == .sm ? KozmosDimensions.primitivesLayoutSizing600 : KozmosDimensions.primitivesLayoutSizing700
    }

    /// The icon's side, React's `h-6 w-6`.
    static let glyphSide: CGFloat = 24

    /// The emotion whose Primary Buttons tokens fill it at rest, pressed and
    /// focused, as IconButton's filled variants are.
    var fillEmotion: KozmosButtonEmotion {
        emotion ?? (variant == .secondary ? .neutral : .themed)
    }

    /// The icon, or the spinner while it loads, at 16 as in every control.
    /// The icon stays under it, not drawn, as it may be the button's name.
    private func mark(_ ink: Color) -> some View {
        KozmosGivenMark(iconName, size: Self.glyphSide, growsWith: .title2, upTo: 32, symbolFont: KozmosTypography.title2)
            .foregroundColor(isLoading ? .clear : ink)
            .overlay {
                if isLoading { KozmosSpinner(size: .sm, color: ink).accessibilityHidden(true) }
            }
    }

    public var body: some View {
        Button {
            tellClick("\(variant)", emotion)
            action()
        } label: {
            KozmosButtonInteractionReader { isPressed, isFocused in
                mark(isEnabled
                    ? KozmosFillStates.foreground(fillEmotion, isPressed: isPressed, isFocused: isFocused)
                    : KozmosDisabledLook.ink)
                    .frame(width: side, height: side)
                    // Decision 59: a prominent fill is the theme fill, and its mark the
                    // theme foreground; pressed and focused, the themed button's tokens.
                    // The secondary is the neutral emotion's, as React's is.
                    .background(isEnabled
                        ? KozmosFillStates.background(fillEmotion, isPressed: isPressed, isFocused: isFocused)
                        : KozmosDisabledLook.fill)
                    .clipShape(Circle())
                    .kozmosElevation(KozmosShadows.semanticsElevationOverlay)
            }
        }
        .disabled(isLoading)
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
