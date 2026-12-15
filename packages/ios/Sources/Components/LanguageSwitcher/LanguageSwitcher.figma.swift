import SwiftUI
import Figma

// The set React's LanguageSwitcher.figma.tsx connects (GAP-206, SDK-UI-003):
// State is pending (Pending), an error with Retry (Failed) and disabled
// (Disabled). Language Text is the committed language's name, Pending Text
// pendingLabel, Error Text the error. The open list is the system menu's.
struct KozmosLanguageSwitcherConnect: FigmaConnect {
    let component = KozmosLanguageSwitcher.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=2606-19224"

    @FigmaString("Language Text")
    var language: String = "English"

    @FigmaEnum(
        "State",
        mapping: [
            "Default": false,
            "Pending": true,
            "Failed": false,
            "Disabled": false
        ]
    )
    var pending: Bool = false

    @FigmaEnum(
        "State",
        mapping: [
            "Default": false,
            "Pending": false,
            "Failed": false,
            "Disabled": true
        ]
    )
    var disabled: Bool = false

    @FigmaEnum(
        "State",
        mapping: [
            "Default": false,
            "Pending": false,
            "Failed": true,
            "Disabled": false
        ]
    )
    var failed: Bool = false

    @FigmaString("Pending Text")
    var pendingLabel: String = "Changing language…"

    @FigmaString("Error Text")
    var errorText: String = "Couldn't change the language."

    var body: some View {
        KozmosLanguageSwitcher(
            languages: [
                KozmosLanguageOption(id: "en", label: self.language),
                KozmosLanguageOption(id: "de", label: "Deutsch"),
                KozmosLanguageOption(id: "ar", label: "العربية", direction: .rightToLeft)
            ],
            selectedLocale: "en",
            onLocaleRequest: { _ in },
            disabled: self.disabled,
            pending: self.pending,
            error: self.failed ? self.errorText : nil,
            onRetry: self.failed ? {} : nil,
            pendingLabel: self.pendingLabel
        )
    }
}
