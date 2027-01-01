package com.kozmos.components.datepicker

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.platform.LocalConfiguration
import com.kozmos.components.KozmosPickerField
import com.kozmos.components.calendar.KozmosCalendar
import com.kozmos.components.fieldwrapper.KozmosMixedValue
import com.kozmos.components.fieldwrapper.KozmosFieldState
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.pickerInitialValue
import com.kozmos.components.popover.KozmosPickerPopover
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.time.format.DecimalStyle
import java.time.format.FormatStyle
import java.util.Locale

/**
 * A date, in a Kozmos field that opens Kozmos's own calendar in its Popover,
 * as React's DatePicker does (decision 258; it opened Material 3's date
 * picker in a dialog, decision 106). The field is React's: the label above,
 * the date in the locale's medium style, a calendar at its start and Figma's
 * chevron at its end, up while the calendar is open, the helper text under
 * it, and status, disabled and read-only as KozmosInput's.
 *
 * Pressed, the field opens [KozmosCalendar] under it, at its start, the
 * keyboard's focus on the chosen day or today. A day chosen is reported to
 * [onDateSelected], the chosen one too, and closes the calendar; Back,
 * Escape or a press outside closes it and changes nothing. Focus goes back
 * to the field. [min], [max], [isDateUnavailable], [today], [locale] and the
 * month buttons' labels are the calendar's. The field cannot be typed in, as
 * React's can (decision 105): a date is chosen in the calendar.
 *
 * [open] holds the calendar open or shut, for a product that controls it,
 * with [onOpenChange] told of each change the field asks for; left null,
 * the field keeps its own. The calendar is a pane named [label], else
 * [chooseDateLabel].
 *
 * [mixed] (GAP-255, decision 188): the field stands for several dates that differ and shows
 * [mixedLabel] in place of its own, said once as its state; the calendar
 * opens with no day chosen, and a chosen day is the edit. [onResetMixed]
 * offers [resetMixedLabel] under the field once it is no longer mixed.
 * [KozmosMixedValue] has the whole of it.
 */
@Composable
fun KozmosDatePicker(
    date: LocalDate?,
    onDateSelected: (LocalDate) -> Unit,
    modifier: Modifier = Modifier,
    // The product passes its own, translated words; the English default is
    // the repo's convention for a label parameter (as Dialog's closeLabel).
    label: String = "Select Date",
    status: KozmosInputStatus = KozmosInputStatus.Default,
    helperText: String? = null,
    enabled: Boolean = true,
    readOnly: Boolean = false,
    mixed: Boolean = false,
    mixedLabel: String = KozmosMixedValue.LABEL,
    onResetMixed: (() -> Unit)? = null,
    resetMixedLabel: String = KozmosMixedValue.RESET_LABEL,
    min: LocalDate? = null,
    max: LocalDate? = null,
    isDateUnavailable: ((LocalDate) -> Boolean)? = null,
    today: LocalDate? = null,
    locale: Locale? = null,
    open: Boolean? = null,
    onOpenChange: ((Boolean) -> Unit)? = null,
    chooseDateLabel: String = "Choose date",
    previousMonthLabel: String = "Previous month",
    nextMonthLabel: String = "Next month",
    /** Said "Required" in the field's state, the mark after the label (decision 265, GAP-469). */
    required: Boolean = false,
    requiredLabel: String = KozmosFieldState.REQUIRED_LABEL,
    /** The hint an empty field shows, in the hint's colour; [chooseDateLabel]'s words by default. */
    placeholder: String = chooseDateLabel,
    /** Words between the label and the field, what to know before a date is chosen. Last, so a call by position still compiles. */
    description: String? = null
) {
    val trackEvent = LocalKozmosAnalytics.current
    val words = locale ?: LocalConfiguration.current.locales[0]
    var ownOpen by remember { mutableStateOf(false) }
    val isOpen = open ?: ownOpen
    val fieldFocus = remember { FocusRequester() }
    fun setOpen(next: Boolean) {
        if (next == isOpen) return
        ownOpen = next
        onOpenChange?.invoke(next)
        // Closed, focus goes back to the field, as React's Popover hands it back.
        if (!next) runCatching { fieldFocus.requestFocus() }
    }

    KozmosPickerField(
        label = label,
        // The locale's own medium date, in its own digits, as React's field
        // writes it: "May 25, 2026", "25.05.2026", Egyptian Arabic's in ٠ to ٩.
        value = date?.format(
            DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM).withLocale(words).withDecimalStyle(DecimalStyle.of(words))
        ),
        icon = KozmosPointrIcons.Calendar,
        onOpen = { setOpen(true) },
        modifier = modifier,
        status = status,
        helperText = helperText,
        enabled = enabled,
        readOnly = readOnly,
        mixed = mixed,
        mixedLabel = mixedLabel,
        onResetMixed = onResetMixed,
        resetMixedLabel = resetMixedLabel,
        fieldFocus = fieldFocus,
        open = isOpen,
        required = required,
        requiredLabel = requiredLabel,
        hint = placeholder,
        description = description
    ) {
        KozmosPickerPopover(
            expanded = isOpen && enabled && !readOnly,
            onDismissRequest = { setOpen(false) },
            paneTitle = label.ifBlank { chooseDateLabel }
        ) {
            KozmosCalendar(
                // Mixed (GAP-255), the calendar opens on no day.
                value = pickerInitialValue(date, mixed),
                onValueChange = { day ->
                    // After its calendar's own, as the web's; not for the day it has.
                    if (day != pickerInitialValue(date, mixed)) {
                        trackEvent(KozmosAnalyticsEvent(component = "DatePicker", eventName = "date_selected", properties = mapOf("value" to day.toString())))
                    }
                    onDateSelected(day)
                    setOpen(false)
                },
                min = min,
                max = max,
                isDateUnavailable = isDateUnavailable,
                locale = locale,
                today = today,
                autoFocus = true,
                previousMonthLabel = previousMonthLabel,
                nextMonthLabel = nextMonthLabel
            )
        }
    }
}
