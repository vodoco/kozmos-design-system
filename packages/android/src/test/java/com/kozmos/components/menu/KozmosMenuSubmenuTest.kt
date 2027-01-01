package com.kozmos.components.menu

import android.os.SystemClock
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.view.accessibility.AccessibilityRecord
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.BiasAlignment
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.input.InputMode
import androidx.compose.ui.input.InputModeManager
import androidx.compose.ui.platform.LocalInputModeManager
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntRect
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.HeardNode
import com.kozmos.components.KeptFrames
import com.kozmos.components.LiveSemantics
import com.kozmos.components.Press
import com.kozmos.components.ReadNode
import com.kozmos.components.ReadSemantics
import com.kozmos.components.UnpaintedIndication
import com.kozmos.components.heardNodes
import com.kozmos.components.live
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.popupWindows
import com.kozmos.components.press
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.tourstep.LocalKozmosTouchExploration
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** Decision 342: a menu inside a menu opens in the menu's own place, and goes back to it. */
class KozmosMenuSubmenuTest {
    /** A window follows the page's direction only in an app that says it can be right to left. */
    @get:Rule val paparazzi = Paparazzi(snapshotHandler = KeptFrames().handler, supportsRtl = true)

    private val levels = KozmosMenuItem("Move to", submenuItems = listOf("Level 1", "Level 2"))
    private val copies = KozmosMenuItem("Copy to", submenuItems = listOf("Level 1", "Another building"))
    private val own = listOf("Rename", "Move to", "Copy to", "Delete")

    private var items by mutableStateOf(listOf(KozmosMenuItem("Rename"), levels, copies, KozmosMenuItem("Delete")))
    private var expanded by mutableStateOf(true)
    private val picked = mutableListOf<KozmosMenuItem>()
    private val sent = mutableListOf<KozmosAnalyticsEvent>()
    private var shut = 0

    /** A menu on a button 100 by 44 at [at] of the page. */
    @Composable
    private fun Page(
        direction: LayoutDirection = LayoutDirection.Ltr,
        at: Alignment = Alignment.TopStart,
        label: String? = null,
        backLabel: String = "Back",
        scale: Float = 0f
    ) = CompositionLocalProvider(
        LocalLayoutDirection provides direction,
        LocalIndication provides UnpaintedIndication,
        LocalKozmosAnimatorScale provides scale,
        LocalKozmosAnalytics provides { sent += it }
    ) {
        KozmosMaterialTheme {
            Box(Modifier.fillMaxSize()) {
                Box(Modifier.align(at).size(100.dp, 44.dp).testTag("button")) {
                    KozmosMenu(
                        expanded = expanded,
                        onDismissRequest = { shut++; expanded = false },
                        content = KozmosMenuContent(label, items, KozmosMenuContentType.Submenu, backLabel = backLabel),
                        modifier = Modifier.testTag("menu"),
                        onItemClick = { picked += it }
                    )
                }
            }
        }
    }

    private fun LiveSemantics.window(): View = popupWindows(view.rootView).single()
    private fun LiveSemantics.menu(): ReadSemantics = readSemanticsOf(window())
    private fun LiveSemantics.rows(): List<String> = menu().merged.filter { it.click != null }.map { it.description ?: it.texts.first() }
    private fun LiveSemantics.row(words: String): ReadNode = menu().merged.single { it.click != null && it.words == words }
    private fun LiveSemantics.focused(): String? = menu().merged.singleOrNull { it.focused == true }?.words

    private suspend fun LiveSemantics.pick(words: String) {
        press(row(words).bounds.center, Press.Finger, on = window())
        frames(3)
    }

    private suspend fun LiveSemantics.key(code: Int) {
        // To the popup's own window: Back is its, and the rest it hands on.
        val popup = window().parent as View
        for (on in listOf(popup, window())) on.setLayerType(View.LAYER_TYPE_SOFTWARE, null)
        val now = SystemClock.uptimeMillis()
        for (action in listOf(KeyEvent.ACTION_DOWN, KeyEvent.ACTION_UP)) popup.dispatchKeyEvent(KeyEvent(now, now, action, code, 0))
        frames(4)
    }

