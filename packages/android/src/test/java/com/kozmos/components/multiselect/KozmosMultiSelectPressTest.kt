package com.kozmos.components.multiselect

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.Press
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.live
import com.kozmos.components.press
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/** A press anywhere on MultiSelect's field takes the focus and opens its list, as on the web. */
class KozmosMultiSelectPressTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    /** New for each field: one written between two hosts stalls every later test (`live`). */
    private class Held {
        var open by mutableStateOf(false)
        var chosen by mutableStateOf(listOf("lift", "ramp"))
    }

    private var held = Held()
    private val asked = mutableListOf<Boolean>()

    /** Two chips on a field 240 wide, 16 in; the typing line is under them, where they leave it too little room. */
    private fun field(enabled: Boolean = true, readOnly: Boolean = false, script: suspend LiveSemantics.() -> Unit) {
        held = Held()
        asked.clear()
        paparazzi.live(content = {
            KozmosMaterialTheme {
                Box(Modifier.padding(16.dp).width(240.dp)) {
                    KozmosMultiSelect(
                        held.chosen, { held.chosen = it }, "", {},
                        listOf("Lift", "Ramp", "Shower").map { KozmosListboxOption(it.lowercase(), it) },
                        enabled = enabled, readOnly = readOnly,
                        expanded = held.open, onExpandedChange = { asked += it; held.open = it }
                    )
                }
            }
        }, script = script)
    }

    private fun LiveSemantics.input() = read().merged.single { it.setText != null }
    private fun LiveSemantics.chip(name: String) = read().unmerged.first { it.texts == listOf(name) }.bounds
    private fun LiveSemantics.button(name: String) = read().merged.single { it.description == name }

    /** Where a finger may come down on the field and hit no button of it. */
    private fun LiveSemantics.places(): Map<String, Offset> {
        val (words, line) = chip("Lift") to input().bounds
        return mapOf(
            "the typing line" to line.center,
            "a chip's words" to words.center,
            "the edge before the chips" to Offset(17f * 3f, words.center.y),
            "under the typing line" to Offset(line.center.x, line.bottom + 6f * 3f)
        )
    }

    @Test fun aPressAnywhereOnTheFieldOpensItsList() {
        for (place in listOf("the typing line", "a chip's words", "the edge before the chips", "under the typing line")) field {
            val at = places().getValue(place)
            press(at, Press.Pointer)
            frames(5)
            assertEquals("on $place", listOf(true), asked)
            assertEquals("the focus, on $place", true, input().focused)
            assertEquals("its list", 3, read().merged.count { it.selected != null })
            press(at, Press.Pointer)
            frames(5)
            assertEquals("open, it stays, on $place", listOf(true), asked)
            held.open = false
            frames(5)
            press(at, Press.Pointer)
            frames(5)
            assertEquals("closed, it opens with the focus in the field, on $place", listOf(true, true), asked)
        }
    }

    /** TalkBack's press is an action on the field's words; the box round them is no stop of its own. */
    @Test fun talkBacksPressOpensItAndTheBoxIsNoStop() = field {
        assertEquals(
            "what is pressed: two removes, the words, the clear and the chevron", 5,
            read().merged.count { it.click != null }
        )
        input().requestFocus!!()
        frames(5)
        assertEquals("the focus alone opens nothing", emptyList<Boolean>(), asked)
        input().click!!()
        frames(5)
        assertEquals(listOf(true), asked)
    }

    @Test fun aButtonsPressIsItsOwn() {
        field {
            press(button("Remove Lift").bounds.center, Press.Finger)
            frames(5)
            assertEquals(listOf("ramp"), held.chosen)
            assertEquals("a chip let go opens nothing", emptyList<Boolean>(), asked)
            press(button("Open options").bounds.center, Press.Finger)
            frames(5)
            assertEquals("the chevron once", listOf(true), asked)
            press(button("Close options").bounds.center, Press.Finger)
            frames(5)
            assertEquals(listOf(true, false), asked)
        }
    }

    @Test fun aFieldThatCannotBeUsedOpensNothing() {
        for (readOnly in listOf(true, false)) for (place in listOf("the typing line", "a chip's words")) field(enabled = readOnly, readOnly = readOnly) {
            press(places().getValue(place), Press.Pointer)
            frames(5)
            if (readOnly) input().click!!()
            frames(5)
            assertEquals("read only $readOnly, on $place", emptyList<Boolean>(), asked)
        }
    }
}
