import SwiftUI

/// The keyboard a `KozmosNumberInput` opens on an iPhone or iPad (GAP-496), as
/// UIKit names them. A Mac has one keyboard, and takes any of these.
public enum KozmosNumberKeyboard: Hashable, Sendable {
    /// Digits, the minus sign, a decimal point and a return key: any number can
    /// be typed, and the caller's `.submitLabel` is there to be pressed.
    case numbersAndPunctuation
    /// Digits and the region's decimal separator, in large keys: React's
    /// `inputMode="decimal"`. It has no minus sign and no return key.
    case decimalPad
    /// Digits alone: React's `inputMode="numeric"`.
    case numberPad
}

public struct KozmosNumberInput: View {
    @Binding var value: Double?
    let label: String?
    let placeholder: String
    let disabled: Bool
    let readOnly: Bool
    let status: KozmosInputStatus
    let error: Bool
    let helperText: String?
    let errorMessage: String?
    /// Said on the field while read only (GAP-235).
    let readOnlyLabel: String
    let step: Double
    let min: Double?
    let max: Double?
    let showSteppers: Bool
    /// The field stands for several values that differ, and shows none
    /// (GAP-153): `KozmosMixedValue` has the whole of it.
    let mixed: Bool
    let mixedLabel: String
    let onResetMixed: (() -> Void)?
    let resetMixedLabel: String
    @AccessibilityFocusState private var fieldAccessibilityFocused: Bool
    @FocusState private var fieldFocused: Bool
    @Environment(\.isEnabled) private var isEnabled
    /// What the visitor types into a mixed field, kept as typed until the
    /// field loses focus (GAP-153): formatted from the product's first value,
    /// a "-" or a "-0." still being typed would be dropped ("-5" became 5).
    @State private var draft: String?
    /// A unit drawn inside the field after the value ("m"), never part of the
    /// value (GAP-098).
    let unit: String?
    /// The unit's spoken name ("metres"), in the product's language; `unit`
    /// when left out. VoiceOver hears it after the value, once.
    let unitLabel: String?
    /// Said on the field while required, with the mark beside the label
    /// (decision 265, GAP-469).
    let required: Bool
    let requiredLabel: String
    let keyboardType: KozmosNumberKeyboard
    /// At most this many characters typed into a mixed field, which is text
    /// until it is left (GAP-471). As the browser's `maxlength`, it does
    /// nothing on a number: `min` and `max` bound that.
    let maxLength: Int?

    /// No limit on a number, said as one so large that the field stays the
    /// same view, and keeps its focus, as it stops being mixed.
    private var typedLimit: Int? { maxLength.map { mixed || draft != nil ? $0 : .max } }

    /// Drawn disabled: by its own argument, or from outside it.
    private var drawsDisabled: Bool { disabled || !isEnabled }

