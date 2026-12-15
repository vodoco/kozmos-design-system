// LanguageSwitcher.mdx's SwiftUI snippet ("Implementation"), word for word below this comment:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

// The committed language is the host's: a choice is a request, and the
// host marks it pending, then commits it or reports an error.
struct MapLanguage: View {
    @State private var committed = "en-GB"
    @State private var pending = false

    private let languages = [
        KozmosLanguageOption(id: "en-GB", label: "English (UK)"),
        KozmosLanguageOption(id: "tr-TR", label: "Türkçe"),
        KozmosLanguageOption(id: "ar", label: "العربية", direction: .rightToLeft),
    ]

    var body: some View {
        KozmosLanguageSwitcher(
            languages: languages,
            selectedLocale: committed,
            onLocaleRequest: { _ in pending = true },
            pending: pending
        )
    }
}
