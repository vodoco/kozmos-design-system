package com.kozmos.components.multiselect

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.semantics.LiveRegionMode
import com.kozmos.components.KeptFrames
import com.kozmos.components.LiveSemantics
import com.kozmos.components.drawPart
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.live
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** GAP-439: how many options React's MultiSelect takes, and which it lists. */
class KozmosMultiSelectLimitTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val options = listOf("Lift", "Ramp", "Shower", "Desk").map { KozmosListboxOption(it.lowercase(), it) }
    private var held = mutableStateOf(emptyList<String>())
    private var chosen: List<String>
        get() = held.value
        set(value) { held.value = value }
    private var limit by mutableStateOf<Int?>(2)

    private fun field(starts: List<String> = emptyList(), script: suspend LiveSemantics.() -> Unit) {
        // Made, not written: a write before the host, where no frame sends it on, stalls every later test (`live`).
        held = mutableStateOf(starts)
        paparazzi.live(content = {
            KozmosMaterialTheme { KozmosMultiSelect(chosen, { chosen = it }, "", {}, options, expanded = true, maxSelected = limit) }
        }, script = script)
    }

    /** The rows, and whether each can be chosen. */
    private fun LiveSemantics.rows() = read().merged.filter { it.selected != null }.associate { it.texts.single() to it.enabled }
    private suspend fun LiveSemantics.choose(row: String) {
        read().merged.single { it.selected != null && row in it.texts }.click!!()
        frames(4)
    }
    /** The limit's region, and the one that says typing left nothing (GAP-224). */
    private fun LiveSemantics.regions() = read().merged.filter { it.liveRegion == LiveRegionMode.Polite }
    private fun LiveSemantics.said() = regions().mapNotNull { it.description }.singleOrNull()

    @Test fun atTheLimitTheOthersAreDisabledUntilOneIsLetGo() = field {
        choose("Lift")
        assertEquals(setOf(true), rows().values.toSet())
        choose("Ramp")
        assertEquals(mapOf("Lift" to true, "Ramp" to true, "Shower" to false, "Desk" to false), rows())
        choose("Desk")
        assertEquals("one that is disabled is not chosen", listOf("lift", "ramp"), chosen)
        choose("Lift")
        assertEquals(setOf(true), rows().values.toSet())
        choose("Desk")
        assertEquals(listOf("ramp", "desk"), chosen)
    }

    @Test fun reachingTheLimitIsSaidOnceAndNotAsTheFieldAppears() {
        field(listOf("lift", "ramp")) {
            frames(3)
            assertEquals("on the page before its words", 2, regions().size)
            assertEquals("full from the start, nothing has happened", null, said())
            chosen = listOf("lift")
            frames(4)
            assertEquals(null, said())
            choose("Desk")
            assertEquals("Limit of 2 reached", said())
            chosen = listOf("lift", "ramp", "desk")
            frames(4)
            assertEquals("past it is no news", "Limit of 2 reached", said())
            chosen = emptyList()
            frames(4)
            assertEquals("gone, so that the next is heard", null, said())
            limit = null
            chosen = listOf("lift")
            frames(4)
            assertEquals("no limit, no region of its own", 1, regions().size)
            limit = 1
            frames(4)
            assertEquals("a limit set where the choice already is", null, said())
        }
    }

    /** What is typed is given as it stands. */
    @Test fun theAppsOwnFilterDecidesTheList() {
        val asked = mutableListOf<String>()
        var filter by mutableStateOf<((KozmosListboxOption, String) -> Boolean)?>({ option, typed -> asked += typed; option.value.length == 4 })
        paparazzi.live(content = {
            KozmosMaterialTheme { KozmosMultiSelect(emptyList(), {}, " R", {}, options, expanded = true, filterOption = filter) }
        }) {
            assertEquals(listOf("Lift", "Ramp", "Desk"), rows().keys.toList())
            assertEquals(setOf(" R"), asked.toSet())
            filter = null
            frames(3)
            assertEquals("without one, the part's own", listOf("Ramp", "Shower"), rows().keys.toList())
        }
    }

    @Test fun anOptionPastTheLimitIsTheDisabledGrey() {
        for (dark in listOf(false, true)) {
            var grey = 0
            val drawn = paparazzi.drawPart(frames, dark, zoom = 1f) {
                grey = KozmosDisabled.Ink.toArgb()
                KozmosMultiSelect(listOf("lift"), {}, "", {}, options, expanded = true, maxSelected = 1)
            }
            fun greyIn(row: String) = drawn.count(grey, drawn.boxOf(drawn.tree.unmerged.last { it.texts == listOf(row) }), tolerance = 3)
            assertTrue("dark $dark", greyIn("Ramp") > 10)
            assertEquals("the chosen one's words are not, dark $dark", 0, greyIn("Lift"))
        }
    }
}
