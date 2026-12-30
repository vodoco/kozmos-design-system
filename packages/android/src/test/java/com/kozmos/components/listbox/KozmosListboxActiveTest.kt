package com.kozmos.components.listbox

import android.os.SystemClock
import android.view.InputDevice
import android.view.KeyEvent
import android.view.MotionEvent
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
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

/** `onActiveValueChange` (GAP-434): told the option the list would make active, by a keyboard, a mouse or a choice. */
class KozmosListboxActiveTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    /** B cannot be chosen, and neither can the last. */
    private val options = listOf(
        KozmosListboxOption("a", "Gate A"),
        KozmosListboxOption("b", "Gate B", disabled = true),
        KozmosListboxOption("c", "Gate C"),
        KozmosListboxOption("d", "Gate D"),
        KozmosListboxOption("e", "Gate E", disabled = true)
    )

    private val told = mutableListOf<String>()

    private fun list(
        active: () -> String? = { null },
        actions: List<KozmosPickerAction> = emptyList(),
        onSelect: (String) -> Unit = {},
        onActive: ((String) -> Unit)? = { told += it }
    ): @Composable () -> Unit = {
        KozmosMaterialTheme {
            CompositionLocalProvider(LocalIndication provides UnpaintedIndication) {
                Box(Modifier.width(320.dp)) {
                    KozmosListbox(
                        options, onSelectionChange = { _, option -> onSelect(option.value) }, maxHeight = 400.dp, actions = actions,
                        activeValue = active(), onActiveValueChange = onActive
                    )
                }
            }
        }
    }

    private fun LiveSemantics.row(label: String) = read().merged.single { label in it.texts && it.click != null }
    private fun LiveSemantics.focused() = read().merged.single { it.focused == true }.texts.first()

    private suspend fun LiveSemantics.key(code: Int) {
        for (action in listOf(KeyEvent.ACTION_DOWN, KeyEvent.ACTION_UP)) {
            val now = SystemClock.uptimeMillis()
            view.dispatchKeyEvent(KeyEvent(now, now, action, code, 0, 0))
        }
        frames(2)
    }

    private suspend fun LiveSemantics.startAt(label: String) {
        view.isFocusableInTouchMode = true
        view.requestFocus()
        // A key leaves touch mode, where a row takes no focus.
        key(KeyEvent.KEYCODE_SHIFT_LEFT)
        row(label).requestFocus!!.invoke()
        frames(2)
    }

    private suspend fun LiveSemantics.mouse(at: Offset, action: Int = MotionEvent.ACTION_HOVER_MOVE) {
        val now = SystemClock.uptimeMillis()
        val event = MotionEvent.obtain(
            now, now, action, 1,
            arrayOf(MotionEvent.PointerProperties().apply { id = 0; toolType = MotionEvent.TOOL_TYPE_MOUSE }),
            arrayOf(MotionEvent.PointerCoords().apply { x = at.x; y = at.y }),
            0, 0, 1f, 1f, 0, 0, InputDevice.SOURCE_MOUSE, 0
        )
        view.dispatchGenericMotionEvent(event)
        event.recycle()
        frames(3)
    }

    /** The arrows pass an option that cannot be chosen, and Home and End go to the ends of those that can. */
    @Test fun itIsToldTheRowTheKeyboardsFocusComesTo() {
        paparazzi.live(durationMillis = 6000, content = list()) {
            startAt("Gate A")
            assertEquals(listOf("a"), told)
            key(KeyEvent.KEYCODE_DPAD_DOWN)
            assertEquals("Gate C", focused())
            key(KeyEvent.KEYCODE_MOVE_HOME)
            assertEquals("Gate A", focused())
            key(KeyEvent.KEYCODE_MOVE_END)
            assertEquals("Gate D", focused())
            assertEquals(listOf("a", "c", "a", "d"), told)
            // At the end already: it is active, and is not told again.
            key(KeyEvent.KEYCODE_MOVE_END)
            assertEquals(listOf("a", "c", "a", "d"), told)
        }
    }

    /** Home and End leave a command for the options, and a command is never told. */
    @Test fun aCommandsRowIsNotAnOption() {
        paparazzi.live(durationMillis = 6000, content = list(actions = listOf(KozmosPickerAction("add", "Add a gate") {}))) {
            startAt("Add a gate")
            assertEquals(emptyList<String>(), told)
            key(KeyEvent.KEYCODE_MOVE_HOME)
            assertEquals("Gate A", focused())
            assertEquals(listOf("a"), told)
        }
    }

    @Test fun itIsToldTheRowAMouseComesOver() {
        paparazzi.live(durationMillis = 6000, content = list()) {
            val c = row("Gate C").frame.center
            mouse(c, MotionEvent.ACTION_HOVER_ENTER)
            assertEquals(listOf("c"), told)
            mouse(c + Offset(20f, 0f))
            assertEquals("moving in it is no move", listOf("c"), told)
            mouse(row("Gate B").frame.center)
            assertEquals("one that cannot be chosen is not marked", listOf("c"), told)
            mouse(c)
            assertEquals("back over the one that is active", listOf("c"), told)
            mouse(row("Gate A").frame.center)
            assertEquals(listOf("c", "a"), told)
        }
    }

    /** The choice is told as the active option first, as React's; a finger that comes down and is taken away marks nothing. */
    @Test fun aFingerMarksOnlyWhatItChooses() {
        val order = mutableListOf<String>()
        paparazzi.live(durationMillis = 6000, content = list(onSelect = { order += "chose $it" }, onActive = { order += "active $it" })) {
            val c = row("Gate C").frame.center
            val down = SystemClock.uptimeMillis()
            for (action in listOf(MotionEvent.ACTION_DOWN, MotionEvent.ACTION_CANCEL)) {
                val event = MotionEvent.obtain(
                    down, SystemClock.uptimeMillis(), action, 1,
                    arrayOf(MotionEvent.PointerProperties().apply { id = 0; toolType = MotionEvent.TOOL_TYPE_FINGER }),
                    arrayOf(MotionEvent.PointerCoords().apply { x = c.x; y = c.y; pressure = 1f; size = 1f }),
                    0, 0, 1f, 1f, 0, 0, InputDevice.SOURCE_TOUCHSCREEN, 0
                )
                view.dispatchTouchEvent(event)
                event.recycle()
                frames(3)
            }
            assertEquals(emptyList<String>(), order)
            press(c, Press.Finger)
            assertEquals(listOf("active c", "chose c"), order)
            press(row("Gate B").frame.center, Press.Finger)
            assertEquals("one that cannot be chosen", listOf("active c", "chose c"), order)
        }
    }

    /** The product's own is the active one: only a move from it is told, and again once the product has moved it back. */
    @Test fun aProductsActiveOptionIsNotToldBackToIt() {
        var active by mutableStateOf<String?>("c")
        paparazzi.live(durationMillis = 6000, content = list(active = { active }, onActive = { told += it; active = it })) {
            startAt("Gate C")
            assertEquals(emptyList<String>(), told)
            key(KeyEvent.KEYCODE_DPAD_DOWN)
            assertEquals(listOf("d"), told)
            assertEquals("d", active)
            active = "a"
            frames(2)
            mouse(row("Gate D").frame.center, MotionEvent.ACTION_HOVER_ENTER)
            assertEquals("moved away from, it is a move again", listOf("d", "d"), told)
            key(KeyEvent.KEYCODE_DPAD_UP)
            assertEquals(listOf("d", "d", "c"), told)
        }
    }

    /** Without it nothing is asked of the caller, and the keys go where they go. */
    @Test fun aListNotAskedMovesByTheSameKeys() {
        paparazzi.live(durationMillis = 6000, content = list(onActive = null)) {
            startAt("Gate A")
            key(KeyEvent.KEYCODE_MOVE_END)
            assertEquals("Gate D", focused())
            assertTrue(told.isEmpty())
        }
    }
}
