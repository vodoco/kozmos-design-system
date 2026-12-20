package com.kozmos.components.fieldwrapper

import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.runtime.Composable
import com.kozmos.components.ReadNode
import com.kozmos.components.checkbox.KozmosCheckbox
import com.kozmos.components.chipinput.KozmosChipInput
import com.kozmos.components.colorpicker.KozmosColorPicker
import com.kozmos.components.combobox.KozmosCombobox
import com.kozmos.components.datepicker.KozmosDatePicker
import com.kozmos.components.daterangepicker.KozmosDateRangePicker
import com.kozmos.components.daterangepicker.KozmosDateRangeValue
import com.kozmos.components.input.KozmosInput
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.multiselect.KozmosMultiSelect
import com.kozmos.components.numberinput.KozmosNumberInput
import com.kozmos.components.passwordinput.KozmosPasswordInput
import com.kozmos.components.radio.KozmosRadioGroup
import com.kozmos.components.radio.KozmosRadioGroupItem
import com.kozmos.components.radio.KozmosRadioGroupItemVariant
import com.kozmos.components.readSemantics
import com.kozmos.components.search.KozmosSearch
import com.kozmos.components.searchbar.KozmosSearchBar
import com.kozmos.components.select.KozmosSelect
import com.kozmos.components.select.KozmosSelectTrigger
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.switch.KozmosSwitch
import com.kozmos.components.textarea.KozmosTextarea
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.timepicker.KozmosTimePicker
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * Decision 265, GAP-469: every form control takes `required`, as React's
 * do, and TalkBack hears "Required" on the control it focuses. A field says
 * it first of its state description, before read only and the rest; a
 * toggle's state is its checked state, so it hears the words after its
 * label, from FieldWrapper's mark, which draws "*" and is never heard as
 * one. Read from the merged nodes TalkBack walks.
 */
class KozmosRequiredFieldTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val options = listOf(KozmosListboxOption("a", "Alpha"))

    private fun merged(content: @Composable () -> Unit): List<ReadNode> =
        paparazzi.readSemantics { KozmosMaterialTheme { content() } }.merged

    /** What a field says as its state: the nodes TalkBack stops on that say any. */
    private fun states(content: @Composable () -> Unit): List<String> =
        merged(content).mapNotNull { it.stateDescription }

    /** Everything the stops say, name, words and state, for a toggle's words. */
    private fun said(content: @Composable () -> Unit): List<String> =
        merged(content).flatMap { listOfNotNull(it.description) + it.texts + listOfNotNull(it.stateDescription) }

    private fun fields(required: Boolean): Map<String, @Composable () -> Unit> = mapOf(
        "Input" to { KozmosInput(value = "x", onValueChange = {}, label = "Name", required = required) },
        "PasswordInput" to { KozmosPasswordInput(value = "x", onValueChange = {}, label = "Password", required = required) },
        "NumberInput" to { KozmosNumberInput(value = 1.0, onValueChange = {}, label = "Width", required = required) },
        "Search" to { KozmosSearch(value = "Gate", onValueChange = {}, label = "Destination", required = required) },
        "SearchBar" to { KozmosSearchBar(value = "Gate", onValueChange = {}, required = required) },
        "Textarea" to { KozmosTextarea(value = "x", onValueChange = {}, label = "Note", required = required) },
        "Combobox" to { KozmosCombobox("", { _, _ -> }, "", {}, options, label = "Type", required = required) },
        "MultiSelect" to { KozmosMultiSelect(emptyList(), {}, "", {}, options, label = "Types", required = required) },
        "ChipInput" to { KozmosChipInput(values = emptyList(), onValuesChange = {}, label = "Tags", required = required) },
        "ColorPicker" to { KozmosColorPicker(value = "#336699", onValueChange = {}, label = "Colour", required = required) },
        "DatePicker" to { KozmosDatePicker(date = null, onDateSelected = {}, label = "Day", required = required) },
        "TimePicker" to { KozmosTimePicker(time = null, onTimeSelected = {}, label = "Time", required = required) }
    )

    @Test fun eachRequiredFieldSaysRequiredFirstOfItsState() {
        val silent = fields(required = true).mapNotNull { (name, field) ->
            val said = states(field)
            "$name said $said".takeUnless { said.any { it.startsWith("Required") } }
        }
        assertEquals(emptyList<String>(), silent)
    }

    @Test fun aFieldNotRequiredSaysNoRequired() {
        fields(required = false).forEach { (name, field) ->
            val said = said(field)
            assertTrue("$name said $said", said.none { it.contains("Required") })
        }
    }

    /**
     * Select's trigger says it after its words: its state is Material's menu
     * anchor's, collapsed or expanded, which is set over the trigger's own.
     */
    @OptIn(ExperimentalMaterial3Api::class)
    @Test fun aRequiredSelectSaysItAfterItsWords() {
        fun trigger(required: Boolean) = merged {
            KozmosSelect(expanded = false, onExpandedChange = {}, trigger = {
                KozmosSelectTrigger(value = "Level 2", placeholder = "Choose a floor", required = required)
            }) {}
        }.single { it.click != null }
        val required = trigger(required = true)
        assertEquals(listOf("Level 2", "Required"), required.texts)
        assertEquals("the menu's own state went", "Collapsed", required.stateDescription)
        assertEquals(listOf("Level 2"), trigger(required = false).texts)
    }

    @Test fun requiredComesBeforeReadOnly() {
        val said = states { KozmosInput(value = "x", onValueChange = {}, readOnly = true, required = true) }
        assertEquals(listOf("Required, Read only"), said)
    }

    @Test fun bothFieldsOfARequiredRangeSayIt() {
        val said = states {
            KozmosDateRangePicker(value = KozmosDateRangeValue(), onValueChange = {}, label = "Stay", required = true)
        }
        assertEquals(listOf("Required", "Required"), said)
    }

    @Test fun eachRequiredToggleSaysItAfterItsLabelAndNeverTheMark() {
        val toggles: Map<String, @Composable () -> Unit> = mapOf(
            "Checkbox" to { KozmosCheckbox(checked = false, onCheckedChange = {}, label = "Accept terms", required = true) },
            "Checkbox, no label" to { KozmosCheckbox(checked = false, onCheckedChange = {}, required = true) },
            "Switch" to { KozmosSwitch(checked = false, onCheckedChange = {}, label = "Alerts", required = true) },
            "RadioGroupItem" to { KozmosRadioGroupItem("a", "", {}, label = "Alpha", required = true) },
            "RadioGroup" to {
                KozmosRadioGroup(required = true) {
                    KozmosRadioGroupItem("a", "", {}, label = "Alpha")
                    KozmosRadioGroupItem("b", "", {}, label = "Beta", variant = KozmosRadioGroupItemVariant.Card)
                }
            }
        )
        val wrong = toggles.flatMap { (name, toggle) ->
            val stops = merged(toggle).filter { it.click != null }
            assertTrue("$name drew no control", stops.isNotEmpty())
            stops.mapNotNull { stop ->
                "$name said ${stop.texts}, ${stop.stateDescription}".takeUnless {
                    stop.texts.contains("Required") && stop.texts.none { it.contains("*") } && stop.stateDescription == null
                }
            }
        }
        assertEquals(emptyList<String>(), wrong)
        val labelled = merged { KozmosCheckbox(checked = false, onCheckedChange = {}, label = "Accept terms", required = true) }
            .single { it.click != null }
        assertEquals(listOf("Accept terms", "Required"), labelled.texts)
    }

    @Test fun aProductsOwnRequiredWords() {
        val field = states { KozmosInput(value = "x", onValueChange = {}, required = true, requiredLabel = "Pflichtfeld") }
        assertEquals(listOf("Pflichtfeld"), field)
        val toggle = merged {
            KozmosCheckbox(checked = false, onCheckedChange = {}, label = "AGB", required = true, requiredLabel = "Pflichtfeld")
        }.single { it.click != null }
        assertEquals(listOf("AGB", "Pflichtfeld"), toggle.texts)
    }

    /** FieldWrapper's mark is drawn and not heard, as React's is `aria-hidden`. */
    @Test fun theWrappersMarkIsNotHeard() {
        val said = said {
            KozmosFieldWrapper(label = "Floor", required = true) {
                KozmosInput(value = "x", onValueChange = {})
            }
        }
        assertTrue("the mark was heard: $said", said.none { it.contains("*") })
    }
}
