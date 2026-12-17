// AIInputBar.mdx's SwiftUI snippet ("Implementation"), word for word below
// this comment: compiled here, so a renamed or removed parameter fails the
// build.
import SwiftUI
import Kozmos

// Voice is presentation only: the product records, runs the model and moves
// voiceState along; the bar draws where the conversation is and says it.
struct AskTheAssistant: View {
    let voiceState: KozmosAIVoiceState
    let onAsk: (String) -> Void
    let onVoiceStart: () -> Void
    let onVoiceEnd: () -> Void
    @State private var question = ""

    var body: some View {
        KozmosAIInputBar(
            text: $question,
            onSubmit: { onAsk($0); question = "" },
            onVoiceStart: onVoiceStart,
            onVoiceEnd: onVoiceEnd,
            voiceState: voiceState
        )
    }
}
