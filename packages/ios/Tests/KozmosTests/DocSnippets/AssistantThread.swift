// AIMessageList.mdx's SwiftUI snippet ("Implementation"), word for word below
// this comment: compiled here, so a renamed or removed parameter fails the
// build.
import SwiftUI
import Kozmos

// Oldest turn first. The thread follows the latest turn while the reader is
// at its end and goes there when the visitor sends; it says each turn that
// arrives, once, and the ones it appears with are not news.
struct AssistantThread: View {
    var body: some View {
        KozmosAIMessageList {
            KozmosUserMessage("Where's the nearest pharmacy?")
            KozmosAIMessage("Boots, on Level 1, about 2 minutes' walk.")
            KozmosUserMessage("Is it open now?")
            KozmosAIMessage(status: .streaming, activity: "Checking the opening hours")
        }
    }
}
