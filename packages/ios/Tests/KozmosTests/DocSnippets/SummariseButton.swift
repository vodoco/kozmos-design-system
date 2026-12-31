// Button.mdx's SwiftUI snippet ("The assistant's colours"), word for word below
// this comment: compiled here, so a renamed or removed parameter fails in this
// target rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

struct SummariseButton: View {
    let summarise: () -> Void

    var body: some View {
        KozmosButton("Summarise", variant: .ai, leadingIconName: "stars-01", action: summarise)
    }
}
