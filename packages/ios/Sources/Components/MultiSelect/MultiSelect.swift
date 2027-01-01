import SwiftUI

/// Picks several of its options.
///
/// `maxSelected` (GAP-439) is how many may be chosen: once they are, every
/// other is disabled, and can be chosen again when one is let go. VoiceOver
/// hears `maxSelectedLabel`, given the limit, politely and once, as the choice
/// reaches it, whoever made it; never as the field appears.
///
/// `filterOption` says whether an option is listed for what is typed, given
/// the text as it stands. Left out, one is whose label, value or description
/// holds it, its case and the spaces round it aside.
public struct KozmosMultiSelect: View {
    @Binding public var selectedValues: [String]
    /// The text the app holds, or none: then the field holds its own, as
    /// React's does (GAP-643).
    private let heldText: Binding<String>?
    @State private var ownText = ""
    /// What the visitor has typed.
    public var searchValue: String {
        get { heldText?.wrappedValue ?? ownText }
        nonmutating set {
            if let heldText { heldText.wrappedValue = newValue } else { ownText = newValue }
        }
    }
    public let options: [KozmosListboxOption]
    public let label: String?
    public let placeholder: String
    public let disabled: Bool
    public let readOnly: Bool
    public let status: KozmosInputStatus
    public let error: Bool
    public let helperText: String?
    public let errorMessage: String?
    /// Said on the field while read only (GAP-235).
    let readOnlyLabel: String
    /// Said on the field while required, with the mark beside the label
    /// (decision 265, GAP-469).
    public let required: Bool
    let requiredLabel: String
    public let emptyText: String
    public let clearable: Bool
    /// The field stands for several values that differ (GAP-153, GAP-255).
    /// `KozmosMixedValue` has the whole of it.
    public let mixed: Bool
    public let mixedLabel: String
    public let onResetMixed: (() -> Void)?
    public let resetMixedLabel: String
    public let maxSelected: Int?
    let maxSelectedLabel: (Int) -> String
    let filterOption: ((KozmosListboxOption, String) -> Bool)?