    private suspend fun LiveSemantics.pressOutside() {
        val now = SystemClock.uptimeMillis()
        val event = MotionEvent.obtain(now, now, MotionEvent.ACTION_DOWN, -200f, -200f, 0)
        (window().parent as View).dispatchTouchEvent(event)
        event.recycle()
        frames(4)
    }

    /** Where the menu's panel is in the page's window. */
    private fun LiveSemantics.panel(): Rect {
        val at = IntArray(2).also(window()::getLocationInWindow)
        return menu().unmerged.single { it.tag == "menu" }.frame.translate(Offset(at[0].toFloat(), at[1].toFloat()))
    }

    @Test fun aRowWithItsOwnItemsShowsThemInTheMenusPlaceAndTellsNobody() = paparazzi.live(content = { Page(label = "Gate A12") }) {
        frames(4)
        assertEquals(own, rows())
        pick("Move to")
        assertEquals("a row back, and the items", listOf("Back, Move to", "Level 1", "Level 2"), rows())
        assertEquals("the menu's own name is its first list's", 0, menu().merged.count { "Gate A12" in it.texts })
        assertEquals("nothing is picked, closed or sent", Triple(0, 0, 0), Triple(picked.size, shut, sent.size))
    }

    @Test fun anItemInItIsToldOnceWithTheRowItIsUnderAndClosesTheMenu() {
        for (parent in listOf("Move to", "Copy to")) {
            picked.clear(); sent.clear(); shut = 0; expanded = true
            paparazzi.live(content = { Page() }) {
                frames(4)
                pick(parent)
                pick("Level 1")
                assertEquals(listOf(KozmosMenuItem("Level 1", parent = parent)), picked)
                assertEquals("closed once", 1, shut)
                assertEquals("sent as any item is", listOf(KozmosAnalyticsEvent("Menu", "menu_item_selected")), sent)
                frames(4)
                assertEquals("gone", 0, popupWindows(view.rootView).size)
            }
        }
    }

    @Test fun itsFirstRowAndBackGoBackOneLevelAndAPressOutsideClosesItAll() = paparazzi.live(durationMillis = 6000, content = { Page() }) {
        frames(4)
        pick("Move to")
        pick("Back, Move to")
        assertEquals("its first row", own to 0, rows() to shut)
        for ((name, code) in listOf("Back" to KeyEvent.KEYCODE_BACK, "Escape" to KeyEvent.KEYCODE_ESCAPE)) {
            pick("Copy to")
            assertEquals(listOf("Back, Copy to", "Level 1", "Another building"), rows())
            key(code)
            assertEquals(name, own to 0, rows() to shut)
        }
        pick("Move to")
        pressOutside()
        assertEquals("a press outside", 1, shut)
        expanded = true
        frames(4)
        key(KeyEvent.KEYCODE_BACK)
        assertEquals("Back in the menu's own list closes it", 2, shut)
        assertEquals("none of it is a pick", emptyList<KozmosMenuItem>(), picked)
    }

    @Test fun openedAgainItStartsAtItsOwnList() {
        // Gone, and on its way out: with animations on it fades for a while.
        for (scale in listOf(0f, 1f)) {
            expanded = true
            paparazzi.live(content = { Page(scale = scale) }) {
                frames(12)
                pick("Move to")
                expanded = false
                frames(if (scale == 0f) 6 else 2)
                assertEquals("scale $scale: windows", if (scale == 0f) 0 else 1, popupWindows(view.rootView).size)
                if (scale == 1f) assertEquals("it fades as it is", listOf("Back, Move to", "Level 1", "Level 2"), rows())
                expanded = true
                frames(4)
                assertEquals("scale $scale", own, rows())
            }
        }
    }

    @Test fun whereItsRowHasGoneTheMenuShowsItsOwnListAndBackClosesIt() {
        val all = items
        for ((why, now) in listOf(
            "gone" to all - levels,
            "with no items" to all.map { if (it == levels) it.copy(submenuItems = emptyList()) else it },
            "disabled" to all.map { if (it == levels) it.copy(enabled = false) else it }
        )) {
            items = all; expanded = true; shut = 0
            paparazzi.live(content = { Page() }) {
                frames(4)
                pick("Move to")
                // Moved among the others, it is the same row.
                items = all.reversed()
                frames(3)
                assertEquals("$why: moved", listOf("Back, Move to", "Level 1", "Level 2"), rows())
                items = now
                frames(3)
                assertEquals(why, now.map { it.text }, rows())
                key(KeyEvent.KEYCODE_BACK)
                assertEquals("$why: one Back closes it", 1, shut)
            }
        }
    }

