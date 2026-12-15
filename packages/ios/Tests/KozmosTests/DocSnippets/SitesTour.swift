// TourStep.mdx's SwiftUI snippet ("Implementation"), word for word below this comment:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

// The step is drawn over the view it is put on, the screen here, and
// lights the view marked kozmosTourTarget with the same id. The host
// holds the step: nil closes the tour.
struct SitesTour: View {
    @State private var step: Int? = 1

    var body: some View {
        VStack(alignment: .leading) {
            KozmosButton("Healthcare Center", variant: .outline) {}
                .kozmosTourTarget("site")
            Spacer()
        }
        .padding()
        .kozmosTourStep(open: step != nil, target: "site") {
            KozmosTourStep(
                title: "Open a site",
                tourLabel: "How Pointr Cloud is organised",
                step: step ?? 1,
                stepCount: 5,
                body: "Each site in this client is listed here. Open one to see its buildings.",
                instruction: "Open a site, or select Next to open the first one.",
                onBack: (step ?? 1) > 1 ? { step = (step ?? 1) - 1 } : nil,
                onNext: { step = (step ?? 1) + 1 },
                onClose: { step = nil }
            )
        }
    }
}
