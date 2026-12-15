package com.kozmos.components.calendar

import android.content.res.Configuration
import androidx.compose.foundation.background
import androidx.compose.foundation.focusGroup
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerColors
import androidx.compose.material3.DatePickerDefaults
import androidx.compose.material3.DateRangePicker
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.material3.rememberDatePickerState
import androidx.compose.material3.rememberDateRangePickerState
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusProperties
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.disabled
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import com.kozmos.components.daterangepicker.KozmosDateRangeValue
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.toPickerDate
import com.kozmos.components.toPickerMillis
import com.kozmos.tokens.KozmosThemeTokens
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import java.util.Locale

/**
 * The days a [KozmosCalendar] lets be chosen, from React's `min`, `max`,
 * `isDateUnavailable` and `disabled`: on or after [min], on or before
 * [max], not unavailable, and nothing while disabled. A day outside them is
 * drawn, and can be read, but not chosen. Internal so a test reads it.
 */
internal fun calendarChoosable(
    day: LocalDate,
    min: LocalDate?,
    max: LocalDate?,
    isDateUnavailable: ((LocalDate) -> Boolean)?,
    disabled: Boolean
): Boolean = !disabled &&
    (min == null || !day.isBefore(min)) &&
    (max == null || !day.isAfter(max)) &&
    isDateUnavailable?.invoke(day) != true

/** The years a [KozmosCalendar] can be moved through: Material's own range, narrowed to the bounds' years. */
@OptIn(ExperimentalMaterial3Api::class)
internal fun calendarYears(min: LocalDate?, max: LocalDate?): IntRange =
    (min?.year ?: DatePickerDefaults.YearRange.first)..(max?.year ?: DatePickerDefaults.YearRange.last)

/**
 * The range after [day] is chosen, as React's: the start alone when there is
 * none or both ends are chosen; else both ends, in order, whichever was
 * chosen first.
 */
internal fun calendarRangeAfter(held: KozmosDateRangeValue, day: LocalDate): KozmosDateRangeValue {
    val start = held.start
    if (start == null || held.end != null) return KozmosDateRangeValue(start = day)
    return if (day.isBefore(start)) KozmosDateRangeValue(day, start) else KozmosDateRangeValue(start, day)
}

/** The month a calendar opens on: the chosen day's, else today's, as React's. */
internal fun calendarOpeningMonth(chosen: LocalDate?, today: LocalDate = LocalDate.now()): LocalDate =
    (chosen ?: today).withDayOfMonth(1)

