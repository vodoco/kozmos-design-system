// NavigationItem.mdx's SwiftUI snippet ("The assistant's place"), word for word
// below this comment: compiled here, so a renamed or removed parameter fails in
// this target rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

struct AssistantPlace: View {
    let selected: Bool
    let open: () -> Void

    var body: some View {
        KozmosNavigationItem(
            label: "AI Assistant",
            placement: .rail,
            selected: selected,
            variant: .ai,
            action: open
        ) {
            KozmosIcon("stars-01", size: .lg)
        }
    }
}
