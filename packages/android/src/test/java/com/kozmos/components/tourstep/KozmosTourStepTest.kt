package com.kozmos.components.tourstep

import app.cash.paparazzi.DeviceConfig
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.Press
import com.kozmos.components.UnpaintedIndication
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.live
import com.kozmos.components.press
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * TourStep's rules, as React's recipe (`recipes/tour-step.ts`) and
 * TourStep.test.tsx hold them: its words, the count and the position, where
 * the card goes and where its arrow points, what TalkBack hears, where focus
 * goes, and that the dim reports a tap while the lit target takes one.
 */
class KozmosTourStepTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val screen = Rect(0f, 0f, 390f, 844f)
    private val card = Size(358f, 240f)

    private fun place(
        anchor: Rect?,
        side: KozmosTourStepSide = KozmosTourStepSide.Bottom,
        align: KozmosTourStepAlign = KozmosTourStepAlign.Center,
        direction: LayoutDirection = LayoutDirection.Ltr,
        size: Size = card,
        bounds: Rect = screen
    ) = KozmosTourStepPlacement.place(size, anchor, bounds, side, align, direction, edge = 16f, offset = 24f, corner = 16f, arrowWidth = 24f)

    // region the rules

    @Test fun theCountAndTheStepShownAreReacts() {
        assertEquals(0, KozmosTourStepCount.of(null, 3).count)
        assertEquals(0, KozmosTourStepCount.of(-2, 1).count)
        assertEquals(2, KozmosTourStepCount.of(5, 2).shown)
        assertEquals("past the count reads as the last", 5, KozmosTourStepCount.of(5, 9).shown)
        assertEquals("before the first reads as the first", 1, KozmosTourStepCount.of(5, 0).shown)
        assertEquals("2 of 5", kozmosTourStepPosition(2, 5))
        assertEquals(listOf("Top", "Right", "Bottom", "Left"), KozmosTourStepSide.entries.map { it.name })
        assertEquals(listOf("Start", "Center", "End"), KozmosTourStepAlign.entries.map { it.name })
        assertEquals(listOf("Info", "Warning"), KozmosTourStepInstructionTone.entries.map { it.name })
    }

    @Test fun theCardSitsBelowItsTargetAndMovesAboveWithoutRoom() {
        val near = Rect(173f, 100f, 217f, 144f)
        val below = place(near)
        assertEquals(KozmosTourStepSide.Bottom, below.side)
        assertEquals(near.bottom + 24f, below.origin.y)
        assertEquals("slid to keep 16 from the edge", 16f, below.origin.x)
        assertEquals("the arrow points at the target's middle", near.center.x - 16f, below.arrow)
        val low = Rect(173f, 700f, 217f, 744f)
        val above = place(low)
        assertEquals(KozmosTourStepSide.Top, above.side)
        assertEquals(low.top - 24f - card.height, above.origin.y)
        assertEquals("no room above: below", KozmosTourStepSide.Bottom, place(near, side = KozmosTourStepSide.Top).side)
    }

    @Test fun startAndEndFollowTheReadingDirection() {
        val wide = Rect(0f, 0f, 1024f, 768f)
        val target = Rect(400f, 100f, 600f, 144f)
        val size = Size(372f, 200f)
        assertEquals(target.left, place(target, align = KozmosTourStepAlign.Start, size = size, bounds = wide).origin.x)
        assertEquals(
            target.right,
            place(target, align = KozmosTourStepAlign.Start, direction = LayoutDirection.Rtl, size = size, bounds = wide).origin.x + size.width
        )
        assertEquals(target.right, place(target, align = KozmosTourStepAlign.End, size = size, bounds = wide).origin.x + size.width)
        val beside = place(target, side = KozmosTourStepSide.Right, align = KozmosTourStepAlign.Start, size = size, bounds = wide)
        assertEquals(KozmosTourStepSide.Right, beside.side)
        assertEquals(Offset(target.right + 24f, target.top), beside.origin)
    }

    @Test fun besideATargetWithNoRoomEitherSideTheCardGoesBelow() {
        val target = Rect(150f, 100f, 240f, 144f)
        assertEquals(KozmosTourStepSide.Bottom, place(target, side = KozmosTourStepSide.Right).side)
    }

    @Test fun withNothingToPointAtTheCardIsCentredWithNoArrow() {
        val placed = place(null, size = Size(358f, 300f))
        assertNull(placed.side)
        assertEquals(Offset(16f, (844f - 300f) / 2), placed.origin)
    }

    @Test fun theArrowStaysOffTheCardsCorners() {
        assertEquals("the corner's 16 and half the arrow", 28f, place(Rect(0f, 100f, 20f, 120f)).arrow)
    }

    // endregion

    // region what TalkBack hears

    @Composable
    private fun Region(step: @Composable (com.kozmos.components.tourstep.KozmosTourTarget) -> Unit) {
        KozmosMaterialTheme {
            CompositionLocalProvider(LocalIndication provides UnpaintedIndication) {
                val layers = rememberKozmosTourTarget()
                Box(Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground0)) {
                    Column(Modifier.padding(24.dp)) {
                        KozmosButton(onClick = {}, modifier = Modifier.kozmosTourTarget(layers)) { Text("Layers") }
                    }
                    step(layers)
                }
            }
        }
    }

    @Test fun theCardIsAPaneNamedByItsTitleAndReadsItsPositionAndProgress() {
        val tree = paparazzi.readSemantics {
            Region { layers ->
                KozmosTourStep(
                    title = "Change what the map shows", target = layers, tourLabel = "Map tour", step = 2, stepCount = 5,
                    body = "Layers turns the map's layers on and off.", instruction = "Tap Layers.",
                    onBack = {}, onNext = {}, onClose = {}
                )
            }
        }
        assertTrue("the card is a pane named by its title", tree.unmerged.any { it.paneTitle == "Change what the map shows" })
        assertTrue("its title is a heading", tree.merged.any { it.heading && it.words == "Change what the map shows" })
        tree.named("Map tour, 2 of 5")
        val progress = tree.named("Tour progress")
        assertEquals("read as the position, not a percentage", "2 of 5", progress.stateDescription)
        assertEquals(2f, progress.progressRange?.current)
        assertEquals(5f, progress.progressRange?.range?.endInclusive)
        assertFalse("the words beside the bar are not read again", tree.merged.any { it.words == "2 of 5" })
        tree.named("Close")
        tree.saying("Back")
        tree.saying("Next")
        assertTrue(
            "the instruction is in a polite live region",
            tree.unmerged.any { it.liveRegion == LiveRegionMode.Polite }
        )
    }

    @Test fun aCoachmarkHasNoPositionNoProgressAndNoBackOrNext() {
        val tree = paparazzi.readSemantics {
            Region { layers ->
                KozmosTourStep(title = "New: map layers", target = layers, body = "Turn the heat map on here.", onClose = {})
            }
        }
        assertFalse(tree.merged.any { it.description == "Tour progress" })
        assertFalse(tree.merged.any { it.words == "Back" || it.words == "Next" })
        tree.named("Close")
        assertTrue(
            "the live region is mounted with no instruction in it",
            tree.unmerged.any { it.liveRegion == LiveRegionMode.Polite }
        )
    }

    @Test fun aDisabledNextIsReadDisabled() {
        val tree = paparazzi.readSemantics {
            Region { layers ->
                KozmosTourStep(title = "Find a place", target = layers, step = 3, stepCount = 5, onNext = {}, nextDisabled = true)
            }
        }
        assertFalse(tree.saying("Next").enabled)
    }

    // endregion

    // region taps and focus

    @Test fun theLitTargetTakesATapAndTheDimOnlyReportsOne() {
        var target = 0
        var outside = 0
        var closed = 0
        paparazzi.live(content = {
            KozmosMaterialTheme {
                CompositionLocalProvider(LocalIndication provides UnpaintedIndication) {
                    val layers = rememberKozmosTourTarget()
                    Box(Modifier.fillMaxSize()) {
                        Column(Modifier.padding(24.dp)) {
                            KozmosButton(onClick = { target++ }, modifier = Modifier.kozmosTourTarget(layers)) { Text("Layers") }
                        }
                        KozmosTourStep(
                            title = "Map layers", target = layers, onClose = { closed++ }, onInteractOutside = { outside++ }
                        )
                    }
                }
            }
        }) {
            val button = read().saying("Layers")
            press(button.frame.center, Press.Finger)
            assertEquals("the lit target takes the tap", 1, target)
            assertEquals(0, outside)
            // Under the target, left of the card: the dim.
            press(Offset(4f, button.frame.bottom + 200f), Press.Finger)
            assertEquals("a tap on the dim is reported", 1, outside)
            assertEquals("and leaves the step open", 0, closed)
            assertEquals(1, target)
        }
    }

    @Test fun focusGoesToNextAsTheStepOpensAndBackToTheTargetAsItCloses() {
        var open by mutableStateOf(true)
        paparazzi.live(content = {
            Region { layers ->
                KozmosTourStep(title = "Map layers", open = open, target = layers, step = 2, stepCount = 5, onNext = {}, onClose = {})
            }
        }) {
            frames(4)
            assertTrue("Next has focus as the step opens", read().saying("Next").focused == true)
            open = false
            frames(4)
            assertTrue("the target has it back as the step closes", read().saying("Layers").focused == true)
        }
    }

    @Test fun focusGoesToTheCardWhenNextIsDisabled() {
        paparazzi.live(content = {
            Region { layers ->
                KozmosTourStep(title = "Map layers", target = layers, onNext = {}, nextDisabled = true)
            }
        }) {
            frames(4)
            val card = read().unmerged.single { it.paneTitle == "Map layers" }
            assertTrue("the card has focus", card.focused == true)
            assertFalse(read().saying("Next").focused == true)
        }
    }

    @Test fun rightToLeftTheCardStartsAtTheTargetsRight() {
        // A tablet's width, so the card lines up by its start, not by an edge.
        paparazzi.unsafeUpdateConfig(deviceConfig = DeviceConfig.PIXEL_C)
        var targetRight = 0f
        var cardRight = 0f
        paparazzi.live(content = {
            CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
                Region { layers ->
                    KozmosTourStep(title = "Map layers", target = layers, align = KozmosTourStepAlign.Start, onClose = {})
                }
            }
        }) {
            val tree = read()
            targetRight = tree.saying("Layers").frame.right
            cardRight = tree.unmerged.single { it.paneTitle == "Map layers" }.frame.right
        }
        assertEquals("the card's start is the target's right edge", targetRight, cardRight, 1.5f)
    }

    // endregion
}