    @State private var internalOpen: Bool
    /// The limit as it was last drawn, and whether it was said.
    @State private var limitSeen: KozmosMultiSelectLimit?
    @State private var limitSaid = false
    @FocusState private var fieldFocused: Bool
    @AccessibilityFocusState private var fieldAccessibilityFocused: Bool
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.kozmosAnalytics) private var trackEvent

    /// Drawn disabled: by its own argument, or from outside it.
    private var drawsDisabled: Bool { disabled || !isEnabled }

    /// Shown only while the field can be used: a disabled or read-only
    /// field shows no list, and closes it, as React's and Combobox's do.
    private var isOpen: Bool { internalOpen && !disabled && !readOnly }

    public init(
        selectedValues: Binding<[String]> = .constant([]),
        searchValue: Binding<String>? = nil,
        options: [KozmosListboxOption],
        label: String? = nil,
        placeholder: String = "Select options",
        disabled: Bool = false,
        readOnly: Bool = false,
        status: KozmosInputStatus = .default,
        error: Bool = false,
        helperText: String? = nil,
        errorMessage: String? = nil,
        emptyText: String = "No results found",
        clearable: Bool = true,
        defaultOpen: Bool = false,
        mixed: Bool = false,
        mixedLabel: String = KozmosMixedValue.label,
        onResetMixed: (() -> Void)? = nil,
        resetMixedLabel: String = KozmosMixedValue.resetLabel,
        readOnlyLabel: String = KozmosFieldState.readOnlyLabel,
        required: Bool = false,
        requiredLabel: String = KozmosFieldState.requiredLabel,
        maxSelected: Int? = nil,
        maxSelectedLabel: @escaping (Int) -> String = { "Limit of \($0) reached" },
        filterOption: ((KozmosListboxOption, String) -> Bool)? = nil
    ) {
        self.maxSelected = maxSelected
        self.maxSelectedLabel = maxSelectedLabel
        self.filterOption = filterOption
        self.readOnlyLabel = readOnlyLabel
        self.required = required
        self.requiredLabel = requiredLabel
        self._selectedValues = selectedValues
        self.heldText = searchValue
        self.options = options
        self.label = label
        self.placeholder = placeholder
        self.disabled = disabled
        self.readOnly = readOnly
        self.status = status
        self.error = error
        self.helperText = helperText
        self.errorMessage = errorMessage
        self.emptyText = emptyText
        self.clearable = clearable
        self._internalOpen = State(initialValue: defaultOpen)
        self.mixed = mixed
        self.mixedLabel = mixedLabel
        self.onResetMixed = onResetMixed
        self.resetMixedLabel = resetMixedLabel
    }

    /// "Required", then "Read only" (GAP-235, GAP-469).
    var fieldHint: String {
        KozmosFieldState.hint(readOnly: readOnly, readOnlyLabel: readOnlyLabel, required: required, requiredLabel: requiredLabel)
    }

    /// The error's words, said on the field (GAP-394).
    var fieldError: String? { KozmosFieldState.errorWords(inError: effectiveStatus == .error, message: errorMessage) }

    public var body: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing75) {
            if let label = label {
                KozmosFieldLabel(text: label, required: required, color: labelColor)
            }

            HStack(spacing: 0) {
                // The typing line follows the last chip and wraps with them.
                KozmosChipFieldLayout(typingWraps: !(drawsDisabled || readOnly) || !searchValue.isEmpty) {
                    ForEach(selectedOptions) { option in
                        KozmosChip(
                            text: option.label,
                            size: .sm,
                            selected: true,
                            disabled: drawsDisabled || readOnly,
                            onRemove: { remove(option.value) }
                        )
                        .readOnly(readOnly && !drawsDisabled)
                        .inField(onPress: pressField)
                    }
                    typingLine
                        .padding(.leading, KozmosChipFieldLayout.typingInset)
                }
                .padding(.leading, KozmosChipFieldLayout.padding)
                .padding(.vertical, KozmosChipFieldLayout.padding)
                // The room round the chips and the typing line is the field's.
                .background {
                    Color.clear
                        .contentShape(Rectangle())
                        .onTapGesture(perform: pressField)
                        .accessibilityHidden(true)
                }

                // The clear and the chevron, 44 targets at the field's end,
                // beside the middle of its rows, as Combobox's are.
                // Mixed, there is no choice to clear.
                if clearable && !shownValues.isEmpty && !disabled && !readOnly {
                    Button(action: clearSelection) {
                        // Pointr's x-close at 16, as the web's (decision 253).
                        KozmosCloseMark(size: 16)
                            .frame(minWidth: 44, minHeight: 44)
                            .contentShape(Rectangle())
                    }
                    .buttonStyle(KozmosFieldAction.style)
                    .foregroundColor(KozmosFieldLook.muted(disabled: drawsDisabled))
                    .accessibilityLabel("Clear selected options")
                }

                Button(action: toggleOpen) {
                    KozmosPartMark("chevron-down", size: 16, growsWith: .subheadline)
                        .rotationEffect(.degrees(isOpen ? 180 : 0))
                        .frame(minWidth: 44, minHeight: 44)
                        .contentShape(Rectangle())
                }
                .buttonStyle(KozmosFieldAction.style)
                .disabled(disabled || readOnly)
                .foregroundColor(KozmosFieldLook.muted(disabled: drawsDisabled || readOnly))
                .accessibilityLabel(isOpen ? "Close options" : "Open options")
            }
            // 44 tall with one row of chips or none, and taller by a row.
            .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
            .background(fieldBackgroundColor)
            .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
            .overlay(
                RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                    .strokeBorder(fieldBorderColor, lineWidth: 1)
            )
            .kozmosOverKeyboard(fieldFocused)

            if isOpen {
                if listedOptions.isEmpty {
                    Text(emptyText)
                        .kozmosFont(.small)
                        .foregroundColor(KozmosColors.primitivesColorsForeground400)
                        // Its words start where an option's would.
                        .padding(KozmosOptionPanel.inset + KozmosDimensions.primitivesLayoutSpacing150)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .kozmosOptionPanel()
                } else {
                    KozmosListbox(
                        options: listedOptions,
                        selectedValues: listSelection,
                        multiple: true,
                        disabled: disabled || readOnly,
                        maxHeight: 256
                    ) { values, option in
                        searchValue = ""
                        internalOpen = true
                        if values.contains(option.value) {
                            trackEvent(KozmosAnalyticsEvent(eventName: "option_selected", component: "MultiSelect", properties: ["value": option.value]))
                        } else {
                            tellRemoved(option.value)
                        }
                    }
                    .openedByField()
                }
            }

            if KozmosMixedValue.showsReset(mixed: mixed, onReset: onResetMixed, disabled: disabled, readOnly: readOnly) {
                KozmosMixedReset(label: resetMixedLabel, action: resetMixed)
            }

            if let supportingText = supportingText, !supportingText.isEmpty {
                Text(supportingText)
                    .kozmosFont(.small)
                    .foregroundColor(supportingTextColor)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        // Closed while it cannot be used, from its first appearance and
        // whenever it stops being usable, so it does not open by itself when
        // it is usable again: React's closes on mount and on change, through
        // an effect. `onChange` does not run on appearance, so a field that
        // started disabled or read-only with `defaultOpen` stayed open
        // underneath its hidden list.
        .onAppear {
            if disabled || readOnly { internalOpen = false }
            limitSeen = limit
        }
        .onChange(of: disabled || readOnly) { locked in
            if locked { internalOpen = false }
        }
        .onChange(of: limit) { now in
            let says = now.isSaid(after: limitSeen ?? now, said: limitSaid)
            limitSeen = now
            limitSaid = now.isReached && (limitSaid || says)
            if says, let words = now.words { KozmosVoiceOver.say(words, true) }
        }
        .kozmosSaysAsItComes(isOpen && listedOptions.isEmpty ? emptyText : nil)
    }

    /// The field's text, after the chips.
    @ViewBuilder private var typingLine: some View {
        // Mixed (GAP-255), the mixed label is the empty field's placeholder,
        // which VoiceOver reads with it, once.
        // Read only (decision 222): drawn read only, not disabled: its
        // placeholder at full strength, said read only; its chips are as
        // React's.
        if readOnly && !drawsDisabled {
            KozmosReadOnlyValue(
                text: "",
                placeholder: mixed ? mixedLabel : (shownValues.isEmpty ? placeholder : ""),
                textColor: textColor,
                placeholderColor: KozmosColors.primitivesColorsForeground400,
                alignment: .leading,
                accessibilityName: label ?? placeholder,
                hint: fieldHint,
                error: fieldError,
                labelled: !(label ?? "").isEmpty
            )
            .accessibilityFocused($fieldAccessibilityFocused)
            .kozmosFont(.small, lineBox: false)
            .frame(minHeight: 44)
        } else {
            TextField("", text: heldText ?? $ownText,
                      prompt: .kozmosHint(mixed ? mixedLabel : (shownValues.isEmpty ? placeholder : ""), disabled: drawsDisabled))
                .kozmosWordsAtStart()
                .focused($fieldFocused)
                .accessibilityFocused($fieldAccessibilityFocused)
                .disabled(disabled || readOnly)
                // Named by its label, never by its hint (GAP-492).
                .modifier(KozmosFieldName(label: label))
                // Required, read only and in error, said on the field
                // (GAP-235, GAP-236, GAP-469).
                .accessibilityHint(fieldHint)
                .kozmosFieldError(fieldError)
                .kozmosFont(.small, lineBox: false)
                .foregroundColor(textColor)
                .frame(minHeight: 44)
                .kozmosFieldPress(pressField)
                .onChange(of: searchValue) { _ in
                    if !disabled && !readOnly { internalOpen = true }
                }
        }
    }

    /// The choices the field shows and the list checks: mixed, none.
    var shownValues: [String] { mixed ? [] : selectedValues }

    /// The list's selection. Mixed, it starts from none, so a choice writes
    /// that option alone, never the values the field hid with it: the
    /// product writes it over every feature's own, and clears `mixed`.
    var listSelection: Binding<[String]> {
        Binding(get: { shownValues }, set: { selectedValues = $0 })
    }

    /// Back to the several values: the query goes, the list closes, and
    /// VoiceOver goes to the field, which says its several values.
    private func resetMixed() {
        searchValue = ""
        internalOpen = false
        fieldAccessibilityFocused = true
        onResetMixed?()
    }

    private var selectedOptions: [KozmosListboxOption] {
        shownValues.compactMap { value in options.first { $0.value == value } }
    }

    private var limit: KozmosMultiSelectLimit {
        KozmosMultiSelectLimit(words: maxSelected.map(maxSelectedLabel), isReached: maxSelected.map { shownValues.count >= $0 } ?? false)
    }

    /// The options listed; at the limit, those not chosen disabled.
    var listedOptions: [KozmosListboxOption] {
        let listed = KozmosListboxOption.byGroup(filteredOptions, all: options)
        guard limit.isReached else { return listed }
        return listed.map { option in
            guard !shownValues.contains(option.value) else { return option }
            return KozmosListboxOption(value: option.value, label: option.label, description: option.description, disabled: true,
                                       media: option.media, trailing: option.trailing, group: option.group)
        }
    }

    private var filteredOptions: [KozmosListboxOption] {
        if let filterOption { return options.filter { filterOption($0, searchValue) } }
        let query = searchValue.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !query.isEmpty else { return options }
        return options.filter { option in
            option.label.lowercased().contains(query)
                || option.value.lowercased().contains(query)
                || (option.description?.lowercased().contains(query) ?? false)
        }
    }

    private func remove(_ value: String) {
        selectedValues.removeAll { $0 == value }
        tellRemoved(value)
    }

    private func tellRemoved(_ value: String) {
        trackEvent(KozmosAnalyticsEvent(eventName: "option_removed", component: "MultiSelect", properties: ["value": value]))
    }

    private func clearSelection() {
        selectedValues = []
        searchValue = ""
        internalOpen = false
        trackEvent(KozmosAnalyticsEvent(eventName: "selection_cleared", component: "MultiSelect", properties: [:]))
    }

    /// A press anywhere in the field's box opens the list, with the keyboard.
    private func pressField() {
        guard !drawsDisabled, !readOnly else { return }
        fieldFocused = true
        internalOpen = true
    }

    private func toggleOpen() {
        guard !disabled, !readOnly else { return }
        internalOpen.toggle()
    }

    private var effectiveStatus: KozmosInputStatus {
        error ? .error : status
    }

    private var supportingText: String? {
        errorMessage ?? helperText
    }

    private var fieldBackgroundColor: Color {
        KozmosFieldLook.fill(disabled: drawsDisabled, readOnly: readOnly)
    }

    private var fieldBorderColor: Color {
        switch effectiveStatus {
        case .error:
            return KozmosColors.primitivesColorsEmotionalDanger600
        case .warning:
            return KozmosColors.primitivesColorsEmotionalAlert800
        case .success:
            return KozmosColors.primitivesColorsEmotionalSuccess800
        case .default:
            return KozmosColors.semanticsBorderInput
        }
    }

    private var labelColor: Color {
        // The status's, or at rest the words' or the muted colour,
        // disabled or not, as React's FieldWrapper: only the field goes grey.
        switch effectiveStatus {
        case .error:
            return KozmosColors.semanticsEmotionDangerText
        case .warning:
            return KozmosColors.semanticsEmotionAlertText
        case .success:
            return KozmosColors.semanticsEmotionSuccessText
        case .default:
            return KozmosInk.default
        }
    }

    private var supportingTextColor: Color {
        // The status's, or at rest the words' or the muted colour,
        // disabled or not, as React's FieldWrapper: only the field goes grey.
        switch effectiveStatus {
        case .error:
            return KozmosColors.semanticsEmotionDangerText
        case .warning:
            return KozmosColors.semanticsEmotionAlertText
        case .success:
            return KozmosColors.semanticsEmotionSuccessText
        case .default:
            return KozmosColors.primitivesColorsForeground400
        }
    }

    /// The typed value: plain, as at rest, in every status (decision 255);
    /// the label and the message carry the status.
    var textColor: Color {
        KozmosFieldLook.words(disabled: drawsDisabled)
    }
}

/// What there is to say of MultiSelect's limit.
struct KozmosMultiSelectLimit: Equatable {
    /// None without a limit.
    let words: String?
    let isReached: Bool

    /// Said as the choice reaches it, and again where its words change, in
    /// another language say; not where a limit is given that is met already.
    func isSaid(after before: Self, said: Bool) -> Bool {
        guard isReached, words != nil, before.words != nil else { return false }
        return before.isReached ? said && words != before.words : true
    }
}
