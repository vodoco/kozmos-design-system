// BottomSheet.mdx's SwiftUI snippet, word for word below this comment:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

// The system's sheet, with its drag indicator, at the medium and large
// detents; a swipe down or its close closes it. Its title is drawn and is its
// name to VoiceOver; the content under it pads itself.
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
