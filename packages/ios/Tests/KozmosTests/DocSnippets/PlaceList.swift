// List.mdx's SwiftUI snippet ("Implementation"), word for word below this
// comment: compiled here, so a renamed or removed parameter fails in this
// target rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

// In a page that scrolls the list is as tall as its rows, in the web's frame.
// Without scrolls: false it is SwiftUI's own List, in its plain style: it
// scrolls by itself, fills the height it is given and draws the system's
// separators. There is no compact density.
struct PlaceList: View {
    var body: some View {
        KozmosList(scrolls: false) {
            KozmosListItem("Reception")
            KozmosListItem("Atrium Café")
        }
    }
}
