// MapOverlay.mdx's SwiftUI snippet ("Implementation"), word for word below this comment:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

// The map's information at its top end. A search does not float over the map:
// it is the first thing in the panel, or in a phone's sheet.
struct MapInformationOverlay: View {
    let showInformation: () -> Void

    var body: some View {
        KozmosMapOverlay(position: .topEnd) {
            KozmosMapControlButton(
                label: String(localized: "Map information"),
                action: showInformation
            ) { KozmosIcon("info-circle", size: .lg) }
        }
    }
}