    public init(
        value: Binding<Double?>,
        label: String? = nil,
        placeholder: String = "",
        disabled: Bool = false,
        readOnly: Bool = false,
        status: KozmosInputStatus = .default,
        error: Bool = false,
        helperText: String? = nil,
        errorMessage: String? = nil,
        step: Double = 1,
        min: Double? = nil,
        max: Double? = nil,
        showSteppers: Bool = true,
        mixed: Bool = false,
        mixedLabel: String = KozmosMixedValue.label,
        onResetMixed: (() -> Void)? = nil,
        resetMixedLabel: String = KozmosMixedValue.resetLabel,
        unit: String? = nil,
        unitLabel: String? = nil,
        readOnlyLabel: String = KozmosFieldState.readOnlyLabel,
        required: Bool = false,
        requiredLabel: String = KozmosFieldState.requiredLabel,
        keyboardType: KozmosNumberKeyboard = .numbersAndPunctuation,
        maxLength: Int? = nil
    ) {
        self.maxLength = maxLength
        self.keyboardType = keyboardType
        self.readOnlyLabel = readOnlyLabel
        self.required = required
        self.requiredLabel = requiredLabel
        self._value = value
        self.label = label
        self.placeholder = placeholder
        self.disabled = disabled
        self.readOnly = readOnly
        self.status = status
        self.error = error
        self.helperText = helperText
        self.errorMessage = errorMessage
        self.step = step
        self.min = min
        self.max = max
        self.showSteppers = showSteppers
        self.mixed = mixed
        self.mixedLabel = mixedLabel
        self.onResetMixed = onResetMixed
        self.resetMixedLabel = resetMixedLabel
        self.unit = unit
        self.unitLabel = unitLabel
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing75) {
            if let label = label {
                KozmosFieldLabel(text: label, required: required, color: labelColor)
            }

            HStack(spacing: 0) {
                if showSteppers {
                    stepButton("minus", accessibilityLabel: "Decrease value") {
                        applyStep(-step)
                    }
                }

                // The unit sits inside the field's box, at its trailing end,
                // after the value: the text keeps clear of it at any length,
                // and it mirrors with the layout in right-to-left.
                HStack(spacing: KozmosDimensions.primitivesLayoutSpacing50) {
                    // Read only (decision 222): drawn read only, not
                    // disabled: full strength, selectable, said read only,
                    // with its unit.
                    if readOnly && !drawsDisabled {
                        KozmosReadOnlyValue(
                            text: mixed ? "" : formatValue(value),
                            placeholder: mixed ? mixedLabel : placeholder,
                            textColor: textColor,
                            placeholderColor: KozmosColors.primitivesColorsForeground400,
                            alignment: showSteppers ? .center : .leading,
                            accessibilityName: label ?? placeholder,
                            hint: fieldHint,
                            error: fieldError,
                            labelled: !(label ?? "").isEmpty
                        )
                        .accessibilityFocused($fieldAccessibilityFocused)
                        .modifier(KozmosSpokenValue(hasUnit: hasUnit, value: spokenValue ?? ""))
                    } else {
                        // At most `maxLength` characters while it is text (GAP-471).
                        KozmosLimitedText(text: Binding(
                            // Mixed, it shows none of its own (GAP-153); the
                            // unit stays, to say what to type.
                            get: { draft ?? (mixed ? "" : formatValue(value)) },
                            set: { nextValue in
                                if let typed = Self.draftValue(nextValue, mixed: mixed, drafting: draft != nil) {
                                    draft = nextValue
                                    // A number, reported; "-", "." or "-." report nothing.
                                    if let number = typed { value = clamp(number) }
                                } else {
                                    value = parseValue(nextValue)
                                }
                            }
                        ), limit: typedLimit) { (typed: Binding<String>) in
                            TextField(
                                "",
                                text: typed,
                                prompt: .kozmosHint(mixed ? mixedLabel : placeholder, disabled: drawsDisabled)
                            )
                            .focused($fieldFocused)
                        #if os(iOS)
                            // A number's keyboard (GAP-473): numbers and
                            // punctuation, as a browser draws for React's
                            // `type="number"`, unless the caller asks for another
                            // (GAP-496).
                            .keyboardType(keyboard)
                        #endif
                            .onChange(of: fieldFocused) { focused in
                                if !focused { draft = nil }
                            }
                            .onChange(of: mixed) { nowMixed in
                                // Back to mixed (a reset): the typed text is gone.
                                if nowMixed { draft = nil }
                            }
                            .accessibilityFocused($fieldAccessibilityFocused)
                            .disabled(drawsDisabled || readOnly)
                            // Named by its label, never by its hint (GAP-492).
                            .modifier(KozmosFieldName(label: label))
                            // Read only and in error, said on the field (GAP-235, GAP-236).
                            .accessibilityHint(fieldHint)
                            .kozmosFieldError(fieldError)
                            .kozmosWordsAtStart(centred: showSteppers)
                            .foregroundColor(textColor)
                            .modifier(KozmosSpokenValue(hasUnit: hasUnit, value: spokenValue ?? ""))
                        }
                    }

                    if hasUnit, let unit {
                        Text(unit)
                            .foregroundColor(unitColor)
                            .lineLimit(1)
                            .fixedSize()
                            // Heard with the value, on the field: said here
                            // too, it is said twice.
                            .accessibilityHidden(true)
                    }
                }
                .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing150)
                // 44 tall, and taller where the reader's text is.
                .frame(minHeight: 44, alignment: .center)
                .background(fieldBackgroundColor)
                // Between the field and each stepper, one line, the field's
                // own edge, as React's input keeps its side borders there and
                // its steppers drop theirs.
                .overlay(alignment: .leading) { stepperLine }
                .overlay(alignment: .trailing) { stepperLine }
                .kozmosFont(.small, lineBox: false)

                if showSteppers {
                    stepButton("plus", accessibilityLabel: "Increase value") {
                        applyStep(step)
                    }
                }
            }
            .fixedSize(horizontal: false, vertical: true)
            .clipShape(outline)
            // One outline round the row, its corners drawn (GAP-558): each
            // part's own square edge was cut away with the corner.
            .overlay(outline.strokeBorder(fieldBorderColor, lineWidth: 1).allowsHitTesting(false))
            .kozmosOverKeyboard(fieldFocused)

            if KozmosMixedValue.showsReset(mixed: mixed, onReset: onResetMixed, disabled: drawsDisabled, readOnly: readOnly) {
                KozmosMixedReset(label: resetMixedLabel) {
                    fieldAccessibilityFocused = true
                    onResetMixed?()
                }
            }

