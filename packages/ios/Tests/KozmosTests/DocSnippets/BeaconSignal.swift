// SignalMeter.mdx's SwiftUI snippet, word for word below this comment: compiled
// here, so a renamed or removed parameter fails in this target rather than in
// a reader's project. Change the two together.
import SwiftUI
import Kozmos

// The app turns what the radio hears into 0 to 100, and averages it. The
// heading says the label, so the meter draws none.
struct BeaconSignal: View {
    var body: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            KozmosHeading("Signal strength", level: .h3, rank: .h2)
            KozmosSignalMeter(
                label: "Signal strength",
                value: 78,
                tone: .success,
                reading: "−58 dBm",
                description: "Strong · about 2 m away",
                valueText: "strong, about 2 metres"
            )
        }
    }
}
