// Textarea.mdx's SwiftUI snippet, word for word below this comment:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

// A multiline editor with its placeholder drawn behind it and its label
// over it, which names it to VoiceOver, as React's label names the field.
// Given words, as React's error="...", it is in error: the edge is danger
// 600, the label and the words under it are the danger text role, and
// VoiceOver says the words after the editor. It takes no character count.
struct VisitFeedback: View {
    @Binding var feedback: String
    let problem: String?

    var body: some View {
        KozmosTextarea(
            text: $feedback,
            placeholder: "Tell us about your visit",
            label: "Visit feedback",
            errorMessage: problem
        )
    }
}
