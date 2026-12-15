// TourStep.mdx's SwiftUI snippet ("An anchor apart from the target"), word for word below this comment:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

// Lights the map, and sits beside the editor laid over it: anchor places
// the card while target stays lit (GAP-220).
struct DrawingStep: View {
    var onNext: () -> Void

    var body: some View {
        ZStack(alignment: .topLeading) {
            Color.clear
                .kozmosTourTarget("map")
            KozmosText("Level editor")
                .padding()
                .kozmosTourTarget("editor")
        }
        .kozmosTourStep(target: "map", anchor: "editor", side: .right) {
            KozmosTourStep(
                title: "Draw the outline",
                tourLabel: "Draw a level",
                step: 5,
                stepCount: 7,
                body: "Click each corner of the level on the map.",
                onNext: onNext
            )
        }
    }
}
