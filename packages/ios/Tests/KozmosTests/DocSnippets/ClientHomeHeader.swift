// PageHeader.mdx's SwiftUI snippet ("A mark before the title"), word for word
// below this comment: compiled here, so a renamed or removed parameter fails
// in this target rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

struct ClientHomeHeader: View {
    var body: some View {
        KozmosPageHeader(
            "Northgate Health",
            description: "Three sites, forty buildings.",
            size: .lg,
            leading: {
                KozmosAvatar(imageURL: nil, fallbackText: "NH")
                    .accessibilityHidden(true)
            },
            actions: {
                KozmosButton("New site") {}
            }
        )
    }
}
