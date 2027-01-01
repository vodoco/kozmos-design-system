package com.kozmos.components.locationpin

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.round
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE
import com.kozmos.components.SMALL_PHONE
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Rule
import org.junit.Test

/**
 * Where a moved thing stood (GAP-249), on background/100 as a map stands in
 * for: to a chosen pin, to a state's, and to one close by. It holds no words,
 * so text size changes nothing of it.
 */
class KozmosLocationPinMovePaparazziTest {
    @get:Rule val paparazzi = Paparazzi(deviceConfig = SMALL_PHONE, maxPercentDifference = CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE)

    @Test fun theMovesInLightMode() = snapshotIn(dark = false)

    @Test fun theMovesInDarkMode() = snapshotIn(dark = true)

    @Test fun rightToLeftTheyAreNotMirrored() = snapshotIn(dark = false, rtl = true)

    @Composable private fun Move(from: Offset, to: Offset, pin: @Composable (Modifier) -> Unit) {
        val scale = LocalDensity.current.density
        KozmosLocationPinMove(from * scale, to * scale, "Its old place")
        pin(Modifier.kozmosLocationPinAt { (to * scale).round() })
    }

    private fun snapshotIn(dark: Boolean, rtl: Boolean = false) = paparazzi.snapshot {
        CompositionLocalProvider(
            LocalKozmosUseDarkTokens provides dark,
            LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr
        ) {
            KozmosMaterialTheme {
                Box(Modifier.size(320.dp, 200.dp).background(KozmosThemeTokens.primitivesColorsBackground100)) {
                    Move(Offset(50f, 110f), Offset(240f, 70f)) { KozmosLocationPin("Beacon 7, moved", KozmosLocationPinStatus.Neutral, it, number = 7, selected = true) }
                    Move(Offset(40f, 30f), Offset(130f, 150f)) { KozmosLocationPin("Beacon 8, moved", KozmosLocationPinStatus.Success, it) }
                    Move(Offset(220f, 150f), Offset(256f, 150f)) { KozmosLocationPin("Beacon 9, moved", KozmosLocationPinStatus.Neutral, it) }
                }
            }
        }
    }
}
