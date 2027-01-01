package com.kozmos.components.locationpin

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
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
import com.kozmos.components.SMALL_PHONE
import com.kozmos.components.icon.KozmosIcon
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Rule
import org.junit.Test

/**
 * A pin with a state (GAP-240), on the page's background/100 as a map stands
 * in for: the four states and one with an icon of the app's, then chosen with
 * a number and without, disabled, and with its name beside it.
 */
class KozmosLocationPinStatusPaparazziTest {
    @get:Rule val paparazzi = Paparazzi(deviceConfig = SMALL_PHONE, maxPercentDifference = CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE)

    @Test fun theStatesInLightMode() = snapshotIn(dark = false)

    @Test fun theStatesInDarkMode() = snapshotIn(dark = true)

    @Test fun rightToLeftAtTwiceTheTextSize() = snapshotIn(dark = false, rtl = true, fontScale = 2f)

    @Composable private fun States() {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            for (status in KozmosLocationPinStatus.entries) KozmosLocationPin(status.name, status)
            KozmosLocationPin("For later", KozmosLocationPinStatus.Neutral) { KozmosIcon("clock") }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            KozmosLocationPin("Beacon 12, installed", KozmosLocationPinStatus.Success, number = 12, selected = true)
            KozmosLocationPin("Beacon, installed", KozmosLocationPinStatus.Success, selected = true)
            KozmosLocationPin("Beacon 13, installed", KozmosLocationPinStatus.Success, enabled = false)
            KozmosLocationPin(
                "Beacon 14, not heard", KozmosLocationPinStatus.Danger,
                externalLabel = "Beacon 14", labelPlacement = KozmosLocationPinLabelPlacement.Right
            )
        }
    }

    private fun snapshotIn(dark: Boolean, rtl: Boolean = false, fontScale: Float = 1f) = paparazzi.snapshot {
        CompositionLocalProvider(
            LocalKozmosUseDarkTokens provides dark,
            LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr,
            LocalDensity provides Density(LocalDensity.current.density, fontScale)
        ) {
            KozmosMaterialTheme {
                Column(
                    Modifier.background(KozmosThemeTokens.primitivesColorsBackground100).padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(16.dp)
                ) { States() }
            }
        }
    }
}
