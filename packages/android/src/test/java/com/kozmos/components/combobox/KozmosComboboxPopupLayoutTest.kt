package com.kozmos.components.combobox

import android.os.SystemClock
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Density
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.ReadNode
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.live
import com.kozmos.components.looks.compositionsIn
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.tourstep.LocalKozmosTouchExploration
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** GAP-417: a list in the page under its field, or over the page, as React's `popupLayout`. */
class KozmosComboboxPopupLayoutTest {
    /** 360 by 640. */
    @get:Rule val paparazzi = semanticsPaparazzi()

    /** New for each page: one written between two hosts, where no frame sends it on, stalls every later test (`live`). */
    private class Held(open: Boolean) {
        var open by mutableStateOf(open)
        var chosen by mutableStateOf("")
        var typed by mutableStateOf("")
    }

    private var held = Held(false)
    private var open: Boolean
        get() = held.open
        set(value) { held.open = value }
    private var chosen: String
        get() = held.chosen
        set(value) { held.chosen = value }
    private var typed: String
        get() = held.typed
        set(value) { held.typed = value }
    private val asked = mutableListOf<Boolean>()
    private var under = 0

    /** A field at [at] of the screen with words under it, over a page that counts the presses it hears. */
    private fun page(
        layout: KozmosComboboxPopupLayout = KozmosComboboxPopupLayout.Overlay,
        count: Int = 3,
        at: Alignment = Alignment.TopStart,
        tall: Dp = 640.dp,
        direction: LayoutDirection = LayoutDirection.Ltr,
        exploring: Boolean = false,
        emptyText: String = "No results found",
        zoom: Float = 1f,
        starts: Boolean = false
    ): @Composable () -> Unit {
        held = Held(starts)
        return { Page(layout, count, at, tall, direction, exploring, emptyText, zoom) }
    }

    @Composable private fun Page(
        layout: KozmosComboboxPopupLayout, count: Int, at: Alignment, tall: Dp, direction: LayoutDirection, exploring: Boolean, emptyText: String, zoom: Float
    ) {
        val density = LocalDensity.current
        CompositionLocalProvider(
            LocalLayoutDirection provides direction,
            LocalKozmosTouchExploration provides exploring,
            LocalDensity provides Density(density.density * zoom, density.fontScale)
        ) {
            KozmosMaterialTheme {
                Box(Modifier.fillMaxSize()) {
                    Box(Modifier.fillMaxSize().clickable { under++ }.testTag("page"))
                    Box(Modifier.height(tall).fillMaxSize()) {
                        Column(Modifier.align(at).padding(16.dp).width(240.dp)) {
                            KozmosCombobox(
                                chosen, { value, _ -> chosen = value }, typed, { typed = it },
                                (0 until count).map { KozmosListboxOption("$it", "Building $it") },
                                label = "Building", helperText = "Where the room is.", emptyText = emptyText,
                                expanded = open, onExpandedChange = { asked += it; open = it }, popupLayout = layout
                            )
                            KozmosButton({}) { Text("Next") }
                        }
                    }
                }
            }
        }
    }

    private fun LiveSemantics.window(): View? = compositionsIn(view.rootView).singleOrNull { it !== view }
    private fun LiveSemantics.list(): View = checkNotNull(window()) { "no list is open" }
    private fun LiveSemantics.layer(): View = list().parent as View
    private fun View.corner() = IntArray(2).also(::getLocationInWindow).let { Offset(it[0].toFloat(), it[1].toFloat()) }

    /** In dp of the screen. */
    private fun onScreen(of: View, which: (ReadNode) -> Boolean): Rect =
        readSemanticsOf(of).merged.first(which).frame.translate(of.corner()).let { Rect(it.topLeft / 3f, it.bottomRight / 3f) }

    private fun LiveSemantics.input() = read().merged.single { it.setText != null }
    private fun LiveSemantics.button(name: String) = read().merged.single { it.description == name }

    /** The field: from its input to its last button, 44 tall. */
    private fun LiveSemantics.field(): Rect {
        val input = onScreen(view) { it.setText != null }
        return Rect(input.left, input.top, input.left + 240f, input.top + 44f)
    }
    private fun LiveSemantics.head() = layer().corner().y / 3f
    private fun LiveSemantics.foot() = head() + layer().height / 3f
    private fun LiveSemantics.panel() = onScreen(list()) { it.scrollBy != null }

    private fun key(on: View, code: Int) {
        if (!on.hasFocus()) on.requestFocus()
        val now = SystemClock.uptimeMillis()
        for (action in listOf(KeyEvent.ACTION_DOWN, KeyEvent.ACTION_UP)) on.dispatchKeyEvent(KeyEvent(now, now, action, code, 0, 0))
    }

