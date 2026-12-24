// FloatingActionButton.mdx's SwiftUI snippet, word for word below this
// comment: compiled here, so a renamed or removed parameter fails in this
// target rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

// A plus by default: iconName is a Kozmos icon's name. VoiceOver calls it by
// accessibilityLabel, as aria-label is on the web, or else by the system's
// word for the icon, where it has one. React's sm size is .sm, 48, and its secondary variant, the
// neutral fill, .secondary. It sits where you put it: there is no fixed
// placement.
struct AddPlaceButton: View {
    let addPlace: () -> Void

    var body: some View {
        KozmosFloatingActionButton(accessibilityLabel: "Add place", action: addPlace)
    }
}
