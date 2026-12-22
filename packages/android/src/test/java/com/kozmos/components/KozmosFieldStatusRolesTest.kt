package com.kozmos.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.activity.compose.LocalActivityResultRegistryOwner
import androidx.activity.result.ActivityResultRegistry
import androidx.activity.result.ActivityResultRegistryOwner
import androidx.activity.result.contract.ActivityResultContract
import androidx.core.app.ActivityOptionsCompat
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.checkbox.KozmosCheckbox
import com.kozmos.components.fileupload.KozmosFileUpload
import com.kozmos.components.search.KozmosSearch
import com.kozmos.components.segmentedcontrol.KozmosSegmentedControl
import com.kozmos.components.slider.KozmosSlider
import com.kozmos.components.textarea.KozmosTextarea
import com.kozmos.components.chipinput.KozmosChipInput
import com.kozmos.components.colorpicker.KozmosColorPicker
import com.kozmos.components.combobox.KozmosCombobox
import com.kozmos.components.datepicker.KozmosDatePicker
import com.kozmos.components.daterangepicker.KozmosDateRangePicker
import com.kozmos.components.daterangepicker.KozmosDateRangeValue
import com.kozmos.components.fieldwrapper.KozmosFieldWrapper
import com.kozmos.components.input.KozmosInput
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.label.KozmosLabel
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.multiselect.KozmosMultiSelect
import com.kozmos.components.numberinput.KozmosNumberInput
import com.kozmos.components.otpinput.KozmosOTPInput
import com.kozmos.components.passwordinput.KozmosPasswordInput
import com.kozmos.components.routeoptioncard.KozmosRouteOptionCard
import com.kozmos.components.select.KozmosSelect
import com.kozmos.components.select.KozmosSelectTrigger
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.switch.KozmosSwitch
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.timepicker.KozmosTimePicker
import com.kozmos.contracts.KozmosRouteOptionPresentation
import com.kozmos.contracts.KozmosRoutePreference
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import java.time.LocalDate
import java.time.LocalTime
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * A field in a status (decision 255, the owner's ruling of 13 Dec 2026,
 * Material's convention, on every platform): its label and its message are
 * the status's text role, danger 700, and success and alert 900 in light,
 * success 600 and alert 500 in dark (decision 250); its typed value stays
 * plain, as at rest; its placeholder and its action icons (the password
 * toggle, the steppers' glyphs) are as at rest; and its edge is the status's
 * step, danger 600, alert 800 or success 800.
 *
 * Each field is drawn in each status, light and dark: with a label alone, and
 * with a message alone, each in the role; and with neither, when it draws
 * nothing in the role at all. Textarea, Search, Slider, SegmentedControl
 * (GAP-375) and Select (GAP-377) take error alone, a flag or words, and are
 * given the flag and their message as their words; FileUpload takes every
 * status (GAP-376).
 */
@OptIn(ExperimentalMaterial3Api::class)
class KozmosFieldStatusRolesTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private class Status(
        val status: KozmosInputStatus,
        val words: @Composable () -> Color,
        val edge: @Composable () -> Color
    )

    private val statuses = listOf(
        Status(KozmosInputStatus.Warning, { KozmosThemeTokens.semanticsEmotionAlertText }, { KozmosThemeTokens.primitivesColorsEmotionalAlert800 }),
        Status(KozmosInputStatus.Success, { KozmosThemeTokens.semanticsEmotionSuccessText }, { KozmosThemeTokens.primitivesColorsEmotionalSuccess800 }),
        Status(KozmosInputStatus.Error, { KozmosThemeTokens.semanticsEmotionDangerText }, { KozmosThemeTokens.primitivesColorsEmotionalDanger600 })
    )

    private val options = listOf(KozmosListboxOption("l2", "Level 2"), KozmosListboxOption("l3", "Level 3"))
    private val day = LocalDate.of(2026, 5, 21)

    private class Field(
        val name: String,
        val edged: Boolean,
        /** Whether it draws a label and a message of its own. */
        val worded: Boolean = true,
        /** Whether it takes error alone: no warning, no success. */
        val errorOnly: Boolean = false,
        val draw: @Composable (KozmosInputStatus, String?, String?) -> Unit
    )

    /** No picker: FileUpload only needs one to be drawn. */
    private val noPicker = object : ActivityResultRegistryOwner {
        override val activityResultRegistry = object : ActivityResultRegistry() {
            override fun <I, O> onLaunch(requestCode: Int, contract: ActivityResultContract<I, O>, input: I, options: ActivityOptionsCompat?) {}
        }
    }

    /** Each field, given a status, a label and a message. */
    private val fields: List<Field> = listOf(
        Field("Input", true) { s, l, m -> KozmosInput(value = "Level 2", onValueChange = {}, label = l, status = s, helperText = m) },
        Field("PasswordInput", true) { s, l, m -> KozmosPasswordInput(value = "lift", onValueChange = {}, label = l, status = s, helperText = m) },
        Field("NumberInput", true) { s, l, m -> KozmosNumberInput(value = 2.0, onValueChange = {}, label = l, status = s, helperText = m) },
        Field("OTPInput", true) { s, l, m -> KozmosOTPInput(value = "12", onValueChange = {}, length = 4, label = l, status = s, helperText = m) },
        Field("Combobox", true) { s, l, m ->
            KozmosCombobox(value = "l2", onValueChange = { _, _ -> }, inputValue = "Level 2", onInputValueChange = {}, options = options,
                label = l, status = s, helperText = m)
        },
        Field("MultiSelect", true) { s, l, m ->
            KozmosMultiSelect(selectedValues = emptyList(), onValueChange = {}, searchValue = "Lev", onSearchValueChange = {}, options = options,
                label = l, status = s, helperText = m)
        },
        Field("ChipInput", true) { s, l, m -> KozmosChipInput(values = listOf("Lift"), onValuesChange = {}, label = l, status = s, helperText = m) },
        Field("ColorPicker", true) { s, l, m -> KozmosColorPicker(value = "#135BEC", onValueChange = {}, label = l, helperText = m, status = s) },
        Field("DatePicker", true) { s, l, m -> KozmosDatePicker(date = day, onDateSelected = {}, label = l ?: "", status = s, helperText = m) },
        Field("TimePicker", true) { s, l, m -> KozmosTimePicker(time = LocalTime.of(9, 30), onTimeSelected = {}, label = l ?: "", status = s, helperText = m) },
        Field("DateRangePicker", true) { s, l, m ->
            KozmosDateRangePicker(value = KozmosDateRangeValue(day, day.plusDays(4)), onValueChange = {}, label = l,
                helperText = m, status = s)
        },
        Field("FieldWrapper", false) { s, l, m -> KozmosFieldWrapper(label = l, status = s, helperText = m) { Text("Level 2") } },
        // Compose's Select has no label of its own, a FieldWrapper's: its
        // message, under the trigger (GAP-377), and its edge, in error.
        Field("Select", true, errorOnly = true) { s, l, m ->
            KozmosFieldWrapper(label = l, error = s == KozmosInputStatus.Error) {
                KozmosSelect(expanded = false, onExpandedChange = {}, trigger = {
                    KozmosSelectTrigger(value = "Level 2", placeholder = "Choose a floor", error = s == KozmosInputStatus.Error, errorMessage = m)
                }) {}
            }
        },
        Field("Textarea", true, errorOnly = true) { s, l, m ->
            KozmosTextarea(value = "Lift", onValueChange = {}, label = l, error = s == KozmosInputStatus.Error, errorMessage = m)
        },
        Field("Search", true, errorOnly = true) { s, l, m ->
            KozmosSearch(value = "Lift", onValueChange = {}, label = l, error = s == KozmosInputStatus.Error, errorMessage = m)
        },
        Field("Slider", true, errorOnly = true) { s, l, m ->
            KozmosSlider(value = 0.4f, onValueChange = {}, label = l, error = s == KozmosInputStatus.Error, errorMessage = m)
        },
        // Its chosen option's words are the danger text role in error, as
        // React's: left out of the test with no label and no message.
        Field("SegmentedControl", true, errorOnly = true) { s, l, m ->
            KozmosSegmentedControl(options = listOf("Walk", "Lift"), selectedIndex = 0, onOptionSelected = {}, label = l,
                error = s == KozmosInputStatus.Error, errorMessage = m)
        },
        Field("FileUpload", true) { s, l, m ->
            CompositionLocalProvider(LocalActivityResultRegistryOwner provides noPicker) {
                KozmosFileUpload(label = l, helperText = m, status = s) {}
            }
        }
    )

    private fun inks(drawn: DrawnPixels, ink: Int, tolerance: Int): Int {
        var n = 0
        for (y in 0 until drawn.height) for (x in 0 until drawn.width) if (DrawnPixels.matches(drawn.argb(x, y), ink, tolerance)) n++
        return n
    }

    /**
     * Draws [content] in the theme, and gives back what it drew and the
     * colours [colours] resolve to there. In a scroller, as a form is.
     */
    private fun draw(dark: Boolean, colours: List<@Composable () -> Color>, content: @Composable () -> Unit): Pair<DrawnPixels, List<Int>> {
        var resolved = emptyList<Int>()
        val drawn = paparazzi.drawn(frames) {
            CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark) {
                KozmosMaterialTheme {
                    resolved = colours.map { it().toArgb() }
                    Box(Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground0)) {
                        Box(Modifier.verticalScroll(rememberScrollState()).padding(16.dp).width(320.dp)) { content() }
                    }
                }
            }
        }
        return drawn to resolved
    }

    @Test fun everyFieldsLabelAndMessageAreTheTextRoleAndItsEdgeItsStep() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            val theme = if (dark) "dark" else "light"
            for (field in fields) {
                for (status in statuses) {
                    if (field.errorOnly && status.status != KozmosInputStatus.Error) continue
                    if (field.worded) {
                        val (labelled, inks) = draw(dark, listOf(status.words, status.edge)) { field.draw(status.status, "Floor", null) }
                        val label = inks(labelled, inks[0], 12)
                        if (label <= 10) wrong += "${field.name}, ${status.status}, $theme: $label pixels of the text role ${DrawnPixels.hex(inks[0])} in its label"
                        val (messaged, _) = draw(dark, emptyList()) { field.draw(status.status, null, "Check this value.") }
                        val message = inks(messaged, inks[0], 12)
                        if (message <= 10) wrong += "${field.name}, ${status.status}, $theme: $message pixels of the text role ${DrawnPixels.hex(inks[0])} in its message"
                    }
                    if (field.edged) {
                        val (drawn, inks) = draw(dark, listOf(status.edge)) { field.draw(status.status, "Floor", null) }
                        val edge = inks(drawn, inks[0], 6)
                        if (edge <= 10) wrong += "${field.name}, ${status.status}, $theme: $edge pixels of its edge's step ${DrawnPixels.hex(inks[0])}"
                    }
                }
            }
        }
        assertEquals("fields whose label, message or edge are not decision 255's", emptyList<String>(), wrong)
    }

    /**
     * With no label and no message, a field in a status draws nothing in the
     * status's text role: its typed value, its digits, its password toggle,
     * its steppers' glyphs, its chevron and its placeholder are as at rest.
     * DateRangePicker is left out: its two ends carry labels of their own,
     * "Start" and "End", which are the role; so is SegmentedControl, whose
     * chosen option's words are, as React's. ChipInput's typed text is
     * Combobox's and MultiSelect's colour, `selectionFieldColors`.
     */
    @Test fun withNoLabelAndNoMessageAFieldDrawsNothingInTheTextRole() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            val theme = if (dark) "dark" else "light"
            for (field in fields.filter { it.name != "DateRangePicker" && it.name != "SegmentedControl" }) {
                for (status in statuses) {
                    if (field.errorOnly && status.status != KozmosInputStatus.Error) continue
                    val (drawn, inks) = draw(dark, listOf(status.words)) { field.draw(status.status, null, null) }
                    val words = inks(drawn, inks[0], 12)
                    if (words > 3) wrong += "${field.name}, ${status.status}, $theme: $words pixels of the text role ${DrawnPixels.hex(inks[0])} with no label and no message"
                }
            }
        }
        assertEquals("fields that draw something other than the label and the message in the status's text role", emptyList<String>(), wrong)
    }

    /**
     * Every field's label is 14 semibold on a 20 line, as React's and
     * SwiftUI's (decision 291, GAP-396), and FieldWrapper's required mark
     * with it: each is drawn at rest and held, pixel by pixel, against the
     * words alone in that style. The words in the next weights up and down
     * are other pixels, so the comparison can tell them apart.
     */
    @Test fun everyFieldsLabelIsFourteenSemibold() {
        val words = "Hamburgefonstiv"
        fun alone(weight: FontWeight): @Composable () -> Unit = {
            Text(words, style = MaterialTheme.typography.bodyMedium.copy(fontSize = 14.sp, lineHeight = 20.sp, fontWeight = weight), color = KozmosInk.Default)
        }
        var width = 0
        fun read(content: @Composable () -> Unit): List<Int> {
            val (drawn, _) = draw(false, emptyList(), content)
            val dp = drawn.width / 360.0
            // The label is the first thing in the field, at its top start.
            val left = (16 * dp).toInt()
            val top = (16 * dp).toInt()
            val bottom = (36 * dp).toInt()
            if (width == 0) {
                width = (left until drawn.width).last { x -> (top until bottom).any { y -> !DrawnPixels.matches(drawn.argb(x, y), -1, 8) } } + 1 - left
            }
            return (top until bottom).flatMap { y -> (left until left + width).map { x -> drawn.argb(x, y) } }
        }
        val semibold = read(alone(FontWeight.SemiBold))
        fun off(label: List<Int>): Int = label.indices.count { !DrawnPixels.matches(label[it], semibold[it], 8) }
        for (other in listOf(FontWeight.Normal, FontWeight.Medium, FontWeight.Bold)) {
            assertTrue("the words in $other cannot be told from semibold", off(read(alone(other))) > 100)
        }
        val wrong = fields.mapNotNull { field ->
            val n = off(read { field.draw(KozmosInputStatus.Default, words, null) })
            "${field.name}: $n of ${semibold.size} pixels are not the words' in 14 semibold".takeIf { n > 0 }
        }
        assertEquals("a field's label in another style", emptyList<String>(), wrong)
        assertEquals(18, fields.size)
    }

    /**
     * A SegmentedControl in error words its chosen option in the danger text
     * role, as React's `data-[state=on]:text-destructive-text`, with no label
     * and no message, by the flag or by words (GAP-375); at rest it draws
     * none; and its label is the role too, past the option's words.
     */
    @Test fun aSegmentedControlInErrorWordsItsChosenOptionInTheDangerTextRole() {
        val danger: @Composable () -> Color = { KozmosThemeTokens.semanticsEmotionDangerText }
        val wrong = mutableListOf<String>()
        fun segmented(label: String? = null, error: Boolean = false, errorMessage: String? = null): @Composable () -> Unit = {
            KozmosSegmentedControl(options = listOf("Walk", "Lift"), selectedIndex = 0, onOptionSelected = {}, label = label,
                error = error, errorMessage = errorMessage)
        }
        for (dark in listOf(false, true)) {
            val theme = if (dark) "dark" else "light"
            val (flagged, ink) = draw(dark, listOf(danger), segmented(error = true))
            val flag = inks(flagged, ink[0], 12)
            if (flag <= 10) wrong += "the flag, $theme: $flag pixels of the danger text role in the chosen option"
            // The message is the role as well: the option's words alone are
            // what the flag draws, so the words must draw more.
            val worded = inks(draw(dark, emptyList(), segmented(errorMessage = "Choose one.")).first, ink[0], 12)
            if (worded <= flag + 10) wrong += "words, $theme: $worded pixels of the danger text role, $flag with the flag alone"
            val rest = inks(draw(dark, emptyList(), segmented()).first, ink[0], 12)
            if (rest > 3) wrong += "at rest, $theme: $rest pixels of the danger text role"
            val labelled = inks(draw(dark, emptyList(), segmented(label = "Route", error = true)).first, ink[0], 12)
            if (labelled <= flag + 10) wrong += "labelled, $theme: $labelled pixels of the danger text role, $flag without the label"
        }
        assertEquals("a SegmentedControl in error whose chosen option or label is not the danger text role", emptyList<String>(), wrong)
    }

    /**
     * Words in error elsewhere in a form: a required mark and a Switch's
     * label are the danger text role, as React's `kozmos-field-required` and
     * its control labels in error are; a route option's warning is the alert
     * text role, as React's is.
     */
    @Test fun theFormsOtherStatusWordsAreTheTextRoles() {
        val danger: @Composable () -> Color = { KozmosThemeTokens.semanticsEmotionDangerText }
        val alert: @Composable () -> Color = { KozmosThemeTokens.semanticsEmotionAlertText }
        val parts: List<Triple<String, @Composable () -> Color, @Composable () -> Unit>> = listOf(
            Triple("Label's required mark", danger) { KozmosLabel(text = "Floor", required = true) },
            Triple("FieldWrapper's required mark", danger) { KozmosFieldWrapper(label = "Floor", required = true) { Text("Level 2") } },
            Triple("Checkbox's label in error", danger) { KozmosCheckbox(checked = false, onCheckedChange = {}, label = "Step-free routes", error = true) },
            Triple("Switch's label in error", danger) { KozmosSwitch(checked = false, onCheckedChange = {}, label = "Step-free routes", error = true) },
            Triple("RouteOptionCard's warning", alert) {
                KozmosRouteOptionCard(
                    option = KozmosRouteOptionPresentation(
                        id = "quickest", label = "Quickest", durationSeconds = 60.0, durationLabel = "1 min",
                        distanceMetres = 80.0, distanceLabel = "80 m", preference = KozmosRoutePreference.Quickest,
                        warning = "Lift access is temporarily unavailable."
                    ),
                    onSelect = {}
                )
            }
        )
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            for ((name, role, part) in parts) {
                val (drawn, inks) = draw(dark, listOf(role), part)
                val words = inks(drawn, inks[0], 12)
                if (words <= 6) wrong += "$name, ${if (dark) "dark" else "light"}: $words pixels of its text role ${DrawnPixels.hex(inks[0])}"
            }
        }
        assertEquals("status words not in their text role", emptyList<String>(), wrong)
    }
}
