import SwiftUI

/// A button that holds a pressed state. With several features selected that
/// differ it can be `mixed` (decisions 188, 190), as React's
/// `aria-pressed="mixed"` toggle: a dashed theme edge on the muted fill and a
/// dash before its label, said with `mixedLabel`, "Multiple values", as its
/// value and never as selected (iOS has no mixed state for a button). A tap
/// turns it on, the edit the product clears `mixed` on: hold `isOn` false
/// while mixed, so the tap changes it. `onResetMixed` offers
/// `resetMixedLabel` under the toggle once it is no longer mixed; pressed,
/// VoiceOver moves to the toggle and the product sets `mixed` again.
public struct KozmosToggleButton: View {
    @Binding var isOn: Bool
    let label: String
    let iconName: String?
    let variant: Variant
    let size: Size
    let mixed: Bool
    let mixedLabel: String
    let onResetMixed: (() -> Void)?
    let resetMixedLabel: String
    @Environment(\.kozmosAnalytics) var trackEvent
    @AccessibilityFocusState private var toggleFocused: Bool
    @Environment(\.isEnabled) private var isEnabled
    
    public enum Variant {
        case `default`, outline
    }
    
    public enum Size {
        case sm, `default`, lg
    }

    public init(
        isOn: Binding<Bool>,
        label: String,
        iconName: String? = nil,
        variant: Variant = .default,
        size: Size = .default,
        mixed: Bool = false,
        mixedLabel: String = KozmosMixedValue.label,
        onResetMixed: (() -> Void)? = nil,
        resetMixedLabel: String = KozmosMixedValue.resetLabel
    ) {
        self._isOn = isOn
        self.label = label
        self.iconName = iconName
        self.variant = variant
        self.size = size
        self.mixed = mixed
        self.mixedLabel = mixedLabel
        self.onResetMixed = onResetMixed
        self.resetMixedLabel = resetMixedLabel
    }

    /// The reset is drawn under the toggle only when it is offered: a stack
    /// of the toggle alone draws it as it always was, and the toggle keeps
    /// its identity as the reset comes and goes.
    var showsReset: Bool {
        KozmosMixedValue.showsReset(mixed: mixed, onReset: onResetMixed, disabled: !isEnabled)
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing50) {
            control
            if showsReset {
                KozmosMixedReset(label: resetMixedLabel) {
                    toggleFocused = true
                    onResetMixed?()
                }
            }
        }
    }

    @ViewBuilder
    private var control: some View {
        if mixed {
            mixedControl
        } else {
            plainControl
        }
    }

    private var plainControl: some View {
        Button(action: {
            isOn.toggle()
            trackEvent(KozmosAnalyticsEvent(eventName: "toggle_pressed", component: "ToggleButton", properties: ["pressed": isOn]))
        }) {
            // Decision 59: on, the default variant is a prominent fill — the
            // theme fill, with the theme foreground on it, white in both
            // themes (background/0 turned black on it in the dark).
            drawn(
                fill: plainFill,
                // Off, the default ink (decision 284). On in the outline variant,
                // foreground/100 on background/200, where React draws the theme
                // fill under its ink in both variants (GAP-528).
                ink: !isEnabled ? KozmosDisabledLook.ink : isOn
                    ? (variant == .outline ? KozmosColors.primitivesColorsForeground100
                        : KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle)
                    : KozmosInk.default,
                // The outline's edge, drawn inside it: the subtle one.
                edge: variant == .outline ? (isEnabled ? KozmosColors.semanticsBorderSubtle : KozmosDisabledLook.edge) : nil
            ) { EmptyView() }
        }
        .kozmosBorderlessButtonStyle(hoverShape: RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
        // On, the toggle is selected, as React's `aria-pressed` and the chip's
        // own state: VoiceOver heard only the name, and the state only the
        // fill showed.
        .accessibilityAddTraits(isOn ? .isSelected : [])
        .kozmosResetFocus($toggleFocused, offered: onResetMixed != nil)
    }

    /// Mixed (decision 190): the muted fill under the page's ink, a dashed
    /// edge in the theme fill, and Checkbox's dash before the label. A tap
    /// turns it on.
    private var mixedControl: some View {
        Button(action: {
            isOn = true
            trackEvent(KozmosAnalyticsEvent(eventName: "toggle_pressed", component: "ToggleButton", properties: ["pressed": true]))
        }) {
            drawn(
                fill: isEnabled ? KozmosColors.primitivesColorsBackground100 : KozmosDisabledLook.fill,
                ink: KozmosFieldLook.words(disabled: !isEnabled),
                edge: isEnabled ? KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle : KozmosDisabledLook.edge,
                dash: KozmosToggleButton.mixedEdgeDash
            ) { KozmosMixedDash(color: KozmosFieldLook.words(disabled: !isEnabled)) }
        }
        .kozmosBorderlessButtonStyle(hoverShape: RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
        // Never selected: said as "Multiple values", its value.
        .accessibilityValue(Text(mixedLabel))
        .kozmosResetFocus($toggleFocused, offered: onResetMixed != nil)
    }

    /// The toggle's words and marks on its fill, as tall as a `KozmosButton`
    /// of any size (decision 82): 44, and more where its words need it. The
    /// words start 12, 16 or 24 in, inside its edge where it has one.
    private func drawn<Mark: View>(
        fill: Color, ink: Color, edge: Color?, dash: [CGFloat] = [], @ViewBuilder mark: () -> Mark
    ) -> some View {
        let shape = RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
        return HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            mark()
            if let iconName {
                KozmosGivenMark(iconName, size: 16, growsWith: .subheadline)
            }
            Text(label)
                .kozmosFont(.small, weight: .medium)
                .multilineTextAlignment(.center)
                .fixedSize(horizontal: false, vertical: true)
        }
        .padding(.horizontal, sidePadding + (edge == nil ? 0 : 1))
        .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing100)
        .frame(minHeight: 44)
        .foregroundColor(ink)
        .background(fill, in: shape)
        .overlay {
            if let edge {
                shape.strokeBorder(edge, style: StrokeStyle(lineWidth: 1, dash: dash))
            }
        }
    }

    private var sidePadding: CGFloat {
        switch size {
        case .sm: return KozmosDimensions.primitivesLayoutSpacing150
        case .default: return KozmosDimensions.primitivesLayoutSpacing200
        case .lg: return KozmosDimensions.primitivesLayoutSpacing300
        }
    }

    /// Off and on. Disabled (decision 301), it is grey, whatever its variant:
    /// on, the disabled fill; off, a step lighter, or the outline's own
    /// ground.
    private var plainFill: Color {
        guard isEnabled else {
            if isOn { return KozmosDisabledLook.fill }
            return variant == .outline ? KozmosColors.primitivesColorsBackground0 : KozmosDisabledLook.quietFill
        }
        switch variant {
        case .default:
            return isOn ? KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle : KozmosColors.primitivesColorsBackground100
        case .outline:
            return isOn ? KozmosColors.primitivesColorsBackground200 : KozmosColors.primitivesColorsBackground0
        }
    }

    /// The mixed edge's dashes and gaps, 3 and 3, as a 1px CSS dashed border
    /// draws them.
    static let mixedEdgeDash: [CGFloat] = [3, 3]
}
