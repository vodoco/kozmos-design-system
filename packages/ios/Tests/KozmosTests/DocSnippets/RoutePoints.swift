// LocationPin.mdx's SwiftUI snippet ("A route's points"), word for word below
// this comment: compiled here, so a renamed or removed parameter fails in this
// target rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

// A route's points over your map, which draws the line itself. Your map
// projects each point, and each label says which point it is, and where.
struct RoutePoints: View {
    let start: CGPoint
    let florist: CGPoint
    let gate: CGPoint

    var body: some View {
        ZStack {
            KozmosLocationPin(label: "Start, Door 6", route: .start)
                .kozmosLocationPinAt(start)
            KozmosLocationPin(label: "Stop 1, Florist", route: .stop)
                .kozmosLocationPinAt(florist)
            KozmosLocationPin(label: "End, Gate B12", route: .end, externalLabel: "Gate B12")
                .kozmosLocationPinAt(gate)
        }
    }
}
