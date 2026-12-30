package com.kozmos.components.tooltip

import android.os.SystemClock
import android.view.InputDevice
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.live
import com.kozmos.components.popupWindows
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * GAP-466: React's `onOpenChange` and TooltipContent's `aria-label`. Given
 * the first, the tooltip watches its content as Radix's trigger does, and
 * asks for `visible`, which stays the app's.
 */
class KozmosTooltipOpenChangeTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private var shown = mutableStateOf(false)
    private val asked = mutableListOf<Boolean>()
    private var clicks = 0

    /** A tooltip its app shows as it is asked to, on a button. */
    private fun tooltip(watched: Boolean = true, name: String? = null, obeys: Boolean = true, script: suspend LiveSemantics.() -> Unit) {
        shown = mutableStateOf(false)
        paparazzi.live(durationMillis = 6000, content = {
            KozmosMaterialTheme {
                Box(Modifier.padding(120.dp)) {
                    KozmosTooltip(
                        "Centre map", visible = shown.value, contentDescription = name,
                        onOpenChange = if (watched) { open -> asked += open; if (obeys) shown.value = open } else null
                    ) { KozmosButton(onClick = { clicks++ }) { Text("Map") } }
                }
            }
        }, script = script)
    }

    private fun LiveSemantics.button() = read().merged.single { it.click != null }
    private fun LiveSemantics.bubble() = popupWindows(view.rootView).flatMap { readSemanticsOf(it).merged }.mapNotNull { it.words }

    private fun LiveSemantics.send(action: Int, at: Offset, down: Long, tool: Int, source: Int) {
        view.setLayerType(View.LAYER_TYPE_SOFTWARE, null)
        (view.parent as? View)?.setLayerType(View.LAYER_TYPE_SOFTWARE, null)
        val event = MotionEvent.obtain(
            down, SystemClock.uptimeMillis(), action, 1,
            arrayOf(MotionEvent.PointerProperties().apply { id = 0; toolType = tool }),
            arrayOf(MotionEvent.PointerCoords().apply { x = at.x; y = at.y; pressure = 1f; size = 1f }),
            0, 0, 1f, 1f, 0, 0, source, 0
        )
        if (source == InputDevice.SOURCE_MOUSE && action in listOf(MotionEvent.ACTION_HOVER_ENTER, MotionEvent.ACTION_HOVER_EXIT, MotionEvent.ACTION_HOVER_MOVE)) {
            view.dispatchGenericMotionEvent(event)
        } else {
            view.dispatchTouchEvent(event)
        }
        event.recycle()
    }

    private suspend fun LiveSemantics.point(action: Int, at: Offset) {
        send(action, at, SystemClock.uptimeMillis(), MotionEvent.TOOL_TYPE_MOUSE, InputDevice.SOURCE_MOUSE)
        frames(3)
    }

    /** A finger down for [held] frames, a thirtieth of a second each. */
    private suspend fun LiveSemantics.finger(held: Int) {
        val down = SystemClock.uptimeMillis()
        val at = button().frame.center
        send(MotionEvent.ACTION_DOWN, at, down, MotionEvent.TOOL_TYPE_FINGER, InputDevice.SOURCE_TOUCHSCREEN)
        frames(held)
        send(MotionEvent.ACTION_UP, at, down, MotionEvent.TOOL_TYPE_FINGER, InputDevice.SOURCE_TOUCHSCREEN)
        frames(3)
    }

    @Test fun aPointerThatRestsOnItOpensItAndClosesItAsItLeaves() = tooltip {
        val on = button().frame.center
        point(MotionEvent.ACTION_HOVER_ENTER, on)
        assertEquals(listOf(true), asked)
        assertEquals(listOf("Centre map"), bubble())
        point(MotionEvent.ACTION_HOVER_MOVE, Offset(2f, 2f))
        assertEquals(listOf(true, false), asked)
        assertEquals(emptyList<String>(), bubble())
    }

    @Test fun aFingerThatHoldsItOpensItAndDoesNotClick() = tooltip {
        finger(held = 24)
        assertEquals(listOf(true), asked)
        assertEquals("the words stay as the finger lifts", listOf("Centre map"), bubble())
        assertEquals("a hold is not a click", 0, clicks)
        frames(50)
        assertEquals("and go a second and a half after", listOf(true, false), asked)
    }

    @Test fun aTapIsTheButtonsAndOpensNothing() = tooltip {
        finger(held = 2)
        frames(10)
        assertEquals(1, clicks)
        assertEquals(emptyList<Boolean>(), asked)
    }

    @Test fun theKeyboardsFocusOpensItAndEscapeClosesIt() = tooltip {
        view.isFocusableInTouchMode = true
        view.requestFocus()
        button().requestFocus!!()
        frames(3)
        assertEquals(listOf(true), asked)
        val now = SystemClock.uptimeMillis()
        view.dispatchKeyEvent(KeyEvent(now, now, KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_ESCAPE, 0, 0))
        view.dispatchKeyEvent(KeyEvent(now, now, KeyEvent.ACTION_UP, KeyEvent.KEYCODE_ESCAPE, 0, 0))
        frames(3)
        assertEquals(listOf(true, false), asked)
        assertEquals("focus stays where it was", true, button().focused)
    }

    @Test fun aPressClosesOneThatIsOpen() = tooltip {
        val on = button().frame.center
        point(MotionEvent.ACTION_HOVER_ENTER, on)
        finger(held = 2)
        assertEquals(listOf(true, false), asked)
        assertEquals("and is the button's all the same", 1, clicks)
    }

    /** Radix's `onOpenChange(false)` is asked whoever opened it. */
    @Test fun aPressClosesOneItsAppOpened() = tooltip {
        shown.value = true
        frames(3)
        assertEquals("nothing asked for it", emptyList<Boolean>(), asked)
        finger(held = 2)
        assertEquals(listOf(false), asked)
        assertEquals(emptyList<String>(), bubble())
        assertEquals("and is the button's all the same", 1, clicks)
    }

    /** The app's word is the last: one it keeps open is asked again at the next press. */
    @Test fun oneItsAppKeepsOpenIsAskedAgain() = tooltip(obeys = false) {
        shown.value = true
        frames(3)
        finger(held = 2)
        assertEquals(listOf(false), asked)
        assertEquals("still open", listOf("Centre map"), bubble())
        finger(held = 2)
        assertEquals(listOf(false, false), asked)
    }

    @Test fun withoutItNothingIsWatched() = tooltip(watched = false) {
        point(MotionEvent.ACTION_HOVER_ENTER, button().frame.center)
        finger(held = 24)
        assertEquals("a held button clicks as it lifts, as it did", 1, clicks)
        assertEquals(emptyList<String>(), bubble())
    }

    @Test fun theBubbleSaysItsOwnNameWhereItHasOne() {
        tooltip(name = "Centre the map on you") {
            shown.value = true
            frames(3)
            assertEquals(listOf("Centre the map on you"), bubble())
        }
        tooltip {
            shown.value = true
            frames(3)
            assertEquals("its words, as it was", listOf("Centre map"), bubble())
        }
    }
}
