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
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Rule
import org.junit.Test

/**
 * A route's points (decision 350), on the page's background/100 as a map stands
 * in for: the three marks with their names under them, then disabled, chosen,
 * and with a name at the side.
 */
class KozmosLocationPinRoutePaparazziTest {
    @get:Rule val paparazzi = Paparazzi(deviceConfig = SMALL_PHONE, maxPercentDifference = CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE)

    @Test fun theMarksInLightMode() = snapshotIn(dark = false)

    @Test fun theMarksInDarkMode() = snapshotIn(dark = true)

    @Test fun rightToLeftAtTwiceTheTextSize() = snapshotIn(dark = false, rtl = true, fontScale = 2f)

    @Composable private fun Marks() {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            KozmosLocationPin("Start, Door 6", KozmosLocationPinRoute.Start, externalLabel = "Door 6")
            KozmosLocationPin("Stop 1, Florist", KozmosLocationPinRoute.Stop, externalLabel = "Florist")
            KozmosLocationPin("End, Gate B12", KozmosLocationPinRoute.End, externalLabel = "Gate B12")
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            for (route in KozmosLocationPinRoute.entries) KozmosLocationPin(route.name, route, enabled = false)
            KozmosLocationPin("Stop 1, Florist", KozmosLocationPinRoute.Stop, selected = true)
        }
        KozmosLocationPin(
            "End, Dining Hall", KozmosLocationPinRoute.End,
            externalLabel = "Dining Hall", labelPlacement = KozmosLocationPinLabelPlacement.Right
        )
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
                ) { Marks() }
            }
        }
    }
}
