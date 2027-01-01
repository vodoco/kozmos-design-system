package com.kozmos.components.listbox

import android.view.KeyEvent
import android.os.SystemClock
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.kozmos.components.KeptFrames
import com.kozmos.components.ReadSemantics
import com.kozmos.components.combobox.KozmosCombobox
import com.kozmos.components.drawPart
import com.kozmos.components.live
import com.kozmos.components.multiselect.KozmosMultiSelect
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * GAP-192 on Android: options under their groups, as the web lists them. The
 * ones with no group first, then each group's together under its name, which is
 * a heading and is never chosen.
 */
class KozmosListboxGroupsTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val desk = KozmosListboxOption("desk", "Office Desk", group = "Interior Asset")
    private val gate = KozmosListboxOption("gate", "Gate", group = " POI ")
    private val hot = KozmosListboxOption("hot", "Hot Desk", group = "Interior Asset")
    private val any = KozmosListboxOption("any", "Anything", group = "  ")
    private val mixed = listOf(desk, gate, hot, any)

    private val drawnOrder = listOf("Anything", "Interior Asset", "Office Desk", "Hot Desk", "POI", "Gate")

    private fun ReadSemantics.words() = unmerged.filter { it.placed && it.texts.size == 1 }.sortedBy { it.frame.top }.map { it.texts.single() }

    @Test fun theyAreListedUnderTheirGroups() {
        assertEquals(listOf(any, desk, hot, gate), mixed.orderedByGroup())
        // Filtered down, the groups keep the order they have in the whole list.
        assertEquals(listOf(hot, gate), listOf(gate, hot).orderedByGroup(all = mixed))
        assertEquals("no groups, nothing moves", listOf(any, any.copy(value = "b")), listOf(any, any.copy(value = "b")).orderedByGroup())
        assertNull(any.inGroup)
        for (dark in listOf(false, true)) {
            val drawing = paparazzi.drawPart(frames, dark, zoom = 1f) { KozmosListbox(mixed) }
            assertEquals(drawnOrder, drawing.tree.words())
        }
    }

    @Test fun aGroupsNameIsAHeadingAndNotAnOption() {
        val drawing = paparazzi.drawPart(frames, zoom = 1f) { KozmosListbox(mixed) }
        for (name in listOf("Interior Asset", "POI")) {
            val heading = drawing.tree.merged.single { name in it.texts }
            assertTrue("$name is a heading", heading.heading)
            assertNull("$name is not chosen", heading.click)
            assertNull("$name says neither chosen nor not", heading.selected)
        }
        assertEquals(4, drawing.tree.merged.count { it.selected != null })
    }

    /** 14 on 20 semibold, 12 in and 6 over and under it, and the rows 4 apart, as the web's. */
    @Test fun aGroupsNameIsDrawnAsTheWebs() {
        val drawing = paparazzi.drawPart(frames, zoom = 1f) { Box(Modifier.width(300.dp)) { KozmosListbox(mixed, embedded = true) } }
        fun box(name: String) = drawing.boxOf(drawing.tree.unmerged.first { it.texts == listOf(name) })
        fun row(name: String) = drawing.boxOf(drawing.tree.merged.first { it.selected != null && name in it.texts })
        val name = box("Interior Asset")
        assertEquals("6, a line of 20 and 6", 32f, name.height, 0.5f)
        val ink = checkNotNull(drawing.extent(name))
        assertTrue("its words start 12 in: $ink", ink.left in 12f..14f)
        assertEquals("under the row before", 4f, name.top - row("Anything").bottom, 0.5f)
        assertEquals("over its first row", 4f, row("Office Desk").top - name.bottom, 0.5f)
        assertEquals(4f, row("Hot Desk").top - row("Office Desk").bottom, 0.5f)
        val style = drawing.tree.unmerged.first { it.texts == listOf("Interior Asset") }.textLayout!!.layoutInput.style
        assertEquals(14f, style.fontSize.value, 0f)
        assertEquals(600, style.fontWeight!!.weight)
    }

    @Test fun homeAndEndGoByTheOrderThatIsDrawn() {
        val told = mutableListOf<String>()
        paparazzi.live(content = { KozmosMaterialTheme { KozmosListbox(mixed, onActiveValueChange = { told += it }) } }) {
            suspend fun key(code: Int) {
                val now = SystemClock.uptimeMillis()
                for (action in listOf(KeyEvent.ACTION_DOWN, KeyEvent.ACTION_UP)) view.dispatchKeyEvent(KeyEvent(now, now, action, code, 0, 0))
                frames(4)
            }
            view.requestFocus()
            read().merged.first { "Hot Desk" in it.texts }.requestFocus!!()
            frames(3)
            key(KeyEvent.KEYCODE_MOVE_END)
            key(KeyEvent.KEYCODE_MOVE_HOME)
            assertEquals(listOf("hot", "gate", "any"), told)
        }
    }

    /** Up into a group's first option, its name comes into view with it. */
    @Test fun aGroupsFirstOptionBringsItsName() {
        val many = (1..8).map { KozmosListboxOption("a$it", "A $it", group = "First") } + (1..8).map { KozmosListboxOption("b$it", "B $it", group = "Second") }
        paparazzi.live(content = { KozmosMaterialTheme { Box(Modifier.padding(8.dp)) { KozmosListbox(many, embedded = true) } } }) {
            view.requestFocus()
            read().merged.first { "B 8" in it.texts }.requestFocus!!()
            frames(40)
            val list = read().merged.single { it.scrollBy != null }.frame
            read().merged.first { "A 1" in it.texts }.requestFocus!!()
            frames(40)
            val name = read().unmerged.first { it.texts == listOf("First") }.frame
            assertTrue("First, $name, is in the list, $list", name.top >= list.top - 1f && name.bottom <= list.bottom)
        }
    }

    @Test fun comboboxAndMultiSelectGroupTheirs() {
        val combobox = paparazzi.drawPart(frames, zoom = 1f) { KozmosCombobox("", { _, _ -> }, "", {}, mixed, expanded = true) }
        assertEquals(drawnOrder, combobox.tree.words().filter { it in drawnOrder })
        // A group stays while any of its options matches what is typed.
        val searched = paparazzi.drawPart(frames, zoom = 1f) { KozmosCombobox("", { _, _ -> }, "desk", {}, mixed, expanded = true) }
        assertEquals(listOf("Interior Asset", "Office Desk", "Hot Desk"), searched.tree.words().filter { it in drawnOrder })
        val several = paparazzi.drawPart(frames, zoom = 1f) { KozmosMultiSelect(emptyList(), {}, "", {}, mixed, expanded = true) }
        assertNotNull(several.tree.merged.firstOrNull { "Interior Asset" in it.texts && it.heading })
        assertEquals(drawnOrder, several.tree.words().filter { it in drawnOrder })
    }
}
