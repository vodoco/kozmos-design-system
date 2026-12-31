import SwiftUI
import Figma

struct KozmosRouteSummaryConnect: FigmaConnect {
    let component = KozmosRouteSummary<KozmosIcon>.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=1351-8296"
    var variant = ["Layout": "Estimate"]

    @FigmaString("ETA Text")
    var etaText: String = "6 min"

    @FigmaString("Distance Text")
    var distanceText: String = "320 m"

    @FigmaEnum(
        "State",
        mapping: [
            "Preview": KozmosRouteSummaryState.preview,
            "Active": KozmosRouteSummaryState.active
        ]
    )
    var state: KozmosRouteSummaryState = .preview

    // Off by default: the estimate has no End until the handler is passed
    // (decision 314).
    @FigmaBoolean("End Route")
    var endsRoute: Bool = false

    var body: some View {
        KozmosRouteSummary(
            etaText: self.etaText,
            distanceText: self.distanceText,
            state: self.state,
            onEndRoute: self.endsRoute ? {} : nil,
            onStartNavigation: {}
        ) {
            KozmosIcon("walking", size: .lg)
        }
    }
}

// The way itself, given a destination (GAP-371). LiveStatus is the place's own
// `liveStatus`, passed as it is.
struct KozmosRouteSummaryNavigationConnect: FigmaConnect {
    let component = KozmosRouteSummary<EmptyView>.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=1351-8296"
    var variant = ["Layout": "Navigation"]

    let place = KozmosPOIPresentation(id: "cafe", name: "Kozmos Cafe")

    @FigmaString("Destination Text")
    var destination: String = "Kozmos Cafe"

    @FigmaString("Location Text")
    var locationText: String = "Level 2 · Main building"

    @FigmaString("Duration Text")
    var durationText: String = "6 min"

    @FigmaString("Route Distance Text")
    var distanceText: String = "320 m"

    @FigmaString("Arrival Text")
    var arrivalText: String = "Arrive 14:32"

    @FigmaBoolean("End Route")
    var endsRoute: Bool = false

    var body: some View {
        KozmosRouteSummary(
            destination: self.destination,
            locationText: self.locationText,
            destinationStatus: self.place.liveStatus,
            durationText: self.durationText,
            distanceText: self.distanceText,
            arrivalText: self.arrivalText,
            onEndRoute: self.endsRoute ? {} : nil,
            progress: { EmptyView() }
        )
    }
}
