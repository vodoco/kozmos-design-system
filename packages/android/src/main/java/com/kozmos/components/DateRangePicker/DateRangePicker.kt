package com.kozmos.components.daterangepicker

import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.font.FontWeight
import com.kozmos.components.fieldwrapper.kozmosFieldMessageColor
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.dp
import com.kozmos.components.KozmosPickerField
import com.kozmos.components.calendar.KozmosCalendar
import com.kozmos.components.calendar.KozmosPickerRangeCalendar
import com.kozmos.components.fieldwrapper.KozmosMixedReset
import com.kozmos.components.fieldwrapper.KozmosMixedValue
import com.kozmos.components.fieldwrapper.KozmosFieldState
import com.kozmos.components.fieldwrapper.KozmosFieldDescription
import com.kozmos.components.fieldwrapper.KozmosFieldLabel
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.input.fieldWords
import com.kozmos.components.popover.KozmosPickerPopover
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.components.surface.KozmosInk
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.time.format.DecimalStyle
import java.time.format.FormatStyle
import java.time.YearMonth
import java.util.Locale

/** React's `TWO_MONTHS_WIDTH + 16`: two 40 months 12 apart, 12 inside a 1 edge, and 8 round. */
internal const val TWO_MONTHS_WINDOW = 2 * (7 * 40 + 6 * 4) + 12 + 2 * 12 + 2 + 16

data class KozmosDateRangeValue(
    val start: LocalDate? = null,
    val end: LocalDate? = null
)

/**
 * From this text size the two fields stand one under the other: past the
 * largest an iPhone has outside its accessibility sizes (1.35), where the
 * iPhone's stack too. Half a phone's width cuts "Start date" there. The
 * assistant's panel puts its header's actions under its title from here.
 */
internal const val STACKED_FROM = 1.5f

/**
 * Two dates, a start and an end, in two Kozmos fields that open one
 * calendar, Kozmos's own, in its Popover, as React's DateRangePicker does
 * (decision 258; it opened Material 3's range picker in a dialog, decision
 * 106). Either field opens it under the pair, at its start: two months
 * where the window is 662 wide or more, as React's, else one, on the month
 * of the field it opened from; [months] sets it. The range is chosen as
 * [KozmosCalendar]'s: [onValueChange] hears the start alone when the first
 * day is chosen, then both ends, in order, and the calendar closes on the
 * end. Back, Escape or a press outside closes it, keeping what was chosen,
 * as React's; focus goes back to the field it opened from. However it
 * closes (its caller's [open] too), the next opening starts from [value]:
 * a start chosen alone and not kept by the caller is forgotten. Opened from
 * the end's field, the keyboard starts on the end's day, as React's. The
 * fields cannot be typed in, as React's can (decision 105).
 *
 * [open] holds the calendar open or shut, for a product that controls it,
 * with [onOpenChange] told of each change; left null, the fields keep
 * their own. The calendar is a pane named [label], else [chooseDatesLabel].
 * [min], [max], [isDateUnavailable], [today], [locale] and the month
 * buttons' labels are the calendar's.
 *
 * [mixed] (GAP-255, decision 188): the range stands for several that differ,
 * and both ends show [mixedLabel] in place of their dates, each said once as
 * its state; the calendar opens with no range chosen, and a chosen range is
 * the edit. [onResetMixed] offers [resetMixedLabel] once, under the range,
 * when it is no longer mixed; pressed, focus goes to the start field.
 * [KozmosMixedValue] has the whole of it.
 */
