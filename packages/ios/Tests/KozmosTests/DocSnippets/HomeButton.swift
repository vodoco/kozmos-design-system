// IconButton.mdx's SwiftUI snippet, word for word below this comment:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

// An action with no words of its own. iconName is a Kozmos icon's name; one
// Kozmos does not know draws the SF Symbol of that name, for an icon of your
// own. The label is what VoiceOver says, as aria-label is on the web.
struct HomeButton: View {
    let goHome: () -> Void

    var body: some View {
        KozmosIconButton(iconName: "home-line", action: goHome)
            .accessibilityLabel("Home")
    }
}
