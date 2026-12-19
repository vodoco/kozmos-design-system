package com.kozmos.components.mapview

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.boundsInRoot
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawn
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import kotlin.math.roundToInt
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * React's MapView `variant="fill"` (GAP-187): a map edge to edge in its
 * container, with no border, no rounded corners and no 400 floor. Framed,
 * the default, keeps all three.
 */
class KozmosMapViewFillTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val host = 0xFFFF00FF.toInt()

    /**
     * A filling map is its fill to its very corners and its very edge, in
     * both themes: no curve shows the host behind it, and no border is drawn
     * round it.
     */
    @Test fun aFillMapDrawsNoCornersAndNoEdge() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            var density = 1f
            var canvas = IntSize(1, 1)
            var map = Rect.Zero
            val drawn = paparazzi.drawn(frames) {
                density = LocalDensity.current.density
                CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark) {
                    KozmosMaterialTheme {
                        Box(Modifier.fillMaxSize().background(Color(host)).onGloballyPositioned { canvas = it.size }) {
                            KozmosMapView(
                                Modifier.padding(16.dp).size(240.dp, 400.dp).onGloballyPositioned { map = it.boundsInRoot() },
                                variant = KozmosMapViewVariant.Fill
                            )
                        }
                    }
                }
            }
            // Paparazzi's image may be scaled down from the layout's pixels.
            fun at(x: Float, y: Float) = drawn.argb(
                (x * drawn.width / canvas.width).roundToInt(),
                (y * drawn.height / canvas.height).roundToInt()
            )
            val mode = if (dark) "dark" else "light"
            val middle = at(map.center.x, map.center.y)
            if (DrawnPixels.matches(middle, host, 8)) wrong += "$mode: no fill drawn inside the map"
            // Corners 1.5dp in from both edges, inside a framed map's 16dp
            // curve; edges half a dp in, on a framed map's 1dp border.
            val inset = 1.5f * density
            val edge = 0.5f * density
            val edges = mapOf(
                "top start corner" to at(map.left + inset, map.top + inset),
                "top end corner" to at(map.right - inset, map.top + inset),
                "bottom start corner" to at(map.left + inset, map.bottom - inset),
                "bottom end corner" to at(map.right - inset, map.bottom - inset),
                "start edge" to at(map.left + edge, map.center.y),
                "top edge" to at(map.center.x, map.top + edge)
            )
            for ((edge, colour) in edges) {
                if (!DrawnPixels.matches(colour, middle, 8)) {
                    wrong += "$mode $edge: ${DrawnPixels.hex(colour)}, not the fill's ${DrawnPixels.hex(middle)}"
                }
            }
        }
        assertTrue(wrong.joinToString("; "), wrong.isEmpty())
    }

    /**
     * With room to grow, a filling map is as tall as what it holds, 120dp
     * here, with no 400dp floor; a framed one is 400dp tall holding the same.
     */
    @Test fun aFillMapHasNoFourHundredFloor() {
        var density = 1f
        var fill = Rect.Zero
        var framed = Rect.Zero
        paparazzi.drawn(frames) {
            density = LocalDensity.current.density
            KozmosMaterialTheme {
                Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
                    KozmosMapView(
                        Modifier.fillMaxWidth().onGloballyPositioned { fill = it.boundsInRoot() },
                        variant = KozmosMapViewVariant.Fill
                    ) { Spacer(Modifier.fillMaxWidth().height(120.dp)) }
                    KozmosMapView(
                        Modifier.fillMaxWidth().onGloballyPositioned { framed = it.boundsInRoot() }
                    ) { Spacer(Modifier.fillMaxWidth().height(120.dp)) }
                }
            }
        }
        assertEquals("the filling map is not as tall as what it holds", 120f, fill.height / density, 0.5f)
        assertEquals("the framed map has lost its 400dp floor", 400f, framed.height / density, 0.5f)
    }
}
