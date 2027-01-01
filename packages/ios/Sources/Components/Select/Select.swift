import SwiftUI

/// The closed field's form, as React's `SelectTrigger` `variant` (decision
/// 151, CLOUD-UI-009).
public enum KozmosSelectVariant: Equatable, Sendable, CaseIterable {
    /// The bordered field, as it always was.
    case `default`
    /// No edge and no fill at rest, as wide as its value and chevron, the
    /// hover fill while pressed: the map's level control, in a card of its
    /// own under the building's name. In error it still draws the red edge.
    case ghost
}

/// A ghost trigger's press: the hover fill behind the label, at the
/// control radius, as React's ghost trigger takes it under the pointer and
/// while open.
struct KozmosSelectGhostPressStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .background(
                RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                    .fill(configuration.isPressed ? KozmosColors.semanticsHoverFill : Color.clear)
            )
    }
}

public struct KozmosSelect<Trigger: View, Content: View>: View {
    let trigger: Trigger
    let content: Content
    /// The field stands for several values that differ (GAP-153). The
    /// trigger draws it (KozmosSelectField does); the Select offers the
    /// reset under it once it is no longer mixed.
    let mixed: Bool
    let disabled: Bool
    let onResetMixed: (() -> Void)?
    let resetMixedLabel: String
    /// Why the field is in error, said under the trigger in the danger text
    /// role and on the trigger to VoiceOver, after its value (GAP-377,
    /// GAP-394).
    let errorMessage: String?
    /// Said "Required" on the trigger (decision 265, GAP-469).
    let required: Bool
    let requiredLabel: String
    /// A ghost trigger's Menu draws the hover fill while pressed.
    var ghost = false
    @AccessibilityFocusState private var fieldAccessibilityFocused: Bool

    /// `errorMessage` is said under the trigger, in the danger text role
    /// (decision 255), and VoiceOver hears it on the trigger, after its
    /// value, as React's `error` words are tied to its trigger (GAP-377). A custom
    /// trigger draws its own edge.
    public init(
        mixed: Bool = false,
        disabled: Bool = false,
        onResetMixed: (() -> Void)? = nil,
        resetMixedLabel: String = KozmosMixedValue.resetLabel,
        errorMessage: String? = nil,
        required: Bool = false,
        requiredLabel: String = KozmosFieldState.requiredLabel,
        @ViewBuilder trigger: () -> Trigger,
        @ViewBuilder content: () -> Content
    ) {
        self.required = required
        self.requiredLabel = requiredLabel
        self.trigger = trigger()
        self.content = content()
        self.mixed = mixed
        self.disabled = disabled
        self.onResetMixed = onResetMixed
        self.resetMixedLabel = resetMixedLabel
        self.errorMessage = errorMessage
    }

    /// The message drawn under the trigger: none when it says nothing.
    var shownMessage: String? { errorMessage.flatMap { $0.isEmpty ? nil : $0 } }

    /// The trigger's hint: "Required".
    var triggerHint: String { KozmosFieldState.hint(required: required, requiredLabel: requiredLabel) }

    public var body: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing75) {
            menu
                .disabled(disabled)
                .kozmosSelectHint(triggerHint)
                .kozmosFieldError(shownMessage)
                // Its own closed field is named by a wrapper's hidden label; an
                // app's trigger has its own words (GAP-493).
                .preference(key: KozmosHiddenLabelTaken.self, value: (trigger as? KozmosSelectField).map { ($0.label ?? "").isEmpty && $0.inPanel == nil } ?? false)
                .accessibilityFocused($fieldAccessibilityFocused)

            if KozmosMixedValue.showsReset(mixed: mixed, onReset: onResetMixed, disabled: disabled) {
                KozmosMixedReset(label: resetMixedLabel) {
                    // The reset goes as the field turns mixed again: VoiceOver
                    // goes to the field, which says its several values.
                    fieldAccessibilityFocused = true
                    onResetMixed?()
                }
            }

            if let shownMessage {
                // Under the trigger, as React's FieldWrapper says it.
                Text(shownMessage)
                    .kozmosFont(.small)
                    .foregroundColor(KozmosFieldFrame<EmptyView>.messageColor(status: .error))
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
    }
}

