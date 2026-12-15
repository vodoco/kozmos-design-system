package com.kozmos.components.languageswitcher

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Rule
import org.junit.Test

/**
 * React's LanguageSwitcher stories, drawn by Compose: at rest, pending,
 * failed with Retry and disabled, in each theme, and right to left at twice
 * the text size. Material's menu is a popup, which Paparazzi does not draw,
 * so only the closed switcher is drawn.
 */
class KozmosLanguageSwitcherPaparazziTest {
    @get:Rule val paparazzi = Paparazzi(maxPercentDifference = CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE)

    private val languages = listOf(
        KozmosLanguageOption("en-GB", "English (UK)"),
        KozmosLanguageOption("tr-TR", "Türkçe"),
        KozmosLanguageOption("de-DE", "Deutsch"),
        KozmosLanguageOption("ar", "العربية", direction = LayoutDirection.Rtl)
    )

    @Test fun theStatesInLightMode() = snapshotIn(dark = false) { States() }

    @Test fun theStatesInDarkMode() = snapshotIn(dark = true) { States() }

    @Test fun rightToLeftAtTwiceTheTextSize() = snapshotIn(dark = false, rtl = true, fontScale = 2f) {
        KozmosLanguageSwitcher(languages, "ar", onLocaleRequest = {}, label = "اللغة")
        KozmosLanguageSwitcher(languages, "de-DE", onLocaleRequest = {}, error = "تعذّر تغيير اللغة.", onRetry = {}, retryLabel = "إعادة المحاولة")
    }

    @Composable private fun States() {
        KozmosLanguageSwitcher(languages, "en-GB", onLocaleRequest = {})
        KozmosLanguageSwitcher(languages, "en-GB", onLocaleRequest = {}, pending = true)
        KozmosLanguageSwitcher(languages, "en-GB", onLocaleRequest = {}, error = "Couldn't change the language.", onRetry = {})
        KozmosLanguageSwitcher(languages, "en-GB", onLocaleRequest = {}, disabled = true)
    }

    private fun snapshotIn(
        dark: Boolean,
        rtl: Boolean = false,
        fontScale: Float = 1f,
        content: @Composable () -> Unit
    ) {
        paparazzi.snapshot {
            val device = LocalDensity.current
            CompositionLocalProvider(
                LocalKozmosUseDarkTokens provides dark,
                LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr,
                LocalDensity provides Density(device.density, fontScale)
            ) {
                KozmosMaterialTheme {
                    Column(
                        modifier = Modifier
                            .background(KozmosThemeTokens.semanticsSurface0)
                            .padding(24.dp),
                        verticalArrangement = Arrangement.spacedBy(24.dp)
                    ) {
                        content()
                    }
                }
            }
        }
    }
}
