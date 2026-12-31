// ThemeProvider.mdx's SwiftUI snippet, word for word below this comment:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

// The app holds the theme and the settings its parts draw by, so it keeps them
// itself; a part inside that sets KozmosThemeManager's selectedTheme or config
// writes to these. Given neither, the provider follows the system until
// selectedTheme, kept in the app's user defaults, says "light" or "dark". The
// scheme it sets is its presentation's, the window or sheet it is in, not this
// subtree's alone.
struct ThemedScreen: View {
    @Binding var theme: KozmosThemeMode
    @Binding var design: KozmosDesignConfig
    let onContinue: () -> Void

    var body: some View {
        KozmosThemeProvider(theme: $theme, config: $design) {
            KozmosButton("Continue", action: onContinue)
        }
    }
}
