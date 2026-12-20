package com.kozmos.components.slider

import android.view.MotionEvent
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.ViewRootForTest
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.live
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * A slider keeps its drag as its words come and go (GAP-375): a product
 * that refuses a value says so with `errorMessage` as the drag crosses it,
 * and the message appearing under the slider must not end the drag. The
 * slider was drawn bare with no label and no message and in a column with
 * one, so the message rebuilt Material's slider mid-drag: the drag stopped
 * where the message appeared and its end, `slider_value_changed`, never came.
 */
class KozmosSliderWordsTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private fun LiveSemantics.slider(): SemanticsNode {
        val nodes = mutableListOf<SemanticsNode>()
        fun walk(node: SemanticsNode) { nodes += node; node.children.forEach(::walk) }
        walk((view as ViewRootForTest).semanticsOwner.rootSemanticsNode)
        return nodes.single { it.config.getOrNull(SemanticsActions.SetProgress) != null }
    }

    /** A finger down at [fromX] on the slider's middle, moved to [toX] in steps, still, and lifted. */
    private suspend fun LiveSemantics.drag(fromX: Float, toX: Float, y: Float) {
        val down = 1_000L
        var time = down
        var x = fromX
        fun send(action: Int) = view.dispatchTouchEvent(MotionEvent.obtain(down, time, action, x, y, 0))
        send(MotionEvent.ACTION_DOWN)
        val steps = 16
        repeat(steps) {
            frames(1)
            time += 16
            x += (toX - fromX) / steps
            send(MotionEvent.ACTION_MOVE)
        }
        repeat(3) {
            frames(1)
            time += 16
            send(MotionEvent.ACTION_MOVE)
        }
        send(MotionEvent.ACTION_UP)
        frames(4)
    }

    @Test fun aMessageThatAppearsMidDragLeavesTheDragToEnd() {
        for (labelled in listOf(false, true)) {
            val events = mutableListOf<KozmosAnalyticsEvent>()
            var value by mutableFloatStateOf(0.1f)
            val ids = mutableListOf<Int>()
            paparazzi.live(content = {
                CompositionLocalProvider(LocalKozmosAnalytics provides { events += it }) {
                    KozmosMaterialTheme {
                        KozmosSlider(
                            value = value,
                            onValueChange = { value = it },
                            modifier = Modifier.width(320.dp),
                            label = if (labelled) "Opacity" else null,
                            // The product refuses more than a half, as the drag crosses it.
                            errorMessage = if (value > 0.5f) "Keep it at a half or less." else null
                        )
                    }
                }
            }) {
                frames(2)
                val bounds = slider().boundsInRoot
                ids += slider().id
                drag(fromX = bounds.left + bounds.width * 0.1f, toX = bounds.left + bounds.width * 0.9f, y = bounds.center.y)
                ids += slider().id
            }
            val case = if (labelled) "labelled" else "unlabelled"
            assertTrue("$case: the drag stopped at ${value}, where the message appeared", value > 0.8f)
            assertEquals("$case: the drag's end was reported", 1, events.count { it.eventName == "slider_value_changed" })
            assertEquals("$case: the slider was composed anew: its node is ${ids[1]}, not ${ids[0]}", ids[0], ids[1])
        }
    }
}
