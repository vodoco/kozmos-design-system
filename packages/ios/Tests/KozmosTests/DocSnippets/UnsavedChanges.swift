// Dialog.mdx's SwiftUI snippet ("About a status"), word for word
// below this comment: compiled here, so a renamed or removed parameter fails in
// this target rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

// Changes that are not saved: the title says it is a warning. Escape, the
// close and Keep editing close it; Discard changes closes it and discards.
struct UnsavedChanges: View {
    @State private var isPresented = true
    let onDiscard: () -> Void

    var body: some View {
        KozmosDialog(
            isPresented: $isPresented,
            title: "Leave without saving?",
            description: "Your changes to this building will be lost.",
            primaryActionTitle: "Discard changes",
            secondaryActionTitle: "Keep editing",
            onPrimaryAction: {
                isPresented = false
                onDiscard()
            },
            onSecondaryAction: { isPresented = false },
            tone: .warning,
            primaryActionVariant: .destructive
        )
    }
}
