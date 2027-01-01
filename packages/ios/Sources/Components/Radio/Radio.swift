import SwiftUI

/// A group of radio options, one chosen.
///
/// `mixed` (decisions 188 and 191): the group stands for several values that
/// differ, a property of a multi-selection whose features chose different
/// options. No option is selected, whatever the options' `selection` holds,
/// and `mixedLabel` is drawn under the options and read after them: a radio
/// has no mixed state to say. Choosing an option writes its `selection`, and
/// the product clears `mixed`. `onResetMixed` offers `resetMixedLabel` under
/// the group once it is no longer mixed, never while `disabled`; pressed,
/// VoiceOver goes back to the chosen option, and the product sets `mixed`
/// again.
///
/// `required` (decision 265, GAP-469): an answer is needed. The group is no
/// element VoiceOver stops on, so each of its options says "Required",
/// `requiredLabel`, after its name, as React's group says it on the way in,
/// and the mark is drawn after `label`; where a `KozmosFieldWrapper` around
/// the group draws the label, give it `required` too.
///
/// `label` (GAP-446) is drawn over the options, as a field's is, and names the
/// group to VoiceOver, once. `error`, a flag, or an `errorMessage` that says
/// something, draws the label in the danger text, and the message under the
/// group, read after the options. An option's ring is its own to put in error,
/// by its `error`, as on the web.
public struct KozmosRadioGroup<Content: View>: View {
    let content: Content
    let mixed: Bool
    let mixedLabel: String
    let onResetMixed: (() -> Void)?
    let resetMixedLabel: String
    let disabled: Bool
    let required: Bool
    let requiredLabel: String
    let label: String?
    let error: Bool
    let errorMessage: String?
    @AccessibilityFocusState private var chosenFocused: Bool
    @Environment(\.isEnabled) private var isEnabled

    public init(
        mixed: Bool = false,
        mixedLabel: String = KozmosMixedValue.label,
        onResetMixed: (() -> Void)? = nil,
        resetMixedLabel: String = KozmosMixedValue.resetLabel,
        disabled: Bool = false,
        required: Bool = false,
        requiredLabel: String = KozmosFieldState.requiredLabel,
        label: String? = nil,
        error: Bool = false,
        errorMessage: String? = nil,
        @ViewBuilder content: () -> Content
    ) {
        self.label = label
        self.error = error
        self.errorMessage = errorMessage
        self.required = required
        self.requiredLabel = requiredLabel
        self.content = content()
        self.mixed = mixed
        self.mixedLabel = mixedLabel
        self.onResetMixed = onResetMixed
        self.resetMixedLabel = resetMixedLabel
        self.disabled = disabled
    }

    private var showsReset: Bool {
        KozmosMixedValue.showsReset(mixed: mixed, onReset: onResetMixed, disabled: disabled || !isEnabled)
    }

    public var body: some View {
        // The same layout with its words or without, so an option keeps its
        // focus as an error comes and goes.
        KozmosFieldFrame(label: label, message: errorMessage, status: KozmosFieldState.inError(error, message: errorMessage) ? .error : .default,
                         required: required, labelSaid: false) {
            options
                .environment(\.kozmosRadioGroupMixed, mixed || showsReset ? KozmosRadioGroupMixed(mixed: mixed, chosenFocus: $chosenFocused) : nil)
                .kozmosNamedRegion(label)
            // A line under the options, as a field draws its reset.
            if mixed {
                KozmosMixedGroupLabel(mixedLabel)
            } else if showsReset {
                KozmosMixedReset(label: resetMixedLabel) {
                    // The reset goes as the group turns mixed again:
                    // VoiceOver goes to the option chosen, read in the
                    // group with its several values.
                    chosenFocused = true
                    onResetMixed?()
                }
            }
        }
    }

    private var options: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            content
        }
        .environment(\.kozmosRadioGroupRequired, required ? requiredLabel : nil)
        .environment(\.kozmosRadioGroupDisabled, disabled)
    }
}

private struct KozmosRadioGroupRequiredKey: EnvironmentKey {
    static let defaultValue: String? = nil
}

private struct KozmosRadioGroupDisabledKey: EnvironmentKey {
    static let defaultValue = false
}

