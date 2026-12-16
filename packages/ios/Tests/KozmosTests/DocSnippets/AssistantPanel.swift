// AICompanionPanel.mdx's SwiftUI snippet ("Implementation"), word for word
// below this comment: compiled here, so a renamed or removed parameter fails
// the build.
import SwiftUI
import Kozmos

// Laid over what it covers, and opened by the visitor: focus moves in then,
// and back to what had it as it closes.
struct AssistantPanel<Covered: View>: View {
    @Binding var open: Bool
    let covered: Covered
    @State private var question = ""

    var body: some View {
        // Closing, the panel sets open to false itself, then calls onClose:
        // React's only calls onClose.
        covered.kozmosAICompanionPanel(open: $open, onClose: {}) {
            KozmosAIMessageList {
                KozmosUserMessage("Where's the nearest pharmacy?")
                KozmosAIMessage("Boots, on Level 1, about 2 minutes' walk.")
            }
            KozmosAIInputBar(text: $question, onSubmit: { _ in question = "" })
        }
    }
}