extension KozmosSelect {
    /// The field and nothing round it, as iOS draws it: a Mac drew AppKit's
    /// pull-down button, 24 tall, in place of the default field.
    @ViewBuilder var menu: some View {
        // An option asks whether the field is mixed, where any choice is new.
        let content = content.environment(\.kozmosSelectIsMixed, mixed)
        if ghost {
            Menu { content } label: { trigger }
                .kozmosMenuTriggerStyle(KozmosSelectGhostPressStyle())
        } else {
            Menu { content } label: { trigger }
                .kozmosMenuTriggerStyle(hoverShape: RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
        }
    }
}

public extension KozmosSelect where Trigger == KozmosSelectField {
    /// A Select whose trigger is the closed field, as React's `SelectTrigger`
    /// and Compose's `KozmosSelectTrigger` draw it: the choice's words, or
    /// the placeholder until there is one, or, mixed, the mixed label.
    ///
    /// In error as React's `error` is, a flag or words (GAP-377): `error`,
    /// the danger edge alone, or an `errorMessage` that says something, the
    /// danger edge and the words under the trigger, in the danger text role,
    /// which VoiceOver hears on the trigger.
    init(
        value: String?,
        placeholder: String,
        label: String? = nil,
        disabled: Bool = false,
        error: Bool = false,
        errorMessage: String? = nil,
        mixed: Bool = false,
        mixedLabel: String = KozmosMixedValue.label,
        onResetMixed: (() -> Void)? = nil,
        resetMixedLabel: String = KozmosMixedValue.resetLabel,
        variant: KozmosSelectVariant = .default,
        required: Bool = false,
        requiredLabel: String = KozmosFieldState.requiredLabel,
        @ViewBuilder content: () -> Content
    ) {
        self.init(
            mixed: mixed,
            disabled: disabled,
            onResetMixed: onResetMixed,
            resetMixedLabel: resetMixedLabel,
            errorMessage: errorMessage,
            required: required,
            requiredLabel: requiredLabel,
            trigger: {
                KozmosSelectField(
                    value: value, placeholder: placeholder, label: label,
                    disabled: disabled, error: KozmosFieldState.inError(error, message: errorMessage),
                    mixed: mixed, mixedLabel: mixedLabel,
                    variant: variant, required: required
                )
            },
            content: content
        )
        self.ghost = variant == .ghost
    }
}

/// The closed field a KozmosSelect opens from: Figma's Select, which is its
/// Text-Input with a caret. 44 high with the control radius, the input
/// border on background/0, 12 in at each end; the choice in the field's
/// words, or the placeholder in foreground/400 until there is one, or, mixed
/// (GAP-153), the mixed label in the placeholder's colour; a chevron at the
/// end. In error it is edged in danger/600 and its label is the danger text
/// role, its value as at rest (decision 255); disabled, it is the disabled
/// fill with grey words and chevron (decision 301), its label and its edge as
/// enabled, the input border at rest and danger/600 in error. `label`, as KozmosInput's, is drawn over the
/// field and names it: VoiceOver reads one element, the property's name, then
/// its value, the choice, the placeholder or the mixed label.
public struct KozmosSelectField: View {
    let value: String?
    let placeholder: String
    let label: String?
    let disabled: Bool
    let error: Bool
    let mixed: Bool
    let mixedLabel: String
    let variant: KozmosSelectVariant
    /// FieldWrapper's mark beside the label (GAP-469); the Select says
    /// "Required" on its trigger.
    let required: Bool
    @Environment(\.kozmosHiddenFieldLabel) private var hiddenLabel
    /// The colour picker's panel's two: 36 tall as its value boxes are, this
    /// far in at each end, and named with no label drawn. Read only, its
    /// words are at full strength.
    struct InPanel {
        let name: String
        var inset = KozmosDimensions.primitivesLayoutSpacing150
        var readOnly = false
    }
    var inPanel: InPanel?
    /// KozmosTreeSelect's (GAP-322): the names down to the choice, with a mark
    /// between them; and its name, as the part draws the label over its
    /// description. Read only, it has a read-only field's grey.
    struct InTree {
        let names: [String]
        let name: String?
        let readOnly: Bool
    }
    var inTree: InTree?

    private var isReadOnly: Bool { inPanel?.readOnly ?? inTree?.readOnly ?? false }

