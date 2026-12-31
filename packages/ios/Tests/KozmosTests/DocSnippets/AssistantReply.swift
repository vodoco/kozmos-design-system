// AIMessage.mdx's SwiftUI snippet ("Implementation"), word for word below
// this comment: compiled here, so a renamed or removed parameter fails the
// build.
import SwiftUI
import Kozmos

// The product moves status along as the model answers: streaming while the
// words arrive, complete when they stop, timed out when none come in time.
// Until the first word, doing says what it is at: "Looking through this building".
struct AssistantReply<Results: View>: View {
    let words: String?
    let doing: String?
    let status: KozmosAIMessageStatus
    @ViewBuilder let results: () -> Results

    var body: some View {
        KozmosAIMessage(words, status: status, activity: doing, actionCard: {
            KozmosActionCard(title: "2 results", content: results)
        })
    }
}

// An answer in steps. An item is added as it streams in; the list numbers it.
struct AssistantSteps: View {
    let steps: [String]
    let status: KozmosAIMessageStatus

    var body: some View {
        KozmosAIMessage(status: status, content: {
            "To book a desk for tomorrow:"
            KozmosList(marker: .number) {
                ForEach(steps, id: \.self) { KozmosListItem($0) }
            }
        })
    }
}
