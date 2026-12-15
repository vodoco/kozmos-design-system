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
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.input.InputMode
import androidx.compose.ui.input.InputModeManager
import androidx.compose.ui.platform.ComposeView
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalInputModeManager
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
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

    @Test fun aCoachmarksBodySits12UnderItsTitleWithCloseBesideIt() {
        var density = 0f
        val tree = paparazzi.readSemantics {
            density = LocalDensity.current.density
            Region { layers ->
                KozmosTourStep(title = "New: map layers", target = layers, body = "Turn the heat map on here.", onClose = {})
            }
        }
        val title = tree.merged.single { it.heading }
        val body = tree.saying("Turn the heat map on here.")
        // Close is out of the flow: the gap under the title is the sections'
        // 12, as the step card's and React's, not Close's 44.
        assertEquals(12f, (body.frame.top - title.frame.bottom) / density, 0.5f)
    }

    @Test fun eachStepHasALiveRegionOfItsOwnThatSaysItsInstruction() {
        var step by mutableStateOf(1)
        var instruction by mutableStateOf<String?>("Tap Layers.")
        paparazzi.live(content = {
            Region { layers ->
                KozmosTourStep(
                    title = "Map layers", target = layers, step = step, stepCount = 5, instruction = instruction, onNext = {}
                )
            }
        }) {
            fun region() = read().merged.single { it.liveRegion == LiveRegionMode.Polite }
            val first = region()
            assertEquals("the region says the instruction itself, so TalkBack reads it when it changes", listOf("Tap Layers."), first.texts)
            instruction = "Now pick Heat."
            frames(3)
            assertEquals("a change within a step is in the same region, and read out", first.id, region().id)
            assertEquals(listOf("Now pick Heat."), region().texts)
            step = 2
            instruction = "Tap Search."
            frames(3)
            assertTrue("a new step's region is a new one, read with the step, as React keys its card", region().id != first.id)
            assertEquals(listOf("Tap Search."), region().texts)
        }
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

    @Test fun theLitTargetTakesATapThatIsOutsideTheCardAsATapOnTheDimIs() {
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
            assertEquals("and it is outside the card, as React's", 1, outside)
            // Under the target, left of the card: the dim.
            press(Offset(4f, button.frame.bottom + 200f), Press.Finger)
            assertEquals("a tap on the dim is reported", 2, outside)
            assertEquals("and leaves the step open", 0, closed)
            assertEquals(1, target)
        }
    }

    @Test fun focusGoesToNextAsTheStepOpensAndBackToTheTargetAsItCloses() {
        var open by mutableStateOf(true)
        var outside = 0
        paparazzi.live(content = {
            Region { layers ->
                KozmosTourStep(
                    title = "Map layers", open = open, target = layers, step = 2, stepCount = 5, onNext = {}, onClose = {},
                    onInteractOutside = { outside++ }
                )
            }
        }) {
            frames(4)
            assertTrue("Next has focus as the step opens", read().saying("Next").focused == true)
            open = false
            frames(4)
            assertTrue("the target has it back as the step closes", read().saying("Layers").focused == true)
            assertEquals("focus going back as the step closes is not a move outside", 0, outside)
        }
    }

    @OptIn(ExperimentalComposeUiApi::class)
    private val touch = object : InputModeManager {
        override val inputMode = InputMode.Touch
        override fun requestInputMode(inputMode: InputMode) = false
    }

    @Test fun inTouchModeFocusGoesIntoTheCardAndBackToTheTargetAsItCloses() {
        // TalkBack's users are in touch mode, where a button takes no focus.
        var open by mutableStateOf(true)
        paparazzi.live(content = {
            CompositionLocalProvider(LocalInputModeManager provides touch) {
                Region { layers ->
                    KozmosTourStep(title = "Map layers", open = open, target = layers, step = 2, stepCount = 5, onNext = {}, onClose = {})
                }
            }
        }) {
            frames(4)
            val card = read().unmerged.single { it.paneTitle == "Map layers" }
            assertTrue("focus is in the card as the step opens", card.focused == true || read().saying("Next").focused == true)
            open = false
            frames(4)
            assertTrue("the target has it back as the step closes", read().saying("Layers").focused == true)
        }
    }

    @Test fun focusMovingOutOfTheCardFromAKeyboardIsOutside() {
        var outside = 0
        paparazzi.live(content = {
            Region { layers ->
                KozmosTourStep(
                    title = "Map layers", target = layers, step = 2, stepCount = 5, onNext = {}, onClose = {},
                    onInteractOutside = { outside++ }
                )
            }
        }) {
            frames(4)
            assertTrue(read().saying("Next").focused == true)
            read().saying("Layers").requestFocus!!.invoke()
            frames(4)
            assertEquals("focus moving to the target is outside the card, as React's", 1, outside)
            assertTrue("and the step stays open", read().unmerged.any { it.paneTitle == "Map layers" })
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

    @Test fun nextTurnedOffWithFocusLeavesFocusInTheCardAndIsNotOutside() {
        var waits by mutableStateOf(false)
        var outside = 0
        paparazzi.live(content = {
            Region { layers ->
                KozmosTourStep(
                    title = "Map layers", target = layers, step = 2, stepCount = 5, onNext = {}, nextDisabled = waits,
                    onInteractOutside = { outside++ }
                )
            }
        }) {
            frames(4)
            assertTrue(read().saying("Next").focused == true)
            waits = true
            frames(4)
            assertEquals("focus did not move outside the card: it lost its place", 0, outside)
            assertTrue("the card keeps it", read().unmerged.single { it.paneTitle == "Map layers" }.focused == true)
        }
    }

    @Test fun aTargetInAnotherCompositionIsPointedAt() {
        var density = 0f
        var cardTop = 0f
        paparazzi.live(content = {
            density = LocalDensity.current.density
            KozmosMaterialTheme {
                val layers = rememberKozmosTourTarget()
                Box(Modifier.fillMaxSize()) {
                    // A composition of its own, as a popup's, a dialog's or a
                    // ComposeView's inside a View is.
                    AndroidView(
                        factory = { context ->
                            ComposeView(context).apply {
                                setContent {
                                    KozmosMaterialTheme {
                                        KozmosButton(onClick = {}, modifier = Modifier.kozmosTourTarget(layers)) { Text("Layers") }
                                    }
                                }
                            }
                        },
                        modifier = Modifier.padding(24.dp)
                    )
                    KozmosTourStep(title = "Map layers", target = layers, onClose = {})
                }
            }
        }) {
            frames(4)
            cardTop = read().unmerged.single { it.paneTitle == "Map layers" }.frame.top
        }
        // The target's 48 starts 24 down; the card is 24 under it.
        assertEquals(24f + 48f + 24f, cardTop / density, 1f)
    }

    @Test fun theCardIsNoTallerThanTheRoomOnItsSide() {
        var card = Rect.Zero
        var target = Rect.Zero
        var density = 0f
        paparazzi.live(content = {
            density = LocalDensity.current.density
            KozmosMaterialTheme {
                val layers = rememberKozmosTourTarget()
                Box(Modifier.fillMaxSize()) {
                    Column(Modifier.padding(start = 24.dp, top = 360.dp)) {
                        KozmosButton(onClick = {}, modifier = Modifier.kozmosTourTarget(layers)) { Text("Layers") }
                    }
                    KozmosTourStep(
                        title = "Map layers", target = layers, onClose = {},
                        body = List(40) { "Layers turns the map's labels, routes and heat on and off." }.joinToString(" ")
                    )
                }
            }
        }) {
            frames(4)
            val tree = read()
            card = tree.unmerged.single { it.paneTitle == "Map layers" }.frame
            target = tree.saying("Layers").frame
        }
        // The card keeps its 24 from the target on the side it went to, and
        // scrolls inside rather than cover it, as React's max-block-size.
        val gap = 24f * density - 1f
        assertTrue(
            "the card ($card) is 24 under or over the target ($target)",
            card.top >= target.bottom + gap || card.bottom <= target.top - gap
        )
    }

    @Test fun aTargetNotOnScreenCentresTheCard420Wide() {
        // A tablet's width, so the 420 is not cut to the screen.
        paparazzi.unsafeUpdateConfig(deviceConfig = DeviceConfig.PIXEL_C)
        var density = 0f
        var width = 0f
        paparazzi.live(content = {
            density = LocalDensity.current.density
            KozmosMaterialTheme {
                // Never marked on a control: not on screen.
                val layers = rememberKozmosTourTarget()
                Box(Modifier.fillMaxSize()) {
                    KozmosTourStep(title = "Welcome", target = layers, onClose = {})
                }
            }
        }) {
            frames(4)
            width = read().unmerged.single { it.paneTitle == "Welcome" }.frame.width
        }
        assertEquals("centred with nothing to point at, as React's and iOS's (decision 139)", 420f, width / density, 1f)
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
