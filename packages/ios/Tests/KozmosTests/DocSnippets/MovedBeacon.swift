// LocationPin.mdx's SwiftUI snippet ("Where a moved thing stood"), word for
// word below this comment: compiled here, so a renamed or removed parameter
// fails in this target rather than in a reader's project. Change the two
// together.
import SwiftUI
import Kozmos

// A beacon that was moved: where it stood, drawn under its pin, and the pin,
// whose label says its state in words. Your map projects both points.
struct MovedBeacon: View {
    let old: CGPoint
    let now: CGPoint
    let onOpen: () -> Void

    var body: some View {
        ZStack {
            KozmosLocationPinMove(from: old, to: now, label: "Beacon 7, its old place")
            KozmosLocationPin(
                label: "Beacon 7, installed in a new place",
                status: .success,
                onOpen: onOpen
            )
            .kozmosLocationPinAt(now)
        }
    }
}
