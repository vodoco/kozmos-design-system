package com.kozmos.components.actioncard

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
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
 * React's ActionCard stories, drawn by Compose: titled and basic in each
 * theme, and right to left at twice the text size. The content is two rows
 * of text standing in for the product's results.
 */
class KozmosActionCardPaparazziTest {
    @get:Rule val paparazzi = Paparazzi(maxPercentDifference = CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE)

    @Composable private fun Results() {
        Text("Boots · Level 1 · 2 min", style = MaterialTheme.typography.bodyMedium)
        Text("Superdrug · Level 2 · 5 min", style = MaterialTheme.typography.bodyMedium)
    }

    @Composable private fun Cards(title: String) {
        KozmosActionCard(title = title) { Results() }
        KozmosActionCard { Results() }
    }

    @Test fun lightMode() = snapshotIn(dark = false) { Cards("2 results") }

    @Test fun darkMode() = snapshotIn(dark = true) { Cards("2 results") }

    @Test fun rightToLeftAtTwiceTheTextSize() = snapshotIn(dark = false, rtl = true, fontScale = 2f) { Cards("نتيجتان") }

    private fun snapshotIn(dark: Boolean, rtl: Boolean = false, fontScale: Float = 1f, content: @Composable () -> Unit) {
        paparazzi.snapshot {
            val device = LocalDensity.current
            CompositionLocalProvider(
                LocalKozmosUseDarkTokens provides dark,
                LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr,
                LocalDensity provides Density(device.density, fontScale)
            ) {
                KozmosMaterialTheme {
                    // The ink a product's surface gives its own text, as
                    // AICompanionPanel does: the rows are the product's
                    // Material Text, which would else draw Material's default
                    // black, unread on the dark theme's fill. The card's own
                    // title keeps its own ink.
                    CompositionLocalProvider(LocalContentColor provides KozmosThemeTokens.primitivesColorsForeground0) {
                        Column(
                            modifier = Modifier.width(400.dp).background(KozmosThemeTokens.primitivesColorsBackground0).padding(16.dp),
                            verticalArrangement = Arrangement.spacedBy(24.dp)
                        ) { content() }
                    }
                }
            }
        }
    }
}
