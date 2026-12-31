// NavigationItem.mdx's SwiftUI snippet ("A badge on the icon"), word for word
// below this comment: compiled here, so a renamed or removed parameter fails in
// this target rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

struct AssistantItem: View {
    let unread: Int

    var body: some View {
        KozmosNavigationItem(label: "AI Assistant", placement: .rail, badgeVariant: .count) {
            KozmosIcon("stars-01", size: .lg)
        } badge: {
            if unread > 0 { Text(unread, format: .number) }
        }
    }
}