/**
 * A month to choose a day in, as React's `Calendar` with `mode="single"`
 * (decision 104): Material's inline date picker, which Compose gives, drawn
 * in Kozmos's tokens. The chosen day is theme/500 with the themed button's
 * words; the weekdays and the days that cannot be chosen are foreground/400;
 * today is ringed (Material marks today with a ring, where React fills it
 * with background/100); there is no surface, as React draws none: DatePicker
 * opens it in a dialog, and a page can set it on a Card. Each day keeps
 * Material's 48dp target.
 *
 * Controlled, as React's `value` and `onValueChange`: [value] is the day
 * drawn as chosen, null for none, and [onValueChange] is called with each
 * day chosen; a day the host does not take is not drawn as chosen. A tap on
 * the day already chosen calls nothing: Material's picker reports no tap, only
 * a change of day, where React's calls `onValueChange` again. A day can be
 * chosen only on or after [min], on or before [max], and when
 * [isDateUnavailable] is not true of it. [readOnly]: the days can be reached
 * and read, and a tap chooses nothing. [disabled]: nothing can be chosen,
 * tapped or reached, as React's turns its navigation off; drawn at half,
 * TalkBack reads it as one disabled stop, its month and the chosen day.
 * Given less height than its month needs, it scrolls.
 *
 * [locale] names the months; null is the app's. Material 1.1.2 takes the
 * first day of the week and the weekdays' names from the device's default
 * locale, so those do not follow [locale]. It shows one month, with no
 * `months`, `today`, `defaultMonth` or `onMonthChange`, and its previous and
 * next month buttons are Material's, with Material's names.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun KozmosCalendar(
    value: LocalDate?,
    onValueChange: (LocalDate) -> Unit,
    modifier: Modifier = Modifier,
    min: LocalDate? = null,
    max: LocalDate? = null,
    isDateUnavailable: ((LocalDate) -> Boolean)? = null,
    locale: Locale? = null,
    disabled: Boolean = false,
    readOnly: Boolean = false
) {
    val state = rememberDatePickerState(
        initialSelectedDateMillis = value?.toPickerMillis(),
        initialDisplayedMonthMillis = calendarOpeningMonth(value).toPickerMillis(),
        yearRange = calendarYears(min, max)
    )
    val chosen by rememberUpdatedState(value)
    val choose by rememberUpdatedState(onValueChange)
    val refuses by rememberUpdatedState(readOnly || disabled)
    // Each day passed to the host: once it has had its say, its day is drawn.
    var asked by remember { mutableIntStateOf(0) }
    // The host's day is the one drawn: a new value is shown at once, and a
    // day it did not take goes back to its own.
    LaunchedEffect(value, asked) {
        val millis = value?.toPickerMillis()
        if (state.selectedDateMillis != millis) state.setSelection(millis)
    }
    // A tap is the host's to keep: it is passed on, or, read-only, undone.
    LaunchedEffect(state) {
        snapshotFlow { state.selectedDateMillis }.collect { millis ->
            val held = chosen?.toPickerMillis()
            if (millis == held) return@collect
            if (refuses || millis == null) {
                state.setSelection(held)
            } else {
                choose(millis.toPickerDate())
                asked++
            }
        }
    }
    CalendarFrame(
        modifier,
        locale,
        disabled,
        month = calendarOpeningMonth(value),
        chosen = listOfNotNull(value)
    ) {
        BoxWithConstraints {
            // Material's month is a set height: given less, it draws its weeks
            // over its weekdays. Here it scrolls instead; in a list that
            // scrolls already, it takes its height.
            val fits = if (constraints.hasBoundedHeight) Modifier.verticalScroll(rememberScrollState()) else Modifier
            DatePicker(
                state = state,
                modifier = fits,
                dateValidator = { calendarChoosable(it.toPickerDate(), min, max, isDateUnavailable, disabled) },
                title = null,
                headline = null,
                showModeToggle = false,
                colors = kozmosCalendarColors()
            )
        }
    }
}

/**
 * Days in a range, as React's `Calendar` with `mode="range"`: Material's
 * inline range picker, drawn in Kozmos's tokens, the two ends theme/500 and
 * the days between theme/100. [onValueChange] is called with the start
 * alone when a first day is chosen, and with both ends, in order, when the
 * second is, before the first or after it, as React's; a range the host
 * does not take is not drawn as chosen. Material's range picker is a list of months that
 * scrolls up and down, at most 456 high here, where React shows one or two
 * months side by side. Bounds, [readOnly], [disabled] and [locale] are the
 * single calendar's.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun KozmosCalendar(
    value: KozmosDateRangeValue,
    onValueChange: (KozmosDateRangeValue) -> Unit,
    modifier: Modifier = Modifier,
    min: LocalDate? = null,
    max: LocalDate? = null,
    isDateUnavailable: ((LocalDate) -> Boolean)? = null,
    locale: Locale? = null,
    disabled: Boolean = false,
    readOnly: Boolean = false
) {
    val state = rememberDateRangePickerState(
        initialSelectedStartDateMillis = value.start?.toPickerMillis(),
        initialSelectedEndDateMillis = value.end?.toPickerMillis(),
        initialDisplayedMonthMillis = calendarOpeningMonth(value.start).toPickerMillis(),
        yearRange = calendarYears(min, max)
    )
    val chosen by rememberUpdatedState(value)
    val choose by rememberUpdatedState(onValueChange)
    val refuses by rememberUpdatedState(readOnly || disabled)
    var asked by remember { mutableIntStateOf(0) }
    LaunchedEffect(value, asked) {
        val start = value.start?.toPickerMillis()
        val end = value.end?.toPickerMillis()
        if (state.selectedStartDateMillis != start || state.selectedEndDateMillis != end) {
            state.setSelection(start, end)
        }
    }
    LaunchedEffect(state) {
        snapshotFlow { state.selectedStartDateMillis to state.selectedEndDateMillis }.collect { (start, end) ->
            val held = chosen
            if (start == held.start?.toPickerMillis() && end == held.end?.toPickerMillis()) return@collect
            if (refuses || start == null) {
                state.setSelection(held.start?.toPickerMillis(), held.end?.toPickerMillis())
            } else {
                // The day tapped: Material ends the range on it, or starts
                // one with it, a day before the start too, where React ends
                // the range there.
                val day = (end ?: start).toPickerDate()
                choose(calendarRangeAfter(held, day))
                asked++
            }
        }
    }
    CalendarFrame(
        modifier,
        locale,
        disabled,
        month = calendarOpeningMonth(value.start),
        chosen = listOfNotNull(value.start, value.end)
    ) {
        DateRangePicker(
            state = state,
            // Material's months scroll in a list, which needs a bounded height.
            modifier = Modifier.heightIn(max = 456.dp),
            dateValidator = { calendarChoosable(it.toPickerDate(), min, max, isDateUnavailable, disabled) },
            title = null,
            headline = null,
            showModeToggle = false,
            colors = kozmosCalendarColors()
        )
    }
}

/**
 * The calendar in [locale], when there is one, and, disabled, at half, deaf
 * to touch and out of focus's way, as React's `data-disabled` with its
 * navigation off: what is drawn is the same month, so the shape does not
 * move, and TalkBack hears one disabled stop, [month] and the [chosen] days.
 * [month] is the one it opens on: Material 1.1.2's state does not say which
 * month is shown, and disabled, it is not moved.
 */
