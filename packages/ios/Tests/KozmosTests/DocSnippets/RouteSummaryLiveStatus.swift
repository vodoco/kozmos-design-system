// RouteSummary.mdx's SwiftUI snippet ("The destination's live status"), word
// for word below this comment: compiled here so a renamed or removed
// parameter fails the build.
import SwiftUI
import Kozmos

// The place's liveStatus, as the product has it: nil once it has expired.
struct NavigationWithStatus: View {
    let status: KozmosLiveStatusPresentation?

    var body: some View {
        KozmosRouteSummary(
            destination: "Meeting Room 3B",
            destinationStatus: status,
            durationText: "2 min",
            distanceText: "120 m",
            arrivalText: "Arrive 12:58",
            onEndRoute: {}
        ) {
            KozmosRouteProgressRail(progress: 0.4, type: .straight, label: "Step 2 of 4")
        }
    }
}
