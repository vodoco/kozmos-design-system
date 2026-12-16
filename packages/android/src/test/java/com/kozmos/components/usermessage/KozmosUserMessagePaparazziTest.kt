package com.kozmos.components.usermessage

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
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
 * React's UserMessage stories, drawn by Compose: a short and a long turn in
 * each theme, and right to left at twice the text size.
 */
class KozmosUserMessagePaparazziTest {
    @get:Rule val paparazzi = Paparazzi(maxPercentDifference = CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE)

    @Composable private fun Turns() {
        KozmosUserMessage("Where's the nearest pharmacy?")
        KozmosUserMessage("Is there a step-free way from the north entrance to the pharmacy on Level 1, avoiding the escalators?")
    }

    @Test fun lightMode() = snapshotIn(dark = false) { Turns() }

    @Test fun darkMode() = snapshotIn(dark = true) { Turns() }

    @Test fun rightToLeftAtTwiceTheTextSize() = snapshotIn(dark = false, rtl = true, fontScale = 2f) {
        KozmosUserMessage("أين أقرب صيدلية؟", speakerLabel = "قلت")
        KozmosUserMessage("هل هناك طريق بدون درج من المدخل الشمالي إلى الصيدلية في الطابق الأول؟", speakerLabel = "قلت")
    }

    private fun snapshotIn(dark: Boolean, rtl: Boolean = false, fontScale: Float = 1f, content: @Composable () -> Unit) {
        paparazzi.snapshot {
            val device = LocalDensity.current
            CompositionLocalProvider(
                LocalKozmosUseDarkTokens provides dark,
                LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr,
                LocalDensity provides Density(device.density, fontScale)
            ) {
                KozmosMaterialTheme {
                    Column(
                        modifier = Modifier.width(400.dp).background(KozmosThemeTokens.primitivesColorsBackground0).padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(16.dp)
                    ) { content() }
                }
            }
        }
    }
}
