// BottomSheet.mdx's SwiftUI snippet, word for word below this comment:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

// The sheet opens at half the screen and is dragged, or its grip pressed, to
// all of it; a pull down, a tap outside or its close closes it. Its title is
// drawn and is its name to VoiceOver; the content under it pads itself.
struct LocationDetailsSheet: View {
    @State private var isPresented = false

    var body: some View {
        KozmosButton("Show details") { isPresented = true }
            .kozmosBottomSheet(isPresented: $isPresented, title: "Location details", showsCloseButton: true) {
                KozmosText("Reception is on the ground floor.", tone: .muted)
                    .padding(KozmosDimensions.primitivesLayoutSpacing200)
            }
    }
}