    public init(
        value: String?,
        placeholder: String,
        label: String? = nil,
        disabled: Bool = false,
        error: Bool = false,
        mixed: Bool = false,
        mixedLabel: String = KozmosMixedValue.label,
        variant: KozmosSelectVariant = .default,
        required: Bool = false
    ) {
        self.required = required
        self.variant = variant
        self.value = value
        self.placeholder = placeholder
        self.label = label
        self.disabled = disabled
        self.error = error
        self.mixed = mixed
        self.mixedLabel = mixedLabel
    }

    /// The words the field shows: mixed, the mixed label; else the choice,
    /// or the placeholder until there is one.
    var shownText: String {
        mixed ? mixedLabel : (value ?? placeholder)
    }

    /// Whether the words are the placeholder's, not a choice.
    var showsPlaceholder: Bool { mixed || value == nil }

    public var body: some View {
        // Named only when given a label: an empty name hides nothing VoiceOver
        // would say, but it is no name either.
        if let label = label ?? inPanel?.name ?? inTree?.name ?? hiddenLabel {
            column.accessibilityLabel(label)
        } else {
            column
        }
    }

    private var column: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing75) {
            if let label {
                KozmosFieldLabel(text: label, required: required, color: labelColor)
            }
            field
        }
        .accessibilityElement(children: .ignore)
        .accessibilityValue(shownText)
    }

    /// The field's fill: none on a ghost, else the field's, enabled or
    /// disabled.
    var fillColor: Color {
        if variant == .ghost { return .clear }
        return KozmosFieldLook.fill(disabled: disabled, readOnly: isReadOnly)
    }

    /// The field's edge: danger/600 in error, whatever the form; none on a
    /// ghost; else the input border.
    var edgeColor: Color {
        if error { return KozmosColors.primitivesColorsEmotionalDanger600 }
        return variant == .ghost ? .clear : KozmosColors.semanticsBorderInput
    }

    private var field: some View {
        HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            words
                .kozmosFont(.small)
                .foregroundColor(textColor)
                .kozmosLines()
                // A ghost is as wide as its value and chevron; the field
                // takes the row.
                .frame(maxWidth: variant == .ghost ? nil : .infinity, alignment: .leading)
            KozmosPartMark("chevron-down", size: 16, growsWith: .footnote, upTo: KozmosPartMark.boxLimit)
                .foregroundColor(placeholderColor)
        }
        .padding(.horizontal, inPanel?.inset ?? KozmosDimensions.primitivesLayoutSpacing150)
        // 44 tall, and taller where the reader's text is.
        .frame(minHeight: inPanel == nil ? 44 : 36)
        .background(fillColor)
        .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
        .overlay(
            RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                .strokeBorder(edgeColor, lineWidth: 1)
        )
        .fixedSize(horizontal: variant == .ghost, vertical: false)
    }

    @ViewBuilder private var words: some View {
        if let inTree, !inTree.names.isEmpty {
            KozmosTreePath(names: inTree.names)
        } else {
            Text(shownText)
        }
    }

    private var placeholderColor: Color {
        KozmosFieldLook.muted(disabled: disabled || isReadOnly)
    }

    /// The label: the danger text role in error, as every field's label in a
    /// status is (decision 255); disabled or not, as React's label is.
    private var labelColor: Color {
        error ? KozmosColors.semanticsEmotionDangerText : KozmosInk.default
    }

    /// The value, or the placeholder: as at rest in error (decision 255).
    private var textColor: Color {
        showsPlaceholder ? KozmosFieldLook.muted(disabled: disabled) : KozmosFieldLook.words(disabled: disabled)
    }
}

