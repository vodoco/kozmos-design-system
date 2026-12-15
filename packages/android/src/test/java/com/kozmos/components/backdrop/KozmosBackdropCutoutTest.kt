package com.kozmos.components.backdrop

import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.kozmos.components.Press
import com.kozmos.components.UnpaintedIndication
import com.kozmos.components.live
import com.kozmos.components.press
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * Backdrop's cut-out (GAP-189), as React's `target`: the dim takes a tap and
 * reports it, a tap inside the cut-out reaches the control it lights, and the
 * dim is still no control TalkBack or a keyboard reaches. The hole is the
 * target grown by 8, its corners no rounder than half its side.
 */
class KozmosBackdropCutoutTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    @Test fun theHoleIsTheTargetGrownBy8WithCornersNoRounderThanItsSide() {
        val hole = kozmosCutoutHole(Rect(100f, 100f, 144f, 144f), 8f, 16f)
        assertEquals(Rect(92f, 92f, 152f, 152f), hole.rect)
        assertEquals(16f, hole.radius)
        assertEquals("a point is lit as a circle", 4f, kozmosCutoutHole(Rect(100f, 100f, 100f, 100f), 4f, 16f).radius)
    }

    @Test fun aListOfTargetsIsLitAsOneBoxRoundThemAll() {
        // React's list: the one box round every rect, a 0 by 0 one a point.
        assertEquals(Rect(10f, 20f, 300f, 400f), kozmosCutoutUnion(listOf(Rect(10f, 20f, 50f, 60f), Rect(300f, 400f, 300f, 400f))))
        assertEquals(null, kozmosCutoutUnion(emptyList()))
        var lit = 0
        var dim = 0
        paparazzi.live(content = {
            KozmosMaterialTheme {
                val density = LocalDensity.current
                val (left, right) = with(density) {
                    Rect(40.dp.toPx(), 40.dp.toPx(), 88.dp.toPx(), 88.dp.toPx()) to Rect(200.dp.toPx(), 40.dp.toPx(), 248.dp.toPx(), 88.dp.toPx())
                }
                Box(Modifier.fillMaxSize()) {
                    Box(Modifier.fillMaxSize().clickable { lit++ })
                    KozmosBackdrop(onTap = { dim++ }, targets = listOf(left, right))
                }
            }
        }) {
            val dp = view.resources.displayMetrics.density
            // Between the two rects: inside the box round both.
            press(Offset(144f * dp, 64f * dp), Press.Pointer)
            assertEquals("between the two is lit", 0, dim)
            assertEquals("and reaches what is under it", 1, lit)
            press(Offset(144f * dp, 200f * dp), Press.Pointer)
            assertEquals("under the box is dim", 1, dim)
        }
    }

    @Test fun aTapInTheCutoutReachesWhatItLightsAndOneOnTheDimIsReported() {
        var lit = 0
        var dim = 0
        paparazzi.live(content = {
            KozmosMaterialTheme {
                CompositionLocalProvider(LocalIndication provides UnpaintedIndication) {
                    val density = LocalDensity.current
                    val target = with(density) { Rect(40.dp.toPx(), 40.dp.toPx(), 88.dp.toPx(), 88.dp.toPx()) }
                    Box(Modifier.fillMaxSize()) {
                        Box(
                            Modifier
                                .offset(40.dp, 40.dp)
                                .size(48.dp)
                                .semantics { contentDescription = "Layers" }
                                .clickable { lit++ }
                        )
                        KozmosBackdrop(onTap = { dim++ }, target = target)
                    }
                }
            }
        }) {
            val tree = read()
            val button = tree.named("Layers")
            press(button.frame.center, Press.Pointer)
            assertEquals("the lit control takes the tap", 1, lit)
            assertEquals(0, dim)
            for (at in listOf(Offset(4f, 4f), Offset(button.frame.right + 80f, button.frame.center.y), Offset(button.frame.center.x, button.frame.bottom + 80f))) {
                press(at, Press.Pointer)
            }
            assertEquals("each tap on the dim is reported", 3, dim)
            assertEquals(1, lit)
            for (node in tree.unmerged.filter { it.description != "Layers" }) {
                assertTrue("a node TalkBack can activate: $node", node.click == null)
                assertTrue("a node a keyboard can focus: $node", node.requestFocus == null)
            }
        }
    }
}
