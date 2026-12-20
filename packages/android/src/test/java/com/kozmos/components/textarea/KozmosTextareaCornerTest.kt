package com.kozmos.components.textarea

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.android.resources.Density
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawn
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * The text area's edge is rounded the control radius, as React's
 * `rounded-control`, SwiftUI's and Compose Search's are: 16. It set no
 * shape, so Material's OutlinedTextField drew its own 4 corner. Each corner
 * of the edge at rest is compared, pixel by pixel, with a box edged 1 in the
 * same colour and rounded the control radius.
 *
 * Drawn at 1x, where a dp is a pixel.
 */
class KozmosTextareaCornerTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = Paparazzi(
        deviceConfig = DeviceConfig.PIXEL_5.copy(
            screenWidth = 360,
            screenHeight = 300,
            xdpi = 160,
            ydpi = 160,
            density = Density.MEDIUM
        ),
        snapshotHandler = frames.handler
    )

    /** The corners' reach: past the control radius. */
    private val reach = 20

    /** Draws [content] on background/0: what was drawn, the page's colour and the box of what is not the page. */
    private fun draw(dark: Boolean, content: @Composable () -> Unit): Triple<DrawnPixels, Int, IntArray> {
        var page = 0
        val pixels = paparazzi.drawn(frames) {
            CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark) {
                KozmosMaterialTheme {
                    page = KozmosThemeTokens.primitivesColorsBackground0.toArgb()
                    Box(Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground0)) {
                        Box(Modifier.padding(24.dp)) { content() }
                    }
                }
            }
        }
        var left = Int.MAX_VALUE; var top = Int.MAX_VALUE; var right = -1; var bottom = -1
        for (y in 0 until pixels.height) for (x in 0 until pixels.width) {
            if (!DrawnPixels.matches(pixels.argb(x, y), page, 6)) {
                if (x < left) left = x; if (x > right) right = x
                if (y < top) top = y; if (y > bottom) bottom = y
            }
        }
        check(right >= 0) { "nothing was drawn" }
        return Triple(pixels, page, intArrayOf(left, top, right, bottom))
    }

    /** Each of the four corners' pixels, [reach] square, from the box's own corner inward. */
    private fun corners(drawn: Triple<DrawnPixels, Int, IntArray>): List<List<Int>> {
        val (pixels, _, box) = drawn
        val (left, top, right, bottom) = box.toList()
        return listOf(left to top, right to top, left to bottom, right to bottom).map { (cx, cy) ->
            val dx = if (cx == left) 1 else -1
            val dy = if (cy == top) 1 else -1
            (0 until reach).flatMap { j -> (0 until reach).map { i -> pixels.argb(cx + dx * i, cy + dy * j) } }
        }
    }

    @Test fun theTextAreasEdgeIsRoundedTheControlRadius() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            val theme = if (dark) "dark" else "light"
            val expected = corners(draw(dark) {
                Box(
                    Modifier.size(200.dp, 96.dp).border(
                        1.dp,
                        KozmosThemeTokens.semanticsBorderInput,
                        RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
                    )
                )
            })
            val drawn = corners(draw(dark) { KozmosTextarea(value = "", onValueChange = {}) })
            for ((at, pair) in listOf("top left", "top right", "bottom left", "bottom right").zip(drawn.zip(expected))) {
                val (mine, rounded) = pair
                val off = mine.indices.count { !DrawnPixels.matches(mine[it], rounded[it], 24) }
                if (off > 4) wrong += "$theme, $at: $off of its ${reach * reach} pixels differ from an edge rounded the control radius, 16"
            }
        }
        assertEquals("text area corners that are not the control radius", emptyList<String>(), wrong)
    }
}