/// One option. With a `count` (GAP-164), the count is the menu item's
/// subtitle: the system menu draws only text and images, so it is the
/// number under the label, not a drawn Counter. VoiceOver reads it with the
/// label, "Gates, 12", where the menu alone reads a subtitle's item by its
/// title. The count is never part of `label`, so a trigger that shows the
/// chosen option's `label` does not repeat it. Unset, the option is drawn
/// and read as it always was.
///
/// The count is written once, in the reader's own number format, grouped
/// ("1,234" in English, "1.234" in German), and the drawn subtitle and the
/// spoken name both take that one string, as React and Compose do.
///
/// Chosen or not, an option with a count is the same item, a title and a
/// subtitle; only the checkmark, the item's image, comes and goes. The menu
/// starts the subtitle where it starts the title, so a count never moves
/// when the choice does.
///
/// `disabled` (GAP-451): the option is listed and cannot be chosen. The menu
/// draws it in the system's own grey, and VoiceOver says it is dimmed.
///
/// Choosing the option already chosen closes the menu and tells the app
/// nothing, as React's Select (GAP-617). In a mixed Select every option is
/// told: what `selection` holds there is one of several values.
public struct KozmosSelectItem: View {
    let value: String
    let label: String
    let count: Int?
    let disabled: Bool
    @Binding var selection: String
    @Environment(\.kozmosAnalytics) var trackEvent
    @Environment(\.kozmosSelectIsMixed) private var isMixed
    
    public init(value: String, label: String, count: Int? = nil, selection: Binding<String>, disabled: Bool = false) {
        self.disabled = disabled
        self.value = value
        self.label = label
        self.count = count
        self._selection = selection
    }

    /// The count as it is drawn and read: locale-grouped.
    var countText: String? { count.map { $0.formatted() } }
    
    public var body: some View {
        Button(action: {
            guard isMixed || selection != value else { return }
            trackEvent(KozmosAnalyticsEvent(eventName: "select_value_changed", component: "Select", properties: ["value": value]))
            selection = value
        }) {
            if let countText {
                // Not in an HStack: a menu keeps a stack's first Text and
                // drops the rest, where it draws a second Text as the
                // subtitle.
                Text(label)
                Text(countText)
                if selection == value {
                    Image(systemName: "checkmark")
                }
            } else {
                HStack {
                    Text(label)
                    if selection == value {
                        Image(systemName: "checkmark")
                    }
                }
            }
        }
        .disabled(disabled)
        .modifier(KozmosSelectItemCountLabel(label: label, countText: countText))
    }
}

extension View {
    /// Select's hint, only where it says something: "Required". An
    /// empty `.accessibilityHint` is still a hint, and set on the menu it
    /// replaced a hint set on the trigger inside it, as LanguageSwitcher
    /// sets "Changing language…" (CI, 19 Dec 2026). From iOS 18
    /// `isEnabled: false` leaves the trigger's hint and the menu's identity
    /// as they are. Before it SwiftUI has no way to set no hint but to leave
    /// the modifier out, so there the menu is drawn anew when its message
    /// first says something; a closed menu loses nothing by it.
    @ViewBuilder fileprivate func kozmosSelectHint(_ hint: String) -> some View {
        if #available(iOS 18.0, macOS 15.0, macCatalyst 18.0, *) {
            accessibilityHint(Text(verbatim: hint), isEnabled: !hint.isEmpty)
        } else if hint.isEmpty {
            self
        } else {
            accessibilityHint(Text(verbatim: hint))
        }
    }
}

private struct KozmosSelectIsMixedKey: EnvironmentKey {
    static let defaultValue = false
}

extension EnvironmentValues {
    /// Whether the Select round an option stands for several values.
    var kozmosSelectIsMixed: Bool {
        get { self[KozmosSelectIsMixedKey.self] }
        set { self[KozmosSelectIsMixedKey.self] = newValue }
    }
}

/// The label and count as one name, "Gates, 12", only where there is a
/// count: an option without one keeps the name the menu gives it.
private struct KozmosSelectItemCountLabel: ViewModifier {
    let label: String
    let countText: String?

    func body(content: Content) -> some View {
        if let countText {
            content.accessibilityLabel("\(label), \(countText)")
        } else {
            content
        }
    }
}

#Preview("In error, with words") {
    VStack(spacing: 24) {
        KozmosSelect(value: nil, placeholder: "Choose a floor", label: "Floor", error: true) {
            KozmosSelectItem(value: "l2", label: "Level 2", selection: .constant(""))
        }
        KozmosSelect(value: nil, placeholder: "Choose a floor", label: "Floor",
                     errorMessage: "Choose the floor the room is on.") {
            KozmosSelectItem(value: "l2", label: "Level 2", selection: .constant(""))
        }
    }
    .padding()
}
