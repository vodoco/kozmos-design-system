package com.kozmos.components

import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.graphics.toArgb
import com.kozmos.components.aisearchbutton.KozmosAISearchButton
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import kotlin.math.cos
import kotlin.math.sin

/** The assistant's six colours (GAP-532), which its search and a Button both read. */
class KozmosAIColorsTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private fun contrast(a: Color, b: Color): Double {
        val (dark, light) = listOf(a.luminance(), b.luminance()).sorted()
        return (light + 0.05) / (dark + 0.05)
    }

    private fun between(a: Color, b: Color, at: Float) =
        Color(a.red + (b.red - a.red) * at, a.green + (b.green - a.green) * at, a.blue + (b.blue - a.blue) * at)

    @Test fun everyColourAlongAMarkReadsThreeToOneOnWhatItStandsOn() {
        for (dark in listOf(false, true)) {
            var mark = emptyList<Color>()
            var pure = emptyList<Color>()
            var grounds = emptyMap<String, Color>()
            paparazzi.drawPart(frames, dark) {
                mark = KozmosAIColors.mark
                pure = KozmosAIColors.ring
                grounds = mapOf(
                    "the page" to KozmosThemeTokens.primitivesColorsBackground0,
                    "a muted fill" to KozmosThemeTokens.primitivesColorsBackground100,
                    "the hover fill" to KozmosThemeTokens.semanticsHoverFill,
                    "theme 0" to KozmosThemeTokens.primitivesColorsTheme0
                )
            }
            fun least(colours: List<Color>, ground: Color) = colours.zipWithNext().minOf { (a, b) ->
                (0..10).minOf { contrast(between(a, b, it / 10f), ground) }
            }
            assertEquals("six of them", 6, mark.distinct().size)
            for ((name, ground) in grounds) {
                val read = least(mark, ground)
                println("The assistant's colours on $name, dark $dark: $read to 1 at the least, ${least(pure, ground)} unmixed")
                assertTrue("dark $dark, on $name: $read to 1", read >= 3.0)
            }
            // What the mixing is for: unmixed, some are too pale in light.
            if (!dark) assertTrue(least(pure, grounds.getValue("the page")) < 3.0)
        }
    }

    /** The light over what the assistant is doing (decision 330), on a bubble, from the muted words into it and out of it. */
    @Test fun everyColourAWordWearsReadsFourAndAHalfToOneOnABubble() {
        for (dark in listOf(false, true)) {
            var words = emptyList<Color>()
            var pure = emptyList<Color>()
            var ink = Color.Unspecified
            var muted = Color.Unspecified
            var bubble = Color.Unspecified
            paparazzi.drawPart(frames, dark) {
                words = KozmosAIColors.words
                pure = KozmosAIColors.ring
                ink = KozmosInk.Default
                muted = KozmosThemeTokens.primitivesColorsForeground400
                bubble = KozmosThemeTokens.primitivesColorsBackground0
            }
            val along = listOf(muted) + words + muted
            val read = along.zipWithNext().minOf { (a, b) -> (0..10).minOf { contrast(between(a, b, it / 10f), bubble) } }
            println("What the assistant is doing, dark $dark: $read to 1 at the least")
            assertTrue("dark $dark: $read to 1", read >= 4.5)
            // packages/styles/src/styles/owned-components.css, kozmos-ai-activity
            listOf(100, 80, 64, 87, 100, 100).forEachIndexed { i, share ->
                val want = between(ink, pure[i], share / 100f).toArgb()
                assertTrue("dark $dark, colour $i: ${DrawnPixels.hex(words[i].toArgb())}, not ${DrawnPixels.hex(want)}", DrawnPixels.matches(words[i].toArgb(), want, 1))
            }
        }
    }

    @Test fun aMarkIsEachColourWithTheWebsShareOfTheInk() {
        for (dark in listOf(false, true)) {
            var mark = emptyList<Color>()
            var pure = emptyList<Color>()
            var ink = Color.Unspecified
            paparazzi.drawPart(frames, dark) {
                mark = KozmosAIColors.mark
                pure = KozmosAIColors.ring
                ink = KozmosInk.Default
            }
            // packages/react/src/recipes/ai-colors.ts
            listOf(100, 85, 70, 95, 100, 100).forEachIndexed { i, share ->
                val want = between(ink, pure[i], share / 100f).toArgb()
                assertTrue("dark $dark, colour $i: ${DrawnPixels.hex(mark[i].toArgb())}, not ${DrawnPixels.hex(want)}", DrawnPixels.matches(mark[i].toArgb(), want, 1))
            }
        }
    }

    /** Red at the right, then clockwise: what AISearchButton drew before the colours had a place of their own. */
    @Test fun theSearchsRingIsDrawnInThem() {
        for (dark in listOf(false, true)) {
            var want = emptyList<Color>()
            val drawing = paparazzi.drawPart(frames, dark) {
                want = listOf(
                    KozmosThemeTokens.semanticsDataRed,
                    KozmosThemeTokens.semanticsDataYellow,
                    KozmosThemeTokens.primitivesColorsEmotionalSuccess500,
                    KozmosThemeTokens.semanticsDataTeal,
                    KozmosThemeTokens.semanticsDataBlue,
                    KozmosThemeTokens.semanticsDataPurple
                )
                KozmosAISearchButton({})
            }
            val ring: Rect = drawing.boxOf(drawing.tree.named("AI search"))
            want.forEachIndexed { i, colour ->
                val angle = Math.toRadians(60.0 * i)
                val got = drawing.at(ring.center.x + 22.75f * cos(angle).toFloat(), ring.center.y + 22.75f * sin(angle).toFloat())
                assertTrue("dark $dark, at ${60 * i}: ${DrawnPixels.hex(got)}, not ${DrawnPixels.hex(colour.toArgb())}", DrawnPixels.matches(got, colour.toArgb(), 14))
            }
        }
    }
}
