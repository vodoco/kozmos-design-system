import SwiftUI

public struct KozmosMultiSelect: View {
    @Binding public var selectedValues: [String]
    @Binding public var searchValue: String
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

    @State private var internalOpen: Bool
    @AccessibilityFocusState private var fieldAccessibilityFocused: Bool
    /// Shown only while the field can be used: a disabled or read-only
    /// field shows no list, and closes it, as React's and Combobox's do.
    private var isOpen: Bool { internalOpen && !disabled && !readOnly }

    public init(
        selectedValues: Binding<[String]> = .constant([]),
        searchValue: Binding<String> = .constant(""),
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
        requiredLabel: String = KozmosFieldState.requiredLabel
    ) {
        self.readOnlyLabel = readOnlyLabel
        self.required = required
        self.requiredLabel = requiredLabel
        self._selectedValues = selectedValues
        self._searchValue = searchValue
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

    /// "Required", "Read only", then the error message (GAP-235, GAP-236, GAP-469).
    var fieldHint: String {
        KozmosFieldState.hint(readOnly: readOnly, readOnlyLabel: readOnlyLabel, inError: effectiveStatus == .error,
                              errorMessage: errorMessage, required: required, requiredLabel: requiredLabel)
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing75) {
            if let label = label {
                KozmosFieldLabel(text: label, required: required, color: labelColor)
            }

            VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing75) {
                if !selectedOptions.isEmpty {
                    KozmosChipGroup(spacing: KozmosDimensions.primitivesLayoutSpacing75) {
                        ForEach(selectedOptions) { option in
                            KozmosChip(
                                text: option.label,
                                size: .sm,
                                selected: true,
                                disabled: disabled || readOnly,
                                onRemove: { remove(option.value) }
                            )
                        }
                    }
                }

                HStack(spacing: 0) {
                    // Mixed (GAP-255), the mixed label is the empty field's
                    // placeholder, which VoiceOver reads with it, once.
                    // Read only (decision 222): drawn read only, not
                    // disabled: its placeholder at full strength, said read
                    // only; its chips are as React's.
                    if readOnly && !disabled {
                        KozmosReadOnlyValue(
                            text: "",
                            placeholder: mixed ? mixedLabel : (shownValues.isEmpty ? placeholder : ""),
                            textColor: textColor,
                            placeholderColor: KozmosColors.primitivesColorsForeground400,
                            alignment: .leading,
                            accessibilityName: label ?? placeholder,
                            hint: fieldHint
                        )
                        .accessibilityFocused($fieldAccessibilityFocused)
                        .font(KozmosTypography.subheadline)
                        .frame(height: 36)
                    } else {
                        TextField("", text: $searchValue,
                                  prompt: .kozmosHint(mixed ? mixedLabel : (shownValues.isEmpty ? placeholder : ""), disabled: disabled))
                            .accessibilityFocused($fieldAccessibilityFocused)
                            .disabled(disabled || readOnly)
                            // Required, read only and in error, said on the
                            // field (GAP-235, GAP-236, GAP-469).
                            .accessibilityHint(fieldHint)
                            .font(KozmosTypography.subheadline)
                            .foregroundColor(textColor)
                            .frame(height: 36)
                            .onTapGesture {
                                if !disabled && !readOnly { internalOpen = true }
                            }
                            .onChange(of: searchValue) { _ in
                                if !disabled && !readOnly { internalOpen = true }
                            }
                    }

                    // The clear and the chevron are 44pt targets, all of them
                    // hittable, as Combobox's are: a plain button's frame adds
                    // nothing without a content shape, and each took a tap only
                    // on its glyph, 13.3 by 8pt for the chevron. Each reaches
                    // 4pt into the 6pt above the row (the field's padding, or the
                    // gap under the chips) and into the field's padding below, so
                    // the row keeps its 36pt. The chevron's also takes the field's
                    // 8pt end padding, so it runs to the field's end, as
                    // Combobox's does. The field is 48pt tall, where Figma and
                    // React draw 44: a parity gap of its own.
                    // Mixed, there is no choice to clear.
                    if clearable && !shownValues.isEmpty && !disabled && !readOnly {
                        Button(action: clearSelection) {
                            // Pointr's x-close at 16, as the web's (decision 253).
                            KozmosCloseMark(size: 16)
                                .frame(minWidth: 44, minHeight: 44)
                                .contentShape(Rectangle())
                        }
                        .buttonStyle(.plain)
                        .padding(.vertical, -4)
                        .foregroundColor(KozmosColors.primitivesColorsForeground400)
                        .accessibilityLabel("Clear selected options")
                    }

                    Button(action: toggleOpen) {
                        Image(systemName: "chevron.down")
                            .font(.subheadline.weight(.semibold))
                            .rotationEffect(.degrees(isOpen ? 180 : 0))
                            .frame(minWidth: 44, minHeight: 44)
                            .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .padding(.vertical, -4)
                    .padding(.trailing, -KozmosDimensions.primitivesLayoutSpacing100)
                    .disabled(disabled || readOnly)
                    .foregroundColor(KozmosColors.primitivesColorsForeground400)
                    .accessibilityLabel(isOpen ? "Close options" : "Open options")
                }
            }
            .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing100)
            .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing75)
            .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
            .background(fieldBackgroundColor)
            .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
            .overlay(
                RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                    .stroke(fieldBorderColor, lineWidth: 1)
            )

            if isOpen {
                if filteredOptions.isEmpty {
                    Text(emptyText)
                        .font(KozmosTypography.subheadline)
                        .foregroundColor(KozmosColors.primitivesColorsForeground400)
                        .padding(KozmosDimensions.primitivesLayoutSpacing150)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .background(KozmosColors.primitivesColorsBackground0)
                        .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
                        .overlay(
                            RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                                .stroke(KozmosColors.semanticsBorderInput, lineWidth: 1)
                        )
                } else {
                    KozmosListbox(
                        options: filteredOptions,
                        selectedValues: listSelection,
                        multiple: true,
                        disabled: disabled || readOnly,
                        maxHeight: 256
                    ) { _, _ in
                        searchValue = ""
                        internalOpen = true
                    }
                }
            }

            if KozmosMixedValue.showsReset(mixed: mixed, onReset: onResetMixed, disabled: disabled, readOnly: readOnly) {
                KozmosMixedReset(label: resetMixedLabel, action: resetMixed)
            }

            if let supportingText = supportingText, !supportingText.isEmpty {
                Text(supportingText)
                    .font(KozmosTypography.subheadline)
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
        .onAppear { if disabled || readOnly { internalOpen = false } }
        .onChange(of: disabled || readOnly) { locked in
            if locked { internalOpen = false }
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

    private var filteredOptions: [KozmosListboxOption] {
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
    }

    private func clearSelection() {
        selectedValues = []
        searchValue = ""
        internalOpen = false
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
        (disabled || readOnly) ? KozmosColors.primitivesColorsBackground100 : KozmosColors.primitivesColorsBackground0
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
            return KozmosColors.primitivesColorsForeground500
        }
    }

    private var labelColor: Color {
        // The status's, or at rest the words' or the muted colour,
        // disabled or not, as React's FieldWrapper: only the field dims.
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
        // disabled or not, as React's FieldWrapper: only the field dims.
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
        disabled ? KozmosColors.primitivesColorsForeground500 : KozmosInk.default
    }
}
