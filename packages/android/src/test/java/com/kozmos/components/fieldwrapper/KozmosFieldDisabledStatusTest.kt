package com.kozmos.components.fieldwrapper

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawn
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.chipinput.KozmosChipInput
import com.kozmos.components.colorpicker.KozmosColorPicker
import com.kozmos.components.combobox.KozmosCombobox
import com.kozmos.components.datepicker.KozmosDatePicker
import com.kozmos.components.daterangepicker.KozmosDateRangePicker
import com.kozmos.components.daterangepicker.KozmosDateRangeValue
import com.kozmos.components.input.KozmosInput
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.multiselect.KozmosMultiSelect
import com.kozmos.components.numberinput.KozmosNumberInput
import com.kozmos.components.otpinput.KozmosOTPInput
import com.kozmos.components.passwordinput.KozmosPasswordInput
import com.kozmos.components.search.KozmosSearch
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.timepicker.KozmosTimePicker
import com.kozmos.components.segmentedcontrol.KozmosSegmentedControl
import com.kozmos.components.select.KozmosSelect
import com.kozmos.components.select.KozmosSelectTrigger
import com.kozmos.components.slider.KozmosSlider
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosColors
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * Disabled, a part keeps its status, as React's does: React's FieldWrapper
 * draws the label and the message from the status alone, and never reads
 * `disabled` (`fieldLabelClass`, `fieldMessageClass`). Disabled dims the field
 * itself, each as React's dims it: Search is filled background/100 with its
 * words in foreground/400, `disabled:bg-muted disabled:text-muted-foreground`,
 * its edge the input border at rest and danger/600 in error. Compose drew the
 * label and the message in foreground/500 once disabled, so a disabled field
 * in error said its error in grey, and Search kept Material's disabled field,
 * clear, with its grey outline.
 *
 * Input and the fields drawn with its colours, PasswordInput, NumberInput,
 * OTPInput, Combobox, MultiSelect, ChipInput, ColorPicker and the date and
 * time pickers, did the same (review of N3): their label in foreground/500
 * at rest, and their message, the helper text or the error's words, in
 * foreground/500 in every status. React's are FieldWrapper's, and none of
 * their labels reads `disabled` (`peer-disabled` dims only a checkbox's,
 * a radio's and a switch's words, `.kozmos-label`).
 */
