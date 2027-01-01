import SwiftUI
#if canImport(UIKit)
import UIKit
#elseif canImport(AppKit)
import AppKit
#endif

public enum KozmosInputStatus {
    case `default`
    case error
    case warning
    case success
}

/// A button inside the field's end (GAP-154, decision 137), drawn as
/// PasswordInput's reveal is: as tall as the field, its target.
public enum KozmosInputAction {
    /// Copies the field's value and says so: "Copied" is announced and a
    /// check stands in for the copy icon for two seconds. For a read-only
    /// value a product shows and never edits, a feature's ID; it copies from
    /// a read-only field too.
    case copy(label: String = "Copy", copiedLabel: String = "Copied", onCopy: ((String) -> Void)? = nil)
    /// A pressed button with its own name, as the reveal is: the Featured
    /// star at a field's end. `icon` is the product's image, drawn at 16 in the
    /// button's colour, `KozmosIcon.image("heart")`. Pressed, it is
    /// drawn as a pressed ToggleButton is, the theme fill under the icon in a
    /// shape inside the button (decisions 164 and 165), so pressed is a shape
    /// and not a colour alone; it is selected to VoiceOver.
    case toggle(label: String, icon: Image, isPressed: Binding<Bool>)
    /// A pencil that calls `onEdit` (GAP-212, decision 224): what editing
    /// means is the product's, a sheet or making the field editable. For a
    /// read-only value with an editor elsewhere, Map Personas' ID and Map
    /// Style; read only does not disable it, only a disabled field does.
    /// `label` is its name, "Edit" by default, in the product's words.
    case edit(label: String = "Edit", onEdit: () -> Void)

    /// The button's name.
    var label: String {
        switch self {
        case .copy(let label, _, _): return label
        case .toggle(let label, _, _): return label
        case .edit(let label, _): return label
        }
    }
}

/// The button at a field's end: what decision 164 draws inside it, 4 in from
/// its edges, 36 across in a 44 field, with the control radius less 4.
enum KozmosFieldAction {
    static let inset: CGFloat = 4
    static var fillCornerRadius: CGFloat { max(0, KozmosDimensions.semanticsRadiusControl - inset) }
    /// How long the copy's check stays, as the web's.
    static let copiedDuration: TimeInterval = 2
    /// The plain style's press, and nothing for a disabled action, which is
    /// drawn in the disabled colours: the plain style drew those at half again.
    static var style: KozmosPlainPressButtonStyle<KozmosFieldEndShape> {
        KozmosPlainPressButtonStyle(hoverShape: KozmosFieldEndShape())
    }
}

/// What a pointer over a button at a field's end fills (GAP-227): decision
/// 164's shape, 4 in from the button, so the field's own edge, which the button
/// lies over, stays whole.
struct KozmosFieldEndShape: Shape {
    @available(iOS 17.0, macOS 14.0, *)
    var layoutDirectionBehavior: LayoutDirectionBehavior { .fixed }

    func path(in rect: CGRect) -> Path {
        RoundedRectangle(cornerRadius: KozmosFieldAction.fillCornerRadius)
            .path(in: rect.insetBy(dx: KozmosFieldAction.inset, dy: KozmosFieldAction.inset))
    }
}

