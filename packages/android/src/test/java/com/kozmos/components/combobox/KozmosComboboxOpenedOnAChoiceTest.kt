package com.kozmos.components.combobox

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import com.kozmos.components.LiveSemantics
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.live
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * GAP-588: the text of a field that holds a choice is that choice's name, not
 * a search, so its list has every option until the visitor types.
 */
class KozmosComboboxOpenedOnAChoiceTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val every = listOf("Lobby", "Loading bay", "Café").map { KozmosListboxOption(it.lowercase(), it) }

    private inner class Held(value: String = "lobby", text: String = "Lobby") {
        var value by mutableStateOf(value)
        var text by mutableStateOf(text)
        var options by mutableStateOf(every)
        var mixed by mutableStateOf(false)
    }

    private fun field(held: Held, filterLocally: Boolean = true, script: suspend LiveSemantics.() -> Unit) = paparazzi.live(content = {
        KozmosMaterialTheme {
            KozmosCombobox(held.value, { next, _ -> held.value = next }, held.text, { held.text = it }, held.options,
                KozmosComboboxLabels(), filterLocally, label = "Place", mixed = held.mixed)
        }
    }, script = script)

    private suspend fun LiveSemantics.button(name: String) { read().named(name).click!!(); frames(4) }
    private suspend fun LiveSemantics.type(text: String) { read().named("Place").setText!!(text); frames(4) }

    /** The list's rows, the chosen one marked. */
    private fun LiveSemantics.rows() = read().merged.filter { it.selected != null && it.placed }.map { it.texts.first() + if (it.selected == true) " *" else "" }

    @Test fun theListHasEveryOptionUntilTheVisitorTypes() {
        val held = Held()
        field(held) {
            button("Open options")
            assertEquals("opened", listOf("Lobby *", "Loading bay", "Café"), rows())
            type("Lo")
            assertEquals("a search from the first letter", listOf("Lobby *", "Loading bay"), rows())
            type("Lobby")
            assertEquals("and the name itself typed is one", listOf("Lobby *"), rows())
            read().merged.first { "Lobby" in it.texts && it.selected != null }.click!!(); frames(4)
            button("Open options")
            assertEquals("chosen, and opened again", 3, rows().size)
        }
    }

    /** Text that is not the choice's name is a search, though it was typed before the list opened. */
    @Test fun otherTextIsASearch() {
        field(Held(text = "caf")) { button("Open options"); assertEquals(listOf("Café"), rows()) }
        field(Held(value = "", text = "Lobby")) { button("Open options"); assertEquals("with no choice", listOf("Lobby"), rows()) }
    }

    /** As an async search does: its next answer need not have the choice. */
    @Test fun aChoiceWhoseOptionIsGoneKeepsItsName() {
        val held = Held()
        field(held) {
            held.options = every.drop(1)
            frames(4)
            button("Open options")
            assertEquals("gone", listOf("Loading bay", "Café"), rows())
        }
        field(Held(value = "gate-4", text = "Gate 4")) {
            button("Open options")
            assertEquals("never among them", listOf("Lobby", "Loading bay", "Café"), rows())
            type("caf")
            assertEquals(listOf("Café"), rows())
        }
    }

    @Test fun aNewNameForTheChoiceIsItsName() {
        val held = Held()
        field(held) {
            held.options = listOf(KozmosListboxOption("lobby", "Main lobby")) + every.drop(1)
            held.text = "Main lobby"
            frames(4)
            button("Open options")
            assertEquals(listOf("Main lobby *", "Loading bay", "Café"), rows())
        }
    }

    /** The product's own search is given every letter, and its list is drawn as it comes. */
    @Test fun aListTheProductFiltersIsItsOwn() {
        val held = Held()
        held.options = every.take(1)
        field(held, filterLocally = false) { button("Open options"); assertEquals(listOf("Lobby *"), rows()) }
    }

    /** Mixed there is no choice, so what stands in the field is a search. */
    @Test fun mixedTheTextIsASearch() {
        val held = Held()
        held.mixed = true
        field(held) { button("Open options"); assertEquals(listOf("Lobby"), rows()) }
    }
}
