package com.kozmos.components.segmentedcontrol

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.semantics.Role
import com.kozmos.components.LiveSemantics
import com.kozmos.components.live
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/** GAP-450: React's SegmentedControl `items`, a value behind each option's words, and one disabled alone. Its grey is the look table's. */
class KozmosSegmentedControlItemsTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val items = listOf(
        KozmosSegmentedControlItem("walk", "Walk"),
        KozmosSegmentedControlItem("lift", "Lift", disabled = true),
        KozmosSegmentedControlItem("bus", "Bus")
    )

    private fun LiveSemantics.options() = read().merged.filter { it.role == Role.RadioButton }

    @Test fun theValueChosenIsTheItemsOwn() {
        var held by mutableStateOf<String?>(null)
        val asked = mutableListOf<String>()
        paparazzi.live(content = { KozmosMaterialTheme { KozmosSegmentedControl(items, held, { asked += it; held = it }) } }) {
            assertEquals(listOf("Walk", "Lift", "Bus"), options().flatMap { it.texts })
            assertEquals("null, and none is chosen", listOf(false, false, false), options().map { it.selected })
            options()[2].click!!()
            frames(3)
            assertEquals(listOf("bus"), asked)
            assertEquals(listOf(false, false, true), options().map { it.selected })
        }
    }

    @Test fun oneDisabledAloneCannotBeChosen() {
        val asked = mutableListOf<String>()
        paparazzi.live(content = { KozmosMaterialTheme { KozmosSegmentedControl(items, "walk", { asked += it }) } }) {
            assertEquals(listOf(true, false, true), options().map { it.enabled })
            options()[1].click?.invoke()
            assertEquals(emptyList<String>(), asked)
        }
    }

    /** The reset goes as it is pressed: focus goes to an option that can be chosen. */
    @Test fun afterAResetFocusIsOnOneThatCanBeChosen() {
        var mixed by mutableStateOf(false)
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosSegmentedControl(items.map { it.copy(disabled = it.value == "walk") }, "walk", {}, mixed = mixed, onResetMixed = { mixed = true })
            }
        }) {
            view.isFocusableInTouchMode = true
            view.requestFocus()
            read().merged.single { it.role != Role.RadioButton && it.click != null }.click!!()
            frames(3)
            assertEquals("the second: the first is disabled", listOf(false, true, false), options().map { it.focused == true })
        }
    }

    @Test fun aListOfWordsIsTheListItWas() {
        val asked = mutableListOf<Int>()
        paparazzi.live(content = { KozmosMaterialTheme { KozmosSegmentedControl(listOf("Walk", "Lift"), 0, { asked += it }) } }) {
            assertEquals(listOf(true, false), options().map { it.selected })
            assertEquals(listOf(true, true), options().map { it.enabled })
            options()[1].click!!()
            assertEquals(listOf(1), asked)
        }
    }
}
