package com.kozmos.components.backdrop

import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathOperation
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.Press
import com.kozmos.components.UnpaintedIndication
import com.kozmos.components.live
import com.kozmos.components.press
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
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

    /** Whether [this] holds the point, as Compose asks a clipped layer's outline. */
    private fun Path.holds(x: Float, y: Float): Boolean {
        val at = Path().apply { addRect(Rect(x - 0.05f, y - 0.05f, x + 0.05f, y + 0.05f)) }
        return !Path.combine(PathOperation.Intersect, this, at).isEmpty
    }

    @Test fun theDimIsTheBoxButTheHoleAndNothingPastIt() {
        val (w, h) = 400f to 300f
        val dim = kozmosCutoutDim(KozmosCutoutHole(Rect(92f, 92f, 152f, 152f), 16f), w, h)
        for ((x, y) in listOf(1f to 1f, 120f to 91f, 120f to 153f, 91f to 120f, 153f to 120f, 399f to 299f)) {
            assertTrue("the dim at $x, $y", dim.holds(x, y))
        }
        assertFalse("the hole reaches what it lights", dim.holds(120f, 120f))
        // Wholly off the box each way (a target scrolled away): the whole box
        // takes the dim's taps, and no band reaches past it, where nothing is
        // dimmed.
        for ((side, away) in listOf(
            "above" to Rect(100f, -300f, 160f, -240f), "below" to Rect(100f, 500f, 160f, 560f),
            "left" to Rect(-300f, 100f, -240f, 160f), "right" to Rect(600f, 100f, 660f, 160f)
        )) {
            val off = kozmosCutoutDim(KozmosCutoutHole(away, 16f), w, h)
            assertEquals("$side: it reaches past the box", Rect(0f, 0f, w, h), off.getBounds())
            for ((x, y) in listOf(1f to 1f, 130f to 1f, 130f to 299f, 1f to 150f, 399f to 150f, 200f to 150f)) {
                assertTrue("$side: the dim at $x, $y takes no tap", off.holds(x, y))
            }
        }
    }

    /**
     * GAP-383: the hole is round at its corners and its box is not, and a tap
     * in between, on what is dimmed, went through to it unreported. The default
     * corner is 16: 2 in from the box's corner each way is dim, 6 in is lit.
     */
    @Test fun aTapBetweenTheHolesCurveAndItsBoxIsTheDims() {
        for (direction in LayoutDirection.values()) {
            var under = 0
            var dim = 0
            var left by mutableStateOf(40)
            paparazzi.live(durationMillis = 20_000, content = {
                KozmosMaterialTheme {
                    CompositionLocalProvider(LocalIndication provides UnpaintedIndication, LocalLayoutDirection provides direction) {
                        val target = with(LocalDensity.current) { Rect(left.dp.toPx(), 40.dp.toPx(), (left + 48).dp.toPx(), 88.dp.toPx()) }
                        Box(Modifier.fillMaxSize()) {
                            Box(Modifier.fillMaxSize().clickable { under++ })
                            KozmosBackdrop(onTap = { dim++ }, target = target)
                        }
                    }
                }
            }) {
                val dp = view.resources.displayMetrics.density
                // The second place, as a target that moves is followed.
                for (at in listOf(40, 180)) {
                    left = at
                    frames(2)
                    val hole = Rect(at - 8f, 32f, at + 56f, 96f)
                    for ((inset, lit) in listOf(2f to false, 6f to true)) {
                        for ((x, y) in listOf(hole.left + inset to hole.top + inset, hole.right - inset to hole.top + inset, hole.left + inset to hole.bottom - inset, hole.right - inset to hole.bottom - inset)) {
                            under = 0
                            dim = 0
                            press(Offset(x * dp, y * dp), Press.Finger)
                            assertEquals("$direction, $inset in at $x, $y: the dim's, what is under it", if (lit) 0 to 1 else 1 to 0, dim to under)
                        }
                    }
                }
            }
        }
    }

    @Test fun aTargetScrolledAboveTheBackdropLeavesWhatIsAboveItToItself() {
        // The backdrop under a strip it does not dim, its target scrolled up
        // into that strip: a tap on the strip is the strip's, not the dim's.
        var above = 0
        var dim = 0
        paparazzi.live(content = {
            KozmosMaterialTheme {
                CompositionLocalProvider(LocalIndication provides UnpaintedIndication) {
                    val target = with(LocalDensity.current) { Rect(40.dp.toPx(), -150.dp.toPx(), 88.dp.toPx(), -102.dp.toPx()) }
                    Column(Modifier.fillMaxSize()) {
                        Box(Modifier.fillMaxWidth().height(200.dp).semantics { contentDescription = "Above" }.clickable { above++ })
                        Box(Modifier.fillMaxWidth().height(300.dp)) { KozmosBackdrop(onTap = { dim++ }, target = target) }
                    }
                }
            }
        }) {
            val strip = read().named("Above")
            // Right of the target, low in the strip: under where a band once reached.
            press(Offset(strip.frame.right - 40f, strip.frame.bottom - 20f), Press.Pointer)
            assertEquals("the strip takes its tap", 1, above)
            assertEquals("the dim reports none", 0, dim)
        }
    }

    @Test fun aTargetScrolledFarBelowLeavesNoPartOfTheDimThatTakesNoTap() {
        // The column above a hole far below the box was in no band: a tap
        // there reached what the dim covers, unreported.
        var under = 0
        var dim = 0
        paparazzi.live(content = {
            KozmosMaterialTheme {
                CompositionLocalProvider(LocalIndication provides UnpaintedIndication) {
                    val target = with(LocalDensity.current) { Rect(120.dp.toPx(), 3000.dp.toPx(), 168.dp.toPx(), 3048.dp.toPx()) }
                    Box(Modifier.fillMaxSize()) {
                        Box(Modifier.fillMaxSize().clickable { under++ })
                        KozmosBackdrop(onTap = { dim++ }, target = target)
                    }
                }
            }
        }) {
            val dp = view.resources.displayMetrics.density
            press(Offset(144f * dp, 40f * dp), Press.Pointer)
            assertEquals("the dim takes the tap over the target's column", 1, dim)
            assertEquals("and what it covers takes none", 0, under)
        }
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
