// Hotspot.mdx's SwiftUI snippet, word for word below this comment: compiled
// here, so a renamed or removed parameter fails in this target rather than in
// a reader's project. Change the two together.
import SwiftUI
import Kozmos

// The dot is a modifier on the control itself. The step says what to press.
struct DrawARoom: View {
    @State private var open = true

    var body: some View {
        VStack {
            KozmosButton("Draw a room") { open = false }
                .kozmosTourTarget("room")
                .kozmosHotspot(visible: open)
            Spacer()
        }
        .padding()
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .kozmosTourStep(open: open, target: "room") {
            KozmosTourStep(
                title: "Draw a room",
                body: "Press each corner of the room, then press the first again.",
                onNext: { open = false }
            )
        }
    }
}
