package com.kozmos.components.languageswitcher

import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.LayoutDirection
import com.figma.code.connect.Figma
import com.figma.code.connect.FigmaConnect
import com.figma.code.connect.FigmaProperty
import com.figma.code.connect.FigmaType

// The set React's LanguageSwitcher.figma.tsx connects (GAP-206, SDK-UI-003):
// State is pending (Pending), an error with Retry (Failed) and disabled
// (Disabled). Language Text is the committed language's name, Pending Text
// pendingLabel, Error Text the error. The open list is Material's menu.
@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=2606-19224")
class KozmosLanguageSwitcherConnect {
    @FigmaProperty(FigmaType.Text, "Language Text")
    val language: String = "English"

    @FigmaProperty(FigmaType.Enum, "State")
    val state: String = Figma.mapping(
        "Default" to "default",
        "Pending" to "pending",
        "Failed" to "failed",
        "Disabled" to "disabled"
    )

    @FigmaProperty(FigmaType.Text, "Pending Text")
    val pendingLabel: String = "Changing language…"

    @FigmaProperty(FigmaType.Text, "Error Text")
    val errorText: String = "Couldn't change the language."

    @Composable
    fun ComponentExample() {
        KozmosLanguageSwitcher(
            languages = listOf(
                KozmosLanguageOption("en", language),
                KozmosLanguageOption("de", "Deutsch"),
                KozmosLanguageOption("ar", "العربية", direction = LayoutDirection.Rtl)
            ),
            selectedLocale = "en",
            onLocaleRequest = {},
            disabled = state == "disabled",
            pending = state == "pending",
            error = if (state == "failed") errorText else null,
            onRetry = if (state == "failed") ({}) else null,
            pendingLabel = pendingLabel
        )
    }
}
