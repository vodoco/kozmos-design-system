// AIMessage.mdx's SwiftUI snippet ("Implementation"), word for word below
// this comment: compiled here, so a renamed or removed parameter fails the
// build.
import SwiftUI
import Kozmos

// The product moves status along as the model answers: streaming while the
// words arrive, complete when they stop, timed out when none come in time.
struct AssistantReply<Results: View>: View {
    let words: String?
    let status: KozmosAIMessageStatus
    @ViewBuilder let results: () -> Results

    var body: some View {
        KozmosAIMessage(words, status: status, actionCard: {
            KozmosActionCard(title: "2 results", content: results)
        })
    }
}
