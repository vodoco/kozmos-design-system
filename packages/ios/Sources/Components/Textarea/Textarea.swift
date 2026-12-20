import SwiftUI

/// A text area: several lines of the visitor's words.
///
/// `label` is drawn over it and names it to VoiceOver, as React's and
/// KozmosInput's are; without one it has no name. `error` puts
/// it in error, as React's `error`, a flag or words (GAP-375): the flag, or
/// an `errorMessage` that says something. In error it is edged in danger
/// 600, its label and its message, drawn under it, are the danger text role,
/// and the typed words stay as at rest (decision 255); VoiceOver hears the
/// message on the text area itself, as its hint.
///
/// It is as tall as React's (GAP-398, GAP-461): `rows` lines of 20, with 8
/// above and below and its edge, and never less than 80, so an empty one is
/// 80 tall; it keeps that height in a taller container, and its words scroll
/// inside it, as React's `<textarea>` does.
///
/// Disabled (`.disabled`), the whole box is drawn at half, as React's
/// `disabled:opacity-50`, and takes no typing; its label and message stay as
/// they are. `readOnly` draws the words read only, not disabled, as Input's
/// are (decision 222): at full strength, selectable, said "Read only", in the
/// same box. `required` draws FieldWrapper's mark beside the label and is
/// said "Required" (decision 265, GAP-469). `maxLength` takes at most that
/// many characters, as the browser's `maxlength` (GAP-471). `count` draws a
/// character count under it, and says when the words are wrong, as React's
/// (GAP-461): a soft limit, going over is an error, never a keystroke
/// refused.
public struct KozmosTextarea: View {
    @Binding var text: String
    let placeholder: String
    let label: String?
    let error: Bool
    let errorMessage: String?
    let readOnly: Bool
    let readOnlyLabel: String
    let required: Bool
    let requiredLabel: String
    let rows: Int?
    let maxLength: Int?
    let count: KozmosCharacterCount?

    @Environment(\.isEnabled) private var isEnabled

    public init(
        text: Binding<String>,
        placeholder: String = "",
        label: String? = nil,
        error: Bool = false,
        errorMessage: String? = nil,
        readOnly: Bool = false,
        readOnlyLabel: String = KozmosFieldState.readOnlyLabel,
        required: Bool = false,
        requiredLabel: String = KozmosFieldState.requiredLabel,
        rows: Int? = nil,
        maxLength: Int? = nil,
        count: KozmosCharacterCount? = nil
    ) {
        self._text = text
        self.placeholder = placeholder
        self.label = label
        self.error = error
        self.errorMessage = errorMessage
        self.readOnly = readOnly
        self.readOnlyLabel = readOnlyLabel
        self.required = required
        self.requiredLabel = requiredLabel
        self.rows = rows
        self.maxLength = maxLength
        self.count = count
    }

    /// React's least height, `min-h-20`.
    static let minimumHeight: CGFloat = 80
    /// A line, React's `text-sm` leading, 20.
    static let lineHeight: CGFloat = 20
    /// Above and below the lines, React's `py-2`, and its 1 edge, each side.
    static let verticalInset: CGFloat = 2 * 8 + 2 * 1

    /// How tall the box is: `rows` lines and its insets, at least 80.
    static func height(rows: Int?) -> CGFloat {
        max(minimumHeight, CGFloat(rows ?? 0) * lineHeight + verticalInset)
    }

    /// The count read against the words (GAP-461).
    var counted: KozmosResolvedCharacterCount? { count?.resolve(text) }

    /// The error's words: the caller's, else the count's while it is wrong.
    var shownErrorMessage: String? {
        KozmosFieldMessageLine.message(errorMessage: errorMessage, error: error, count: counted)
    }

    /// In error: the flag, words, or a count that is wrong (GAP-375, GAP-461).
    var inError: Bool { KozmosFieldState.inError(error, message: shownErrorMessage) }

    /// The count, then the message while in error, on one line.
    var messageLine: String? {
        KozmosFieldMessageLine.text(count: counted?.text, message: inError ? shownErrorMessage : nil)
    }

    /// Read only and enabled: drawn read only, not disabled (decision 222).
    var drawsReadOnly: Bool { readOnly && isEnabled }

    /// The text area's edge: danger 600 in error, else the input border.
    var edgeColor: Color {
        inError ? KozmosColors.primitivesColorsEmotionalDanger600 : KozmosColors.semanticsBorderInput
    }

    /// What VoiceOver hears after the text area: "Required", its count,
    /// "Read only", then its error message, in error.
    var fieldHint: String {
        KozmosFieldState.hint(readOnly: readOnly, readOnlyLabel: readOnlyLabel, inError: inError,
                              errorMessage: shownErrorMessage, leading: [counted?.text].compactMap { $0 },
                              required: required, requiredLabel: requiredLabel)
    }

    public var body: some View {
        KozmosFieldFrame(label: label, message: messageLine, status: inError ? .error : .default, required: required) {
            ZStack(alignment: .topLeading) {
                if drawsReadOnly {
                    KozmosReadOnlyValue(
                        text: text,
                        placeholder: placeholder,
                        textColor: KozmosColors.primitivesColorsForeground0,
                        placeholderColor: KozmosColors.primitivesColorsForeground500,
                        alignment: .topLeading,
                        accessibilityName: label ?? "",
                        hint: fieldHint,
                        lineLimit: nil
                    )
                    .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing100)
                    .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing150)
                } else {
                    if text.isEmpty {
                        Text(placeholder)
                            .foregroundColor(KozmosColors.primitivesColorsForeground500)
                            .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing100)
                            .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing150)
                    }

                    // At most `maxLength` characters (GAP-471).
                    KozmosLimitedText(text: $text, limit: maxLength) { (words: Binding<String>) in
                        TextEditor(text: words)
                    }
                        .padding(KozmosDimensions.primitivesLayoutSpacing50)
                        .modifier(KozmosFieldName(label: label))
                        .accessibilityHint(fieldHint)
                }
            }
            // React's height, whatever room it is given (GAP-398).
            .frame(maxWidth: .infinity, alignment: .topLeading)
            .frame(height: Self.height(rows: rows), alignment: .topLeading)
            .overlay(
                RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                    .stroke(edgeColor, lineWidth: 1)
            )
            // Disabled, the box at half, as React's `disabled:opacity-50`.
            .opacity(isEnabled ? 1 : 0.5)
        }
    }
}

#Preview("In error, with words") {
    VStack(spacing: 24) {
        KozmosTextarea(text: .constant("The lift on level 2 was out of order."), label: "Feedback")
        KozmosTextarea(text: .constant(""), placeholder: "What happened?", label: "Feedback",
                       errorMessage: "Tell us what happened.")
    }
    .padding()
}