extension EnvironmentValues {
    /// A disabled group's options are each disabled.
    var kozmosRadioGroupDisabled: Bool {
        get { self[KozmosRadioGroupDisabledKey.self] }
        set { self[KozmosRadioGroupDisabledKey.self] = newValue }
    }

    /// A required group's words for its options to say (GAP-469); nil when
    /// the group is not required.
    var kozmosRadioGroupRequired: String? {
        get { self[KozmosRadioGroupRequiredKey.self] }
        set { self[KozmosRadioGroupRequiredKey.self] = newValue }
    }
}

/// What a group with a mixed line tells its options (decision 191).
struct KozmosRadioGroupMixed {
    let mixed: Bool
    let chosenFocus: AccessibilityFocusState<Bool>.Binding
}

private struct KozmosRadioGroupMixedKey: EnvironmentKey {
    static let defaultValue: KozmosRadioGroupMixed? = nil
}

extension EnvironmentValues {
    var kozmosRadioGroupMixed: KozmosRadioGroupMixed? {
        get { self[KozmosRadioGroupMixedKey.self] }
        set { self[KozmosRadioGroupMixedKey.self] = newValue }
    }
}

/// How a radio option is drawn (GAP-158, decision 132): the ring and its
/// label, a card with an image or icon, a title and a description, or a tile,
/// an icon over a short title, for a grid of choices.
public enum KozmosRadioGroupItemVariant: Sendable {
    case `default`
    case card
    case tile
}

public struct KozmosRadioGroupItem<Media: View>: View {
    let value: String
    let label: String?
    let description: String?
    let variant: KozmosRadioGroupItemVariant
    private let optionDisabled: Bool
    let error: Bool
    let media: Media?
    /// Said "Required" (GAP-469), as is every option of a required group.
    let required: Bool
    let requiredLabel: String
    @Binding var selection: String
    @Environment(\.kozmosAnalytics) var trackEvent
    @Environment(\.kozmosRadioGroupMixed) private var group
    @Environment(\.kozmosRadioGroupRequired) private var groupRequired
    @Environment(\.kozmosRadioGroupDisabled) private var groupDisabled
    @Environment(\.isEnabled) private var isEnabled

    /// Its own, its group's, or from outside either.
    var disabled: Bool { optionDisabled || groupDisabled || !isEnabled }

    /// A card or tile with media: an image (a card's, drawn across its top)
    /// or an icon (a tile's, drawn over its title). The media is decoration:
    /// VoiceOver hears the title, then the description.
    public init(
        value: String,
        label: String? = nil,
        description: String? = nil,
        variant: KozmosRadioGroupItemVariant = .default,
        selection: Binding<String>,
        disabled: Bool = false,
        error: Bool = false,
        required: Bool = false,
        requiredLabel: String = KozmosFieldState.requiredLabel,
        @ViewBuilder media: () -> Media
    ) {
        self.required = required
        self.requiredLabel = requiredLabel
        self.value = value
        self.label = label
        self.description = description
        self.variant = variant
        self._selection = selection
        self.optionDisabled = disabled
        self.error = error
        self.media = media()
    }

