// POICard.mdx's SwiftUI snippet, word for word below this comment: compiled
// here, so a renamed or removed parameter fails in this target rather than
// in a reader's project. Change the two together.
import SwiftUI
import Kozmos

// The line under the title is category, where React's is subtitle, and the
// description and the badges are content of your own. The card fills the width
// it is given, and its title is not a heading.
struct CafeCard: View {
    let onChoose: () -> Void

    var body: some View {
        KozmosPOICard(
            title: "Atrium Café",
            category: "Ground floor",
            // The card's own press, for choosing the place. Its actions and
            // its close are not part of it.
            onClick: onChoose,
            badgesContent: { KozmosTag("Open", variant: .success) },
            descriptionContent: {
                KozmosText("Coffee and refreshments by the main entrance.", tone: .muted)
            }
        )
    }
}
