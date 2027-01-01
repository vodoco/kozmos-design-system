package com.kozmos.components.treeselect

import android.os.SystemClock
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.ReadNode
import com.kozmos.components.fieldwrapper.KozmosFieldWrapper
import com.kozmos.components.live
import com.kozmos.components.looks.compositionsIn
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.tree.KozmosTreeNode
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** GAP-322: a field that picks one item of a tree. What it opens, what a press and a key do, and what TalkBack hears. */
class KozmosTreeSelectTest {
    /** 360 by 640, 3 pixels to a dp. */
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val types = listOf(
        KozmosTreeNode("aviation", "Aviation"),
        KozmosTreeNode("healthcare", "Healthcare", listOf(KozmosTreeNode("clinic", "Clinic"), KozmosTreeNode("hospital", "Hospital"), KozmosTreeNode("closed", "Closed", disabled = true))),
        KozmosTreeNode("retail", "Retail", listOf(KozmosTreeNode("mall", "Shopping mall"))),
        KozmosTreeNode("workplace", "Workplace")
    )
    private var value by mutableStateOf("")
    private val told = mutableListOf<Pair<String, String>>()
    private val asked = mutableListOf<Boolean>()

    private fun field(more: @Composable () -> Unit): @Composable () -> Unit = {
        CompositionLocalProvider(LocalKozmosAnimatorScale provides 0f) {
            KozmosMaterialTheme { Box(Modifier.fillMaxSize().padding(16.dp)) { Box(Modifier.width(300.dp)) { more() } } }
        }
    }

    private fun types(leavesOnly: Boolean = false, data: List<KozmosTreeNode> = types) = field {
        KozmosTreeSelect(data, value, { id, node -> value = id; told += id to node.name }, leavesOnly = leavesOnly, label = "Client type", placeholder = "Choose a type", onExpandedChange = { asked += it })
    }

    private fun LiveSemantics.window(): View? = compositionsIn(view.rootView).singleOrNull { it !== view }
    private fun LiveSemantics.list(): View = checkNotNull(window()) { "no list is open" }
    private fun LiveSemantics.rows(): List<ReadNode> = readSemanticsOf(list()).merged.filter { it.selected != null && it.placed }
    private fun LiveSemantics.row(name: String): ReadNode = rows().single { name in it.texts }
    private fun LiveSemantics.names(): List<String> = rows().map { it.texts.first() }
    private fun LiveSemantics.trigger(): ReadNode = read().merged.single { it.role == Role.DropdownList }

    private suspend fun LiveSemantics.open() {
        trigger().click!!()
        frames(20)
        list()
    }

    /** A press in the list's own window, in dp from the list's corner. */
    private suspend fun LiveSemantics.press(at: Offset) {
        val list = list()
        listOf(list, list.parent as View).forEach { it.setLayerType(View.LAYER_TYPE_SOFTWARE, null) }
        val panel = readSemanticsOf(list).merged.single { it.scrollBy != null }.frame
        val now = SystemClock.uptimeMillis()
        for (action in listOf(MotionEvent.ACTION_DOWN, MotionEvent.ACTION_UP)) {
            MotionEvent.obtain(now, now + if (action == MotionEvent.ACTION_UP) 50 else 0, action, panel.left + at.x * 3f, panel.top + at.y * 3f, 0).let { list.dispatchTouchEvent(it); it.recycle() }
            frames(2)
        }
        frames(20)
    }

    private suspend fun LiveSemantics.pressRow(name: String) {
        val panel = readSemanticsOf(list()).merged.single { it.scrollBy != null }.frame
        press((row(name).frame.center - panel.topLeft) / 3f)
    }

    private suspend fun LiveSemantics.key(on: View, code: Int) {
        if (!on.hasFocus()) on.requestFocus()
        val now = SystemClock.uptimeMillis()
        for (action in listOf(KeyEvent.ACTION_DOWN, KeyEvent.ACTION_UP)) on.dispatchKeyEvent(KeyEvent(now, now, action, code, 0, 0))
        frames(6)
    }

    @Test fun itOpensAtItsChoiceWithTheBranchesOverItOpen() {
        value = "clinic"
        paparazzi.live(durationMillis = 8000, content = types()) {
            open()
            assertEquals("the choice's branch alone is open", listOf("Aviation", "Healthcare", "Clinic", "Hospital", "Closed", "Retail", "Workplace"), names())
            assertEquals("one is chosen", listOf("Clinic"), rows().filter { it.selected == true }.map { it.texts.first() })
        }
        value = ""
        paparazzi.live(durationMillis = 8000, content = types()) {
            open()
            assertEquals("nothing chosen, nothing open", listOf("Aviation", "Healthcare", "Retail", "Workplace"), names())
        }
    }

