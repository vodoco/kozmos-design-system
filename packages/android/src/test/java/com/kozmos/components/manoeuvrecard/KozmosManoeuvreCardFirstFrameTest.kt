package com.kozmos.components.manoeuvrecard

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.ViewRootForTest
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.unit.dp
import com.kozmos.components.directionstep.DirectionType
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.KeptFrames
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * A phone's card is large from its first frame (decision 235): it starts
 * from the screen's width less the shell's 16 at each side, and its own
 * width, read once it is laid out, only puts that right. Started compact, a
 * card 343dp or wider was laid out compact, then grew a frame later, and the
 * shell's top bar with it.
 */
class KozmosManoeuvreCardFirstFrameTest {
    /** A 393dp phone, the Pixel 5 (392 whole dp). Its frames are kept and not compared. */
    @get:Rule
    val paparazzi = Paparazzi(deviceConfig = DeviceConfig.PIXEL_5, snapshotHandler = KeptFrames().handler)

    private fun SemanticsNode.flatten(): List<SemanticsNode> = listOf(this) + children.flatMap { it.flatten() }

    /**
     * On a 393dp phone, the card at full width with 16 at each
     * side, 360dp: the instruction's size at each layout, the first one
     * before anything has recomposed, and the screen it was on.
     */
    @Test
    fun aPhonesCardIsLargeFromItsFirstLayout() {
        val sizes = mutableListOf<Float>()
        var screen = 0
        paparazzi.snapshot {
            val view = LocalView.current
            screen = LocalConfiguration.current.screenWidthDp
            Box(
                Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp)
                    .onGloballyPositioned {
                        val node = (view as ViewRootForTest).semanticsOwner.unmergedRootSemanticsNode.flatten().first {
                            it.config.getOrNull(SemanticsProperties.Text)?.any { text -> text.text == "Turn right" } == true
                        }
                        val results = mutableListOf<TextLayoutResult>()
                        node.config[SemanticsActions.GetTextLayoutResult].action?.invoke(results)
                        sizes += results.single().layoutInput.style.fontSize.value
                    }
            ) {
                KozmosMaterialTheme {
                    KozmosManoeuvreCard(type = DirectionType.Right, instruction = "Turn right", detail = "40 m",
                        expanded = false, onToggle = {}) {}
                }
            }
        }
        // 1080px at 440dpi, 392.7dp, which the configuration rounds down.
        assertEquals("not the Pixel 5 this is about", 392, screen)
        assertEquals("the first layout's instruction: sizes laid out were $sizes", 24f, sizes.first(), 0.01f)
        assertEquals("the card changed size after its first layout: $sizes", listOf(24f), sizes.distinct())
    }
}
