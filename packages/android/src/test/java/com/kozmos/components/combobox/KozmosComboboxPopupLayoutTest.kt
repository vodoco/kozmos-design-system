package com.kozmos.components.combobox

import android.os.SystemClock
import android.view.InputDevice
import android.view.KeyCharacterMap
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
import com.kozmos.components.Press
import com.kozmos.components.ReadNode
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.fieldwrapper.KozmosMixedValue
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.live
import com.kozmos.components.looks.compositionsIn
import com.kozmos.components.press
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
        var mixed by mutableStateOf(false)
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
        starts: Boolean = false,
        enabled: Boolean = true,
        readOnly: Boolean = false,
        resets: Boolean = false,
        disabled: Int? = null
    ): @Composable () -> Unit {
        held = Held(starts)
        asked.clear()
        return { Page(layout, count, at, tall, direction, exploring, emptyText, zoom, enabled, readOnly, resets, disabled) }
    }

    @Composable private fun Page(
        layout: KozmosComboboxPopupLayout, count: Int, at: Alignment, tall: Dp, direction: LayoutDirection, exploring: Boolean, emptyText: String, zoom: Float,
        enabled: Boolean, readOnly: Boolean, resets: Boolean, disabled: Int?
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
                                (0 until count).map { KozmosListboxOption("$it", "Building $it", disabled = it == disabled) },
                                label = "Building", helperText = "Where the room is.", emptyText = emptyText,
                                enabled = enabled, readOnly = readOnly,
                                expanded = open, onExpandedChange = { asked += it; open = it },
                                mixed = held.mixed, onResetMixed = if (resets) ({ held.mixed = true }) else null, popupLayout = layout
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

    private fun key(on: View, code: Int, meta: Int = 0) {
        if (!on.hasFocus()) on.requestFocus()
        val now = SystemClock.uptimeMillis()
        for (action in listOf(KeyEvent.ACTION_DOWN, KeyEvent.ACTION_UP)) on.dispatchKeyEvent(KeyEvent(now, now, action, code, 0, meta))
    }

    /** The down arrow on the page. One the field is left to deal with ends in a map of the keyboard this host has none of. */
    private fun LiveSemantics.down(meta: Int = 0) = arrow(KeyEvent.KEYCODE_DPAD_DOWN, meta)

    private fun LiveSemantics.arrow(code: Int, meta: Int = 0) = try { key(view, code, meta) } catch (_: KeyCharacterMap.UnavailableException) { }

    /** The rows the list's window has the focus in. */
    private fun LiveSemantics.focusedRows() = readSemanticsOf(list()).merged.filter { it.focused == true }.flatMap { it.texts }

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
        frames(5)
        key(view, KeyEvent.KEYCODE_ESCAPE)
        frames(5)
        asked.clear()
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
        frames(10)
        button("Close options").requestFocus!!()
        frames(5)
        assertEquals("its own button is not away", listOf(true), asked)
        read().merged.single { "Next" in it.texts }.requestFocus!!()
        frames(5)
        assertEquals(listOf(true, false), asked)
        assertNull(window())
    }

    @Test fun theKeysGoInChooseAndClose() = paparazzi.live(content = page()) {
        input().requestFocus!!()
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
        assertEquals("and going in has closed nothing", listOf(true, false), asked)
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

    /** GAP-628: past the last row the arrows come to the first and back, as the web's, over one that cannot be chosen. */
    @Test fun theArrowsGoRoundTheList() {
        for (disabled in listOf(null, 0, 3)) paparazzi.live(durationMillis = 6000, content = page(count = 4, disabled = disabled)) {
            input().requestFocus!!()
            frames(10)
            key(view, KeyEvent.KEYCODE_DPAD_DOWN)
            frames(5)
            val rows = (0 until 4).filter { it != disabled }.map { listOf("Building $it") }
            assertEquals(rows.first(), focusedRows())
            for ((way, seen) in listOf(KeyEvent.KEYCODE_DPAD_DOWN to rows.drop(1) + rows, KeyEvent.KEYCODE_DPAD_UP to rows.reversed().drop(1) + rows.reversed())) {
                for (row in seen) {
                    key(list(), way)
                    frames(3)
                    assertEquals("disabled $disabled", row, focusedRows())
                }
            }
        }
    }

    /** As React's and the iPhone's: whoever gives the field the focus, a finger, a key or the app. */
    @Test fun takingTheFocusOpensIt() {
        paparazzi.live(content = page()) {
            input().requestFocus!!()
            frames(10)
            assertEquals("asked once", listOf(true), asked)
            assertEquals("three rows", 3, readSemanticsOf(list()).merged.count { it.selected != null })
            assertEquals("the field has the focus", true, input().focused)
            assertEquals("and the keyboard", false, takesFocus())
        }
        paparazzi.live(content = page()) {
            press(field().centerLeft.let { Offset(it.x + 40f, it.y) } * 3f, Press.Finger)
            frames(10)
            assertEquals("pressed, asked once", listOf(true), asked)
            assertEquals(true, input().focused)
        }
        // A mouse gives a field with words in it the focus as it goes down, and may be up again within the frame.
        paparazzi.live(content = page()) {
            typed = "building"
            frames(3)
            listOf(view, view.parent as View).forEach { it.setLayerType(View.LAYER_TYPE_SOFTWARE, null) }
            val at = Offset(field().left + 40f, field().center.y) * 3f
            val now = SystemClock.uptimeMillis()
            for ((action, button) in listOf(MotionEvent.ACTION_DOWN to MotionEvent.BUTTON_PRIMARY, MotionEvent.ACTION_UP to 0)) MotionEvent.obtain(
                now, now, action, 1,
                arrayOf(MotionEvent.PointerProperties().apply { id = 0; toolType = MotionEvent.TOOL_TYPE_MOUSE }),
                arrayOf(MotionEvent.PointerCoords().apply { x = at.x; y = at.y; pressure = 1f; size = 1f }),
                0, button, 1f, 1f, 0, 0, InputDevice.SOURCE_MOUSE, 0
            ).let { view.dispatchTouchEvent(it); it.recycle() }
            frames(10)
            assertEquals("a mouse's click, asked once", listOf(true), asked)
            assertEquals(true, input().focused)
        }
    }

    /** Android leaves the focus in a field pressed away from: only a press on the field, or typing, opens it again. */
    @Test fun closedWithTheFocusStillInTheFieldItStaysClosedUntilAsked() {
        val ways = mapOf<String, suspend LiveSemantics.() -> Unit>(
            "Escape" to { key(view, KeyEvent.KEYCODE_ESCAPE) },
            "a press on the page" to { press(Offset(300f, 500f)) },
            "a choice" to { press(onScreen(list()) { "Building 1" in it.texts }.center) },
            "its button" to { button("Close options").click!!() },
            "a choice from inside" to {
                key(view, KeyEvent.KEYCODE_DPAD_DOWN)
                frames(5)
                readSemanticsOf(list()).merged.single { "Building 1" in it.texts }.click!!()
            },
            "Escape from inside, in from its button" to {
                button("Close options").requestFocus!!()
                frames(5)
                key(view, KeyEvent.KEYCODE_DPAD_DOWN)
                frames(5)
                key(list(), KeyEvent.KEYCODE_ESCAPE)
            }
        )
        for ((way, close) in ways) paparazzi.live(content = page()) {
            input().requestFocus!!()
            frames(10)
            close()
            frames(20)
            assertEquals("closed by $way", listOf(true, false), asked)
            assertNull(way, window())
            assertEquals("the focus after $way", true, input().focused)
            press(Offset(field().left + 40f, field().center.y) * 3f, Press.Finger)
            frames(10)
            assertEquals("pressed after $way", listOf(true, false, true), asked)
        }
    }

    /** As on the web, where the same press opens it and moves the active option on from where it was: here that is the focus. */
    @Test fun theDownArrowOpensItAgainAndGoesOnFromTheRowItWasIn() = paparazzi.live(durationMillis = 6000, content = page(count = 5, disabled = 3)) {
        suspend fun closeThenDown(meta: Int = 0): List<String> {
            key(if (takesFocus()) list() else view, KeyEvent.KEYCODE_ESCAPE)
            frames(5)
            assertNull(window())
            asked.clear()
            down(meta)
            frames(10)
            assertEquals("asked once", listOf(true), asked)
            assertEquals("its window takes the keys", true, takesFocus())
            return focusedRows()
        }
        input().requestFocus!!()
        frames(10)
        assertEquals("in none yet, the first", listOf("Building 0"), closeThenDown())
        key(list(), KeyEvent.KEYCODE_DPAD_DOWN)
        frames(3)
        assertEquals(listOf("Building 1"), focusedRows())
        assertEquals("on from there", listOf("Building 2"), closeThenDown())
        assertEquals("Alt and it are the same, and past a disabled one", listOf("Building 4"), closeThenDown(KeyEvent.META_ALT_ON or KeyEvent.META_ALT_LEFT_ON))
        assertEquals("from the last, the first", listOf("Building 0"), closeThenDown())
        assertEquals(listOf("Building 1"), closeThenDown())
        key(list(), KeyEvent.KEYCODE_ESCAPE)
        frames(5)
        input().setText!!("building")
        frames(10)
        assertEquals("typing keeps the keys", false, takesFocus())
        down()
        frames(10)
        assertEquals("and starts again", listOf("Building 0"), focusedRows())
    }

    /** GAP-598: as on the web, where the up arrow opens it too and goes back round to the last. */
    @Test fun theUpArrowOpensItAndGoesBackFromTheRowItWasIn() = paparazzi.live(durationMillis = 6000, content = page(count = 5, disabled = 3)) {
        suspend fun closeThen(code: Int): List<String> {
            key(if (takesFocus()) list() else view, KeyEvent.KEYCODE_ESCAPE)
            frames(5)
            assertNull(window())
            asked.clear()
            arrow(code)
            frames(10)
            assertEquals("asked once", listOf(true), asked)
            assertEquals("its window takes the keys", true, takesFocus())
            return focusedRows()
        }
        input().requestFocus!!()
        frames(10)
        assertEquals("in none yet, the last", listOf("Building 4"), closeThen(KeyEvent.KEYCODE_DPAD_UP))
        assertEquals("back, past a disabled one", listOf("Building 2"), closeThen(KeyEvent.KEYCODE_DPAD_UP))
        assertEquals("and on again", listOf("Building 4"), closeThen(KeyEvent.KEYCODE_DPAD_DOWN))
        assertEquals("from the last, the first", listOf("Building 0"), closeThen(KeyEvent.KEYCODE_DPAD_DOWN))
        assertEquals("from the first, the last", listOf("Building 4"), closeThen(KeyEvent.KEYCODE_DPAD_UP))
        key(list(), KeyEvent.KEYCODE_ESCAPE)
        frames(5)
        input().setText!!("building")
        frames(10)
        assertEquals("open, with the keys the field's", false, takesFocus())
        arrow(KeyEvent.KEYCODE_DPAD_UP)
        frames(10)
        assertEquals("it goes in to the last", listOf("Building 4"), focusedRows())
    }

    /** GAP-599: a row the keys bring into view keeps the list's room from the panel's edge, 12, as it has at its sides. */
    @Test fun aRowTheKeysReachKeepsTheListsRoom() = paparazzi.live(durationMillis = 8000, content = page(count = 12)) {
        fun row(name: String) = onScreen(list()) { name in it.texts }
        input().requestFocus!!()
        frames(10)
        arrow(KeyEvent.KEYCODE_DPAD_UP)
        frames(30)
        assertEquals(listOf("Building 11"), focusedRows())
        assertEquals("under the last", 12f, panel().bottom - row("Building 11").bottom, 0.5f)
        assertEquals("beside it", 12f, row("Building 11").left - panel().left, 0.5f)
        repeat(11) { key(list(), KeyEvent.KEYCODE_DPAD_UP); frames(2) }
        frames(30)
        assertEquals(listOf("Building 0"), focusedRows())
        assertEquals("over the first", 12f, row("Building 0").top - panel().top, 0.5f)
        // One on the way too: the sixth stops over the foot, not on it.
        repeat(5) { key(list(), KeyEvent.KEYCODE_DPAD_DOWN); frames(5) }
        frames(30)
        assertEquals(listOf("Building 5"), focusedRows())
        assertEquals("under the sixth", 12f, panel().bottom - row("Building 5").bottom, 0.5f)
    }

    /** GAP-588: every option is listed then, and the web's list opens with the choice active, whichever arrow opens it. */
    @Test fun openedOnAChoiceAnArrowGoesInAtIt() {
        for (code in listOf(KeyEvent.KEYCODE_DPAD_DOWN, KeyEvent.KEYCODE_DPAD_UP)) paparazzi.live(content = page(count = 20)) {
            chosen = "9"
            typed = "Building 9"
            input().requestFocus!!()
            frames(10)
            arrow(code)
            frames(10)
            assertEquals(listOf("Building 9"), focusedRows())
        }
    }

    @Test fun theDownArrowIsThePagesWhereItOpensNothing() {
        // Read only it may have the focus; its button has a press of its own.
        paparazzi.live(content = page(readOnly = true)) {
            input().requestFocus!!()
            frames(5)
            down()
            frames(5)
            assertEquals("read only", emptyList<Boolean>(), asked)
        }
        paparazzi.live(content = page()) {
            button("Open options").requestFocus!!()
            frames(5)
            down()
            frames(5)
            assertEquals("from its button", emptyList<Boolean>(), asked)
            assertEquals("the page's focus goes on", true, read().merged.single { "Next" in it.texts }.focused)
        }
        paparazzi.live(content = page(KozmosComboboxPopupLayout.Inline)) {
            input().requestFocus!!()
            frames(5)
            down()
            frames(5)
            assertEquals("in the page", emptyList<Boolean>(), asked)
        }
        // With no row to go in to, it opens and the field keeps the focus.
        paparazzi.live(content = page(count = 0)) {
            input().requestFocus!!()
            frames(10)
            key(view, KeyEvent.KEYCODE_ESCAPE)
            frames(5)
            down()
            frames(10)
            assertEquals(listOf(true, false, true), asked)
            assertEquals(false, takesFocus())
        }
    }

    /** As on the web, the reset gives the field the focus and opens nothing. */
    @Test fun theResetGivesTheFocusBackAndOpensNothing() = paparazzi.live(content = page(resets = true)) {
        read().merged.single { KozmosMixedValue.RESET_LABEL in it.texts }.click!!()
        frames(10)
        assertEquals("reset, with the focus", true to true, held.mixed to input().focused)
        assertNull(window())
        assertEquals("only told to close", emptyList<Boolean>(), asked.filter { it })
        read().merged.single { "Next" in it.texts }.requestFocus!!()
        frames(5)
        input().requestFocus!!()
        frames(10)
        assertEquals("the next time it opens", listOf(true), asked.filter { it })
    }

    /** Over all of the field but its buttons, and with the focus in it already, as on the iPhone. Focus alone moves no page. */
    @Test fun inThePageAPressOnTheFieldOpensIt() {
        for (at in listOf(Offset(4f, 22f), Offset(120f, 3f), Offset(120f, 41f))) paparazzi.live(content = page(KozmosComboboxPopupLayout.Inline)) {
            val on = (field().topLeft + at) * 3f
            press(on, Press.Finger)
            frames(5)
            assertEquals("pressed at $at", listOf(true), asked)
            assertEquals(true, input().focused)
            assertNull("no window", window())
            assertEquals(3, read().merged.count { it.selected != null })
            press(on, Press.Finger)
            frames(5)
            assertEquals("open, a press moves the caret", listOf(true), asked)
            open = false
            frames(5)
            press(on, Press.Finger)
            frames(5)
            assertEquals("closed, one opens it with the focus in the field", listOf(true, true), asked)
        }
        paparazzi.live(content = page(KozmosComboboxPopupLayout.Inline)) {
            input().requestFocus!!()
            frames(5)
            assertEquals("the focus alone", emptyList<Boolean>(), asked)
            // TalkBack's press is an action, and no finger's.
            input().click!!()
            frames(5)
            assertEquals("TalkBack's press", listOf(true), asked)
        }
        paparazzi.live(content = page(KozmosComboboxPopupLayout.Inline)) {
            input().click!!()
            frames(5)
            assertEquals("TalkBack's press takes the focus", listOf(true) to true, asked.toList() to input().focused)
        }
    }

    /** A finger that comes down on the field and goes on to scroll the page. */
    @Test fun aScrollFromTheFieldOpensNothing() = paparazzi.live(content = page(KozmosComboboxPopupLayout.Inline)) {
        listOf(view, view.parent as View).forEach { it.setLayerType(View.LAYER_TYPE_SOFTWARE, null) }
        val from = field().center * 3f
        val now = SystemClock.uptimeMillis()
        for ((step, action) in listOf(MotionEvent.ACTION_DOWN, MotionEvent.ACTION_MOVE, MotionEvent.ACTION_MOVE, MotionEvent.ACTION_UP).withIndex()) {
            MotionEvent.obtain(now, now + 20L * step, action, from.x, from.y + 150f * step.coerceAtMost(2), 0).let { view.dispatchTouchEvent(it); it.recycle() }
            frames(2)
        }
        frames(5)
        assertEquals(emptyList<Boolean>(), asked)
    }

    @Test fun aFieldThatCannotBeUsedOpensNothing() {
        for (layout in KozmosComboboxPopupLayout.entries) for (readOnly in listOf(true, false)) paparazzi.live(content = page(layout, enabled = readOnly, readOnly = readOnly)) {
            press(Offset(field().left + 40f, field().center.y) * 3f, Press.Finger)
            frames(5)
            if (readOnly) {
                assertEquals("read only, it takes the focus", true, input().focused)
                input().click!!()
                frames(5)
            }
            assertEquals("$layout, read only $readOnly", emptyList<Boolean>(), asked)
        }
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
                // Open or not, TalkBack is not in it: the button takes it in.
                asked.clear()
                button(if (exploring) "Open options" else "Close options").click!!()
                frames(10)
                assertEquals("the button after typing, TalkBack $exploring", if (exploring) emptyList<Boolean>() else listOf(false), asked)
                if (exploring) for (time in listOf("the first time", "the next")) {
                    assertEquals(time, true, takesFocus())
                    assertEquals("$time, from the first row", listOf("Building 0"), focusedRows())
                    key(list(), KeyEvent.KEYCODE_ESCAPE)
                    frames(10)
                    button("Open options").click!!()
                    frames(10)
                }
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
