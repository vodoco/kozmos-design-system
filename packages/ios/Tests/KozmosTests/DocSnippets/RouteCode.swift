// QRCode.mdx's SwiftUI snippet, word for word below this comment: compiled
// here, so a renamed or removed parameter fails in this target rather than in
// a reader's project. Change the two together.
import SwiftUI
import Kozmos

struct RouteCode: View {
    var body: some View {
        KozmosQRCode(
            value: "https://example.com/r/4x9k2",
            label: "Opens the route on your phone",
            size: 132
        )
    }
}