    /** As a select's: moved the least that shows it, 12 over the foot, and not at all where it is seen already. */
    @Test fun aChoiceFarDownIsInViewAsItOpens() {
        fun places(chosen: String): Pair<Float, Float> {
            value = chosen
            var found = 0f to 0f
            val many = (1..20).map { KozmosTreeNode("b$it", "Building $it", (1..3).map { l -> KozmosTreeNode("b$it-$l", "Level $it.$l") }) }
            paparazzi.live(durationMillis = 8000, content = types(data = many)) {
                open()
                val panel = readSemanticsOf(list()).merged.single { it.scrollBy != null }.frame
                val row = rows().single { it.selected == true }.frame
                assertEquals("a list is 384 tall at most", 384f, panel.height / 3f, 0.5f)
                found = (row.top - panel.top) / 3f to (panel.bottom - row.bottom) / 3f
            }
            return found
        }
        assertEquals("12 over its foot", 12f, places("b15-2").second, 0.5f)
        assertEquals("seen already, nothing moves", 12f + 2 * 44f, places("b2-1").first, 0.5f)
    }

    @Test fun aRowIsChosenByAPressAndAParentOpensByItsArrow() = paparazzi.live(durationMillis = 8000, content = types()) {
        open()
        pressRow("Retail")
        assertEquals("a parent can be chosen, and its node is told", listOf("retail" to "Retail"), told)
        assertNull("the list closes", window())
        assertEquals("Retail", trigger().texts.first())

        open()
        assertEquals("a chosen parent's own rows stay shut", 4, rows().size)
        // The second row, 56 down: the arrow's 44 is to the panel's edge.
        for ((x, y) in listOf(1f to 57f, 43f to 57f, 1f to 99f, 43f to 99f)) {
            val before = rows().size
            press(Offset(x, y))
            assertEquals("$x, $y opens or closes it", if (before == 4) 7 else 4, rows().size)
        }
        assertEquals("and chooses nothing", 1, told.size)
        press(Offset(46f, 57f))
        assertEquals("past it, the row is chosen", "healthcare", value)
        assertEquals(listOf(true, false, true, false), asked)
    }

    @Test fun withLeavesOnlyAPressOnAParentOpensIt() = paparazzi.live(durationMillis = 8000, content = types(leavesOnly = true)) {
        open()
        pressRow("Healthcare")
        assertEquals("open", listOf("Aviation", "Healthcare", "Clinic", "Hospital", "Closed", "Retail", "Workplace"), names())
        pressRow("Healthcare")
        assertEquals("and shut", 4, rows().size)
        press(Offset(20f, 78f))
        assertEquals("its arrow is the row's", 7, rows().size)
        assertEquals("no parent is chosen", emptyList<Pair<String, String>>(), told)
        pressRow("Hospital")
        assertEquals(listOf("hospital" to "Hospital"), told)
        assertNull(window())
    }

    @Test fun aDisabledRowIsNeverChosenAndTheSameChoiceIsNoChange() {
        value = "clinic"
        paparazzi.live(durationMillis = 8000, content = types()) {
            open()
            pressRow("Closed")
            row("Closed").click?.invoke()
            frames(4)
            assertEquals("nothing is told", emptyList<Pair<String, String>>(), told)
            assertEquals("said to be disabled", false, row("Closed").enabled)
            pressRow("Clinic")
            assertEquals("the choice it has is none", emptyList<Pair<String, String>>(), told)
            assertNull("and closes the list", window())
        }
    }

    @Test fun everyRowIs44ToAFinger() = paparazzi.live(durationMillis = 8000, content = types()) {
        open()
        for (row in rows()) assertTrue("${row.texts}: ${row.frame.height / 3f}", row.frame.height / 3f >= 43.9f)
    }

    @Test fun theKeyboardOpensItMovesAndChooses() {
        value = "clinic"
        paparazzi.live(durationMillis = 8000, content = types()) {
            trigger().requestFocus!!()
            frames(3)
            key(view, KeyEvent.KEYCODE_ENTER)
            frames(20)
            listOf(view, view.parent as View, list(), list().parent as View).forEach { it.setLayerType(View.LAYER_TYPE_SOFTWARE, null) }
            fun focused() = rows().filter { it.focused == true }.map { it.texts.first() }
            assertEquals("on the choice", listOf("Clinic"), focused())
            key(list(), KeyEvent.KEYCODE_DPAD_DOWN)
            assertEquals("on the next", listOf("Hospital"), focused())
            key(list(), KeyEvent.KEYCODE_DPAD_LEFT)
            assertEquals("to its parent", listOf("Healthcare"), focused())
            key(list(), KeyEvent.KEYCODE_DPAD_LEFT)
            assertEquals("which shuts", 4, rows().size)
            key(list(), KeyEvent.KEYCODE_DPAD_RIGHT)
            assertEquals("and opens", 7, rows().size)
            key(list(), KeyEvent.KEYCODE_W)
            assertEquals("a letter finds its row", listOf("Workplace"), focused())
            assertEquals("moving chooses nothing", emptyList<Pair<String, String>>(), told)
            key(list(), KeyEvent.KEYCODE_ENTER)
            frames(20)
            assertEquals("Enter does", listOf("workplace" to "Workplace"), told)
            assertNull(window())
            open()
            key(list().parent as View, KeyEvent.KEYCODE_BACK)
            frames(20)
            assertNull("Back closes it", window())
        }
    }