@Composable
fun KozmosDateRangePicker(
    value: KozmosDateRangeValue,
    onValueChange: (KozmosDateRangeValue) -> Unit,
    modifier: Modifier = Modifier,
    label: String? = null,
    startLabel: String = "Start date",
    endLabel: String = "End date",
    helperText: String? = null,
    enabled: Boolean = true,
    readOnly: Boolean = false,
    status: KozmosInputStatus = KozmosInputStatus.Default,
    expanded: Boolean = false,
    mixed: Boolean = false,
    mixedLabel: String = KozmosMixedValue.LABEL,
    onResetMixed: (() -> Unit)? = null,
    resetMixedLabel: String = KozmosMixedValue.RESET_LABEL,
    months: Int? = null,
    min: LocalDate? = null,
    max: LocalDate? = null,
    isDateUnavailable: ((LocalDate) -> Boolean)? = null,
    today: LocalDate? = null,
    locale: Locale? = null,
    open: Boolean? = null,
    onOpenChange: ((Boolean) -> Unit)? = null,
    chooseDatesLabel: String = "Choose dates",
    previousMonthLabel: String = "Previous month",
    nextMonthLabel: String = "Next month",
    /**
     * Said "Required" on both fields, the mark after the label over them
     * (decision 265, GAP-469).
     */
    required: Boolean = false,
    requiredLabel: String = KozmosFieldState.REQUIRED_LABEL,
    /** Words between [label] and the fields, what to know before a range is chosen. */
    description: String? = null,
    /**
     * [startLabel] and [endLabel] are not drawn, for a filter bar one field
     * tall whose [label] names the range. TalkBack still names each field.
     */
    hideFieldLabels: Boolean = false
) {
    val statusColor = status.fieldWords
    val trackEvent = LocalKozmosAnalytics.current
    var ownOpen by remember { mutableStateOf(false) }
    val isOpen = open ?: ownOpen
    // The field it opened from, which focus goes back to.
    var fromEnd by remember { mutableStateOf(false) }
    // What has been chosen since it opened: the start, before the end.
    var pending by remember { mutableStateOf<KozmosDateRangeValue?>(null) }
    val startFocus = remember { FocusRequester() }
    val endFocus = remember { FocusRequester() }
    // Two months where the window has room for them, as React's
    // `innerWidth >= TWO_MONTHS_WIDTH + 16`.
    val roomy = LocalConfiguration.current.screenWidthDp >= TWO_MONTHS_WINDOW
    val shownMonths = months?.coerceIn(1, 2) ?: if (roomy) 2 else 1
    // The calendar is shown only while the fields take a choice.
    val shown = isOpen && enabled && !readOnly
    // Each opening starts from the fields' range, however the last closed.
    LaunchedEffect(shown) { if (!shown) pending = null }
    fun setOpen(next: Boolean, end: Boolean = fromEnd) {
        if (next == isOpen) return
        if (next) fromEnd = end else pending = null
        ownOpen = next
        onOpenChange?.invoke(next)
        if (!next) runCatching { (if (fromEnd) endFocus else startFocus).requestFocus() }
    }
    // The app's locale's own medium date, in its own digits, as DatePicker
    // writes it: "May 25, 2026", "25.05.2026". Where either end's does not fit
    // its half of the row, at large text, both take the short one, "5/25/26",
    // so no year is cut off.
    val appLocale = LocalConfiguration.current.locales[0]
    val fontScale = LocalDensity.current.fontScale
    var tight by remember(value, appLocale, fontScale) { mutableStateOf(false) }
    val dates = DateTimeFormatter.ofLocalizedDate(if (tight) FormatStyle.SHORT else FormatStyle.MEDIUM)
        .withLocale(appLocale)
        .withDecimalStyle(DecimalStyle.of(appLocale))
    // The message keeps the status, or foreground/400 at rest, disabled or
    // not, as React's FieldWrapper draws it: only the field dims.
    val helperColor = kozmosFieldMessageColor(status)

    Column(
        modifier = modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing75)
    ) {
        if (label != null) {
            KozmosFieldLabel(
                text = label,
                required = required,
                // The status's text role, or the default ink at rest (decision
                // 284), disabled or not, as React's label (decision 255).
                color = statusColor ?: KozmosInk.Default
            )
        }

        KozmosFieldDescription(description)

        // Medium, as React's, under the range's semibold label.
        val endLabelStyle = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.Medium)

        // The calendar anchors to the pair, as React's to its group.
        Box {
            RangeEnds(stacked = fontScale >= STACKED_FROM) {
                // Either field opens the one calendar: a range is one choice.
                KozmosPickerField(
                    label = startLabel,
                    value = value.start?.format(dates),
                    icon = KozmosPointrIcons.Calendar,
                    onOpen = { setOpen(true, end = false) },
                    chevron = false,
                    status = status,
                    enabled = enabled,
                    readOnly = readOnly,
                    mixed = mixed,
                    mixedLabel = mixedLabel,
                    fieldFocus = startFocus,
                    open = isOpen && !fromEnd,
                    required = required,
                    requiredLabel = requiredLabel,
                    marked = false,
                    labelStyle = endLabelStyle,
                    labelShown = !hideFieldLabels,
                    onOverflow = { tight = true }
                )
                KozmosPickerField(
                    label = endLabel,
                    value = value.end?.format(dates),
                    icon = KozmosPointrIcons.Calendar,
                    onOpen = { setOpen(true, end = true) },
                    chevron = false,
                    status = status,
                    enabled = enabled,
                    readOnly = readOnly,
                    mixed = mixed,
                    mixedLabel = mixedLabel,
                    fieldFocus = endFocus,
                    open = isOpen && fromEnd,
                    required = required,
                    requiredLabel = requiredLabel,
                    marked = false,
                    labelStyle = endLabelStyle,
                    labelShown = !hideFieldLabels,
                    onOverflow = { tight = true }
                )
            }
            KozmosPickerPopover(
                expanded = shown,
                onDismissRequest = { setOpen(false) },
                paneTitle = label?.takeIf { it.isNotBlank() } ?: chooseDatesLabel
            ) {
                // Mixed (GAP-255), the calendar opens on no range.
                val range = pending ?: if (mixed) KozmosDateRangeValue() else value
                val opened = if (fromEnd) range.end else range.start
                KozmosPickerRangeCalendar(
                    value = range,
                    onValueChange = { next ->
                        pending = next
                        // An end not chosen yet is empty, as the web's field is.
                        trackEvent(
                            KozmosAnalyticsEvent(
                                component = "DateRangePicker", eventName = "date_range_changed",
                                properties = mapOf("start" to next.start?.toString().orEmpty(), "end" to next.end?.toString().orEmpty())
                            )
                        )
                        onValueChange(next)
                        if (next.end != null) setOpen(false)
                    },
                    // The keyboard starts on the day of the field it opened from.
                    startDay = opened,
                    months = shownMonths,
                    // One month, the month of the field it opened from.
                    defaultMonth = if (shownMonths == 1) opened?.let(YearMonth::from) else null,
                    min = min,
                    max = max,
                    isDateUnavailable = isDateUnavailable,
                    locale = locale,
                    today = today,
                    previousMonthLabel = previousMonthLabel,
                    nextMonthLabel = nextMonthLabel
                )
            }
        }

        // One reset for the range, under both ends: a range is one choice.
        if (KozmosMixedValue.showsReset(mixed, onResetMixed, enabled, readOnly)) {
            KozmosMixedReset(label = resetMixedLabel, onClick = {
                // Focus goes back to the range's start, as on the web.
                startFocus.requestFocus()
                onResetMixed?.invoke()
            })
        }

        if (expanded) {
            DateRangePreview(
                value = if (mixed) KozmosDateRangeValue() else value,
                mixedLabel = if (mixed) mixedLabel else null,
                dates = dates,
                startLabel = startLabel,
                endLabel = endLabel,
                enabled = enabled
            )
        }

        if (!helperText.isNullOrBlank()) {
            Text(
                text = helperText,
                style = MaterialTheme.typography.bodyMedium,
                color = helperColor
            )
        }
    }
}

