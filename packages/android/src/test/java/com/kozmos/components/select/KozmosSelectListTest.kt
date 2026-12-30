package com.kozmos.components.select

import android.os.SystemClock
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.Press
import com.kozmos.components.ReadNode
import com.kozmos.components.heardNodes
import com.kozmos.components.heardOn
import com.kozmos.components.languageswitcher.KozmosLanguageOption
import com.kozmos.components.languageswitcher.KozmosLanguageSwitcher
import com.kozmos.components.live
import com.kozmos.components.press as pressIn
import com.kozmos.components.looks.compositionsIn
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * What a select's open list does, whoever draws it: where it opens, how tall
 * it is, its keys, what closes it, and what TalkBack is told of its rows.
 * Until 30 Dec 2026 Material drew it, and all but the first is as it was.
 */
@OptIn(ExperimentalMaterial3Api::class)
class KozmosSelectListTest {
    /** 360 by 640. */
    @get:Rule val paparazzi = semanticsPaparazzi()

    private var open by mutableStateOf(false)
    private var chosen by mutableStateOf("Level 1")
    private val asked = mutableListOf<Boolean>()
    private var under = 0

    /** A select at [at] of the screen, over a page that counts the presses it hears. */
    private fun select(count: Int = 3, at: Alignment = Alignment.TopStart, more: @Composable () -> Unit = {}): @Composable () -> Unit = {
        KozmosMaterialTheme {
            Box(Modifier.fillMaxSize()) {
                Box(Modifier.fillMaxSize().clickable { under++ }.testTag("page"))
                Box(Modifier.align(at).padding(16.dp).width(200.dp)) {
                    KozmosSelect(open, { asked += it; open = it }, { KozmosSelectTrigger(chosen, "Level", Modifier.testTag("trigger")) }) {
                        repeat(count) { KozmosSelectItem("Level $it", "Level $it", { value -> chosen = value }, { open = false }, selected = chosen == "Level $it") }
                        more()
                    }
                }
            }
        }
    }

    private fun LiveSemantics.window(): View? = compositionsIn(view.rootView).singleOrNull { it !== view }
    private fun LiveSemantics.list(): View = checkNotNull(window()) { "no list is open" }
    private fun View.corner() = IntArray(2).also(::getLocationInWindow).let { Offset(it[0].toFloat(), it[1].toFloat()) }
    private fun LiveSemantics.onScreen(of: View, which: (ReadNode) -> Boolean): Rect? =
        readSemanticsOf(of).merged.firstOrNull(which)?.frame?.translate(of.corner())?.let { Rect(it.topLeft / 3f, it.bottomRight / 3f) }

    /** A window's first key puts the focus in it, where it has none, as Android's own does. */
    private fun key(on: View, code: Int) {
        if (!on.hasFocus()) on.requestFocus()
        val now = SystemClock.uptimeMillis()
        for (action in listOf(KeyEvent.ACTION_DOWN, KeyEvent.ACTION_UP)) on.dispatchKeyEvent(KeyEvent(now, now, action, code, 0, 0))
    }

    /** Drawn in software from here on: a ripple takes layoutlib's own renderer down. */
    private fun LiveSemantics.soften() = listOfNotNull(view, view.parent as View, window(), window()?.parent as? View).forEach { it.setLayerType(View.LAYER_TYPE_SOFTWARE, null) }

    /** The open list's own window: what holds its composition, and hears its Back and its presses. */
    private fun LiveSemantics.layer(): View = list().parent as View

    /**
     * A press at [at], in dp of the screen, as Android hands it on: to the
     * list's window alone where it is over it or that window takes every
     * press, else to the page, with word of it to a window that watches.
     */
    private suspend fun LiveSemantics.press(at: Offset) {
        val layer = layer()
        soften()
        val flags = (layer.javaClass.getDeclaredField("params").apply { isAccessible = true }.get(layer) as WindowManager.LayoutParams).flags
        fun send(to: View, action: Int, time: Long) = MotionEvent.obtain(time, time, action, at.x * 3f - to.corner().x, at.y * 3f - to.corner().y, 0).let { to.dispatchTouchEvent(it); it.recycle() }
        val over = Rect(layer.corner(), androidx.compose.ui.geometry.Size(layer.width.toFloat(), layer.height.toFloat())).contains(at * 3f)
        val alone = over || flags and (WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE) == 0
        val now = SystemClock.uptimeMillis()
        if (!alone && flags and WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH != 0) send(layer, MotionEvent.ACTION_OUTSIDE, now)
        for (action in listOf(MotionEvent.ACTION_DOWN, MotionEvent.ACTION_UP)) {
            send(if (alone) layer else view, action, now)
            frames(3)
        }
        frames(20)
    }

