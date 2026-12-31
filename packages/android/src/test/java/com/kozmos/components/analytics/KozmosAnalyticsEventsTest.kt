package com.kozmos.components.analytics

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import com.kozmos.components.LiveSemantics
import com.kozmos.components.ReadNode
import com.kozmos.components.combobox.KozmosCombobox
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.live
import com.kozmos.components.multiselect.KozmosMultiSelect
import com.kozmos.components.routelocationfield.KozmosRouteLocationField
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * GAP-648: each part sends what its React twin does: the event's name, its
 * component's and its properties, once for each act of the visitor, and
 * nothing for a change the app makes, nor for a part that is off.
 */
class KozmosAnalyticsEventsTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val sent = mutableListOf<KozmosAnalyticsEvent>()

    private fun event(component: String, name: String, vararg properties: Pair<String, String>) =
        KozmosAnalyticsEvent(component, name, properties.toMap())

    private fun plain(component: String, name: String) = KozmosAnalyticsEvent(component, name)

    private fun run(content: @Composable () -> Unit, script: suspend LiveSemantics.() -> Unit) {
        sent.clear()
        paparazzi.live(durationMillis = 10_000, content = {
            CompositionLocalProvider(LocalKozmosAnalytics provides { sent += it }) { KozmosMaterialTheme { Column(Modifier.fillMaxWidth()) { content() } } }
        }) { frames(3); script() }
    }

    private fun LiveSemantics.control(words: String): ReadNode {
        val found = read().merged.filter { it.click != null && it.placed && (words in it.texts || it.description == words) }
        check(found.size == 1) { "${found.size} controls named \"$words\" among ${read().merged.filter { it.click != null }.map { it.description ?: it.texts }}" }
        return found.single()
    }

    /** Presses what is named [words], and says what was sent for it. */
    private suspend fun LiveSemantics.pressing(words: String): List<KozmosAnalyticsEvent> {
        sent.clear()
        checkNotNull(control(words).click)()
        frames(4)
        return sent.toList()
    }

    private val gates = listOf(KozmosListboxOption("g1", "Gate 1"), KozmosListboxOption("g2", "Gate 2"), KozmosListboxOption("g3", "Gate 3", disabled = true))

    @Test fun aComboboxSendsItsChoiceAndItsClearing() {
        var value by mutableStateOf("")
        var text by mutableStateOf("")
        var mixed by mutableStateOf(false)
        run({ KozmosCombobox(value, { next, _ -> value = next }, text, { text = it }, gates, label = "Gate", mixed = mixed, defaultExpanded = true) }) {
            assertEquals(listOf(event("Combobox", "option_selected", "value" to "g2")), pressing("Gate 2"))
            assertEquals(listOf(event("Combobox", "selection_cleared")), pressing("Clear selection"))
            sent.clear()
            value = "g1"; text = "Gate 1"
            frames(3)
            assertEquals("the app's own choice", emptyList<KozmosAnalyticsEvent>(), sent)
            mixed = true
            frames(3)
            text = "ga"
            frames(3)
            assertEquals("mixed, only a query goes", emptyList<KozmosAnalyticsEvent>(), pressing("Clear selection"))
        }
    }

    /** The visitor's place and what they typed are not the event's to tell, as on the web. */
    @Test fun aRouteFieldsChoiceIsSentWithoutItsPlace() {
        val places = listOf(KozmosListboxOption("gate-7", "Gate 7"))
        run({ KozmosRouteLocationField(label = "From", location = null, query = "gate", options = places, onQueryChange = {}, onSelect = {}, onClear = {}) }) {
            checkNotNull(read().merged.single { it.description == "Open options" }.click)()
            frames(4)
            assertEquals(listOf(plain("Combobox", "option_selected")), pressing("Gate 7"))
        }
    }

    @Test fun aMultiSelectSendsEachChoiceEachRemovalAndItsClearing() {
        var values by mutableStateOf(listOf("g1"))
        var search by mutableStateOf("")
        run({ KozmosMultiSelect(values, { values = it }, search, { search = it }, gates, label = "Gates", defaultExpanded = true) }) {
            fun row(words: String) = read().merged.single { it.click != null && it.texts == listOf(words) && it.selected != null }
            suspend fun choosing(words: String): List<KozmosAnalyticsEvent> { sent.clear(); checkNotNull(row(words).click)(); frames(4); return sent.toList() }
            assertEquals(listOf(event("MultiSelect", "option_selected", "value" to "g2")), choosing("Gate 2"))
            assertEquals(listOf(event("MultiSelect", "option_removed", "value" to "g2")), choosing("Gate 2"))
            assertEquals("by its chip", listOf(event("MultiSelect", "option_removed", "value" to "g1")), pressing("Remove Gate 1"))
            sent.clear()
            values = listOf("g1", "g2")
            frames(3)
            assertEquals("the app's own choice", emptyList<KozmosAnalyticsEvent>(), sent)
            assertEquals(listOf(event("MultiSelect", "selection_cleared")), pressing("Clear selected options"))
        }
    }

    @Test fun aSelectingFieldThatIsOffSendsNothing() {
        for ((enabled, readOnly) in listOf(false to false, true to true)) run({
            KozmosCombobox("g1", { _, _ -> }, "Gate 1", {}, gates, label = "Gate", enabled = enabled, readOnly = readOnly, defaultExpanded = true)
            KozmosMultiSelect(listOf("g1"), {}, "", {}, gates, label = "Gates", enabled = enabled, readOnly = readOnly, defaultExpanded = true)
        }) {
            read().merged.mapNotNull { it.click }.forEach { it() }
            frames(4)
            assertEquals("enabled $enabled, read only $readOnly", emptyList<KozmosAnalyticsEvent>(), sent)
        }
    }
}