@OptIn(ExperimentalComposeUiApi::class)
@Composable
private fun CalendarFrame(
    modifier: Modifier,
    locale: Locale?,
    disabled: Boolean,
    month: LocalDate,
    chosen: List<LocalDate>,
    content: @Composable () -> Unit
) {
    val base = LocalConfiguration.current
    val configuration = remember(base, locale) {
        if (locale == null) base else Configuration(base).apply { setLocale(locale) }
    }
    val said = locale ?: configuration.locales[0] ?: Locale.getDefault()
    val off = if (!disabled) Modifier else Modifier
        .clearAndSetSemantics {
            contentDescription = DateTimeFormatter.ofPattern("LLLL yyyy", said).format(month)
            if (chosen.isNotEmpty()) {
                val day = DateTimeFormatter.ofLocalizedDate(FormatStyle.LONG).withLocale(said)
                stateDescription = chosen.joinToString(" – ") { day.format(it) }
            }
            disabled()
        }
        // Neither Tab, the arrows nor a request can move focus into it.
        .focusProperties { enter = { FocusRequester.Cancel } }
        .focusGroup()
    CompositionLocalProvider(LocalConfiguration provides configuration) {
        Box(modifier.alpha(if (disabled) 0.5f else 1f).then(off)) {
            content()
            if (disabled) {
                Box(
                    Modifier
                        .matchParentSize()
                        .pointerInput(Unit) {
                            awaitPointerEventScope {
                                while (true) {
                                    awaitPointerEvent(PointerEventPass.Initial).changes.forEach { it.consume() }
                                }
                            }
                        }
                )
            }
        }
    }
}