    private fun LiveSemantics.flags(): Int =
        (layer().javaClass.getDeclaredField("params").apply { isAccessible = true }.get(layer()) as WindowManager.LayoutParams).flags
    private fun LiveSemantics.takesFocus() = flags() and WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE == 0

    /** A press at [at], as Android hands it on: to the list's window where it is over it, else to the page, with word of it to the list's. */
    private suspend fun LiveSemantics.press(at: Offset) {
        val layer = layer()
        listOf(view, view.parent as View, list(), layer).forEach { it.setLayerType(View.LAYER_TYPE_SOFTWARE, null) }
        fun send(to: View, action: Int, time: Long) = MotionEvent.obtain(time, time, action, at.x * 3f - to.corner().x, at.y * 3f - to.corner().y, 0).let { to.dispatchTouchEvent(it); it.recycle() }
        val over = Rect(layer.corner(), Size(layer.width.toFloat(), layer.height.toFloat())).contains(at * 3f)
        val now = SystemClock.uptimeMillis()
        if (!over) {
            assertTrue("a window that takes no focus hears of a press outside", flags() and WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH != 0)
            send(layer, MotionEvent.ACTION_OUTSIDE, now)
        }
        for (action in listOf(MotionEvent.ACTION_DOWN, MotionEvent.ACTION_UP)) {
            send(if (over) layer else view, action, now)
            frames(3)
        }
        frames(20)
    }

    @Test fun overlaidItIsUnderItsFieldAndOverThePage() = paparazzi.live(content = page()) {
        val before = onScreen(view) { "Next" in it.texts }
        input().requestFocus!!()
        open = true
        frames(10)
        val (field, panel) = field() to panel()
        assertEquals("6 under", field.bottom + 6f, panel.top, 0.5f)
        assertEquals("as wide", field.left to field.right, panel.left to panel.right)
        assertTrue("its shadow whole under it, and its window not on the field", foot() > panel.bottom + 30f && head() >= field.bottom - 0.5f)
        assertEquals("its rows and what is round them", 3 * 44f + 2 * 2f + 24f, panel.height, 0.5f)
        assertEquals("what is under it stays", before, onScreen(view) { "Next" in it.texts })
        assertEquals("the field keeps the focus", true, input().focused)
        assertEquals("and its window the keyboard", false, takesFocus())
    }

    /** The default, which an old call is. */
    @Test fun inlineItIsInThePage() = paparazzi.live(content = page(KozmosComboboxPopupLayout.Inline)) {
        val before = onScreen(view) { "Next" in it.texts }
        open = true
        frames(10)
        assertNull("no window", window())
        assertEquals("what is under it goes down", 6f + 160f, onScreen(view) { "Next" in it.texts }.top - before.top, 0.5f)
    }

    @Test fun withNoRoomUnderItsFieldItIsOverIt() = paparazzi.live(content = page(at = Alignment.BottomStart)) {
        open = true
        frames(10)
        assertEquals(field().top - 6f, panel().bottom, 0.5f)
        assertTrue("its shadow whole over it, and its window not on the field", head() < panel().top - 30f && foot() <= field().top + 0.5f)
    }

    /** 256 at most, and no taller than the better side leaves, 8 from the window. */
    @Test fun aLongListIsAsTallAsThereIsRoomFor() {
        paparazzi.live(content = page(count = 20)) {
            open = true
            frames(10)
            assertEquals(256f, panel().height, 0.5f)
        }
        paparazzi.live(content = page(count = 20, at = Alignment.BottomStart, tall = 300.dp)) {
            open = true
            frames(10)
            assertEquals("its foot is on the screen", true, panel().bottom <= 640f - 8f)
            assertEquals("under, where there is more room", field().bottom + 6f, panel().top, 0.5f)
        }
        // Half as large again, as the page is: neither side has room for all of it.
        paparazzi.live(content = page(count = 20, at = Alignment.CenterStart, zoom = 1.5f)) {
            open = true
            frames(10)
            val panel = panel()
            val field = field().let { it.copy(bottom = it.top + 44f * 1.5f) }
            assertEquals("drawn at the page's size", 44f * 1.5f, onScreen(list()) { "Building 0" in it.texts }.height, 0.5f)
            val room = maxOf(field.top, 640f - field.bottom) - (6f + 8f) * 1.5f
            assertTrue("less than it would be", room < 256f * 1.5f)
            assertEquals("all the room there is", room, panel.height, 0.5f)
            assertTrue("beside its field", panel.top > field.bottom || panel.bottom < field.top)
        }
    }