    @Test fun readOnlyOrDisabledItDoesNotOpenAndStaysShut() {
        for (locked in listOf("read only", "disabled")) {
            var free by mutableStateOf(true)
            asked.clear()
            paparazzi.live(content = field {
                KozmosTreeSelect(types, "clinic", { _, _ -> }, label = "Client type", enabled = free || locked != "disabled", readOnly = !free && locked == "read only", defaultExpanded = true, onExpandedChange = { asked += it })
            }) {
                frames(20)
                list()
                free = false
                frames(20)
                assertNull("$locked: it closes", window())
                val field = trigger()
                assertNull("$locked: nothing to press", field.click)
                assertEquals("$locked: said", if (locked == "read only") "Read only" to true else null to false, field.stateDescription to field.enabled)
                assertEquals("$locked: its choice still is", listOf("Healthcare, Clinic"), field.texts)
                free = true
                frames(20)
                assertNull("$locked: free, it stays shut", window())
                assertEquals(listOf(false), asked)
            }
        }
        paparazzi.live(content = field { KozmosTreeSelect(types, "", { _, _ -> }, readOnly = true, expanded = true) }) {
            frames(20)
            assertNull("whatever the app says", window())
        }
    }

    @Test fun theAppCanHoldWhetherItIsOpen() {
        var open by mutableStateOf(false)
        paparazzi.live(content = field { KozmosTreeSelect(types, value, { id, _ -> value = id }, expanded = open, onExpandedChange = { asked += it }) }) {
            trigger().click!!()
            frames(20)
            assertEquals("it asks", listOf(true), asked)
            assertNull("and waits", window())
            open = true
            frames(20)
            row("Aviation").click!!()
            frames(20)
            assertEquals(listOf(true, false), asked)
            list()
        }
    }

    @Test fun talkBackHearsOneDropDownWithTheWholePath() {
        value = "clinic"
        paparazzi.live(durationMillis = 8000, content = types()) {
            assertEquals("Client type", trigger().description)
            assertEquals("the mark between the names is not said", listOf("Healthcare, Clinic"), trigger().texts)
            assertEquals("the label is not said twice", 1, read().merged.count { it.description == "Client type" || "Client type" in it.texts })
            open()
            assertEquals("the list has the field's name", listOf("Client type"), readSemanticsOf(list()).merged.mapNotNull { it.paneTitle ?: it.description }.distinct())
            assertEquals("a parent says it is open", "Expanded", row("Healthcare").stateDescription)
            row("Healthcare").collapse!!()
            frames(4)
            assertEquals("and shuts for TalkBack", 4, rows().size)
            assertEquals("the arrow is no stop of its own", 4, readSemanticsOf(list()).merged.count { it.click != null && it.placed })
        }
        value = "gone"
        paparazzi.live(content = field {
            KozmosFieldWrapper(label = "Client type", hideLabel = true) {
                KozmosTreeSelect(types, value, { _, _ -> }, placeholder = "Choose a type", required = true, errorMessage = "Choose the client's type")
            }
        }) {
            assertEquals("one that is not in the tree is none", listOf("Choose a type", "Required"), trigger().let { it.texts + listOfNotNull(it.stateDescription) }.filter { "Collapsed" != it }.flatMap { it.split("\n") }.take(2))
            assertEquals("a wrapper's label it hides is its name", "Client type", trigger().description)
            assertTrue("the message is under it", read().merged.any { "Choose the client's type" in it.texts })
        }
    }

    @Test fun aSectionIsNoPartOfThePath() {
        val level = listOf(KozmosTreeNode("l1", "Level 1", listOf(KozmosTreeNode("poi", "POI", listOf(KozmosTreeNode("cafe", "Café")), section = true))))
        assertEquals(listOf("Level 1", "Café"), treePath(level, "cafe").map { it.name })
        assertEquals("nor a choice", emptyList<String>(), treePath(level, "poi").map { it.name })
        assertEquals(emptyList<String>(), treePath(level, "").map { it.name })
    }

    private val Rect.width3 get() = width / 3f

    /** The field's width, and 256 where that is less. */
    @Test fun theListIsAsWideAsItsFieldAndNeverUnder256() {
        for ((wide, want) in listOf(300 to 300f, 120 to 256f)) paparazzi.live(content = {
            CompositionLocalProvider(LocalKozmosAnimatorScale provides 0f) {
                KozmosMaterialTheme { Box(Modifier.fillMaxSize().padding(16.dp)) { KozmosTreeSelect(types, "", { _, _ -> }, Modifier.width(wide.dp), defaultExpanded = true) } }
            }
        }) {
            frames(20)
            assertEquals("$wide", want, readSemanticsOf(list()).merged.single { it.scrollBy != null }.frame.width3, 0.5f)
        }
    }
}