/**
 * The range's two fields, 12 apart: side by side in equal halves, or
 * [stacked], each the whole width. One layout for both, so a field keeps its
 * focus when the reader's text size changes under it.
 */
@Composable
private fun RangeEnds(stacked: Boolean, fields: @Composable () -> Unit) {
    Layout(content = fields, modifier = Modifier.fillMaxWidth()) { measurables, constraints ->
        val gap = KozmosDimensions.primitivesLayoutSpacing150.roundToPx()
        val whole = constraints.maxWidth
        // An odd pixel is the end's, as a Row's weights give it.
        val half = ((whole - gap) / 2).coerceAtLeast(0)
        val widths = when {
            !constraints.hasBoundedWidth -> List(2) { Constraints.Infinity }
            stacked -> List(2) { whole }
            else -> listOf(half, (whole - gap - half).coerceAtLeast(0))
        }
        val (start, end) = measurables.mapIndexed { index, field ->
            field.measure(Constraints(maxWidth = widths[index]))
        }
        if (stacked) {
            layout(maxOf(start.width, end.width), start.height + gap + end.height) {
                start.placeRelative(0, 0)
                end.placeRelative(0, start.height + gap)
            }
        } else {
            layout(start.width + gap + end.width, maxOf(start.height, end.height)) {
                start.placeRelative(0, 0)
                end.placeRelative(start.width + gap, 0)
            }
        }
    }
}

@Composable
private fun DateRangePreview(
    value: KozmosDateRangeValue,
    mixedLabel: String?,
    dates: DateTimeFormatter,
    startLabel: String,
    endLabel: String,
    enabled: Boolean
) {
    val textColor = if (enabled) {
        KozmosInk.Default
    } else {
        KozmosDisabled.Ink
    }
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(KozmosThemeTokens.primitivesColorsBackground0, shape)
            .border(1.dp, KozmosThemeTokens.semanticsBorderInput, shape)
            .padding(KozmosDimensions.primitivesLayoutSpacing150),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100)
    ) {
        // The range as a dash joins it, a missing date by its field's label:
        // it wrote a fixed English "Start", "to" and "End".
        Text(
            text = mixedLabel ?: "${value.start?.format(dates) ?: startLabel} – ${value.end?.format(dates) ?: endLabel}",
            style = MaterialTheme.typography.bodySmall,
            color = textColor
        )
        Spacer(modifier = Modifier.weight(1f))
    }
}
