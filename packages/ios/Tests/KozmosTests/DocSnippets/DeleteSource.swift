// Dialog.mdx's SwiftUI snippet ("Without a close"), word for word below this comment:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

// A confirmation its own buttons close: no close in the corner.
struct DeleteSource: View {
    @State private var isPresented = true
    let onDelete: () -> Void

    var body: some View {
        KozmosDialog(
            isPresented: $isPresented,
            title: "Delete this source?",
            description: "Its floors and places stop updating. You can add it again later.",
            primaryActionTitle: "Delete",
            secondaryActionTitle: "Keep it",
            showsCloseButton: false,
            onPrimaryAction: {
                isPresented = false
                onDelete()
            },
            onSecondaryAction: { isPresented = false },
            primaryActionVariant: .destructive
        )
    }
}
