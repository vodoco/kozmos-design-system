// EmptyState.mdx's SwiftUI snippet ("A title that is a heading"), word for
// word below this comment: compiled here, so a renamed or removed parameter
// fails in this target rather than in a reader's project. Change the two
// together.
import SwiftUI
import Kozmos

struct NoClientAccess: View {
    let signOut: () -> Void

    var body: some View {
        KozmosEmptyState(
            title: "No client access",
            description: "Your account is not in any client yet. Ask an administrator to add you.",
            titleLevel: .h2
        ) {
            KozmosIcon("lock-01", size: .xl)
        } action: {
            KozmosButton("Sign out", variant: .outline, action: signOut)
        }
    }
}
