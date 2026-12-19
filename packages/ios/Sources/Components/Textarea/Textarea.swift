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
public struct KozmosTextarea: View {
    @Binding var text: String
    let placeholder: String
    let label: String?
    let error: Bool
    let errorMessage: String?

    public init(
        text: Binding<String>,
        placeholder: String = "",
        label: String? = nil,
        error: Bool = false,
        errorMessage: String? = nil
    ) {
        self._text = text
        self.placeholder = placeholder
        self.label = label
        self.error = error
        self.errorMessage = errorMessage
    }

    /// In error: the flag, or words (GAP-375).
    var inError: Bool { KozmosFieldState.inError(error, message: errorMessage) }

    /// The text area's edge: danger 600 in error, else the input border.
    var edgeColor: Color {
        inError ? KozmosColors.primitivesColorsEmotionalDanger600 : KozmosColors.semanticsBorderInput
    }

    /// What VoiceOver hears after the text area: its error message, in error.
    var fieldHint: String {
        KozmosFieldState.hint(readOnly: false, readOnlyLabel: "", inError: inError, errorMessage: errorMessage)
    }

    public var body: some View {
        KozmosFieldFrame(label: label, message: inError ? errorMessage : nil, status: inError ? .error : .default) {
            ZStack(alignment: .topLeading) {
                if text.isEmpty {
                    Text(placeholder)
                        .foregroundColor(KozmosColors.primitivesColorsForeground500)
                        .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing100)
                        .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing150)
                }

                TextEditor(text: $text)
                    .frame(minHeight: 100)
                    .padding(KozmosDimensions.primitivesLayoutSpacing50)
                    .modifier(KozmosFieldName(label: label))
                    .accessibilityHint(fieldHint)
                    .overlay(
                        RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                            .stroke(edgeColor, lineWidth: 1)
                    )
            }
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
