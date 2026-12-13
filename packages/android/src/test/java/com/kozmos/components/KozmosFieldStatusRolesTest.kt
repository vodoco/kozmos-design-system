package com.kozmos.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.unit.dp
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
import org.junit.Rule
import org.junit.Test

/**
 * A field's status colours, as React's field recipe draws them (decision
 * 250, GAP-373). Its words in a status, the label and the message, are the
 * emotion's text role: `text-destructive-text`, `text-warning-text` and
 * `text-success-text`, danger 700, and success and alert 900 in light,
 * success 600 and alert 500 in dark. Its edge is `border-destructive`,
 * `border-warning` and `border-success`: danger 600, alert 800 and success
 * 800. Compose drew both in each ramp's 600, which as words read 2.8:1
 * (success) and 1.9:1 (alert) on white.
 *
 * Each field is drawn in each status, light and dark, and must draw its
 * words in the role and, where it draws a status edge, the edge in its step.
 */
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
    private val message = "Check this value."
    private val day = LocalDate.of(2026, 5, 21)

    /** Each field, given a status, and whether it draws its edge in it. */
    private val fields: List<Triple<String, Boolean, @Composable (KozmosInputStatus) -> Unit>> = listOf(
        Triple("Input", true) { s -> KozmosInput(value = "Level 2", onValueChange = {}, label = "Floor", status = s, helperText = message) },
        Triple("PasswordInput", true) { s -> KozmosPasswordInput(value = "lift", onValueChange = {}, label = "Password", status = s, helperText = message) },
        Triple("NumberInput", true) { s -> KozmosNumberInput(value = 2.0, onValueChange = {}, label = "Floor", status = s, helperText = message) },
        Triple("OTPInput", true) { s -> KozmosOTPInput(value = "12", onValueChange = {}, length = 4, label = "Code", status = s, helperText = message) },
        Triple("Combobox", true) { s ->
            KozmosCombobox(value = "", onValueChange = { _, _ -> }, inputValue = "", onInputValueChange = {}, options = options,
                label = "Floor", status = s, helperText = message)
        },
        Triple("MultiSelect", true) { s ->
            KozmosMultiSelect(selectedValues = emptyList(), onValueChange = {}, searchValue = "", onSearchValueChange = {}, options = options,
                label = "Floors", status = s, helperText = message)
        },
        Triple("ChipInput", true) { s -> KozmosChipInput(values = listOf("Lift"), onValuesChange = {}, label = "Tags", status = s, helperText = message) },
        Triple("ColorPicker", true) { s -> KozmosColorPicker(value = "#135BEC", onValueChange = {}, label = "Colour", helperText = message, status = s) },
        Triple("DatePicker", true) { s -> KozmosDatePicker(date = day, onDateSelected = {}, label = "Date", status = s, helperText = message) },
        Triple("TimePicker", true) { s -> KozmosTimePicker(time = LocalTime.of(9, 30), onTimeSelected = {}, label = "Time", status = s, helperText = message) },
        Triple("DateRangePicker", true) { s ->
            KozmosDateRangePicker(value = KozmosDateRangeValue(day, day.plusDays(4)), onValueChange = {}, label = "Dates",
                helperText = message, status = s)
        },
        Triple("FieldWrapper", false) { s -> KozmosFieldWrapper(label = "Floor", status = s, helperText = message) { Text("Level 2") } }
    )

    private fun inks(drawn: DrawnPixels, ink: Int, tolerance: Int): Int {
        var n = 0
        for (y in 0 until drawn.height) for (x in 0 until drawn.width) if (DrawnPixels.matches(drawn.argb(x, y), ink, tolerance)) n++
        return n
    }

    /** Draws [content] in the theme, and gives back what it drew and the colours [colours] resolve to there. */
    private fun draw(dark: Boolean, colours: List<@Composable () -> Color>, content: @Composable () -> Unit): Pair<DrawnPixels, List<Int>> {
        var resolved = emptyList<Int>()
        val drawn = paparazzi.drawn(frames) {
            CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark) {
                KozmosMaterialTheme {
                    resolved = colours.map { it().toArgb() }
                    Box(Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground0)) {
                        Box(Modifier.padding(16.dp).width(320.dp)) { content() }
                    }
                }
            }
        }
        return drawn to resolved
    }

    @Test fun everyFieldDrawsItsStatusWordsInTheTextRoleAndItsEdgeInReactsStep() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            val theme = if (dark) "dark" else "light"
            for ((name, edged, field) in fields) {
                for (status in statuses) {
                    val (drawn, inks) = draw(dark, listOf(status.words, status.edge)) { field(status.status) }
                    val words = inks(drawn, inks[0], 12)
                    if (words <= 10) wrong += "$name, ${status.status}, $theme: $words pixels of its words' text role ${DrawnPixels.hex(inks[0])}"
                    if (edged) {
                        val edge = inks(drawn, inks[1], 6)
                        if (edge <= 10) wrong += "$name, ${status.status}, $theme: $edge pixels of its edge's step ${DrawnPixels.hex(inks[1])}"
                    }
                }
            }
        }
        assertEquals("fields whose status words or edge are not React's", emptyList<String>(), wrong)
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
