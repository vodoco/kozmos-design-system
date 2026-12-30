// Rating.mdx's SwiftUI snippet ("Small, and thumbs up first"), word for word
// below this comment: compiled here, so a renamed or removed parameter fails in
// this target rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

// 0 unanswered, 1 down, 2 up, in either order.
struct RateReply: View {
    @State private var value = 0

    var body: some View {
        KozmosRating(
            value: $value,
            variant: .thumbs,
            label: "Rate this reply",
            size: .sm,
            thumbsUpFirst: true
        )
    }
}
