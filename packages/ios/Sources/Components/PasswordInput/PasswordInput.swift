import SwiftUI

public struct KozmosPasswordInput: View {
    @Binding var text: String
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
    let visible: Bool?
    let defaultVisible: Bool
    let showToggle: Bool
    let showPasswordLabel: String
    let hidePasswordLabel: String
    /// Called by the toggle with the state it asks for, `visible` held or
    /// not (GAP-485): a caller holding `visible` sets it from here.
    let onVisibleChange: ((Bool) -> Void)?
    /// Said on the field while required, with the mark beside the label
    /// (decision 265, GAP-469).
    let required: Bool
    let requiredLabel: String
    /// At most this many characters, as the browser's `maxlength` (GAP-471).
    let maxLength: Int?

    @State private var internalVisible: Bool
    @Environment(\.isEnabled) private var isEnabled

    /// Drawn disabled: by its own argument, or from outside it.
    private var drawsDisabled: Bool { disabled || !isEnabled }

    public init(
        text: Binding<String>,
        label: String? = nil,
        placeholder: String = "",
        disabled: Bool = false,
        readOnly: Bool = false,
        status: KozmosInputStatus = .default,
        error: Bool = false,
        helperText: String? = nil,
        errorMessage: String? = nil,
        visible: Bool? = nil,
        defaultVisible: Bool = false,
        showToggle: Bool = true,
        showPasswordLabel: String = "Show password",
        hidePasswordLabel: String = "Hide password",
        readOnlyLabel: String = KozmosFieldState.readOnlyLabel,
        onVisibleChange: ((Bool) -> Void)? = nil,
        required: Bool = false,
        requiredLabel: String = KozmosFieldState.requiredLabel,
        maxLength: Int? = nil
    ) {
        self.readOnlyLabel = readOnlyLabel
        self.onVisibleChange = onVisibleChange
        self.required = required
        self.requiredLabel = requiredLabel
        self.maxLength = maxLength
        self._text = text
        self.label = label
        self.placeholder = placeholder
        self.disabled = disabled
        self.readOnly = readOnly
        self.status = status
        self.error = error
        self.helperText = helperText
        self.errorMessage = errorMessage
        self.visible = visible
        self.defaultVisible = defaultVisible
        self.showToggle = showToggle
        self.showPasswordLabel = showPasswordLabel
        self.hidePasswordLabel = hidePasswordLabel
        self._internalVisible = State(initialValue: defaultVisible)
    }

    /// The reveal's eye, struck through while the password shows: 16, as the
    /// web's, growing with the field's words.
    private var revealMark: KozmosPartMark {
        isVisible
            ? KozmosPartMark(part: "EyeOff", size: 16, growsWith: .subheadline, upTo: KozmosPartMark.boxLimit)
            : KozmosPartMark("eye", size: 16, growsWith: .subheadline, upTo: KozmosPartMark.boxLimit)
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing75) {
            if let label = label {
                KozmosFieldLabel(text: label, required: required, color: labelColor)
            }

            HStack(spacing: 0) {
                Group {
                    // Read only (decision 222): drawn read only, not
                    // disabled; hidden, its dots, never copied.
                    if readOnly && !drawsDisabled {
                        KozmosReadOnlyValue(
                            text: text,
                            placeholder: placeholder,
                            textColor: textColor,
                            placeholderColor: KozmosColors.primitivesColorsForeground400,
                            alignment: .leading,
                            accessibilityName: label ?? placeholder,
                            hint: fieldHint,
                            error: fieldError,
                            labelled: !(label ?? "").isEmpty,
                            secure: !isVisible
                        )
                    } else {
                        // At most `maxLength` characters (GAP-471).
                        KozmosLimitedText(text: $text, limit: maxLength) { (typed: Binding<String>) in
                            if isVisible {
                                TextField("", text: typed, prompt: .kozmosHint(placeholder, disabled: drawsDisabled))
                            } else {
                                SecureField("", text: typed, prompt: .kozmosHint(placeholder, disabled: drawsDisabled))
                            }
                        }
                        .kozmosWordsAtStart()
                    }
                }
                .disabled(drawsDisabled)
                // Named by its label, never by its hint (GAP-492).
                .modifier(KozmosFieldName(label: label))
                // Required, read only and in error, said on the field
                // (GAP-235, GAP-236, GAP-469).
                .accessibilityHint(fieldHint)
                .kozmosFieldError(fieldError)
                .padding(.leading, KozmosDimensions.primitivesLayoutSpacing150)
                .padding(.trailing, showToggle ? 0 : KozmosDimensions.primitivesLayoutSpacing150)
                // 44 tall, and taller where the reader's text is.
                .frame(minHeight: 44, alignment: .center)
                .kozmosFont(.small, lineBox: false)
                .foregroundColor(textColor)

                if showToggle {
                    Button(action: toggleVisibility) {
                        revealMark
                            .frame(width: 44, height: 44)
                    }
                    .kozmosBorderlessButtonStyle(hoverShape: KozmosFieldEndShape())
                    .kozmosPointerHover(KozmosFieldEndShape())
                    // Not by read only: the value is there to be read (GAP-639).
                    .disabled(drawsDisabled)
                    .foregroundColor(toggleColor)
                    .accessibilityLabel(isVisible ? hidePasswordLabel : showPasswordLabel)
                    .accessibilityAddTraits(isVisible ? .isSelected : [])
                }
            }
            .frame(maxWidth: .infinity, minHeight: 44, alignment: .center)
            .background(fieldBackgroundColor)
            .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
            .overlay(
                RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                    .strokeBorder(fieldBorderColor, lineWidth: 1)
            )
            .kozmosOverKeyboard()

            if let supportingText = supportingText, !supportingText.isEmpty {
                Text(supportingText)
                    .kozmosFont(.small)
                    .foregroundColor(supportingTextColor)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    var isVisible: Bool {
        visible ?? internalVisible
    }

    /// "Required", then "Read only" (GAP-235, GAP-469).
    var fieldHint: String {
        KozmosFieldState.hint(readOnly: readOnly, readOnlyLabel: readOnlyLabel, required: required, requiredLabel: requiredLabel)
    }

    /// The error's words, said on the field (GAP-394).
    var fieldError: String? { KozmosFieldState.errorWords(inError: effectiveStatus == .error, message: errorMessage) }

    /// The toggle asks for the other state (GAP-485): held by the caller, it
    /// is the caller's to set from `onVisibleChange`; else the field's own.
    func toggleVisibility() {
        let next = !isVisible
        if visible == nil { internalVisible = next }
        onVisibleChange?(next)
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

    /// The show and hide toggle: foreground 400 in every status, an action
    /// icon, as React's is (decision 255).
    private var toggleColor: Color {
        KozmosFieldLook.muted(disabled: drawsDisabled)
    }
}
