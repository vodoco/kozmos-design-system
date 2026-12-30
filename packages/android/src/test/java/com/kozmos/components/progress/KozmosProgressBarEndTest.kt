package com.kozmos.components.progress

import androidx.compose.foundation.layout.width
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawPart
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * The moving end of a bar's fill is round, as its own ends are, whichever way
 * it is read; it was square. None done draws no fill, and all done fills it.
 */
class KozmosProgressBarEndTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** How far each of a bar's rows is filled, in dp from where it begins: its top row, its middle one and its foot. */
    private fun filled(progress: Float, direction: LayoutDirection): List<Float> {
        var fill = 0
        val drawn = paparazzi.drawPart(frames, zoom = 3f) {
            fill = KozmosThemeTokens.primitivesColorsTheme600.toArgb()
            CompositionLocalProvider(LocalLayoutDirection provides direction) { KozmosProgress(progress, Modifier.width(80.dp)) }
        }
        val bar = checkNotNull(drawn.extent()) { "no bar" }
        assertEquals("as wide as it is asked to be", 80f, bar.width, 0.5f)
        return listOf(bar.top + 1f, bar.center.y, bar.bottom - 1f).map { y ->
            val xs = generateSequence(bar.left) { it + 0.125f }.takeWhile { it < bar.right }.filter { DrawnPixels.matches(drawn.at(it, y), fill, 24) }.toList()
            when {
                xs.isEmpty() -> 0f
                direction == LayoutDirection.Ltr -> xs.last() - bar.left
                else -> bar.right - xs.first()
            }
        }
    }

    @Test fun theFillsMovingEndIsRound() {
        for (direction in LayoutDirection.entries) {
            val (top, middle, foot) = filled(0.5f, direction)
            assertEquals("$direction: half is done", 40f, middle, 0.5f)
            // A round of 4: one dp from its edge it is 1.4 short of its end.
            assertEquals("$direction: the end's top", 38.6f, top, 0.7f)
            assertEquals("$direction: the end's foot", 38.6f, foot, 0.7f)
        }
    }

    @Test fun noneIsNoFillAndAllIsTheBar() {
        for (direction in LayoutDirection.entries) {
            assertEquals("$direction: none done", listOf(0f, 0f, 0f), filled(0f, direction))
            assertTrue("$direction: all done", filled(1f, direction)[1] > 79f)
            assertEquals("$direction: a little done is no wider than it is", 2f, filled(0.025f, direction)[1], 0.5f)
        }
    }
}