    @Test fun twoRowsOfTheSameWordsEachShowTheirOwn() {
        items = listOf(levels, levels.copy(submenuItems = listOf("Roof")))
        paparazzi.live(content = { Page() }) {
            frames(4)
            press(menu().merged.last { it.click != null }.bounds.center, Press.Finger, on = window())
            frames(3)
            assertEquals(listOf("Back, Move to", "Roof"), rows())
        }
    }

    @Test fun aDisabledRowShowsNothingAndOneWithNoItemsIsAnItem() {
        items = listOf(levels.copy(enabled = false), levels.copy(text = "Print", submenuItems = emptyList()))
        paparazzi.live(content = { Page() }) {
            frames(4)
            pick("Move to")
            row("Move to").click?.invoke()
            frames(3)
            assertEquals(Triple(listOf("Move to", "Print"), 0, 0), Triple(rows(), picked.size, shut))
            assertNull("disabled, TalkBack is offered nothing to open", row("Move to").expand)
            assertNull(row("Print").expand)
            pick("Print")
            assertEquals(listOf("Print" to null) to 1, picked.map { it.text to it.parent } to shut)
        }
    }

    @Test fun talkBackHearsThatTheRowOpensAndWhereItsFirstRowGoes() {
        for ((backLabel, said) in listOf("Back" to "Back, Move to", "Zurück" to "Zurück, Move to", "" to "Move to")) {
            paparazzi.live(content = { Page(backLabel = backLabel) }) {
                frames(4)
                assertNotNull("collapsed", row("Move to").expand)
                assertNull("an item opens nothing", row("Rename").expand)
                row("Move to").expand!!.invoke()
                frames(3)
                assertEquals(listOf(said, "Level 1", "Level 2"), rows())
                assertNull("the row back is not one that opens", row(said).expand)
            }
        }
        assertEquals("opened as TalkBack does, nothing is picked", 0 to 0, picked.size to shut)
    }

    /** A window whose user last used a finger, as one with TalkBack does. */
    @OptIn(ExperimentalComposeUiApi::class)
    private val finger = object : InputModeManager {
        override val inputMode = InputMode.Touch
        override fun requestInputMode(inputMode: InputMode) = false
    }

    /** The rows in the page itself, as a popup's window answers for its own input. */
    @Composable
    private fun Rows(talkBack: Boolean) = CompositionLocalProvider(
        LocalInputModeManager provides finger, LocalKozmosTouchExploration provides talkBack, LocalIndication provides UnpaintedIndication
    ) {
        KozmosMaterialTheme { Box { KozmosMenuPanel { KozmosMenuItems(KozmosMenuContent(items = items, contentType = KozmosMenuContentType.Submenu), {}, {}) } } }
    }

    /** What TalkBack reads at each stop, from the nodes it is given, and whether it is told that it opens. */
    @Test fun talkBackReadsTheRowsWordsOnce() {
        fun heard(open: Boolean): List<Pair<String, Boolean>> {
            val nodes = paparazzi.heardNodes({ Rows(talkBack = true) }) {
                frames(3)
                if (open) read().saying("Move to").click!!.invoke()
                frames(3)
            }
            fun saidBy(node: HeardNode): List<String> = listOfNotNull(node.said) + nodes.filter { it.parentId == node.id }.flatMap(::saidBy)
            return nodes.filter { it.clicks }.map { node -> saidBy(node).joinToString(" | ") to node.info.actionList.any { it.id == AccessibilityNodeInfo.ACTION_EXPAND } }
        }
        assertEquals(listOf("Rename" to false, "Move to" to true, "Copy to" to true, "Delete" to false), heard(open = false))
        assertEquals(listOf("Back, Move to" to false, "Level 1" to false, "Level 2" to false), heard(open = true))
    }

    @Test fun talkBacksFocusGoesToTheRowBackAndToTheRowItCameFromAndAFingersNowhere() {
        for (talkBack in listOf(true, false)) paparazzi.live(content = { Rows(talkBack) }) {
            fun focused() = read().merged.singleOrNull { it.focused == true }?.words
            frames(3)
            assertNull("TalkBack $talkBack: as it opens", focused())
            read().saying("Copy to").click!!.invoke()
            frames(4)
            assertEquals("TalkBack $talkBack: in", if (talkBack) "Back, Copy to" else null, focused())
            read().saying("Back, Copy to").click!!.invoke()
            frames(4)
            assertEquals("TalkBack $talkBack: back", if (talkBack) "Copy to" else null, focused())
        }
    }

