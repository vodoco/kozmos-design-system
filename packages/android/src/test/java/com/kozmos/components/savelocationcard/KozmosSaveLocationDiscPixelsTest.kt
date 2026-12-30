package com.kozmos.components.savelocationcard

import androidx.compose.foundation.layout.width
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawn
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * A saved place's disc is the background, or the theme fill once saved, in
 * one dp of the subtle border round it either way (decision 295), as React
 * draws it.
 * The ring was foreground/900 at 8 %, which no theme names.
 *
 * The screen is 300 dp wide at three pixels to the dp, small enough that
 * Paparazzi draws it whole, so a point is read where it is.
 */
class KozmosSaveLocationDiscPixelsTest {
    private val frames = KeptFrames()

    @get:Rule
    val paparazzi = Paparazzi(
        deviceConfig = DeviceConfig.NEXUS_5.copy(screenWidth = 900, screenHeight = 960),
        snapshotHandler = frames.handler
    )

    @Test fun theDiscIsItsRolesInTheSubtleRing() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) for (saved in listOf(false, true)) {
            var ring = 0
            var fill = 0
            var card = 0
            val pixels = paparazzi.drawn(frames) {
                CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark) {
                    ring = KozmosThemeTokens.semanticsBorderSubtle.toArgb()
                    card = KozmosThemeTokens.primitivesColorsBackground0.toArgb()
                    fill = if (saved) KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle.toArgb() else card
                    KozmosMaterialTheme { KozmosSaveLocationCard(modifier = Modifier.width(300.dp), isSaved = saved) }
                }
            }
            // Three pixels to the dp. The disc is 48, the card's line and its padding, 17, in and down.
            for ((dx, dy) in listOf(-1 to 0, 1 to 0, 0 to -1, 0 to 1)) {
                for ((from, want, what) in listOf(
                    Triple(84, card, "the card, past the shadow"), Triple(73, ring, "the subtle ring"),
                    Triple(70, fill, "the disc's fill"), Triple(57, fill, "the disc's fill")
                )) {
                    val x = 3 * 41 + dx * from
                    val y = 3 * 41 + dy * from
                    val got = pixels.argb(x, y)
                    if (!DrawnPixels.matches(got, want, 3)) {
                        wrong += "dark=$dark saved=$saved: ${DrawnPixels.hex(got)} $from px from the disc's centre ($dx, $dy), not $what, ${DrawnPixels.hex(want)}"
                    }
                }
            }
        }
        assertEquals("a saved place's disc", emptyList<String>(), wrong)
    }
}