    public var body: some View {
        Button(action: {
            trackEvent(KozmosAnalyticsEvent(eventName: "radio_selection_changed", component: "RadioGroup", properties: ["value": value]))
            selection = value
        }) {
            switch variant {
            case .default: defaultBody
            case .card: cardBody
            case .tile: tileBody
            }
        }
        // Disabled, it draws itself in the disabled colours: the plain style
        // drew those at half again.
        .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: Rectangle()))
        // The chosen radio is selected, as React's `aria-checked`: VoiceOver
        // heard only the name, and the state only the dot showed.
        .accessibilityAddTraits(isSelected ? .isSelected : [])
        // A card or tile is one radio with one name, its title, whatever
        // its media and description say; the description is read after it
        // as custom content, as React's is its `aria-describedby`. With no
        // title it has no name: an icon-only tile takes the caller's
        // .accessibilityLabel(_:).
        .kozmosControlDescription(label: label, description: description, nameFromLabel: variant != .default)
        // Required, its own or its group's, said after the name (GAP-469).
        .accessibilityHint(requiredWords ?? "")
        .disabled(disabled)
        // An untitled card or tile says so once in a debug build (GAP-158).
        .onAppear { KozmosUntitledOption.log(variant: variant, label: label) }
        .modifier(KozmosRadioResetFocus(focus: selection == value ? group?.chosenFocus : nil))
    }

    private var defaultBody: some View {
        HStack(alignment: description == nil ? .center : .top, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            mark
            KozmosControlText(label: label, description: description, labelColor: labelColor, disabled: disabled)
        }
        // A 44pt target, all of it hittable, with a label or without
        // one: a plain button's frame adds nothing without a content
        // shape, and the radio took a tap only on its ring and its
        // label's words. Without a label the mark stays at the leading
        // edge of its 44pt square.
        .frame(minWidth: 44, minHeight: 44, alignment: .leading)
        .contentShape(Rectangle())
    }

    /// The ring, and its dot when chosen.
    private var mark: some View {
        ZStack {
            Circle()
                .strokeBorder(controlColor, lineWidth: 1)
                .background(Circle().fill(groundColor))
                .frame(width: 20, height: 20)

            if isSelected {
                Circle()
                    .fill(dotColor)
                    .frame(width: 10, height: 10)
            }
        }
    }

    /// A card: its media across the top, then the ring beside the title and
    /// the description. Chosen, the edge turns theme 600 and 2pt and the dot
    /// shows, so the choice is never told by colour alone.
    private var cardBody: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing150) {
            if let media = media {
                media
                    // An icon given no colour of its own takes the theme's
                    // full ink, foreground/0, as a tile's and React's do.
                    // Left to the platform it was the system label colour,
                    // which on macOS is a translucent white, not Kozmos's.
                    .foregroundColor(titleColor)
                    .environment(\.kozmosIconHostInk, titleColor)
                    // A card's is a picture: dimmed, for it has no grey of ours.
                    .kozmosPicture(disabled: disabled)
                    .frame(maxWidth: .infinity)
                    // Concentric with the card: its radius less its 12
                    // inset (docs/nested-radius.md), 20 - 12 = 8.
                    .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusContainer - KozmosDimensions.primitivesLayoutSpacing150, style: .continuous))
                    .accessibilityHidden(true)
            }
            HStack(alignment: .top, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                mark
                titleAndDescription(alignment: .leading)
                Spacer(minLength: 0)
            }
        }
        .padding(KozmosDimensions.primitivesLayoutSpacing150)
        .frame(maxWidth: .infinity, minHeight: 44, alignment: .topLeading)
        .background(ground)
        .overlay(edge)
        .contentShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusContainer, style: .continuous))
    }

    /// A tile: the icon over the title, centred. Chosen, the edge turns
    /// theme 600 and 2pt and a check badge shows at the top trailing corner.
    private var tileBody: some View {
        // 4 between them all, as React's (GAP-561).
        VStack(spacing: KozmosDimensions.primitivesLayoutSpacing50) {
            if let media = media {
                media
                    .foregroundColor(iconColor)
                    .environment(\.kozmosIconHostInk, iconColor)
                    .accessibilityHidden(true)
            }
            titleAndDescription(alignment: .center)
        }
        .padding(KozmosDimensions.primitivesLayoutSpacing150)
        // At least 96, as React's min-h-24 and Figma's tile.
        .frame(maxWidth: .infinity, minHeight: 96)
        .background(ground)
        .overlay(edge)
        .overlay(alignment: .topTrailing) {
            if isSelected {
                checkBadge
                    .padding(KozmosDimensions.primitivesLayoutSpacing100)
            }
        }
        .contentShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusContainer, style: .continuous))
    }

    private func titleAndDescription(alignment: HorizontalAlignment) -> some View {
        let textAlignment: TextAlignment = alignment == .center ? .center : .leading
        return VStack(alignment: alignment, spacing: KozmosDimensions.primitivesLayoutSpacing50) {
            if let label = label {
                Text(label)
                    .kozmosFont(.small, weight: .medium)
                    .foregroundColor(titleColor)
                    .multilineTextAlignment(textAlignment)
            }
            if let description = description {
                // Under a tile's short title 12 on 16, as React's; a card's
                // is a control's own.
                KozmosControlDescriptionText(description, disabled: disabled, step: variant == .tile ? .caption : .small,
                                             alignment: textAlignment)
            }
        }
        .fixedSize(horizontal: false, vertical: true)
    }

    /// The card's and tile's edge: the subtle border, or chosen theme 600
    /// at 2pt, drawn inside the box so the choice moves nothing. Disabled,
    /// the pale line at 1, chosen or not.
    private var edge: some View {
        RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusContainer, style: .continuous)
            .strokeBorder(edgeColor, lineWidth: isSelected && !disabled ? 2 : 1)
    }

    private var ground: some View {
        RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusContainer, style: .continuous)
            .fill(groundColor)
    }

    /// The page's own ground; the disabled fill where the choice is a
    /// disabled one.
    private var groundColor: Color {
        disabled && isSelected ? KozmosDisabledLook.fill : KozmosColors.primitivesColorsBackground0
    }

    private var checkBadge: some View {
        ZStack {
            Circle()
                .fill(badgeColor)
            KozmosPartMark("check", size: 14)
                .foregroundColor(disabled ? KozmosDisabledLook.ink : KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle)
        }
        .frame(width: 20, height: 20)
        .accessibilityHidden(true)
    }

    private var edgeColor: Color {
        if disabled { return KozmosDisabledLook.edge }
        if error { return KozmosColors.primitivesColorsEmotionalDanger600 }
        return isSelected ? KozmosColors.primitivesColorsTheme600 : KozmosColors.semanticsBorderSubtle
    }

    private var badgeColor: Color {
        if disabled { return KozmosDisabledLook.raised }
        return error ? KozmosColors.primitivesColorsEmotionalDanger600 : KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle
    }

    private var iconColor: Color {
        if disabled { return KozmosDisabledLook.ink }
        return isSelected ? KozmosColors.primitivesColorsTheme600 : KozmosInk.default
    }

    private var titleColor: Color {
        disabled ? KozmosDisabledLook.ink : KozmosInk.default
    }

    /// What it says while an answer is needed: its own words, else its
    /// group's (GAP-469).
    var requiredWords: String? {
        required ? requiredLabel : groupRequired
    }

    /// Chosen, unless the group is mixed: then none is (decision 191).
    var isSelected: Bool {
        selection == value && group?.mixed != true
    }

    /// Decision 59: the ring is a border on the surface, theme 600, as
    /// React's; the dot is a fill, the theme fill, theme 500 in both themes.
    private var controlColor: Color {
        if disabled { return KozmosDisabledLook.edge }
        if error { return KozmosColors.primitivesColorsEmotionalDanger600 }
        return isSelected ? KozmosColors.primitivesColorsTheme600 : KozmosColors.semanticsBorderInput
    }

    /// In error, the danger text role, as React's
    /// `aria-checked:text-destructive-text` is (decision 256): it was danger
    /// 600. The ring stays danger 600, `border-destructive`.
    private var dotColor: Color {
        if disabled { return KozmosDisabledLook.quietInk }
        return error ? KozmosColors.semanticsEmotionDangerText : KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle
    }

    private var labelColor: Color {
        if disabled { return KozmosDisabledLook.ink }
        if error { return KozmosColors.semanticsEmotionDangerText }
        // Full ink, foreground/0, as React's text-foreground label is: every
        // control's label is the same colour on every platform (11 Nov).
        return KozmosInk.default
    }
}


public extension KozmosRadioGroupItem where Media == EmptyView {
    /// An option with no media: the ring and its label, or a card or tile
    /// of words only.
    init(
        value: String,
        label: String? = nil,
        description: String? = nil,
        variant: KozmosRadioGroupItemVariant = .default,
        selection: Binding<String>,
        disabled: Bool = false,
        error: Bool = false,
        required: Bool = false,
        requiredLabel: String = KozmosFieldState.requiredLabel
    ) {
        self.value = value
        self.label = label
        self.description = description
        self.variant = variant
        self._selection = selection
        self.optionDisabled = disabled
        self.error = error
        self.required = required
        self.requiredLabel = requiredLabel
        self.media = nil
    }
}

/// Where VoiceOver goes back to after a group's reset: the chosen option.
/// Set only in a group offering one, so an option elsewhere is the view it
/// always was (an accessibility focus binding keeps `ImageRenderer` from
/// drawing a view at all).
private struct KozmosRadioResetFocus: ViewModifier {
    let focus: AccessibilityFocusState<Bool>.Binding?

    func body(content: Content) -> some View {
        if let focus {
            content.accessibilityFocused(focus)
        } else {
            content
        }
    }
}
