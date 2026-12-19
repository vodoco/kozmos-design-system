// SegmentedControl.mdx's SwiftUI snippet ("In error"), word for word below this comment:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

// The label is drawn over the track and names the control. Given words, it
// is in error: the track is edged in danger 600, the chosen option's words
// and the label are the danger text role, the words are drawn under the
// track, and VoiceOver says them after each option.
struct RouteChoice: View {
    @Binding var route: Int
    let problem: String?

    var body: some View {
        KozmosSegmentedControl(
            selection: $route,
            items: ["Walk", "Lift"],
            label: "Route",
            errorMessage: problem
        )
    }
}