    /** A press on the page while no list is open. */
    private suspend fun LiveSemantics.pressPage(at: Offset) = pressIn(at * 3f, Press.Finger)

    /** Eight rows are as tall as a list is; Material's was as tall as the room. */
    @Test fun aLongListIs384TallAndScrolls() = paparazzi.live(content = select(20)) {
        open = true
        frames(30)
        val list = onScreen(list()) { it.scrollBy != null }!!
        val trigger = onScreen(view) { it.tag == "trigger" }!!
        assertEquals("its height", 384f, list.height, 0.5f)
        assertEquals("under its trigger", 4f, list.top - trigger.bottom, 0.5f)
        assertTrue("its last row is in view", onScreen(list()) { "Level 19" in it.texts }!!.top > list.bottom)
        readSemanticsOf(list()).merged.single { it.scrollBy != null }.scrollBy!!(0f, 10_000f)
        frames(30)
        assertEquals("its last row, 12 over its foot", 12f, list.bottom - onScreen(list()) { "Level 19" in it.texts }!!.bottom, 0.5f)
    }

    /** From the field, as the web's, over the words under it: Material's opened under those. */
    @Test fun aListOpensFromItsFieldNotFromUnderItsMessage() = paparazzi.live(content = {
        KozmosMaterialTheme {
            Box(Modifier.fillMaxSize().padding(16.dp)) {
                KozmosSelect(true, {}, { KozmosSelectTrigger(null, "Level", Modifier.testTag("trigger"), errorMessage = "Choose the level the room is on.") }) {
                    KozmosSelectItem("1", "Level 1", {}, {})
                }
            }
        }
    }) {
        frames(30)
        assertEquals("under its field", 4f, onScreen(list()) { it.scrollBy != null }!!.top - onScreen(view) { it.tag == "trigger" }!!.bottom, 0.5f)
    }

    /** Material's rule, kept: under the trigger where there is room, else over it. */
    @Test fun aListWithNoRoomUnderItsTriggerIsOverIt() = paparazzi.live(content = select(3, Alignment.BottomStart)) {
        open = true
        frames(30)
        val list = onScreen(list()) { it.scrollBy != null }!!
        assertEquals("over its trigger", 4f, onScreen(view) { it.tag == "trigger" }!!.top - list.bottom, 0.5f)
        assertEquals("whole", 3 * 44f + 2 * 2f + 24f, list.height, 0.5f)
    }

    /** A list too tall for either side is 48 clear of the screen's edge, on its trigger's better side, and never over it. */
    @Test fun aListTallerThanTheRoomIsBesideItsTriggerAndScrolls() = paparazzi.live(content = select(20, Alignment.CenterStart)) {
        open = true
        frames(30)
        val list = onScreen(list()) { it.scrollBy != null }!!
        val trigger = onScreen(view) { it.tag == "trigger" }!!
        assertEquals("under its trigger", 4f, list.top - trigger.bottom, 0.5f)
        assertEquals("48 over the screen's foot, less its own 4", 640f - 44f, list.bottom, 1f)
    }

    /** As the web's, a list of languages is as tall as it needs, up to the room. */
    @Test fun aListOfLanguagesTakesTheRoomThereIs() = paparazzi.live(content = {
        KozmosMaterialTheme { Box(Modifier.fillMaxSize()) { KozmosLanguageSwitcher((1..20).map { KozmosLanguageOption("l$it", "Language $it") }, "l1", {}) } }
    }) {
        read().named("Language, Language 1").click!!()
        frames(30)
        assertEquals("its foot", 640f - 44f, onScreen(list()) { it.scrollBy != null }!!.bottom, 1f)
    }

    @Test fun theKeyboardOpensItWalksItsRowsAndPicksOne() = paparazzi.live(content = select()) {
        readSemanticsOf(view).merged.single { it.tag == "trigger" }.requestFocus!!()
        frames(3)
        key(view, KeyEvent.KEYCODE_ENTER)
        frames(20)
        assertEquals("Enter opens it", listOf(true), asked)
        soften()
        assertEquals("the trigger keeps the page's focus", true, readSemanticsOf(view).merged.single { it.tag == "trigger" }.focused)
        fun focused() = readSemanticsOf(list()).merged.filter { it.focused == true }.flatMap { it.texts }
        assertEquals("no row has the focus yet", emptyList<String>(), focused())
        for (row in listOf("Level 0", "Level 1", "Level 2")) {
            key(list(), KeyEvent.KEYCODE_DPAD_DOWN)
            frames(3)
            assertEquals("the arrow goes to the next row", listOf(row), focused())
        }
        key(list(), KeyEvent.KEYCODE_DPAD_UP)
        frames(3)
        assertEquals("and back", listOf("Level 1"), focused())
        key(list(), KeyEvent.KEYCODE_DPAD_UP)
        frames(3)
        key(list(), KeyEvent.KEYCODE_ENTER)
        frames(20)
        assertEquals("Enter picks it", "Level 0", chosen)
        assertEquals("and closes the list", null, window())
    }

