package com.kozmos.components.backdrop

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawn
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * The dim and its ring cover their box and no more, as React's: a target
 * scrolled out of the box leaves what is outside it undimmed. Filled even-odd
 * and unclipped, the hole's rect off the box was drawn dim, and ringed, where
 * it lay.
 */
class KozmosBackdropCutoutPixelsTest {
    private val frames = KeptFrames()

    @get:Rule
    val paparazzi = pixelsPaparazzi(frames)

    @Test fun theDimAndItsRingStayInTheirBoxWhenTheTargetIsOffIt() {
        val drawn: DrawnPixels = paparazzi.drawn(frames) {
            KozmosMaterialTheme {
                // The backdrop in the lower half, its target scrolled up into
                // the white upper half; the lower half is laid, so drawn, after.
                val target = with(LocalDensity.current) { Rect(40.dp.toPx(), -150.dp.toPx(), 88.dp.toPx(), -102.dp.toPx()) }
                Column(Modifier.fillMaxSize().background(Color.White)) {
                    Box(Modifier.fillMaxWidth().weight(1f))
                    Box(Modifier.fillMaxWidth().weight(1f)) { KozmosBackdrop(onTap = {}, target = target) }
                }
            }
        }
        val half = drawn.height / 2
        var marked = 0
        for (y in 0 until half - 2) for (x in 0 until drawn.width) {
            if (DrawnPixels.lightness(drawn.argb(x, y)) < 3 * 245) marked++
        }
        assertEquals("the dim or its ring drawn above its box, over $marked pixels", 0, marked)
        var dimmed = 0
        for (y in half + 2 until drawn.height) for (x in 0 until drawn.width) {
            if (DrawnPixels.lightness(drawn.argb(x, y)) < 3 * 200) dimmed++
        }
        assertTrue("the box is dimmed all over: $dimmed", dimmed > (drawn.height - half - 2) * drawn.width * 9 / 10)
    }
}
