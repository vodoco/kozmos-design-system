// MapHeaderScrim.mdx's SwiftUI snippet, word for word below this comment: compiled
// here, so a renamed or removed parameter fails in this target rather than in
// a reader's project. Change the two together.
import SwiftUI
import Kozmos

// The map runs to the screen's edge, and the blur lies between it and the
// header's words, which are in the text ink.
struct InstallationMap: View {
    var body: some View {
        ZStack(alignment: .topLeading) {
            KozmosMapView(mapLabel: "North building, Level 1") {
                Color.clear // your map renderer
            }
            .ignoresSafeArea()
            KozmosMapHeaderScrim()
            VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing50) {
                KozmosText("North building · Level 1", style: .subheadline)
                KozmosHeading("Installation", level: .h3, rank: .h2)
            }
            .padding(KozmosDimensions.primitivesLayoutSpacing200)
        }
    }
}
