package com.kozmos.components.chip

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.semantics.Role
import com.kozmos.components.LiveSemantics
import com.kozmos.components.live
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** GAP-413: React's ChipGroup `selectionMode="single"`, one choice of several. */
class KozmosChipGroupChoiceTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private fun LiveSemantics.chips() = read().merged.filter { it.selected != null }

    @Test fun aSingleGroupIsOneChoiceOfRadios() {
        var held by mutableStateOf<String?>(null)
        val asked = mutableListOf<String>()
        val pressed = mutableListOf<String>()
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosChipGroup(selectionMode = KozmosChipGroupSelectionMode.Single, value = held, onValueChange = { asked += it; held = it }) {
                    KozmosChip("Whole airport", "airport", selected = true, onRemove = {})
                    KozmosChip("Terminal 2", "t2") { pressed += "t2" }
                }
            }
        }) {
            assertEquals(listOf(Role.RadioButton, Role.RadioButton), chips().map { it.role })
            assertEquals("one group of two", 2, read().unmerged.single { it.selectableGroup != null }.selectableGroup!!.size)
            assertEquals("the group says what is chosen", listOf(false, false), chips().map { it.selected })
            assertTrue("an option has no remove", read().unmerged.none { it.description?.startsWith("Remove") == true })
            chips()[1].click!!()
            frames(3)
            assertEquals(listOf(false, true), chips().map { it.selected })
            chips()[1].click!!()
            frames(3)
            assertEquals("a second press keeps it, and asks for nothing", listOf("t2"), asked)
            assertEquals("and is told each time", listOf("t2", "t2"), pressed)
            assertEquals(listOf(false, true), chips().map { it.selected })
        }
    }

    @Test fun aDisabledOptionCannotBeChosen() {
        val asked = mutableListOf<String>()
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosChipGroup(selectionMode = KozmosChipGroupSelectionMode.Single, value = "a", onValueChange = { asked += it }) {
                    KozmosChip("A", "a")
                    KozmosChip("B", "b", enabled = false)
                }
            }
        }) {
            assertEquals(listOf(true, false), chips().map { it.enabled })
            chips()[1].click?.invoke()
            assertEquals(emptyList<String>(), asked)
        }
    }

    @Test fun inAnyOtherGroupAChipWithAValueIsTheChipItWas() {
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosChipGroup(value = "a", onValueChange = { error("no choice here") }) {
                    KozmosChip("A", "a") {}
                    KozmosChip("B", "b", selected = true, onRemove = {}) {}
                }
            }
        }) {
            assertEquals(listOf(Role.Button, Role.Button), chips().map { it.role })
            assertEquals(listOf(false, true), chips().map { it.selected })
            assertTrue(read().unmerged.none { it.selectableGroup != null })
            assertTrue(read().unmerged.any { it.description == "Remove B" })
            chips()[0].click!!()
        }
    }
}
