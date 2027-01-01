package com.kozmos.components

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.width
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.unit.dp
import com.kozmos.components.aiinputbar.KozmosAIInputBar
import com.kozmos.components.chipinput.KozmosChipInput
import com.kozmos.components.colorpicker.KozmosColorPicker
import com.kozmos.components.combobox.KozmosCombobox
import com.kozmos.components.input.KozmosInput
import com.kozmos.components.input.KozmosWashedField
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.multiselect.KozmosMultiSelect
import com.kozmos.components.numberinput.KozmosNumberInput
import com.kozmos.components.passwordinput.KozmosPasswordInput
import com.kozmos.components.routinginputgroup.KozmosRoutePoint
import com.kozmos.components.routinginputgroup.KozmosRoutingInputGroup
import com.kozmos.components.search.KozmosSearch
import com.kozmos.components.searchbar.KozmosSearchBar
import com.kozmos.components.textarea.KozmosTextarea
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.wayfindingcard.KozmosWayfindingInputRow
import com.kozmos.tokens.KozmosColors
import com.kozmos.tokens.KozmosColorsDark
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * An empty field's hint (its placeholder) is foreground/400, as every field's
 * is on the web, in light and dark (GAP-549), whatever Material theme the
 * product puts round it: Search's and Textarea's were Material's own, right
 * only in [KozmosMaterialTheme], and SearchBar's was foreground/500, 4.2:1 on
 * white. Disabled, a hint is its field's disabled words' colour, the disabled
 * foreground: the same grey (decision 301).
 *
 * Read from the drawn text itself: the colour its layout was given. A mixed
 * field's "Multiple values" is that same text, but TalkBack is not told it
 * there, so it is not read here.
 */
class KozmosFieldHintColourTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private enum class State { Enabled, Disabled, ReadOnly }

    private class Field(
        /** The source file that draws the text field, under `components`. */
        val file: String,
        val states: List<State> = State.entries,
        val draw: @Composable (enabled: Boolean, readOnly: Boolean) -> Unit
    )

    private val options = listOf(KozmosListboxOption("a", "Alpha"))

    private val fields = listOf(
        Field("Input/Input.kt") { on, read -> KozmosInput(value = "", onValueChange = {}, placeholder = HINT, enabled = on, readOnly = read) },
        Field("Input/WashedField.kt", states = listOf(State.Enabled)) { _, _ -> KozmosWashedField(value = "", onValueChange = {}, placeholder = HINT) },
        Field("PasswordInput/PasswordInput.kt") { on, read ->
            KozmosPasswordInput(value = "", onValueChange = {}, placeholder = HINT, enabled = on, readOnly = read)
        },
        Field("NumberInput/NumberInput.kt") { on, read ->
            KozmosNumberInput(value = null, onValueChange = {}, placeholder = HINT, enabled = on, readOnly = read)
        },
        Field("Search/Search.kt") { on, read ->
            KozmosSearch(value = "", onValueChange = {}, placeholder = HINT, enabled = on, readOnly = read)
        },
        Field("SearchBar/SearchBar.kt") { on, read ->
            KozmosSearchBar(value = "", onValueChange = {}, placeholder = HINT, enabled = on, readOnly = read)
        },
        Field("Combobox/Combobox.kt") { on, read ->
            KozmosCombobox(value = "", onValueChange = { _, _ -> }, inputValue = "", onInputValueChange = {}, options = options,
                placeholder = HINT, enabled = on, readOnly = read)
        },
        Field("MultiSelect/MultiSelect.kt") { on, read ->
            KozmosMultiSelect(selectedValues = emptyList(), onValueChange = {}, searchValue = "", onSearchValueChange = {}, options = options,
                placeholder = HINT, enabled = on, readOnly = read)
        },
        Field("ChipInput/ChipInput.kt") { on, read ->
            KozmosChipInput(values = emptyList(), onValuesChange = {}, placeholder = HINT, enabled = on, readOnly = read)
        },
        Field("Textarea/Textarea.kt") { on, read ->
            KozmosTextarea(value = "", onValueChange = {}, placeholder = HINT, enabled = on, readOnly = read)
        },
        Field("ColorPicker/ColorPicker.kt") { on, read ->
            KozmosColorPicker(value = "", onValueChange = {}, placeholder = HINT, showPickerPanel = false, enabled = on, readOnly = read)
        },
        Field("AIInputBar/AIInputBar.kt", states = listOf(State.Enabled, State.Disabled)) { on, _ ->
            KozmosAIInputBar(value = "", onValueChange = {}, onSubmit = {}, placeholder = HINT, disabled = !on)
        },
        Field("WayfindingCard/WayfindingCard.kt", states = listOf(State.Enabled)) { _, _ ->
            KozmosWayfindingInputRow(originValue = "", onOriginChange = {}, destinationValue = "", onDestinationChange = {},
                onSwap = {}, originPlaceholder = HINT, destinationPlaceholder = HINT)
        },
        Field("RoutingInputGroup/RoutePointFields.kt", states = listOf(State.Enabled)) { _, _ ->
            KozmosRoutingInputGroup(listOf(KozmosRoutePoint("a", "Door 6"), KozmosRoutePoint("b", "", placeholder = HINT)), { _, _ -> }, {}, editingPointId = "b")
        }
    )

    @Test fun everyFieldsHintIsForeground400() = check(State.Enabled)

    @Test fun aReadOnlyFieldsHintIsForeground400() = check(State.ReadOnly)

    @Test fun aDisabledFieldsHintIsItsDisabledWordsColour() = check(State.Disabled)

    /**
     * A field added to the module is added here too, so none is left with
     * Material's hint: each source file that makes a text field is one the
     * tests above draw. OTPInput's cells and a colour picker's value boxes
     * have no hint.
     */
    @Test
    fun everyTextFieldInTheModuleIsReadHere() {
        val components = generateSequence(File(System.getProperty("user.dir")).absoluteFile) { it.parentFile }
            .map { File(it, "src/main/java/com/kozmos/components") }.first { it.isDirectory }
        val makes = Regex("""\b(BasicTextField2?|BasicSecureTextField|OutlinedTextField|TextField|SearchBar)\(""")
        val files = components.walkTopDown()
            .filter { it.extension == "kt" && !it.name.endsWith(".figma.kt") && makes.containsMatchIn(it.readText()) }
            .map { it.relativeTo(components).invariantSeparatorsPath }.toSet()
        val read = fields.map { it.file }.toSet()
        assertEquals("text fields whose hint no test reads", listOf("ColorPicker/ColorValueBox.kt", "OTPInput/OTPInput.kt"), (files - read).sorted())
        assertEquals("files that make no text field", emptyList<String>(), (read - files).sorted())
    }

    private fun check(state: State) {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) for (kozmos in listOf(true, false)) for (field in fields.filter { state in it.states }) {
            val expected = if (dark) KozmosColorsDark.primitivesColorsForeground400 else KozmosColors.primitivesColorsForeground400
            val drawn = paparazzi.readSemantics {
                CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark) {
                    Themed(kozmos, dark) {
                        Box(Modifier.width(320.dp)) { field.draw(state != State.Disabled, state == State.ReadOnly) }
                    }
                }
            }.unmerged.filter { HINT in it.texts }.mapNotNull { it.textLayout?.layoutInput?.style?.color }
            if (drawn.isEmpty() || drawn.any { it != expected }) {
                wrong += "${field.file.substringAfter('/').removeSuffix(".kt")}, ${if (dark) "dark" else "light"}, ${if (kozmos) "Kozmos's" else "Material's"} theme: " +
                    "${drawn.map(::hex)}, not ${hex(expected)}"
            }
        }
        assertEquals("hints not in Kozmos's colour", emptyList<String>(), wrong)
    }

    @Composable
    private fun Themed(kozmos: Boolean, dark: Boolean, content: @Composable () -> Unit) {
        if (kozmos) KozmosMaterialTheme { content() } else MaterialTheme(if (dark) darkColorScheme() else lightColorScheme()) { content() }
    }

    private fun hex(colour: Color) = DrawnPixels.hex(colour.toArgb()) + if (colour.alpha < 1f) " at ${colour.alpha}" else ""

    private companion object { const val HINT = "Search places" }
}
