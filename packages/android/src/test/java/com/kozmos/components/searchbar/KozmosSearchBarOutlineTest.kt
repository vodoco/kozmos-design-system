package com.kozmos.components.searchbar

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.layout.boundsInRoot
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawn
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import kotlin.math.roundToInt
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * GAP-556: the search bar has the web's outline, `border-input`, on all four
 * sides. On a dark sheet its shadow does not show, so without one the field had
 * no edge.
 */
class KozmosSearchBarOutlineTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    @Test fun theBarIsOutlinedInTheInputBorderInBothThemes() {
        for (dark in listOf(false, true)) {
            var bar = Rect.Zero
            var canvas = IntSize(1, 1)
            var edge = 0
            val pixels = paparazzi.drawn(frames) {
                CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark, LocalDensity provides Density(4f)) {
                    edge = KozmosThemeTokens.semanticsBorderInput.toArgb()
                    KozmosMaterialTheme {
                        Box(Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground0)
                            .onGloballyPositioned { canvas = it.size }) {
                            Box(Modifier.padding(16.dp).width(200.dp)) {
                                KozmosSearchBar(value = "", onValueChange = {},
                                    modifier = Modifier.onGloballyPositioned { bar = it.boundsInRoot() })
                            }
                        }
                    }
                }
            }
            // Paparazzi draws a frame smaller than the device: read at its
            // scale, the line two pixels wide there, so a pixel to each side.
            val scale = pixels.width / canvas.width.toFloat()
            fun around(x: Float, y: Float) = (-1..1).flatMap { dx -> (-1..1).map { dy ->
                pixels.argb((x * scale).roundToInt() + dx, (y * scale).roundToInt() + dy)
            } }
            val middle = bar.center
            for ((side, colours) in mapOf(
                "left" to around(bar.left + 2, middle.y), "right" to around(bar.right - 2, middle.y),
                "top" to around(middle.x, bar.top + 2), "bottom" to around(middle.x, bar.bottom - 2)
            )) assertTrue(
                "the $side edge is ${colours.map(DrawnPixels::hex).toSet()}, not ${DrawnPixels.hex(edge)} (dark: $dark)",
                colours.any { DrawnPixels.matches(it, edge, 24) }
            )
        }
    }
}
