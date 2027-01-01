package com.kozmos.components.progress

import androidx.compose.foundation.layout.width
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawPart
import com.kozmos.components.filmPart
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

    /** As the web's bars do: both of them, and a ring has its own time. */
    @Test fun aBarMovesToANewValueIn150MsAndIsThereAtOnceWithTheAnimationsOff() {
        for (placement in KozmosProgressPlacement.entries) {
            var progress by mutableFloatStateOf(0.1f)
            /** How much of the bar is filled, in every frame of a film at 30 a second. */
            fun moments(animations: Float): List<Float> = buildList {
                progress = 0.1f
                paparazzi.filmPart(
                    frames, millis = 1000, animations = animations, script = { frames(5); progress = 0.9f },
                    each = { drawn -> add((0..320).map { it / 4f }.first { it >= 79.5f || DrawnPixels.matches(drawn.at(it, 2f), 0xFFC7CAD1.toInt(), 3) && it > 3f }) },
                    content = { KozmosProgress(progress, Modifier.width(80.dp), placement = placement) }
                )
            }
            val moved = moments(1f)
            assertEquals("$placement: from a tenth: $moved", 8f, moved.first(), 1f)
            assertEquals("$placement: to nine: $moved", 72f, moved.last(), 1f)
            val between = moved.filter { it in 10f..70f }
            assertTrue("$placement: on its way for 150 ms, 33 a frame: $moved", between.size in 2..5)
            val still = moments(0f)
            assertEquals("$placement: at once: $still", 72f, still.last(), 1f)
            assertTrue("$placement: and never between: $still", still.none { it in 10f..70f })
        }
    }
}