    /**
     * The nodes TalkBack is told take the focus from here on, by the event its
     * own focus follows. Compose sends none while no service is on, which
     * layoutlib never has: its own switch for a test says one is.
     */
    private fun LiveSemantics.focusesTold(): List<Int> {
        val delegate = view.javaClass.getDeclaredField("composeAccessibilityDelegate").apply { isAccessible = true }.get(view)
        delegate.javaClass.getMethod("setAccessibilityForceEnabledForTesting\$ui_release", Boolean::class.javaPrimitiveType).invoke(delegate, true)
        val source = AccessibilityRecord::class.java.getMethod("getSourceNodeId")
        val nodes = mutableListOf<Int>()
        val hear = { event: AccessibilityEvent ->
            if (event.eventType == AccessibilityEvent.TYPE_VIEW_FOCUSED) nodes += ((source.invoke(event) as Long) ushr 32).toInt()
            true
        }
        delegate.javaClass.getMethod("setOnSendAccessibilityEvent\$ui_release", Function1::class.java).invoke(delegate, hear)
        return nodes
    }

    @Test fun talkBackIsToldOfTheRowThatTakesTheFocus() = paparazzi.live(content = { Rows(talkBack = true) }) {
        frames(3)
        val told = focusesTold()
        read().saying("Copy to").click!!.invoke()
        frames(6)
        assertEquals("in", listOf(read().saying("Back, Copy to").id), told)
        read().saying("Back, Copy to").click!!.invoke()
        frames(6)
        assertEquals("back", read().saying("Copy to").id, told.last())
        assertEquals("once each", 2, told.size)
    }

    @Test fun theRowGoneBackToTakesTheFocusOnce() = paparazzi.live(content = { Page() }) {
        frames(4)
        pick("Copy to")
        key(KeyEvent.KEYCODE_BACK)
        assertEquals("Copy to", focused())
        row("Rename").requestFocus!!.invoke()
        frames(2)
        // Rows that come over it, the last two new to the list.
        items = listOf(KozmosMenuItem("Pin"), levels.copy(text = "Send to")) + items
        frames(4)
        assertTrue("the visitor has moved on, and is taken back to ${focused()}", focused() != "Copy to")
    }

    @Test fun theArrowsGoInAndBackAndTheFocusWithThem() {
        for (direction in LayoutDirection.entries) paparazzi.live(durationMillis = 6000, content = { Page(direction) }) {
            val (ahead, behind) = listOf(KeyEvent.KEYCODE_DPAD_RIGHT, KeyEvent.KEYCODE_DPAD_LEFT).let { if (direction == LayoutDirection.Ltr) it else it.reversed() }
            frames(4)
            row("Rename").requestFocus!!.invoke()
            frames(2)
            key(ahead)
            assertEquals("$direction: an item has nothing ahead", own, rows())
            key(KeyEvent.KEYCODE_DPAD_DOWN)
            key(behind)
            assertEquals("$direction: nor the menu behind", own, rows())
            assertEquals("Move to", focused())
            key(ahead)
            assertEquals("$direction: in", listOf("Back, Move to", "Level 1", "Level 2") to "Back, Move to", rows() to focused())
            key(ahead)
            assertEquals("$direction: no further", "Back, Move to", focused())
            key(KeyEvent.KEYCODE_DPAD_DOWN)
            assertEquals("Level 1", focused())
            key(behind)
            assertEquals("$direction: back, from any row", own to "Move to", rows() to focused())
            key(KeyEvent.KEYCODE_ENTER)
            assertEquals("$direction: Enter", "Back, Move to", focused())
            key(KeyEvent.KEYCODE_ENTER)
            assertEquals("$direction: and back", own to "Move to", rows() to focused())
            assertEquals(0 to 0, picked.size to shut)
        }
    }

