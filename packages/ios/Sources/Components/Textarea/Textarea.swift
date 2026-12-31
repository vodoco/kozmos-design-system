import SwiftUI

/// A text area: several lines of the visitor's words.
///
/// `label` is drawn over it and names it to VoiceOver, as React's and
/// KozmosInput's are; without one it has no name. `error` puts
/// it in error, as React's `error`, a flag or words (GAP-375): the flag, or
/// an `errorMessage` that says something. In error it is edged in danger
/// 600, its label and its message, drawn under it, are the danger text role,
/// and the typed words stay as at rest (decision 255); VoiceOver hears the
/// message on the text area itself, after its words (GAP-394).
///
/// It is as tall as React's (GAP-398, GAP-461): `rows` lines of 20, with 8
/// above and below and its edge, and never less than 80, so an empty one is
/// 80 tall; it keeps that height in a taller container, and its words scroll
/// inside it, as React's `<textarea>` does, read only too. The line, the
/// insets and the least height grow with Dynamic Type, as the words do, so a
/// larger text size keeps its lines; a smaller one never makes it less than
/// 80.
///
/// Disabled (`.disabled`), the box and its words are the disabled greys
/// (decision 301), and it takes no typing; its edge, its label and its message
/// stay as they are. `readOnly` draws the words read only, not disabled, as
/// Input's are (decisions 222 and 310): in full ink, selectable, said "Read
/// only", in a grey box. `required` draws FieldWrapper's mark beside the label and is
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
    /// React's line, insets and least height, scaled as its words are.
    @ScaledMetric(relativeTo: .subheadline) private var scaledLine: CGFloat = KozmosTextarea.lineHeight
    @ScaledMetric(relativeTo: .subheadline) private var scaledInset: CGFloat = KozmosTextarea.verticalInset
    @ScaledMetric(relativeTo: .subheadline) private var scaledMinimum: CGFloat = KozmosTextarea.minimumHeight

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

    /// How tall the box is: `rows` lines and its insets, at least 80, at
    /// the default text size.
    static func height(rows: Int?, line: CGFloat = lineHeight, inset: CGFloat = verticalInset,
                       minimum: CGFloat = minimumHeight) -> CGFloat {
        max(minimum, CGFloat(rows ?? 0) * line + inset)
    }

    /// How tall the box is at the visitor's text size: never less than 80,
    /// React's least, at a text size below the default either.
    var boxHeight: CGFloat {
        Self.height(rows: rows, line: scaledLine, inset: scaledInset, minimum: max(Self.minimumHeight, scaledMinimum))
    }

    /// Where the words are written, the placeholder and the read-only words
    /// too: 12 from the sides, as Input's are, and 12 from the top and foot.
    static let textInset = EdgeInsets(top: KozmosDimensions.primitivesLayoutSpacing150,
                                      leading: KozmosDimensions.primitivesLayoutSpacing150,
                                      bottom: KozmosDimensions.primitivesLayoutSpacing150,
                                      trailing: KozmosDimensions.primitivesLayoutSpacing150)

    /// What is left of that to pad round TextEditor, whose words are already
    /// UITextView's 5 of line padding in from its sides and 8 of inset down.
    private static let editorInset = EdgeInsets(top: textInset.top - 8, leading: textInset.leading - 5,
                                                bottom: textInset.bottom - 8, trailing: textInset.trailing - 5)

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

    /// The text area's hint: "Required", its count, then "Read only".
    var fieldHint: String {
        KozmosFieldState.hint(readOnly: readOnly, readOnlyLabel: readOnlyLabel, leading: [counted?.text].compactMap { $0 },
                              required: required, requiredLabel: requiredLabel)
    }

    /// The error's words, said on the field (GAP-394).
    var fieldError: String? { KozmosFieldState.errorWords(inError: inError, message: shownErrorMessage) }

    public var body: some View {
        KozmosFieldFrame(label: label, message: messageLine, status: inError ? .error : .default, required: required) {
            ZStack(alignment: .topLeading) {
                if drawsReadOnly {
                    // Long words scroll in the box, as an editable one's do,
                    // never cut off.
                    ScrollView(.vertical) {
                        KozmosReadOnlyValue(
                            text: text,
                            placeholder: placeholder,
                            textColor: KozmosInk.default,
                            placeholderColor: KozmosColors.primitivesColorsForeground400,
                            alignment: .topLeading,
                            accessibilityName: label ?? "",
                            hint: fieldHint,
                            error: fieldError,
                            labelled: !(label ?? "").isEmpty,
                            lineLimit: nil
                        )
                        .padding(Self.textInset)
                    }
                } else {
                    if text.isEmpty {
                        // Drawn over the TextEditor, and never in the way of
                        // a tap.
                        Text.kozmosHint(placeholder, disabled: !isEnabled)
                            .padding(Self.textInset)
                            .allowsHitTesting(false)
                            .zIndex(1)
                    }

                    // At most `maxLength` characters (GAP-471).
                    KozmosLimitedText(text: $text, limit: maxLength) { (words: Binding<String>) in
                        TextEditor(text: words)
                            .kozmosWordsAtStart(area: true)
                    }
                        // The box below draws the ground: the editor's own is
                        // white, whatever the field's state.
                        .scrollContentBackground(.hidden)
                        .foregroundColor(KozmosFieldLook.words(disabled: !isEnabled))
                        .padding(Self.editorInset)
                        .modifier(KozmosFieldName(label: label))
                        .accessibilityHint(fieldHint)
                        .kozmosFieldError(fieldError)
                }
            }
            .kozmosFont(.small, lineBox: false)
            // React's height, whatever room it is given (GAP-398).
            .frame(maxWidth: .infinity, alignment: .topLeading)
            .frame(height: boxHeight, alignment: .topLeading)
            .background(KozmosFieldLook.fill(disabled: !isEnabled, readOnly: readOnly))
            .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
            .overlay(
                RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                    .strokeBorder(edgeColor, lineWidth: 1)
            )
            .kozmosOverKeyboard()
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
