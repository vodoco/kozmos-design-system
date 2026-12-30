package com.kozmos.components.contextmenu

import android.os.SystemClock
import android.view.InputDevice
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.Press
import com.kozmos.components.UnpaintedIndication
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.live
import com.kozmos.components.menu.KozmosMenuContent
import com.kozmos.components.menu.KozmosMenuItem
import com.kozmos.components.popupWindows
import com.kozmos.components.press
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Rule
import org.junit.Test

/** GAP-419: a context menu that is off on its area, and one the app opens, closes and hears of. */
class KozmosContextMenuHeldTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val menu = KozmosMenuContent(items = listOf(KozmosMenuItem("Copy"), KozmosMenuItem("Share")))
    private val told = mutableListOf<Boolean>()
    private val clicked = mutableListOf<String>()

    /** Two buttons the menu opens at, each 48 tall or more. */
    @Composable
    private fun Gates(
        state: KozmosContextMenuState,
        enabled: Boolean = true,
        expanded: Boolean? = null,
        direction: LayoutDirection = LayoutDirection.Ltr,
        marked: Boolean = true
    ) = CompositionLocalProvider(LocalLayoutDirection provides direction) {
        KozmosMaterialTheme {
            CompositionLocalProvider(LocalIndication provides UnpaintedIndication) {
                Box {
                    KozmosContextMenuArea(
                        menu, { clicked += it.text }, Modifier.size(200.dp, 160.dp), "Show menu", state,
                        enabled = enabled, expanded = expanded, onOpenChange = { told += it }
                    ) {
                        Column {
                            for (name in listOf("Gate A12", "Gate B7")) {
                                KozmosButton(onClick = { clicked += name }, modifier = if (marked) Modifier.kozmosContextMenuTarget() else Modifier) { Text(name) }
                            }
                        }
                    }
                }
            }
        }
    }

    private fun LiveSemantics.open(): Boolean = popupWindows(view.rootView).isNotEmpty()

    private var downAt = 0L

    private fun LiveSemantics.send(action: Int, at: Offset, buttons: Int = 0) {
        view.setLayerType(View.LAYER_TYPE_SOFTWARE, null)
        (view.parent as? View)?.setLayerType(View.LAYER_TYPE_SOFTWARE, null)
        val now = SystemClock.uptimeMillis()
        if (action == MotionEvent.ACTION_DOWN) downAt = now
        val event = MotionEvent.obtain(
            downAt, now, action, 1,
            arrayOf(MotionEvent.PointerProperties().apply { id = 0; toolType = if (buttons == 0) MotionEvent.TOOL_TYPE_FINGER else MotionEvent.TOOL_TYPE_MOUSE }),
            arrayOf(MotionEvent.PointerCoords().apply { x = at.x; y = at.y; pressure = 1f; size = 1f }),
            0, buttons, 1f, 1f, 0, 0, if (buttons == 0) InputDevice.SOURCE_TOUCHSCREEN else InputDevice.SOURCE_MOUSE, 0
        )
        view.dispatchTouchEvent(event)
        event.recycle()
    }

    private suspend fun LiveSemantics.hold(at: Offset) {
        send(MotionEvent.ACTION_DOWN, at)
        frames(30) // a second, past the long-press timeout
        send(MotionEvent.ACTION_UP, at)
        frames(3)
    }

    private suspend fun LiveSemantics.menuKey() {
        for (action in listOf(KeyEvent.ACTION_DOWN, KeyEvent.ACTION_UP)) view.dispatchKeyEvent(KeyEvent(action, KeyEvent.KEYCODE_MENU))
        frames(3)
    }

    @Test fun offItOpensToNoPressNoClickAndNoKeyAndTalkBackIsOfferedNone() {
        for (marked in listOf(true, false)) {
            val state = KozmosContextMenuState()
            paparazzi.live(durationMillis = 5000, content = { Gates(state, enabled = false, marked = marked) }) {
                frames(2)
                val stops = read().merged
                assertEquals("marked $marked: TalkBack is offered no menu", 0, stops.count { it.longClick != null })
                assertEquals("marked $marked: and stops at nothing but the buttons", listOf("Gate A12", "Gate B7"), stops.mapNotNull { it.description ?: it.texts.firstOrNull() }.distinct())
                val gate = read().saying("Gate B7")
                hold(gate.bounds.center)
                send(MotionEvent.ACTION_DOWN, Offset(60f, 20f), MotionEvent.BUTTON_SECONDARY)
                frames(2)
                send(MotionEvent.ACTION_UP, Offset(60f, 20f))
                gate.requestFocus!!.invoke()
                frames(2)
                menuKey()
                assertNull("marked $marked", state.openAt)
                clicked.clear()
                press(gate.bounds.center, Press.Finger)
                assertEquals("marked $marked: what is in it is not off", listOf("Gate B7"), clicked)
            }
        }
        assertEquals("nothing opened, so nothing is told", emptyList<Boolean>(), told)
    }

    @Test fun offTheAreaRoundItOpensItsOwn() {
        val outer = KozmosContextMenuState()
        val inner = KozmosContextMenuState()
        paparazzi.live(content = {
            KozmosMaterialTheme {
                Box { KozmosContextMenuArea(menu, {}, Modifier.size(200.dp, 160.dp), "Show the map's menu", outer) { Gates(inner, enabled = false) } }
            }
        }) {
            frames(2)
            val gate = read().saying("Gate B7")
            assertEquals("TalkBack is offered the outer one", "Show the map's menu", gate.longClickLabel)
            hold(gate.bounds.center)
            assertEquals(true to null, (outer.openAt != null) to inner.openAt)
        }
    }

    @Test fun itTellsWhenItOpensAndWhenItCloses() {
        val state = KozmosContextMenuState()
        paparazzi.live(durationMillis = 5000, content = { Gates(state) }) {
            frames(2)
            hold(Offset(60f, 30f))
            assertEquals("open", listOf(true), told)
            readSemanticsOf(popupWindows(view.rootView).single()).merged.single { "Copy" in it.texts }.click!!.invoke()
            frames(20)
            assertEquals("picked, it is told once that it closed", listOf(true, false), told)
            assertEquals(false, open())
        }
    }

    @Test fun heldByTheAppItAsksAndOpensWhereItWasAskedFor() {
        val state = KozmosContextMenuState()
        var expanded by mutableStateOf(false)
        paparazzi.live(durationMillis = 6000, content = { Gates(state, expanded = expanded) }) {
            frames(2)
            hold(Offset(90f, 40f))
            assertEquals("asked, and not opened", listOf(true) to false, told.toList() to open())
            expanded = true
            frames(6)
            assertEquals("at the press", true to IntOffset(90, 40), open() to state.openAt)
            readSemanticsOf(popupWindows(view.rootView).single()).merged.single { "Share" in it.texts }.click!!.invoke()
            frames(20)
            assertEquals("asked to close, and still open", listOf(true, false) to true, told.toList() to open())
            expanded = false
            frames(20)
            assertEquals("the app closes it, and is not told what it did", listOf(true, false) to false, told.toList() to open())
        }
    }

    @Test fun openedFromCodeItStandsWhereAKeyOpensIt() {
        for (direction in LayoutDirection.entries) {
            // From the first frame, with nothing focused: the area's start.
            val first = KozmosContextMenuState()
            paparazzi.live(content = { Gates(first, expanded = true, direction = direction) }) {
                frames(6)
                val width = (200 * view.resources.displayMetrics.density).toInt()
                assertEquals("$direction: the area's start", true to IntOffset(if (direction == LayoutDirection.Ltr) 0 else width, 0), open() to first.openAt)
            }
            // And later, at the button that has the focus.
            val later = KozmosContextMenuState()
            var expanded by mutableStateOf(false)
            paparazzi.live(content = { Gates(later, expanded = expanded, direction = direction) }) {
                frames(2)
                val (a, b) = listOf("Gate A12", "Gate B7").map { read().saying(it) }
                b.requestFocus!!.invoke()
                frames(2)
                expanded = true
                frames(6)
                assertEquals("$direction: at the focused button", (b.bounds.top - a.bounds.top).toInt(), later.openAt?.y)
            }
        }
        assertEquals("the app opened it, and is not told so", emptyList<Boolean>(), told)
    }
}
