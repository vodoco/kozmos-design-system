// CompletionBurst.mdx's SwiftUI snippet, word for word below this comment: compiled
// here, so a renamed or removed parameter fails in this target rather than in
// a reader's project. Change the two together.
import SwiftUI
import Kozmos

// VoiceOver never meets the burst: the heading says what is done.
struct AllInstalled: View {
    var body: some View {
        VStack(spacing: KozmosDimensions.primitivesLayoutSpacing150) {
            KozmosCompletionBurst()
            KozmosHeading("All 24 beacons installed", level: .h3, rank: .h1)
            KozmosText("Every planned beacon is installed and saved.")
        }
        .multilineTextAlignment(.center)
    }
}