@OptIn(ExperimentalMaterial3Api::class)
class KozmosFieldDisabledStatusTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private class Inks(val dangerText: Int, val words: Int, val fill: Int, val border: Int, val muted: Int)

    /**
     * Draws [content] 320dp wide on background/0, and counts what [count]
     * counts in it: in the Kozmos theme, or in [plain] Material's own.
     */
    private fun draw(dark: Boolean, count: (Inks) -> (Int) -> Boolean, content: @Composable () -> Unit): Int = draw(false, dark, count, content)

    private fun draw(plain: Boolean, dark: Boolean, count: (Inks) -> (Int) -> Boolean, content: @Composable () -> Unit): Int {
        var inks: Inks? = null
        val drawn = paparazzi.drawn(frames) {
            CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark) {
                val theme: @Composable (@Composable () -> Unit) -> Unit = if (plain) { c -> MaterialTheme { c() } } else { c -> KozmosMaterialTheme { c() } }
                theme {
                    inks = Inks(
                        dangerText = KozmosThemeTokens.semanticsEmotionDangerText.toArgb(),
                        words = KozmosInk.Default.toArgb(),
                        fill = KozmosThemeTokens.primitivesColorsBackground100.toArgb(),
                        border = KozmosThemeTokens.semanticsBorderInput.toArgb(),
                        muted = KozmosThemeTokens.primitivesColorsForeground400.toArgb()
                    )
                    Box(Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground0)) {
                        Box(Modifier.padding(16.dp).width(320.dp)) { content() }
                    }
                }
            }
        }
        val matches = count(checkNotNull(inks))
        var n = 0
        for (y in 0 until drawn.height) for (x in 0 until drawn.width) if (matches(drawn.argb(x, y))) n++
        return n
    }

    /** Each part, disabled, with a label (none on Select, which has none) and in error or not, with words or not. */
    private val parts: List<Pair<String, @Composable (label: String?, inError: Boolean, message: String?) -> Unit>> = listOf(
        "Search" to { label, inError, message ->
            KozmosSearch(value = "", onValueChange = {}, placeholder = "", enabled = false, label = label,
                error = inError, errorMessage = message)
        },
        "Slider" to { label, inError, message ->
            KozmosSlider(value = 0.4f, onValueChange = {}, enabled = false, label = label, error = inError, errorMessage = message)
        },
        "SegmentedControl" to { label, inError, message ->
            KozmosSegmentedControl(options = listOf("Walk", "Lift"), selectedIndex = 0, onOptionSelected = {}, enabled = false,
                label = label, error = inError, errorMessage = message)
        },
        // Input's family: [message] is the error's words in error, else the
        // helper text.
        "Input" to { label, inError, message ->
            KozmosInput(value = "", onValueChange = {}, enabled = false, label = label, error = inError,
                helperText = message.takeUnless { inError }, errorMessage = message.takeIf { inError })
        },
        "PasswordInput" to { label, inError, message ->
            KozmosPasswordInput(value = "", onValueChange = {}, enabled = false, label = label, error = inError,
                helperText = message.takeUnless { inError }, errorMessage = message.takeIf { inError })
        },
        "NumberInput" to { label, inError, message ->
            KozmosNumberInput(value = null, onValueChange = {}, enabled = false, label = label, error = inError,
                helperText = message.takeUnless { inError }, errorMessage = message.takeIf { inError })
        },
        "OTPInput" to { label, inError, message ->
            KozmosOTPInput(value = "", onValueChange = {}, length = 4, enabled = false, label = label, error = inError,
                helperText = message.takeUnless { inError }, errorMessage = message.takeIf { inError })
        },
        "Combobox" to { label, inError, message ->
            KozmosCombobox(value = "", onValueChange = { _, _ -> }, inputValue = "", onInputValueChange = {}, options = emptyList(),
                placeholder = "", enabled = false, label = label, error = inError,
                helperText = message.takeUnless { inError }, errorMessage = message.takeIf { inError })
        },
        "MultiSelect" to { label, inError, message ->
            KozmosMultiSelect(selectedValues = emptyList(), onValueChange = {}, searchValue = "", onSearchValueChange = {},
                options = emptyList(), placeholder = "", enabled = false, label = label, error = inError,
                helperText = message.takeUnless { inError }, errorMessage = message.takeIf { inError })
        },
        "ChipInput" to { label, inError, message ->
            KozmosChipInput(values = emptyList(), onValuesChange = {}, enabled = false, label = label, error = inError,
                helperText = message.takeUnless { inError }, errorMessage = message.takeIf { inError })
        },
        "ColorPicker" to { label, inError, message ->
            KozmosColorPicker(value = "", onValueChange = {}, enabled = false, label = label, helperText = message,
                status = if (inError) KozmosInputStatus.Error else KozmosInputStatus.Default)
        },
        "DatePicker" to { label, inError, message ->
            KozmosDatePicker(date = null, onDateSelected = {}, enabled = false, label = label ?: "", helperText = message,
                status = if (inError) KozmosInputStatus.Error else KozmosInputStatus.Default)
        },
        "TimePicker" to { label, inError, message ->
            KozmosTimePicker(time = null, onTimeSelected = {}, enabled = false, label = label ?: "", helperText = message,
                status = if (inError) KozmosInputStatus.Error else KozmosInputStatus.Default)
        },
        "DateRangePicker" to { label, inError, message ->
            KozmosDateRangePicker(value = KozmosDateRangeValue(), onValueChange = {}, enabled = false, label = label,
                helperText = message, status = if (inError) KozmosInputStatus.Error else KozmosInputStatus.Default)
        },
        "Select" to { _, inError, message ->
            KozmosSelect(expanded = false, onExpandedChange = {}, trigger = {
                KozmosSelectTrigger(value = "Level 2", placeholder = "Choose a floor", enabled = false,
                    error = inError, errorMessage = message)
            }) {}
        }
    )

    @Test fun aDisabledPartKeepsItsStatusInItsLabelAndItsMessage() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            val theme = if (dark) "dark" else "light"
            for ((name, part) in parts) {
                if (name != "Select") {
                    val label = draw(dark, { i -> { DrawnPixels.matches(it, i.dangerText, 12) } }) { part("Floor", true, null) }
                    if (label < 20) wrong += "$name, $theme: $label pixels of the danger text role in its label, disabled in error"
                    val atRest = draw(dark, { i -> { DrawnPixels.matches(it, i.words, 12) } }) { part("Floor", false, null) }
                    if (atRest < 20) wrong += "$name, $theme: $atRest pixels of the field's words in its label, disabled at rest"
                }
                val message = draw(dark, { i -> { DrawnPixels.matches(it, i.dangerText, 12) } }) { part(null, true, "Check this value.") }
                if (message < 20) wrong += "$name, $theme: $message pixels of the danger text role in its message, disabled"
            }
        }
        assertEquals("disabled parts whose label or message is not their status's", emptyList<String>(), wrong)
    }

    /** Input's family takes helper text: disabled at rest, it is foreground/400, as React's. */
    private val helped = setOf(
        "Input", "PasswordInput", "NumberInput", "OTPInput", "Combobox", "MultiSelect", "ChipInput",
        "ColorPicker", "DatePicker", "TimePicker", "DateRangePicker"
    )

    @Test fun aDisabledFieldsHelperTextIsForeground400AsAtRest() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            val theme = if (dark) "dark" else "light"
            for ((name, part) in parts.filter { it.first in helped }) {
                val muted: (Inks) -> (Int) -> Boolean = { i -> { DrawnPixels.matches(it, i.muted, 12) } }
                // What the helper text adds: the field draws its own
                // foreground/400 (a placeholder, a mark) with it or without.
                val helper = draw(dark, muted) { part(null, false, "Use the floor's code.") } - draw(dark, muted) { part(null, false, null) }
                if (helper < 20) wrong += "$name, $theme: $helper pixels of foreground/400 in its helper text, disabled"
            }
        }
        assertEquals("disabled fields whose helper text is not foreground/400", emptyList<String>(), wrong)
    }

    /**
     * Every field's label at rest is the default ink, foreground/0, the
     * token, as React's `.kozmos-field-label` is (decision 284), in the
     * Kozmos theme or in Material's own. The pickers' was foreground/100;
     * Input's family took Material's onSurface, Kozmos's foreground/100 in
     * the Kozmos theme and Material's #1C1B1F in Material's.
     */
    @Test fun aFieldsLabelAtRestIsTheDefaultInkInAnyTheme() {
        val wrong = mutableListOf<String>()
        val words: (Inks) -> (Int) -> Boolean = { _ -> { DrawnPixels.matches(it, KozmosColors.primitivesColorsForeground0.toArgb(), 1) } }
        for ((name, part) in parts.filter { it.first != "Select" }) {
            for (plain in listOf(false, true)) {
                val label = draw(plain, false, words) { part("Floor plan", false, null) } - draw(plain, false, words) { part(null, false, null) }
                if (label < 20) wrong += "$name, in ${if (plain) "Material's theme" else "the Kozmos theme"}: $label pixels of foreground/0 in its label"
            }
        }
        assertEquals("fields whose label at rest is not foreground/0", emptyList<String>(), wrong)
    }

    @Test fun aDisabledSearchIsFilledMutedAndKeepsItsEdge() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            val theme = if (dark) "dark" else "light"
            val search: @Composable () -> Unit = {
                KozmosSearch(value = "Gate 99", onValueChange = {}, enabled = false, label = "Destination")
            }
            // A 320 by 56dp field is some 15000dp of fill and 750dp of edge.
            val fill = draw(dark, { i -> { DrawnPixels.matches(it, i.fill, 3) } }, search)
            if (fill < 20000) wrong += "$theme: $fill pixels of background/100, its fill"
            val edge = draw(dark, { i -> { DrawnPixels.matches(it, i.border, 6) } }, search)
            if (edge < 400) wrong += "$theme: $edge pixels of the input border, its edge at rest"
            val muted = draw(dark, { i -> { DrawnPixels.matches(it, i.muted, 12) } }, search)
            if (muted < 100) wrong += "$theme: $muted pixels of foreground/400, its query and its glass"
        }
        assertEquals("a disabled Search that is not React's", emptyList<String>(), wrong)
    }
}