public struct KozmosInput: View {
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
    /// Said on the field while required, with the mark beside the label
    /// (decision 265, GAP-469).
    let required: Bool
    let requiredLabel: String
    /// At most this many characters, as the browser's `maxlength` (GAP-471).
    let maxLength: Int?
    /// A character count under the field, and whether it is wrong (GAP-432).
    let count: KozmosCharacterCount?
    let action: KozmosInputAction?
    /// The copy's check, while it shows: a count, so a second copy restarts it.
    @State private var copiedCount = 0
    /// The field stands for several values that differ, and shows none
    /// (GAP-153): `KozmosMixedValue` has the whole of it.
    let mixed: Bool
    let mixedLabel: String
    let onResetMixed: (() -> Void)?
    let resetMixedLabel: String
    @AccessibilityFocusState private var fieldAccessibilityFocused: Bool
    @Environment(\.isEnabled) private var isEnabled
    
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
        action: KozmosInputAction? = nil,
        mixed: Bool = false,
        mixedLabel: String = KozmosMixedValue.label,
        onResetMixed: (() -> Void)? = nil,
        resetMixedLabel: String = KozmosMixedValue.resetLabel,
        readOnlyLabel: String = KozmosFieldState.readOnlyLabel,
        required: Bool = false,
        requiredLabel: String = KozmosFieldState.requiredLabel,
        maxLength: Int? = nil,
        count: KozmosCharacterCount? = nil
    ) {
        self.readOnlyLabel = readOnlyLabel
        self.required = required
        self.requiredLabel = requiredLabel
        self.maxLength = maxLength
        self.count = count
        self._text = text
        self.label = label
        self.placeholder = placeholder
        self.disabled = disabled
        self.readOnly = readOnly
        self.status = status
        self.error = error
        self.helperText = helperText
        self.errorMessage = errorMessage
        self.action = action
        self.mixed = mixed
        self.mixedLabel = mixedLabel
        self.onResetMixed = onResetMixed
        self.resetMixedLabel = resetMixedLabel
    }
    
    public var body: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing75) {
            if let label = label {
                KozmosFieldLabel(text: label, required: required, color: labelColor)
            }

            HStack(spacing: 0) {
                Group {
                    // Read only (decision 222): drawn read only, not
                    // disabled: full strength, selectable, said read only.
                    if readOnly && !drawsDisabled {
                        KozmosReadOnlyValue(
                            text: mixed ? "" : text,
                            placeholder: mixed ? mixedLabel : placeholder,
                            textColor: textColor,
                            placeholderColor: KozmosColors.primitivesColorsForeground400,
                            alignment: .leading,
                            accessibilityName: label ?? placeholder,
                            hint: fieldHint,
                            error: fieldError,
                            labelled: !(label ?? "").isEmpty
                        )
                    } else {
                        // At most `maxLength` characters (GAP-471).
                        KozmosLimitedText(text: shownText, limit: maxLength) { (shown: Binding<String>) in
                            TextField("", text: shown, prompt: .kozmosHint(mixed ? mixedLabel : placeholder, disabled: drawsDisabled))
                                .kozmosWordsAtStart()
                        }
                            .disabled(disabled || readOnly)
                            // Named by its label, never by its hint
                            // (GAP-492).
                            .modifier(KozmosFieldName(label: label))
                            // Required, read only and in error, said on the
                            // field (GAP-235, GAP-236, GAP-469).
                            .accessibilityHint(fieldHint)
                            .kozmosFieldError(fieldError)
                    }
                }
                    .accessibilityFocused($fieldAccessibilityFocused)
                    .padding(.leading, KozmosDimensions.primitivesLayoutSpacing150)
                    .padding(.trailing, action == nil ? KozmosDimensions.primitivesLayoutSpacing150 : 0)
                if let action {
                    actionButton(action)
                }
            }
                // 44 tall, and taller where the reader's text is.
                .frame(minHeight: 44, alignment: .center)
                .background(fieldBackgroundColor)
                .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
                .overlay(
                    RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                        .strokeBorder(fieldBorderColor, lineWidth: 1)
                )
                .kozmosOverKeyboard()
                .kozmosFont(.small, lineBox: false)
                .foregroundColor(textColor)

            if KozmosMixedValue.showsReset(mixed: mixed, onReset: onResetMixed, disabled: drawsDisabled, readOnly: readOnly) {
                KozmosMixedReset(label: resetMixedLabel) {
                    // The reset goes as the field turns mixed again: VoiceOver
                    // goes to the field, which says its several values.
                    fieldAccessibilityFocused = true
                    onResetMixed?()
                }
            }

            if let messageLine {
                Text(messageLine)
                    .kozmosFont(.small)
                    .foregroundColor(supportingTextColor)
            }
        }
    }

    /// Drawn disabled: by its own argument, or from outside it.
    private var drawsDisabled: Bool { disabled || !isEnabled }

    /// Mixed, the field shows none of its own text; the visitor's typing
    /// still reaches the product, which clears `mixed`.
    private var shownText: Binding<String> {
        Binding(get: { mixed ? "" : text }, set: { text = $0 })
    }

    /// The count read against the text (GAP-432); none mixed, as the field
    /// shows none of its own.
    var counted: KozmosResolvedCharacterCount? { count?.resolve(mixed ? "" : text) }

    /// The count, then the message, on one line: React's FieldWrapper.
    var messageLine: String? {
        KozmosFieldMessageLine.text(count: counted?.text, message: supportingText)
    }

    // MARK: - Action (GAP-154)

    private var isCopy: Bool {
        if case .copy = action { return true }
        return false
    }

    /// As tall as the field, 44 square, its target; what it draws is inside
    /// it, 4 in from its edges. Only `disabled` disables it: a read-only
    /// field's value is still there to copy.
    @ViewBuilder
    private func actionButton(_ action: KozmosInputAction) -> some View {
        switch action {
        case .copy(let label, let copiedLabel, let onCopy):
            Button {
                copy(announcing: copiedLabel, onCopy: onCopy)
            } label: {
                KozmosCopyMark(copied: copiedCount > 0)
                    .frame(width: 44, height: 44)
                    .contentShape(Rectangle())
            }
            .buttonStyle(KozmosFieldAction.style)
            // Mixed (GAP-153), there is no value of its own to copy: the copy
            // is disabled, never "Copied" over nothing.
            .disabled(disabled || mixed)
            .foregroundColor(actionColor(pressed: false))
            .accessibilityLabel(label)
        case .toggle(let label, let icon, let isPressed):
            Button {
                isPressed.wrappedValue.toggle()
            } label: {
                icon
                    .renderingMode(.template)
                    .font(.system(size: 16, weight: .medium))
                    .foregroundColor(actionColor(pressed: isPressed.wrappedValue))
                    .frame(width: 44, height: 44)
                    .background(
                        RoundedRectangle(cornerRadius: KozmosFieldAction.fillCornerRadius)
                            .fill(isPressed.wrappedValue
                                  ? (drawsDisabled ? KozmosDisabledLook.raised
                                     : KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle)
                                  : Color.clear)
                            .padding(KozmosFieldAction.inset)
                    )
                    .contentShape(Rectangle())
            }
            .buttonStyle(KozmosFieldAction.style)
            .disabled(disabled)
            .accessibilityLabel(label)
            // Pressed is selected, as ToggleButton's and the reveal's are.
            .accessibilityAddTraits(isPressed.wrappedValue ? .isSelected : [])
        case .edit(let label, let onEdit):
            // Drawn as the copy is: the field's muted icon in its 44 end.
            Button(action: onEdit) {
                KozmosPartMark(part: "Pencil01", size: 16)
                    .frame(width: 44, height: 44)
                    .contentShape(Rectangle())
            }
            .buttonStyle(KozmosFieldAction.style)
            .disabled(disabled)
            .foregroundColor(actionColor(pressed: false))
            .accessibilityLabel(label)
        }
    }

    private func copy(announcing copiedLabel: String, onCopy: ((String) -> Void)?) {
        guard !mixed else { return }
        let value = text
        #if canImport(UIKit) && !os(watchOS)
        UIPasteboard.general.string = value
        UIAccessibility.post(notification: .announcement, argument: copiedLabel)
        #elseif canImport(AppKit)
        NSPasteboard.general.clearContents()
        NSPasteboard.general.setString(value, forType: .string)
        #endif
        copiedCount += 1
        let count = copiedCount
        DispatchQueue.main.asyncAfter(deadline: .now() + KozmosFieldAction.copiedDuration) {
            if copiedCount == count { copiedCount = 0 }
        }
        onCopy?(value)
    }

    /// The icon's colour: muted at rest, as the reveal's; the theme
    /// foreground on the pressed fill; the disabled grey when disabled.
    private func actionColor(pressed: Bool) -> Color {
        if pressed && !drawsDisabled { return KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle }
        return KozmosFieldLook.muted(disabled: drawsDisabled || (mixed && isCopy))
    }

    /// "Required", the count, then "Read only" (GAP-235, GAP-432, GAP-469).
    var fieldHint: String {
        KozmosFieldState.hint(readOnly: readOnly, readOnlyLabel: readOnlyLabel, leading: [counted?.text].compactMap { $0 },
                              required: required, requiredLabel: requiredLabel)
    }

    /// The error's words, said on the field (GAP-394).
    var fieldError: String? { KozmosFieldState.errorWords(inError: effectiveStatus == .error, message: shownErrorMessage) }

    /// In error: the flag, or a count that is wrong (GAP-432).
    var effectiveStatus: KozmosInputStatus {
        error || counted?.invalid == true ? .error : status
    }

    /// The error's words: the caller's, else the count's while it is wrong.
    private var shownErrorMessage: String? {
        KozmosFieldMessageLine.message(errorMessage: errorMessage, error: error, count: counted)
    }

    private var supportingText: String? {
        shownErrorMessage ?? helperText
    }

    private var fieldBackgroundColor: Color {
        KozmosFieldLook.fill(disabled: drawsDisabled, readOnly: readOnly)
    }

    /// The edge in a status, as React's `border-destructive`,
    /// `border-warning` and `border-success`: danger 600, alert 800 and
    /// success 800. The label and the message are the emotion's text role,
    /// as React's are (decision 250), and the typed value is as at rest
    /// (decision 255): both were each ramp's 600, which as words read 2.8:1
    /// (success) and 1.9:1 (alert) on white.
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
