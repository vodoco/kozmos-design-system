// LanguageSwitcher.mdx's Compose snippet ("Implementation"), word for word below
// the package line:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.LayoutDirection
import com.kozmos.components.languageswitcher.KozmosLanguageOption
import com.kozmos.components.languageswitcher.KozmosLanguageSwitcher

// The committed language is the host's: a choice is a request, and the
// host marks it pending, then commits it or reports an error.
@Composable
fun MapLanguage() {
    val languages = listOf(
        KozmosLanguageOption("en-GB", "English (UK)"),
        KozmosLanguageOption("tr-TR", "Türkçe"),
        KozmosLanguageOption("ar", "العربية", direction = LayoutDirection.Rtl)
    )
    var committed by remember { mutableStateOf("en-GB") }
    var pending by remember { mutableStateOf(false) }
    KozmosLanguageSwitcher(
        languages = languages,
        selectedLocale = committed,
        onLocaleRequest = { pending = true },
        pending = pending
    )
}
