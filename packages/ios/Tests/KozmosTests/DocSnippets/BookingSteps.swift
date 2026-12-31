// List.mdx's SwiftUI snippet ("Lists of words"), word for word below this
// comment: compiled here, so a renamed or removed parameter fails in this
// target rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

// Steps in order, and a list of choices inside one of them. The numbers are
// the list's own: never type them. start: 4 would begin at 4.
struct BookingSteps: View {
    var body: some View {
        KozmosList(marker: .number) {
            KozmosListItem("Choose the second floor on the map.")
            KozmosListItem("Press a desk that is free. You can ask for:") {
                KozmosList(marker: .bullet) {
                    KozmosListItem("a window seat;")
                    KozmosListItem("two screens.")
                }
            }
            KozmosListItem("Press Book.")
        }
    }
}
