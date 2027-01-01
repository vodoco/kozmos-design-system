package com.kozmos.components.tourstep

import app.cash.paparazzi.DeviceConfig
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.size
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
import androidx.compose.ui.window.Dialog
import com.kozmos.components.dialogWindows
import com.kozmos.components.text.KozmosText
import com.kozmos.components.backdrop.LocalKozmosCutoutDrawn
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInRoot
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

    private val floor = Size(240f, 120f)

    private fun fit(target: Rect?, side: KozmosTourStepSide, bounds: Rect = screen, wants: Float = 372f) =
        KozmosTourStepPlacement.fit(wants, 420f, target, bounds, side, edge = 16f, offset = 24f, floor = floor)

    @Test fun besideATargetTheCardNarrowsToTheRoomOnItsSideDownToTheFloor() {
        // React's flip and size: no side fits the 372, so it goes to the side
        // with more room, as wide as the room, while that is 240 or more.
        val target = Rect(30f, 100f, 80f, 144f)
        val fits = fit(target, KozmosTourStepSide.Right)
        assertEquals(KozmosTourStepSide.Right, fits.side)
        assertEquals("390 less 16, less the target's right and the offset", 270f, fits.size.width)
        assertEquals("beside it, the region's height less its edges", 844f - 32f, fits.size.height)
        val placed = place(target, side = fits.side!!, size = Size(fits.size.width, 200f))
        assertEquals(KozmosTourStepSide.Right, placed.side)
        assertEquals(80f + 24f, placed.origin.x)
        val left = Rect(310f, 100f, 360f, 144f)
        val roomier = fit(left, KozmosTourStepSide.Right)
        assertEquals("more room on the left: there, 310 less 16 and 24", KozmosTourStepSide.Left, roomier.side)
        assertEquals(270f, roomier.size.width)
        val above = fit(Rect(173f, 400f, 217f, 444f), KozmosTourStepSide.Bottom)
        assertEquals(KozmosTourStepSide.Bottom, above.side)
        assertEquals("above or below, the inner width", 358f, above.size.width)
        assertEquals("as tall as the roomier side", 844f - 16f - 444f - 24f, above.size.height)
    }

    @Test fun aSideWithLessThanTheFloorSendsTheCardToTheRoomierSideOfTheOtherAxis() {
        // GAP-382: 110 either side of it is less than 240, so the card goes
        // below it, the roomier of above and below, where React narrows it
        // to 110.
        val target = Rect(150f, 100f, 240f, 144f)
        val fits = fit(target, KozmosTourStepSide.Right)
        assertEquals(KozmosTourStepSide.Bottom, fits.side)
        assertEquals(358f, fits.size.width)
        assertEquals(844f - 16f - 144f - 24f, fits.size.height)
        // And from above or below: a target in a 200 tall band has 40 above
        // and below it, so the card goes beside it, to the roomier side.
        val band = Rect(0f, 0f, 390f, 200f)
        val beside = fit(Rect(40f, 60f, 90f, 100f), KozmosTourStepSide.Top, bounds = band)
        assertEquals(KozmosTourStepSide.Right, beside.side)
        assertEquals("390 less 16, 90 and 24", 260f, beside.size.width)
        assertEquals("the band less its edges", 168f, beside.size.height)
    }

    @Test fun aFullWidthFieldOnAPhoneWithItsCardOnTheRightPutsTheCardBelowIt() {
        // The review's first case: on a 390 phone a field 16 from each edge
        // leaves no room either side. React draws the card 0 wide at 398,
        // off the screen; here it goes below the field, 358 wide.
        val field = Rect(16f, 300f, 374f, 348f)
        val fits = fit(field, KozmosTourStepSide.Right)
        assertEquals(KozmosTourStepSide.Bottom, fits.side)
        assertEquals(358f, fits.size.width)
        assertEquals(844f - 16f - 348f - 24f, fits.size.height)
        val placed = place(field, side = fits.side!!, size = Size(fits.size.width, 220f))
        assertEquals(KozmosTourStepSide.Bottom, placed.side)
        assertEquals(Offset(16f, 348f + 24f), placed.origin)
    }

    @Test fun aTargetFillingTheScreenCentresTheCard() {
        // The review's second case: a full-screen map with the card below it
        // has no room on any side, so the card is in the middle, as with
        // nothing to point at, where React draws it 0 tall below the screen.
        val fits = fit(screen, KozmosTourStepSide.Bottom)
        assertNull(fits.side)
        assertEquals("420, or the region less its edges", 358f, fits.size.width)
        assertEquals(844f - 32f, fits.size.height)
        val wide = fit(Rect(0f, 0f, 800f, 600f), KozmosTourStepSide.Bottom, bounds = Rect(0f, 0f, 800f, 600f))
        assertNull(wide.side)
        assertEquals("its 420 centred width", 420f, wide.size.width)
    }

    @Test fun aTargetOutsideTheRegionCentresTheCard() {
        // The review's third case: a target below the fold of a scroll that
        // is not lazy. Wholly outside the region on any side, the card is in
        // the middle; touching its edge counts as outside too.
        for (away in listOf(
            Rect(16f, 1000f, 374f, 1048f),
            Rect(16f, -100f, 374f, -52f),
            Rect(-200f, 300f, -10f, 348f),
            Rect(400f, 300f, 500f, 348f),
            Rect(16f, 844f, 374f, 900f)
        )) {
            val fits = fit(away, KozmosTourStepSide.Bottom)
            assertNull("$away", fits.side)
            assertEquals("$away", Size(358f, 812f), fits.size)
        }
        // Partly in the region, it is pointed at: on its preferred axis, and
        // placed above it, where there is room.
        val partly = Rect(16f, 800f, 374f, 900f)
        val fits = fit(partly, KozmosTourStepSide.Bottom)
        assertEquals(KozmosTourStepSide.Bottom, fits.side)
        assertEquals(KozmosTourStepSide.Top, place(partly, side = fits.side!!, size = Size(fits.size.width, 200f)).side)
    }

    @Test fun focusGoesInAsReactsFromAKeyboardIntoTheCardWithTalkBackAndNowhereForAFinger() {
        val keyboard = KozmosTourStepFocusIn.of(touch = false, exploring = false, nextTakesFocus = true)
        assertEquals(KozmosTourStepFocusIn.Next, keyboard)
        assertEquals(KozmosTourStepFocusIn.Card, KozmosTourStepFocusIn.of(touch = false, exploring = false, nextTakesFocus = false))
        assertEquals(KozmosTourStepFocusIn.Card, KozmosTourStepFocusIn.of(touch = true, exploring = true, nextTakesFocus = true))
        assertEquals(KozmosTourStepFocusIn.None, KozmosTourStepFocusIn.of(touch = true, exploring = false, nextTakesFocus = true))
        assertEquals(KozmosTourStepFocusIn.None, KozmosTourStepFocusIn.of(touch = true, exploring = false, nextTakesFocus = false))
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

    /** GAP-383: 2 in from each corner of the cut-out's box is past its 16 curve, and dimmed: it went to what is under the dim, and was not reported. */
    @Test fun aTapBetweenTheCutoutsCurveAndItsBoxIsOutsideAndReachesNothing() {
        var under = 0
        var outside = 0
        paparazzi.live(content = {
            KozmosMaterialTheme {
                CompositionLocalProvider(LocalIndication provides UnpaintedIndication) {
                    val place = rememberKozmosTourTarget()
                    Box(Modifier.fillMaxSize()) {
                        Box(Modifier.fillMaxSize().clickable { under++ })
                        Box(Modifier.padding(40.dp).size(48.dp).kozmosTourTarget(place))
                        KozmosTourStep(title = "Map layers", target = place, onInteractOutside = { outside++ })
                    }
                }
            }
        }) {
            frames(3)
            val dp = view.resources.displayMetrics.density
            for (x in listOf(34f, 94f)) for (y in listOf(34f, 94f)) {
                under = 0
                outside = 0
                press(Offset(x * dp, y * dp), Press.Finger)
                assertEquals("$x, $y: outside, what is under it", 1 to 0, outside to under)
            }
        }
    }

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

    @Test fun inTouchModeWithTalkBackFocusGoesIntoTheCardAndBackToTheTargetAsItCloses() {
        // TalkBack's users are in touch mode, where a button takes no focus.
        var open by mutableStateOf(true)
        paparazzi.live(content = {
            CompositionLocalProvider(LocalInputModeManager provides touch, LocalKozmosTouchExploration provides true) {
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
            // Arrived.
            frames(8)
            val tree = read()
            targetRight = tree.saying("Layers").frame.right
            cardRight = tree.unmerged.single { it.paneTitle == "Map layers" }.frame.right
        }
        assertEquals("the card's start is the target's right edge", targetRight, cardRight, 1.5f)
    }

    // endregion

    // region round 3

    @Test fun aPressInTheCardIsNeverOutsideWhenTheTargetHoldsTheStep() {
        // The MDX's "An anchor apart from the target" (DrawingStep): the lit
        // map holds the step, so it sees every press on the card first.
        var next = 0
        var outside = 0
        paparazzi.live(content = {
            KozmosMaterialTheme {
                CompositionLocalProvider(LocalIndication provides UnpaintedIndication) {
                    val map = rememberKozmosTourTarget()
                    val editor = rememberKozmosTourTarget()
                    Box(Modifier.fillMaxSize().kozmosTourTarget(map)) {
                        KozmosText("Level editor", modifier = Modifier.padding(16.dp).kozmosTourTarget(editor))
                        KozmosTourStep(
                            title = "Draw the outline", target = map, anchor = editor, side = KozmosTourStepSide.Right,
                            tourLabel = "Draw a level", step = 5, stepCount = 7,
                            body = "Click each corner of the level on the map.",
                            onNext = { next++ }, onInteractOutside = { outside++ }
                        )
                    }
                }
            }
        }) {
            frames(4)
            press(read().saying("Next").frame.center, Press.Finger)
            assertEquals("Next takes its press", 1, next)
            press(read().saying("Click each corner of the level on the map.").frame.center, Press.Finger)
            assertEquals("a press on Next or on the card's words is in the card, never outside it", 0, outside)
        }
    }

    @Test fun withNoStepOpenATargetLeavesItsTouchesToWhatIsUnderIt() {
        var under = 0
        var density = 0f
        paparazzi.live(content = {
            density = LocalDensity.current.density
            KozmosMaterialTheme {
                val label = rememberKozmosTourTarget()
                Box(Modifier.fillMaxSize()) {
                    Box(Modifier.size(100.dp).clickable { under++ })
                    // A label laid over a map: no control, so no press of its own.
                    Box(Modifier.size(100.dp).kozmosTourTarget(label))
                }
            }
        }) {
            press(Offset(50f * density, 50f * density), Press.Finger)
            assertEquals("a target no step lights takes no touches from what is under it", 1, under)
        }
    }

    @Test fun inTouchModeWithoutTalkBackFocusIsNotHandedBackAsTheStepCloses() {
        // A finger's user: no focus ring on the target, no keyboard for a field.
        var open by mutableStateOf(true)
        paparazzi.live(content = {
            CompositionLocalProvider(LocalInputModeManager provides touch) {
                Region { layers ->
                    KozmosTourStep(title = "Map layers", open = open, target = layers, step = 2, stepCount = 5, onNext = {}, onClose = {})
                }
            }
        }) {
            frames(4)
            open = false
            frames(4)
            assertFalse("the target is given focus in touch mode with TalkBack off", read().saying("Layers").focused == true)
        }
    }

    @Test fun aFocusedBackRemovedWithItsStepIsNotOutside() {
        var step by mutableStateOf(2)
        var outside = 0
        paparazzi.live(content = {
            Region { layers ->
                KozmosTourStep(
                    title = "Map layers", target = layers, step = step, stepCount = 5,
                    // The first step has no Back.
                    onBack = if (step > 1) ({ step-- }) else null, onNext = { step++ },
                    onInteractOutside = { outside++ }
                )
            }
        }) {
            frames(4)
            read().saying("Back").requestFocus!!.invoke()
            frames(2)
            assertTrue(read().saying("Back").focused == true)
            read().saying("Back").click!!.invoke()
            frames(6)
            assertEquals("the step went back", 1, step)
            assertEquals("Back went with its step: focus did not move outside the card", 0, outside)
        }
    }

    @Test fun aFocusedNextRemovedWithItsStepIsNotOutside() {
        var step by mutableStateOf(4)
        var outside = 0
        paparazzi.live(content = {
            Region { layers ->
                KozmosTourStep(
                    title = "Map layers", target = layers, step = step, stepCount = 5, onBack = { step-- },
                    // The last step has no Next.
                    onNext = if (step < 5) ({ step++ }) else null,
                    onInteractOutside = { outside++ }
                )
            }
        }) {
            frames(4)
            assertTrue(read().saying("Next").focused == true)
            read().saying("Next").click!!.invoke()
            frames(6)
            assertEquals("the step moved on", 5, step)
            assertEquals("Next went with its step: focus did not move outside the card", 0, outside)
        }
    }

    @Test fun aControlMarkedWithAnotherTargetTakesItsFocusWithIt() {
        var open by mutableStateOf(true)
        var layersMarked by mutableStateOf(true)
        var first: KozmosTourTarget? = null
        paparazzi.live(content = {
            KozmosMaterialTheme {
                CompositionLocalProvider(LocalIndication provides UnpaintedIndication) {
                    val layers = rememberKozmosTourTarget().also { first = it }
                    val search = rememberKozmosTourTarget()
                    Box(Modifier.fillMaxSize()) {
                        Column(Modifier.padding(24.dp)) {
                            KozmosButton(onClick = {}, modifier = Modifier.kozmosTourTarget(if (layersMarked) layers else search)) { Text("Layers") }
                        }
                        KozmosTourStep(title = "Map layers", open = open, target = layers, step = 2, stepCount = 5, onNext = {})
                    }
                }
            }
        }) {
            frames(4)
            open = false
            frames(4)
            assertTrue("focus went back to the target", read().saying("Layers").focused == true)
            // The control, still focused, is marked with another target now:
            // the first is gone from it.
            layersMarked = false
            frames(4)
            val gone = checkNotNull(first)
            assertFalse("the first target still says it has focus", gone.hasFocus)
            assertFalse("the first target still forces focus on whatever is marked with it next", gone.takesFocus)
        }
    }

    @Test fun aTargetInADialogsWindowIsPointedAt() {
        var density = 0f
        var cardTop = 0f
        var targetBottom = 0f
        // The marked box's bottom in the dialog's own composition: not
        // through the window, which is what the step maps.
        var bottomInDialog = 0f
        paparazzi.live(content = {
            density = LocalDensity.current.density
            KozmosMaterialTheme {
                val layers = rememberKozmosTourTarget()
                Box(Modifier.fillMaxSize()) {
                    // A window of its own, laid out in the middle of the screen.
                    Dialog(onDismissRequest = {}) {
                        KozmosButton(
                            onClick = {},
                            modifier = Modifier.kozmosTourTarget(layers).onGloballyPositioned {
                                bottomInDialog = it.positionInRoot().y + it.size.height
                            }
                        ) { Text("Layers") }
                    }
                    KozmosTourStep(title = "Map layers", target = layers, onClose = {})
                }
            }
        }) {
            frames(4)
            // Paparazzi hosts the dialog's window under the page's root view,
            // so its offset is in the dialog view's place, not the window's.
            val window = dialogWindows(view.rootView).single()
            fun screenTop(of: android.view.View): Float {
                val at = IntArray(2)
                of.getLocationOnScreen(at)
                return at[1].toFloat()
            }
            targetBottom = screenTop(window) + bottomInDialog
            cardTop = screenTop(view) + read().unmerged.single { it.paneTitle == "Map layers" }.frame.top
        }
        assertTrue("the dialog's target is not away from the top: $targetBottom", targetBottom / density > 120f)
        assertEquals("the card is 24 under the dialog's target", 24f, (cardTop - targetBottom) / density, 1f)
    }

    @Test fun besideATargetWithNoRoomForItsWidthTheCardNarrowsToTheRoomOnItsSide() {
        var density = 0f
        var screen = 0f
        var card = Rect.Zero
        var target = Rect.Zero
        paparazzi.live(content = {
            density = LocalDensity.current.density
            KozmosMaterialTheme {
                val layers = rememberKozmosTourTarget()
                Box(Modifier.fillMaxSize()) {
                    Column(Modifier.padding(start = 300.dp, top = 200.dp)) {
                        KozmosButton(onClick = {}, modifier = Modifier.kozmosTourTarget(layers)) { Text("Layers") }
                    }
                    KozmosTourStep(title = "Map layers", target = layers, side = KozmosTourStepSide.Right, onClose = {})
                }
            }
        }) {
            frames(4)
            val tree = read()
            screen = view.width.toFloat()
            card = tree.unmerged.single { it.paneTitle == "Map layers" }.frame
            target = tree.saying("Layers").frame
        }
        // React narrows the card beside its target (floating-ui's size), on
        // the side with more room, here the left, 260 wide: no less than the
        // floor of 240 (GAP-382).
        assertTrue("the target ($target) has less room on its right", screen - target.right < target.left)
        assertEquals("the card ends 24 left of the target", 24f, (target.left - card.right) / density, 1f)
        assertEquals("and starts 16 from the edge", 16f, card.left / density, 1f)
    }

    @Test fun aTargetMarkedOnTwoViewsIsLitAsOneBoxRoundBoth() {
        var ground = 0
        var outside = 0
        var between = Offset.Zero
        paparazzi.live(content = {
            KozmosMaterialTheme {
                CompositionLocalProvider(LocalIndication provides UnpaintedIndication) {
                    val tools = rememberKozmosTourTarget()
                    Box(Modifier.fillMaxSize()) {
                        Box(Modifier.fillMaxSize().clickable { ground++ })
                        Row(Modifier.fillMaxWidth().padding(24.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                            KozmosButton(onClick = {}, modifier = Modifier.kozmosTourTarget(tools)) { Text("Layers") }
                            KozmosButton(onClick = {}, modifier = Modifier.kozmosTourTarget(tools)) { Text("Search") }
                        }
                        KozmosTourStep(title = "Map tools", target = tools, onClose = {}, onInteractOutside = { outside++ })
                    }
                }
            }
        }) {
            frames(4)
            val tree = read()
            val layers = tree.saying("Layers").frame
            val search = tree.saying("Search").frame
            between = Offset((layers.right + search.left) / 2, layers.center.y)
            press(between, Press.Finger)
        }
        assertEquals("between the two, inside the box round both, is lit: no dim there", 0, outside)
        assertEquals("and the press reaches what is under it", 1, ground)
    }

    @Test fun theCardArrivesAsThePopoverDoes() {
        val widths = mutableListOf<Float>()
        paparazzi.live(content = {
            Region { layers ->
                KozmosTourStep(title = "Map layers", target = layers, onClose = {})
            }
        }) {
            repeat(12) {
                // Drawn, scale and all: the laid-out frame keeps its size.
                widths += read().unmerged.single { it.paneTitle == "Map layers" }.bounds.width
                frames(1)
            }
        }
        // From 95 %, over the quick 150 ms, as React's popover zooms in.
        assertTrue("the card did not grow into place: $widths", widths.first() < widths.last() * 0.99f)
        assertEquals("and it ends at its size", widths.last(), widths[widths.size - 2], 0.5f)
    }

    @Test fun withAnimationsOffTheCardIsInPlaceAtOnce() {
        val widths = mutableListOf<Float>()
        paparazzi.live(content = {
            CompositionLocalProvider(LocalKozmosAnimatorScale provides 0f) {
                Region { layers ->
                    KozmosTourStep(title = "Map layers", target = layers, onClose = {})
                }
            }
        }) {
            repeat(4) {
                widths += read().unmerged.single { it.paneTitle == "Map layers" }.bounds.width
                frames(1)
            }
        }
        assertEquals("the card moved with the system's animations off: $widths", 1, widths.distinct().size)
    }

    /** The cut-out each frame as the step moves from Layers to Search, and where the two are. */
    private fun glide(scale: Float): Triple<List<Float>, Float, Float> {
        val middles = mutableListOf<Float>()
        var search by mutableStateOf(false)
        var from = 0f
        var to = 0f
        paparazzi.live(content = {
            CompositionLocalProvider(
                LocalKozmosAnimatorScale provides scale,
                LocalKozmosCutoutDrawn provides { hole -> hole?.let { middles += it.rect.center.x } }
            ) {
                KozmosMaterialTheme {
                    val layers = rememberKozmosTourTarget()
                    val find = rememberKozmosTourTarget()
                    Box(Modifier.fillMaxSize()) {
                        Row(Modifier.fillMaxWidth().padding(24.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                            KozmosButton(onClick = {}, modifier = Modifier.kozmosTourTarget(layers)) { Text("Layers") }
                            KozmosButton(onClick = {}, modifier = Modifier.kozmosTourTarget(find)) { Text("Search") }
                        }
                        KozmosTourStep(title = "Map tools", target = if (search) find else layers, onClose = {})
                    }
                }
            }
        }) {
            frames(4)
            from = read().saying("Layers").frame.center.x
            to = read().saying("Search").frame.center.x
            middles.clear()
            search = true
            frames(16)
        }
        return Triple(middles, from, to)
    }

    @Test fun theCutoutGlidesToTheNextTarget() {
        val (middles, from, to) = glide(scale = 1f)
        // Over the standard 280 ms: at 30 frames a second, some frames between.
        val between = middles.filter { it > from + 2f && it < to - 2f }
        assertTrue("the cut-out jumped from $from to $to: $middles", between.size >= 3)
        assertEquals("it ends on the new target", to, middles.last(), 1f)
        assertEquals("and moves one way", middles, middles.sorted())
    }

    @Test fun withAnimationsOffTheCutoutMovesAtOnce() {
        val (middles, from, to) = glide(scale = 0f)
        assertTrue("the cut-out glided with the system's animations off: $middles", middles.none { it > from + 2f && it < to - 2f })
        assertEquals(to, middles.last(), 1f)
    }

    // endregion
}