    /**
     * Each is put where the other list, placed as a menu that opens is, would
     * turn to the button's other side: the panel stays at the corner it opened
     * at, and comes in from the window's edge only by what it must.
     */
    @Test fun thePanelKeepsTheCornerItOpenedAt() {
        val short = List(2) { KozmosMenuItem("Row $it") }
        val wide = List(4) { KozmosMenuItem("Row $it, with a longer name") }
        class Case(val name: String, val at: Alignment, val own: List<KozmosMenuItem>, val inner: List<String>, val side: (Rect) -> Float, val level: (Rect) -> Float)
        val cases = listOf(
            Case("a wider list, from the button's start", BiasAlignment(0.6f, -1f), short, listOf("A level with a longer name than any"), { 0f }, Rect::top),
            Case("a narrower one, from its end", Alignment.TopEnd, wide, listOf("Level 1"), Rect::right, Rect::top),
            Case("a shorter one, over it", BiasAlignment(-1f, 0.3f), wide, listOf("Level 1"), Rect::left, Rect::bottom),
            Case("a taller one, under it", BiasAlignment(-1f, 0.2f), short, List(4) { "Level $it" }, Rect::left, { 0f })
        )
        for (direction in LayoutDirection.entries) for (case in cases) {
            items = case.own + KozmosMenuItem("Move to", submenuItems = case.inner)
            paparazzi.live(content = { Page(direction, case.at) }) {
                val why = "$direction, ${case.name}"
                val density = view.resources.displayMetrics.density
                fun side(box: Rect) = case.side(if (direction == LayoutDirection.Ltr) box else Rect(view.rootView.width - box.right, box.top, view.rootView.width - box.left, box.bottom))
                frames(6)
                val was = panel()
                pick("Move to")
                val now = panel()
                assertEquals("$why: open", case.inner.size + 1, rows().size)
                assertEquals("$why: its side", side(was), side(now), 1f)
                assertEquals("$why: its top or its foot", case.level(was), case.level(now), 1f)
                assertTrue("$why: no narrower than it was, ${was.width} then ${now.width}", now.width >= was.width - 1f)
                when (case) {
                    // In from the far side, and up from the foot, by what it lacks.
                    cases.first() -> {
                        assertTrue("$why: wider, $was then $now", now.width > was.width + 40f)
                        assertEquals(why, KozmosPanelSideMargin.value * density, if (direction == LayoutDirection.Ltr) view.rootView.width - now.right else now.left, 1f)
                    }
                    cases.last() -> assertEquals(why, view.rootView.height - KozmosPanelWindowMargin.value * density, now.bottom, 1f)
                }
                key(KeyEvent.KEYCODE_BACK)
                assertEquals("$why: and back", was, panel())
            }
        }
    }

    @Test fun aMenuAsWideAsItsButtonGrowsFromItsStartAndOneWithNoRoomKeepsItsTop() {
        for (direction in LayoutDirection.entries) {
            var changed = false
            fun put(window: IntSize, sizes: List<IntSize>): List<IntOffset> {
                changed = false
                val position = KozmosMenuPosition(4, 48, 16, fromEnd = false, keepsCorner = { changed })
                return sizes.map { size -> position.calculatePosition(IntRect(400, 100, 600, 144), window, direction, size).also { changed = true } }
            }
            assertEquals("$direction: its start", listOf(400, if (direction == LayoutDirection.Ltr) 400 else 300), put(IntSize(1000, 1000), listOf(IntSize(200, 200), IntSize(300, 200))).map { it.x })
            val low = put(IntSize(1000, 300), listOf(IntSize(200, 260), IntSize(200, 90)))
            assertEquals("$direction: its top, in a window too low for it", low[0], low[1])
        }
    }

    @Test fun aLongMenuShowsTheRowBackAndGoesBackToWhereItWas() {
        items = List(20) { KozmosMenuItem("Row $it") } + KozmosMenuItem("Move to", submenuItems = List(20) { "Level $it" })
        paparazzi.live(content = { Page() }) {
            frames(6)
            val scroller = menu().unmerged.single { it.scrollBy != null }
            scroller.scrollBy!!.invoke(0f, 100_000f)
            frames(30)
            val was = row("Move to").bounds
            pick("Move to")
            val back = row("Back, Move to")
            assertEquals("whole, at the top", back.frame, back.bounds)
            pick("Back, Move to")
            assertEquals("the menu's own list is where it was left", was, row("Move to").bounds)
        }
    }
}
