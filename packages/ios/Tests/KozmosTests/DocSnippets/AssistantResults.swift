// ActionCard.mdx's SwiftUI snippet ("Implementation"), word for word below
// this comment: compiled here, so a renamed or removed parameter fails the
// build.
import SwiftUI
import Kozmos

// The results are the product's: a KozmosPOIResultList, as Agentic Search draws it.
struct AssistantResults<Results: View>: View {
    @ViewBuilder let results: () -> Results

    var body: some View {
        KozmosActionCard(title: "2 results", content: results)
    }
}