/**
 * Material's date picker colours in Kozmos's tokens, as React's calendar
 * draws them: no surface; the month, years and days in foreground/0; the
 * weekdays and days that cannot be chosen in foreground/400; a chosen day
 * and the range's ends theme/500 with the themed button's words; the days
 * between theme/100; today ringed in background/200.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun kozmosCalendarColors(): DatePickerColors {
    val chosenFill = KozmosThemeTokens.primitivesColorsTheme500
    val chosenInk = KozmosThemeTokens.componentsPrimaryButtonsThemedButtonForegroundContentIdle
    return DatePickerDefaults.colors(
        containerColor = Color.Transparent,
        titleContentColor = KozmosThemeTokens.primitivesColorsForeground0,
        headlineContentColor = KozmosThemeTokens.primitivesColorsForeground0,
        weekdayContentColor = KozmosThemeTokens.primitivesColorsForeground400,
        subheadContentColor = KozmosThemeTokens.primitivesColorsForeground0,
        yearContentColor = KozmosThemeTokens.primitivesColorsForeground0,
        currentYearContentColor = KozmosThemeTokens.primitivesColorsTheme600,
        selectedYearContentColor = chosenInk,
        selectedYearContainerColor = chosenFill,
        dayContentColor = KozmosThemeTokens.primitivesColorsForeground0,
        disabledDayContentColor = KozmosThemeTokens.primitivesColorsForeground400,
        selectedDayContentColor = chosenInk,
        disabledSelectedDayContentColor = chosenInk.copy(alpha = 0.5f),
        selectedDayContainerColor = chosenFill,
        disabledSelectedDayContainerColor = chosenFill.copy(alpha = 0.5f),
        todayContentColor = KozmosThemeTokens.primitivesColorsForeground0,
        todayDateBorderColor = KozmosThemeTokens.primitivesColorsBackground200,
        dayInSelectionRangeContentColor = KozmosThemeTokens.primitivesColorsForeground0,
        dayInSelectionRangeContainerColor = KozmosThemeTokens.primitivesColorsTheme100
    )
}

private val previewDay = LocalDate.of(2026, 5, 25)

@Preview(name = "Default")
@Composable
private fun KozmosCalendarDefaultPreview() = KozmosMaterialTheme {
    Box(Modifier.background(KozmosThemeTokens.semanticsSurface0).padding(12.dp)) {
        KozmosCalendar(value = previewDay, onValueChange = {})
    }
}

@Preview(name = "Range")
@Composable
private fun KozmosCalendarRangePreview() = KozmosMaterialTheme {
    Box(Modifier.background(KozmosThemeTokens.semanticsSurface0).padding(12.dp)) {
        KozmosCalendar(
            value = KozmosDateRangeValue(LocalDate.of(2026, 5, 21), previewDay),
            onValueChange = {}
        )
    }
}

@Preview(name = "Bounds")
@Composable
private fun KozmosCalendarBoundsPreview() = KozmosMaterialTheme {
    Box(Modifier.background(KozmosThemeTokens.semanticsSurface0).padding(12.dp)) {
        KozmosCalendar(
            value = previewDay, onValueChange = {},
            min = LocalDate.of(2026, 5, 18), max = LocalDate.of(2026, 6, 12)
        )
    }
}

@Preview(name = "Unavailable")
@Composable
private fun KozmosCalendarUnavailablePreview() = KozmosMaterialTheme {
    Box(Modifier.background(KozmosThemeTokens.semanticsSurface0).padding(12.dp)) {
        KozmosCalendar(
            value = previewDay, onValueChange = {},
            isDateUnavailable = { it.dayOfWeek.value >= 6 }
        )
    }
}

@Preview(name = "Locale", locale = "de")
@Composable
private fun KozmosCalendarLocalePreview() = KozmosMaterialTheme {
    Box(Modifier.background(KozmosThemeTokens.semanticsSurface0).padding(12.dp)) {
        KozmosCalendar(value = previewDay, onValueChange = {}, locale = Locale.GERMANY)
    }
}

@Preview(name = "Right to left, dark", locale = "ar", uiMode = Configuration.UI_MODE_NIGHT_YES, fontScale = 1.5f)
@Composable
private fun KozmosCalendarRtlPreview() = KozmosMaterialTheme {
    Box(Modifier.background(KozmosThemeTokens.semanticsSurface0).padding(12.dp)) {
        KozmosCalendar(value = previewDay, onValueChange = {}, locale = Locale.forLanguageTag("ar-EG"))
    }
}
