package com.kozmos.components.manoeuvrecard

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.directionstep.DirectionType
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Rule
import org.junit.Test

/**
 * ManoeuvreCard's two sizes by its own width (decision 235): compact on a
 * 320dp phone's 288dp card, the web's and SwiftUI's compact card since
 * GAP-339 (the instruction 20sp semibold on 25sp, the detail 14sp on 20sp, a
 * 24dp glyph in a 32dp box), and large on a 440dp phone's 408dp, light and
 * dark. The cases SwiftUI's KozmosManoeuvreCardSizeSnapshotTests draws.
 */
class KozmosManoeuvreCardSizePaparazziTest {
    /** A screen wide enough for a 408dp card and its page around it, as KozmosManoeuvreCardSizeTest's. */
    @get:Rule
    val paparazzi = Paparazzi(
        deviceConfig = DeviceConfig.PIXEL_5.copy(screenWidth = 1440),
        maxPercentDifference = 0.0
    )

    private fun snapshot(width: Int, dark: Boolean) {
        paparazzi.snapshot(name = "$width-${if (dark) "dark" else "light"}") {
            CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark) {
                KozmosMaterialTheme {
                    // Paparazzi's root holds its child to the whole screen: a
                    // box with nothing of its own lets the page take its width.
                    Box {
                    Box(Modifier.background(KozmosThemeTokens.semanticsSurface0).padding(16.dp).width(width.dp)) {
                        KozmosManoeuvreCard(
                            type = DirectionType.Right,
                            instruction = "Turn right at the lifts towards Gate 12",
                            detail = "40 m · Level 1",
                            expanded = false,
                            onToggle = {}
                        ) {}
                    }
                    }
                }
            }
        }
    }

    @Test fun aCompactCard() {
        snapshot(288, dark = false)
        snapshot(288, dark = true)
    }

    @Test fun aLargeCard() {
        snapshot(408, dark = false)
        snapshot(408, dark = true)
    }
}