    @Test fun backClosesIt() = paparazzi.live(content = select()) {
        open = true
        frames(20)
        key(layer(), KeyEvent.KEYCODE_BACK)
        frames(20)
        assertEquals(listOf(false), asked)
        assertEquals("the list is still there", null, window())
    }

    /** Asked once: a press the trigger heard too would open the list it had closed. */
    @Test fun aPressOnTheTriggerClosesItOnce() = paparazzi.live(content = select()) {
        open = true
        frames(20)
        press(onScreen(view) { it.tag == "trigger" }!!.center)
        assertEquals(listOf(false), asked)
        assertEquals("the list is still there", null, window())
    }

    /** Material's anchor keeps what it was first given: one that was drawn open asked to close it, and it could not be opened again. */
    @Test fun aListThatStartsOpenIsOpenedAgainByAPress() {
        open = true
        paparazzi.live(content = select()) {
            frames(20)
            key(layer(), KeyEvent.KEYCODE_BACK)
            frames(20)
            assertEquals("it did not close", null, window())
            pressPage(onScreen(view) { it.tag == "trigger" }!!.center)
            frames(20)
            assertEquals(listOf(false, true), asked)
            list()
        }
    }

    /** As a menu of Kozmos's, and as the web's list: Material's let the press through to the page. */
    @Test fun aPressOutsideClosesItAndPressesNothingElse() = paparazzi.live(content = select()) {
        open = true
        frames(20)
        press(Offset(300f, 600f))
        assertEquals(listOf(false), asked)
        assertEquals("the list is still there", null, window())
        assertEquals("the page heard it", 0, under)
    }

    @Test fun aPressInItsPaddingLeavesItOpen() = paparazzi.live(content = select()) {
        open = true
        frames(20)
        press(onScreen(list()) { it.scrollBy != null }!!.let { Offset(it.center.x, it.top + 5f) })
        assertEquals(emptyList<Boolean>(), asked)
        list()
    }

    /** What an app draws of its own among the rows, as Material's row for a command. */
    @Test fun aRowOfMaterialsStillDrawsAndIsPressed() {
        var pressed = 0
        paparazzi.live(content = select(more = { DropdownMenuItem(text = { Text("Add a level") }, onClick = { pressed++ }) })) {
            open = true
            frames(20)
            val list = onScreen(list()) { it.scrollBy != null }!!
            val row = onScreen(list()) { "Add a level" in it.texts && it.click != null }!!
            assertEquals("it fills the list", list.width - 24f, row.width, 0.5f)
            assertEquals("under the rows, 2 apart", 2f, row.top - onScreen(list()) { "Level 2" in it.texts }!!.bottom, 0.5f)
            press(row.center)
            assertEquals(1, pressed)
        }
    }

    /**
     * A row told whether it is chosen says so. One that is not told says what
     * it said before there was a way to tell it: neither, where `false` would
     * have TalkBack say "Not selected" on the chosen row too.
     */
    @Test fun aRowSaysItIsChosenOnlyWhereItIsTold() {
        val heard = paparazzi.heardNodes({
            KozmosMaterialTheme {
                Column(Modifier.size(300.dp, 300.dp)) {
                    KozmosSelectItem("a", "Untold", {}, {})
                    KozmosSelectItem("b", "Chosen", {}, {}, selected = true)
                    KozmosSelectItem("c", "Another", {}, {}, selected = false)
                    KozmosSelectItem("d", "Counted", {}, {}, count = 12, selected = true)
                }
            }
        })
        fun said(words: String) = heard.first { it.isStop && heard.heardOn(it).any { heard -> heard.startsWith(words) } }.info
            .let { Triple(it.isCheckable, it.isChecked, it.stateDescription?.toString()) }
        assertEquals("untold", Triple(false, false, null), said("Untold"))
        assertEquals("chosen", Triple(true, true, "Selected"), said("Chosen"))
        assertEquals("another", Triple(true, false, "Not selected"), said("Another"))
        assertEquals("chosen, with a count", Triple(true, true, "Selected"), said("Counted"))
    }
}