    @Test fun rightToLeftItIsOnItsField() = paparazzi.live(content = page(direction = LayoutDirection.Rtl)) {
        open = true
        frames(10)
        val panel = panel()
        assertEquals("16 from the right, as wide as the field", 104f to 344f, panel.left to panel.right)
        val row = onScreen(list()) { "Building 0" in it.texts }
        assertEquals("its rows inside it", panel.right - 12f, row.right, 0.5f)
        val words = readSemanticsOf(list()).unmerged.last { "Building 0" in it.texts }.bounds
        assertTrue("their words from the right", words.center.x > readSemanticsOf(list()).merged.first { "Building 0" in it.texts }.bounds.center.x)
    }

    @Test fun choosingFillsTheFieldAndClosesIt() = paparazzi.live(content = page()) {
        input().requestFocus!!()
        input().setText!!("building")
        frames(10)
        assertEquals("typing opens it", listOf(true), asked)
        press(onScreen(list()) { "Building 1" in it.texts }.center)
        assertEquals("1" to "Building 1", chosen to typed)
        assertNull(window())
        assertEquals(true, input().focused)
    }

    @Test fun aPressOnThePageClosesItAndIsThePages() = paparazzi.live(content = page()) {
        open = true
        frames(10)
        press(Offset(300f, 500f))
        assertEquals("asked once", listOf(false), asked)
        assertEquals(1, under)
        assertNull(window())
    }

    /** Else the button's own press would open it again, and a caret could not be moved. */
    @Test fun aPressOnTheFieldIsTheFields() = paparazzi.live(content = page()) {
        open = true
        frames(10)
        val field = field()
        press(Offset(field.left + 40f, field.bottom - 2f))
        assertEquals("the words", emptyList<Boolean>(), asked)
        press(Offset(field.right - 22f, field.center.y))
        assertEquals("the button", listOf(false), asked)
        assertNull(window())
    }

    @Test fun focusThatLeavesTheFieldClosesIt() = paparazzi.live(content = page()) {
        input().requestFocus!!()
        open = true
        frames(10)
        button("Close options").requestFocus!!()
        frames(5)
        assertEquals("its own button is not away", emptyList<Boolean>(), asked)
        read().merged.single { "Next" in it.texts }.requestFocus!!()
        frames(5)
        assertEquals(listOf(false), asked)
    }

    @Test fun theKeysGoInChooseAndClose() = paparazzi.live(content = page()) {
        input().requestFocus!!()
        open = true
        frames(10)
        key(view, KeyEvent.KEYCODE_ESCAPE)
        frames(5)
        assertNull("Escape closes it", window())
        open = true
        frames(10)
        key(view, KeyEvent.KEYCODE_DPAD_DOWN)
        frames(5)
        fun focused() = readSemanticsOf(list()).merged.filter { it.focused == true }.flatMap { it.texts }
        assertEquals("its window takes the keys", true, takesFocus())
        assertEquals(listOf("Building 0"), focused())
        key(list(), KeyEvent.KEYCODE_DPAD_DOWN)
        frames(3)
        assertEquals(listOf("Building 1"), focused())
        key(list(), KeyEvent.KEYCODE_ESCAPE)
        frames(5)
        assertNull("and closes from inside", window())
        assertEquals("the field has kept the page's focus", true, input().focused)
        open = true
        frames(10)
        assertEquals("the next time it opens the field has them", false, takesFocus())
    }

    /** TalkBack goes into a window that takes the focus; one that does not it is not told of. Typing keeps its keyboard. */
    @Test fun talkBackGoesInFromTheFieldsButtonAlone() {
        for (exploring in listOf(true, false)) {
            paparazzi.live(content = page(exploring = exploring)) {
                button("Open options").click!!()
                frames(10)
                assertEquals("the button, TalkBack $exploring", exploring, takesFocus())
                open = false
                frames(10)
                input().setText!!("b")
                frames(10)
                assertEquals("typing", false, takesFocus())
            }
        }
    }

    /** As on the web, the field's own line says it, and no empty box is drawn. */
    @Test fun wordsTheFieldSaysAlreadyOpenNothing() {
        fun shown(emptyText: String): List<String>? {
            var words: List<String>? = null
            paparazzi.live(content = page(count = 0, emptyText = emptyText, starts = true)) {
                frames(10)
                words = window()?.let { readSemanticsOf(it).unmerged.flatMap { node -> node.texts } }
            }
            return words
        }
        assertEquals(listOf("No results found"), shown("No results found"))
        assertNull(shown("Where the room is."))
    }
}
