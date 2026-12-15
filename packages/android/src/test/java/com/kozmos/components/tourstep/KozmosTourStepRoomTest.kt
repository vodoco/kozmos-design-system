package com.kozmos.components.tourstep

import app.cash.paparazzi.DeviceConfig
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.dp
import com.kozmos.components.Press
import com.kozmos.components.UnpaintedIndication
import com.kozmos.components.live
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.press
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * GAP-382, the review's three cases: with no room by its target the card is
 * never drawn smaller than 240 by 120 or off the region, and its Close can be
 * pressed. In a 390 by 780 region, a phone's, on Paparazzi's Pixel 5, which
 * holds it: its default Nexus 5 is 360 wide.
 */
class KozmosTourStepRoomTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private class Drawn(val card: Rect, val region: Rect, val closes: Int)

    /** The card in dp, from the region's top left, as [ground] marks its target and the step points at it from [side]. */
    private fun drawn(side: KozmosTourStepSide, ground: @Composable (KozmosTourTarget) -> Unit): Drawn {
        var density = 0f
        var card = Rect.Zero
        var closes = 0
        paparazzi.unsafeUpdateConfig(deviceConfig = DeviceConfig.PIXEL_5)
        paparazzi.live(content = {
            density = LocalDensity.current.density
            CompositionLocalProvider(LocalKozmosAnimatorScale provides 0f, LocalIndication provides UnpaintedIndication) {
                KozmosMaterialTheme {
                    val target = rememberKozmosTourTarget()
                    // The window's box is the screen's size whatever its
                    // content asks for; a box inside it is not.
                    Box(Modifier.fillMaxSize()) {
                        Box(Modifier.size(390.dp, 780.dp)) {
                            ground(target)
                            KozmosTourStep(
                                title = "Search here", target = target, side = side, step = 1, stepCount = 3,
                                onNext = {}, onClose = { closes++ }
                            )
                        }
                    }
                }
            }
        }) {
            frames(4)
            val tree = read()
            card = tree.unmerged.single { it.paneTitle == "Search here" }.frame
            // Close where it is drawn: a press there closes the step.
            press(tree.named("Close").frame.center, Press.Finger)
            frames(2)
        }
        fun dp(r: Rect) = Rect(r.left / density, r.top / density, r.right / density, r.bottom / density)
        return Drawn(dp(card), Rect(0f, 0f, 390f, 780f), closes)
    }

    private fun Drawn.assertSeenAndClosed() {
        assertTrue("the card ($card) is in the region", region.contains(card.topLeft) && card.right <= region.right + 0.5f && card.bottom <= region.bottom + 0.5f)
        assertTrue("at least 240 wide: $card", card.width >= 240f - 0.5f)
        assertTrue("at least 120 tall: $card", card.height >= 120f - 0.5f)
        assertEquals("its Close takes a press", 1, closes)
    }

    @Test fun atTheFloorsWidthTheWidestFootersFitOnOneLine() {
        // 240 is the narrowest a card is drawn beside its target: its widest
        // two actions, Back and Next, or a secondary action and Next, still
        // sit side by side at the default text size. The target leaves
        // exactly 240 on its right: 390 less 16, 110 and 24.
        for (secondary in listOf(false, true)) {
            var density = 0f
            var card = Rect.Zero
            var next = Rect.Zero
            var other = Rect.Zero
            paparazzi.unsafeUpdateConfig(deviceConfig = DeviceConfig.PIXEL_5)
            paparazzi.live(content = {
                density = LocalDensity.current.density
                CompositionLocalProvider(LocalKozmosAnimatorScale provides 0f) {
                    KozmosMaterialTheme {
                        val target = rememberKozmosTourTarget()
                        Box(Modifier.fillMaxSize()) {
                            Box(Modifier.size(390.dp, 780.dp)) {
                                Box(Modifier.offset(60.dp, 300.dp).size(50.dp, 48.dp).kozmosTourTarget(target))
                                KozmosTourStep(
                                    title = "Search here", target = target, side = KozmosTourStepSide.Right, step = 2, stepCount = 3,
                                    onBack = if (secondary) null else ({}), onNext = {},
                                    onSecondary = if (secondary) ({}) else null, secondaryLabel = "Close tour"
                                )
                            }
                        }
                    }
                }
            }) {
                frames(4)
                val tree = read()
                card = tree.unmerged.single { it.paneTitle == "Search here" }.frame
                next = tree.saying("Next").frame
                other = tree.saying(if (secondary) "Close tour" else "Back").frame
            }
            assertEquals("the card is 240 wide", 240f, card.width / density, 1f)
            assertEquals("on one line ($secondary)", next.center.y, other.center.y, 0.5f)
            assertTrue("side by side ($secondary)", other.right <= next.left)
            assertTrue("inside the card ($secondary)", other.left >= card.left && next.right <= card.right)
        }
    }

    @Test fun aFullWidthFieldWithItsCardOnTheRightHasTheCardBelowIt() {
        // React's card is 0 wide at 398, off the screen.
        val drawn = drawn(KozmosTourStepSide.Right) { field ->
            Box(Modifier.offset(16.dp, 300.dp).size(358.dp, 48.dp).kozmosTourTarget(field))
        }
        drawn.assertSeenAndClosed()
        assertEquals("below the field, 24 down", 348f + 24f, drawn.card.top, 1f)
        assertEquals("16 from the edge", 16f, drawn.card.left, 1f)
        assertEquals("the region's width less its edges", 358f, drawn.card.width, 1f)
    }

    @Test fun aTargetFillingTheRegionHasTheCardInTheMiddle() {
        // React's card is 0 tall, below the screen.
        val drawn = drawn(KozmosTourStepSide.Bottom) { map ->
            Box(Modifier.fillMaxSize().kozmosTourTarget(map))
        }
        drawn.assertSeenAndClosed()
        assertEquals("in the middle across", 195f, drawn.card.center.x, 1f)
        assertEquals("and down", 390f, drawn.card.center.y, 1f)
    }

    @Test fun aTargetBelowTheFoldHasTheCardInTheMiddle() {
        // A scroll that is not lazy: the target is laid out 1200 down, out
        // of the region. React's card follows it off the screen while its
        // dim takes the touches.
        val drawn = drawn(KozmosTourStepSide.Bottom) { field ->
            Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
                Spacer(Modifier.height(1200.dp))
                Box(Modifier.offset(16.dp, 0.dp).size(358.dp, 48.dp).kozmosTourTarget(field))
            }
        }
        drawn.assertSeenAndClosed()
        assertEquals("in the middle across", 195f, drawn.card.center.x, 1f)
        assertEquals("and down", 390f, drawn.card.center.y, 1f)
    }
}
