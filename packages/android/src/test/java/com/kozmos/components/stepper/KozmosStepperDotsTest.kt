package com.kozmos.components.stepper

import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawPart
import com.kozmos.components.live
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.readSemantics
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** GAP-457: React's Stepper `variant="dots"` and `positionLabel`, a tour's progress. */
class KozmosStepperDotsTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val steps = listOf("Find your gate", "Ask for help", "Share your trip", "Done")

    @Test fun theCurrentDotIsTheLongOneAndTheDoneOnesAreInTheThemesColour() {
        for (dark in listOf(false, true)) for (rtl in listOf(false, true)) {
            var theme = 0
            var pending = 0
            val drawn = paparazzi.drawPart(frames, dark, zoom = 1f) {
                theme = KozmosThemeTokens.primitivesColorsTheme500.toArgb()
                pending = KozmosThemeTokens.primitivesColorsForeground500.toArgb()
                CompositionLocalProvider(LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr) {
                    KozmosStepper(steps, 1, variant = KozmosStepperVariant.Dots)
                }
            }
            val dots = steps.map { name -> drawn.boxOf(drawn.tree.unmerged.single { it.description == name }) }
            assertEquals("8 across, and 20", listOf(8f, 20f, 8f, 8f), dots.map { Math.round(it.width).toFloat() })
            assertTrue("8 tall", dots.all { Math.round(it.height) == 8 })
            val inOrder = if (rtl) dots.reversed() else dots
            assertTrue("6 apart: $dots", inOrder.zipWithNext().all { (a, b) -> kotlin.math.abs(b.left - a.right - 6f) < 0.6f })
            assertEquals("as wide as its dots", 62f, drawn.boxOf(drawn.tree.unmerged.single { it.description == "Step 2 of 4" }).width, 0.6f)
            dots.forEachIndexed { index, dot ->
                val got = drawn.at(dot.center.x, dot.center.y)
                assertTrue("dot $index, dark $dark: ${DrawnPixels.hex(got)}", DrawnPixels.matches(got, if (index <= 1) theme else pending))
                // Round: its corner is the page's.
                assertTrue("dot $index is round", DrawnPixels.matches(drawn.at(dot.left + 0.4f, dot.top + 0.4f), drawn.page, 90))
            }
        }
    }

    private fun said(at: Int, words: ((Int, Int) -> String)? = null, of: List<String> = steps) = paparazzi.readSemantics {
        KozmosMaterialTheme {
            if (words == null) KozmosStepper(of, at, variant = KozmosStepperVariant.Dots)
            else KozmosStepper(of, at, variant = KozmosStepperVariant.Dots, positionLabel = words)
        }
    }

    @Test fun talkBackHearsWhereTheTourIsAndEachStepByName() {
        val tree = said(1)
        assertEquals(listOf("Step 2 of 4") + steps, tree.unmerged.mapNotNull { it.description })
        assertEquals("the current one marked", listOf("Ask for help"), tree.unmerged.filter { it.selected == true }.map { it.description })
        assertEquals("nothing drawn as words", emptyList<String>(), tree.unmerged.flatMap { it.texts })
        assertTrue("Étape 2 sur 4" in said(1, { step, count -> "Étape $step sur $count" }).unmerged.mapNotNull { it.description })
    }

    @Test fun theEndsAndAnEmptyTour() {
        assertEquals("not begun", "Step 1 of 4", said(-1).unmerged.firstNotNullOf { it.description })
        val done = said(4)
        assertEquals("all done", "Step 4 of 4", done.unmerged.firstNotNullOf { it.description })
        assertTrue(done.unmerged.none { it.selected == true })
        assertEquals("no steps, nothing said", emptyList<String>(), said(0, of = emptyList()).unmerged.mapNotNull { it.description })
    }

    @Test fun theNextDotGrowsAsTheTourGoesOn() {
        var at by mutableIntStateOf(0)
        paparazzi.live(content = { KozmosMaterialTheme { KozmosStepper(steps, at, variant = KozmosStepperVariant.Dots) } }) {
            fun widths() = steps.map { name -> read().unmerged.single { it.description == name }.frame.width }
            val before = widths()
            at = 1
            frames(4)
            val between = widths()
            assertTrue("on its way: $between", between[1] > before[1] && between[1] < before[0])
            frames(12)
            assertEquals("and there", listOf(before[1], before[0]), widths().take(2))
        }
    }

    @Test fun unlessAskedTheStepsAreNumberedAsTheyWere() {
        val tree = paparazzi.readSemantics { KozmosMaterialTheme { KozmosStepper(steps, 1) } }
        assertTrue(tree.merged.any { it.texts == listOf("2", "Ask for help") && it.selected == true })
        assertEquals(emptyList<String>(), tree.unmerged.mapNotNull { it.description })
    }
}