            if let supportingText = supportingText, !supportingText.isEmpty {
                Text(supportingText)
                    .kozmosFont(.small)
                    .foregroundColor(supportingTextColor)
            }
        }
    }

    private func stepButton(
        _ mark: String,
        accessibilityLabel: String,
        action: @escaping () -> Void
    ) -> some View {
        Button(action: action) {
            KozmosPartMark(mark, size: 16, growsWith: .subheadline, upTo: KozmosPartMark.boxLimit)
                // As tall as the field beside it.
                .frame(minWidth: 44, minHeight: 44, maxHeight: .infinity)
        }
        .kozmosBorderlessButtonStyle(hoverShape: KozmosFieldEndShape())
        .disabled(steppersDisabled)
        .background(fieldBackgroundColor)
        .foregroundColor(stepperColor)
        .accessibilityLabel(accessibilityLabel)
    }

    private var outline: RoundedRectangle { RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl) }

    @ViewBuilder private var stepperLine: some View {
        if showSteppers { fieldBorderColor.frame(width: 1).allowsHitTesting(false) }
    }

    /// Mixed (GAP-153), a step would start from nothing and write that number
    /// over every selected feature's own: the steppers wait for a typed edit.
    var steppersDisabled: Bool { drawsDisabled || readOnly || mixed || draft != nil }

    /// While mixed, or while the text typed out of mixed is kept: `.some` of
    /// the number the text is, or `.some(nil)` for text that is no number
    /// yet (reported as nothing). `nil` when the field is not drafting.
    static func draftValue(_ text: String, mixed: Bool, drafting: Bool) -> Double??
    {
        guard mixed || drafting else { return nil }
        let trimmed = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard let number = number(trimmed), number.isFinite else { return .some(nil) }
        return .some(number)
    }

    /// The number `text` says, as the keyboard of a region types it: a comma
    /// for the point where the region writes one (a decimal pad there has no
    /// point), and the digits of any script.
    static func number(_ text: String, separator: String? = Locale.current.decimalSeparator) -> Double? {
        if let number = Double(text) { return number }
        return Double(String(text.map { character -> Character in
            if String(character) == separator || character == "\u{66B}" { return "." }
            if character == "\u{2212}" { return "-" }
            guard character.isNumber, let digit = character.wholeNumberValue, digit < 10 else { return character }
            return Character(String(digit))
        }))
    }

    private func applyStep(_ delta: Double) {
        guard !steppersDisabled else { return }
        let base = value ?? 0
        value = clamp(base + delta)
    }

    private func parseValue(_ text: String) -> Double? {
        let trimmed = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty, let nextValue = Self.number(trimmed) else {
            return nil
        }
        return clamp(nextValue)
    }

    private func clamp(_ nextValue: Double) -> Double {
        var clampedValue = nextValue
        if let min = min {
            clampedValue = Swift.max(clampedValue, min)
        }
        if let max = max {
            clampedValue = Swift.min(clampedValue, max)
        }
        return clampedValue
    }

    private func formatValue(_ currentValue: Double?) -> String {
        guard let currentValue = currentValue else { return "" }
        if currentValue.truncatingRemainder(dividingBy: 1) == 0 {
            return String(Int(currentValue))
        }
        return String(currentValue)
    }

    /// What VoiceOver hears as the field's value: the value, then the unit's
    /// spoken name. Nil keeps the field's own value (none, or no unit).
    var spokenValue: String? {
        guard hasUnit, let unit else { return nil }
        // Mixed, the value said over the field is the mixed label, then the
        // unit: never the hidden value, and never empty over the placeholder.
        if mixed { return "\(mixedLabel), \(unitLabel ?? unit)" }
        guard let value else { return nil }
        return "\(formatValue(value)) \(unitLabel ?? unit)"
    }

    private var hasUnit: Bool { !(unit ?? "").isEmpty }

    /// "Required", then "Read only" (GAP-235, GAP-469).
    var fieldHint: String {
        KozmosFieldState.hint(readOnly: readOnly, readOnlyLabel: readOnlyLabel, required: required, requiredLabel: requiredLabel)
    }

    /// The error's words, said on the field (GAP-394).
    var fieldError: String? { KozmosFieldState.errorWords(inError: effectiveStatus == .error, message: errorMessage) }

    #if os(iOS)
    private var keyboard: UIKeyboardType {
        switch keyboardType {
        case .numbersAndPunctuation: return .numbersAndPunctuation
        case .decimalPad: return .decimalPad
        case .numberPad: return .numberPad
        }
    }
    #endif

    private var unitColor: Color {
        KozmosFieldLook.muted(disabled: drawsDisabled)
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

    private var textColor: Color {
        KozmosFieldLook.words(disabled: drawsDisabled)
    }

    /// The steppers' glyphs: as at rest in every status, an action, not words
    /// (decision 255). Their edges are the field's.
    private var stepperColor: Color {
        KozmosFieldLook.words(disabled: steppersDisabled)
    }
}

/// The field's spoken value with its unit. Keyed on the unit, which a
/// product sets once, never on the value: a branch that changed as the
/// visitor typed would make the field a new view and drop its focus.
private struct KozmosSpokenValue: ViewModifier {
    let hasUnit: Bool
    let value: String

    func body(content: Content) -> some View {
        if hasUnit {
            content.accessibilityValue(Text(value))
        } else {
            content
        }
    }
}
