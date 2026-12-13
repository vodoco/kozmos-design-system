// POIDetailPanel.mdx's SwiftUI snippet ("While Go waits"), word for word
// below this comment: compiled here, so a renamed or removed parameter fails
// in this target rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

// What the SDK is waiting for after a tap on Go: a position, then the route.
enum GoWait { case location, route }

struct DetailsWhileGoWaits: View {
    let poi: KozmosPOIPresentation
    let details: KozmosPOIDetailsPresentation
    let actionLabels: [KozmosPOIAction: String]
    // Nil when the SDK waits for nothing.
    let wait: GoWait?
    // "Finding your location…" and "Finding your route…", in the visitor's language.
    let waitLabels: [GoWait: String]
    let onAction: (KozmosPOIAction, String) -> Void

    var body: some View {
        KozmosPOIDetailPanel(
            poi: poi,
            actionLabels: actionLabels,
            onAction: onAction,
            // Go draws the words under its label, in its estimate's place.
            actionStates: wait.map { [.navigate: KozmosPOIActionState(loading: true, loadingLabel: waitLabels[$0])] } ?? [:],
            details: details
        )
    }
}
