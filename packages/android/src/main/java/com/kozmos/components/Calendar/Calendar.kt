package com.kozmos.components.calendar

import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.relocation.BringIntoViewRequester
import androidx.compose.foundation.relocation.bringIntoViewRequester
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusProperties
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.focusTarget
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.InputMode
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEvent
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.isShiftPressed
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalInputModeManager
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.CollectionInfo
import androidx.compose.ui.semantics.CollectionItemInfo
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.collectionInfo
import androidx.compose.ui.semantics.collectionItemInfo
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.disabled
import androidx.compose.ui.semantics.focused
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.requestFocus
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.max
import androidx.compose.ui.unit.sp
import com.kozmos.components.daterangepicker.KozmosDateRangeValue
import com.kozmos.components.icon.KozmosPartMarks
import com.kozmos.components.kozmosFocusRing
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import java.time.LocalDate
import java.time.YearMonth
import java.util.Locale
import kotlinx.coroutines.launch

/**
 * A month grid, one month or two side by side, to choose a day in: Kozmos's
 * own calendar, drawn and behaving as React's `Calendar` with
 * `mode="single"` (decision 258, which replaced the Material date picker
 * decision 106 had drawn here). It draws no surface: DatePicker opens it in
 * Kozmos's Popover, and a page can set it on a Card.
 *
 * Controlled, as Compose's state is hoisted: [value] is the day drawn as
 * chosen, null for none, and [onValueChange] is called each time a day is
 * chosen, the chosen one included, as React's is. A day can be chosen only
 * on or after [min], on or before [max], and when [isDateUnavailable] is not
 * true of it; such a day can still be reached and read, and the months stop
 * at the bounds. [readOnly]: the days are reached and read, and nothing is
 * chosen. [disabled]: nothing can be chosen or reached, and every day is grey (decision 301).
 *
 * [months] shows one month or two, 12 apart, side by side where there is
 * room and stacked where there is not, as React's wrap; where even one is
 * wider than its room (the largest font scales), they scroll sideways. The
 * first month shown is [month] (controlled) or the calendar's own, starting
 * at [defaultMonth], else the value's month, else today's; [onMonthChange]
 * hears each new one. [today] is the day drawn as today, by default the
 * device's.
 *
 * [locale] (else the app's) names the months, the weekdays and the days and
 * picks the first day of the week, as React's `Intl` does; the grid is
 * Gregorian, as React's, so a locale whose own calendar is another shows the
 * Gregorian months in its own words and digits.
 *
 * TalkBack reads each month's title as a heading, then a grid of weeks, a
 * day at a time: each day by its full date, with the locale's word for
 * today after today's, chosen days selected, closed days disabled; read
 * only, the days are text. A new month is announced. With a keyboard the
 * days are one focus stop, the grid of the month that holds the keyboard's
 * day, which Tab reaches as React's DOM orders it: after that month's
 * header, so after the month buttons on the last month, and the focus
 * follows the day to the other month. The arrows move a day or a week
 * (as the layout reads, so mirrored right to left), Home and End to the
 * week's ends, Page Up and Page Down a month, with Shift a year, and Enter
 * or Space chooses; [autoFocus] focuses it. React's ring marks the
 * keyboard's day only while the keyboard is in use, as `:focus-visible`; a
 * day a key moves to out of view (the largest font scales) is scrolled into
 * view, as a browser scrolls a focused day into view.
 */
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
    readOnly: Boolean = false,
    months: Int = 1,
    month: YearMonth? = null,
    defaultMonth: YearMonth? = null,
    onMonthChange: ((YearMonth) -> Unit)? = null,
    today: LocalDate? = null,
    autoFocus: Boolean = false,
    previousMonthLabel: String = "Previous month",
    nextMonthLabel: String = "Next month"
) {
    CalendarCore(
        range = false, single = value, start = null, end = null,
        onChoose = { day, _ -> onValueChange(day) },
        modifier = modifier, min = min, max = max, isDateUnavailable = isDateUnavailable, locale = locale,
        disabled = disabled, readOnly = readOnly, months = months, month = month, defaultMonth = defaultMonth,
        onMonthChange = onMonthChange, today = today, autoFocus = autoFocus,
        previousMonthLabel = previousMonthLabel, nextMonthLabel = nextMonthLabel
    )
}

/**
 * Days in a range, as React's `Calendar` with `mode="range"`: the two ends
 * theme/500 and the days between theme/100. [onValueChange] is called with
 * the start alone when a first day is chosen, and with both ends, in order,
 * when the second is, before the first or after it; the next choice starts
 * again. While a range has only its start, the day under the pointer or the
 * keyboard's day shows where it would end. The rest is the single
 * calendar's.
 */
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
    readOnly: Boolean = false,
    months: Int = 1,
    month: YearMonth? = null,
    defaultMonth: YearMonth? = null,
    onMonthChange: ((YearMonth) -> Unit)? = null,
    today: LocalDate? = null,
    autoFocus: Boolean = false,
    previousMonthLabel: String = "Previous month",
    nextMonthLabel: String = "Next month"
) {
    CalendarCore(
        range = true, single = null, start = value.start, end = value.end,
        onChoose = { start, end -> onValueChange(KozmosDateRangeValue(start, end)) },
        modifier = modifier, min = min, max = max, isDateUnavailable = isDateUnavailable, locale = locale,
        disabled = disabled, readOnly = readOnly, months = months, month = month, defaultMonth = defaultMonth,
        onMonthChange = onMonthChange, today = today, autoFocus = autoFocus,
        previousMonthLabel = previousMonthLabel, nextMonthLabel = nextMonthLabel
    )
}

/**
 * The range calendar a range picker opens, the keyboard starting on
 * [startDay] where it is shown: opened from the end's field, the end, as
 * React's focuses `[data-day=end]`.
 */
@Composable
internal fun KozmosPickerRangeCalendar(
    value: KozmosDateRangeValue,
    onValueChange: (KozmosDateRangeValue) -> Unit,
    startDay: LocalDate?,
    months: Int,
    defaultMonth: YearMonth?,
    min: LocalDate?,
    max: LocalDate?,
    isDateUnavailable: ((LocalDate) -> Boolean)?,
    locale: Locale?,
    today: LocalDate?,
    previousMonthLabel: String,
    nextMonthLabel: String
) {
    CalendarCore(
        range = true, single = null, start = value.start, end = value.end,
        onChoose = { start, end -> onValueChange(KozmosDateRangeValue(start, end)) },
        modifier = Modifier, min = min, max = max, isDateUnavailable = isDateUnavailable, locale = locale,
        disabled = false, readOnly = false, months = months, month = null, defaultMonth = defaultMonth,
        onMonthChange = null, today = today, autoFocus = true,
        previousMonthLabel = previousMonthLabel, nextMonthLabel = nextMonthLabel, startDay = startDay
    )
}

/**
 * The calendar's sizes, React's `owned-calendar.css`: a 36 day in one month
 * and a 40 day in a range, with the Control corner; a 32 header and 32 month
 * buttons with a 16 chevron; a 20 weekday row 4 above the weeks' spacing; 8
 * between the header and the weekdays; months 12 apart. What React writes in
 * rems is written here in sp, so it grows with the font scale; its pixels
 * stay dp. Android is touch first, so React's `@media (pointer: coarse)`
 * rule holds (GAP-313): each day and month button keeps a 44 target, and
 * the space between them grows until neighbouring targets meet: one month's
 * 36 days are 8 apart, a range's 40 keep 4, and the month buttons are 12
 * apart.
 */
internal data class CalendarMetrics(
    val day: Dp,
    val gap: Dp,
    val header: Dp,
    val navButton: Dp,
    val navIcon: Dp,
    val navGap: Dp,
    val weekdayRow: Dp
) {
    /** A month's width: seven days and the six spaces between them. */
    val monthWidth: Dp get() = day * 7 + gap * 6

    companion object {
        val px: Dp = KozmosDimensions.primitivesLayoutSpacing50
        val headerGap: Dp = KozmosDimensions.primitivesLayoutSpacing100
        val monthGap: Dp = KozmosDimensions.primitivesLayoutSpacing150

        /** The sizes for one rem, 16sp in dp at the font scale. */
        fun of(range: Boolean, rem: Dp): CalendarMetrics {
            val day = rem * if (range) 2.5f else 2.25f
            val tap = rem * 2.75f
            return CalendarMetrics(
                day = day,
                gap = max(px, tap - day),
                header = rem * 2,
                navButton = rem * 2,
                navIcon = rem,
                navGap = max(px, tap - rem * 2),
                weekdayRow = rem * 1.25f
            )
        }
    }
}

/**
 * How a day is filled and inked, React's cascade: today background/100 at
 * rest; under the pointer or the finger the hover fill, unless it is closed,
 * chosen or in the range; the range's days theme/100; a chosen day and a
 * range's ends theme/500 under the themed button's words (decision 59). A
 * closed day is foreground/400, the closed rule after the chosen one. In a
 * disabled calendar every day is in the disabled ink (decision 301), a chosen
 * one on the disabled fill and a range's days a step paler; today's own fill
 * is that same grey, so there it is a day as any other.
 */
internal enum class CalendarDayFill { None, Today, Hover, Band, Chosen, OffBand, OffChosen }
internal enum class CalendarDayInk { Text, Muted, OnChosen, Off }

internal fun calendarDayFill(selected: Boolean, inRange: Boolean, today: Boolean, hovered: Boolean, closed: Boolean, disabled: Boolean) = when {
    disabled -> if (selected) CalendarDayFill.OffChosen else if (inRange) CalendarDayFill.OffBand else CalendarDayFill.None
    selected -> CalendarDayFill.Chosen
    inRange -> CalendarDayFill.Band
    hovered && !closed -> CalendarDayFill.Hover
    today -> CalendarDayFill.Today
    else -> CalendarDayFill.None
}

internal fun calendarDayInk(selected: Boolean, closed: Boolean, disabled: Boolean = false) = when {
    disabled -> CalendarDayInk.Off
    closed -> CalendarDayInk.Muted
    selected -> CalendarDayInk.OnChosen
    else -> CalendarDayInk.Text
}

@Composable
private fun CalendarDayFill.color(): Color = when (this) {
    CalendarDayFill.None -> Color.Transparent
    CalendarDayFill.Today -> KozmosThemeTokens.primitivesColorsBackground100
    CalendarDayFill.Hover -> KozmosThemeTokens.semanticsHoverFill
    CalendarDayFill.Band -> KozmosThemeTokens.primitivesColorsTheme100
    CalendarDayFill.Chosen -> KozmosThemeTokens.primitivesColorsTheme500
    CalendarDayFill.OffBand -> KozmosThemeTokens.primitivesColorsBackground50
    CalendarDayFill.OffChosen -> KozmosDisabled.Fill
}

@Composable
private fun CalendarDayInk.color(): Color = when (this) {
    CalendarDayInk.Text -> KozmosInk.Default
    CalendarDayInk.Muted -> KozmosThemeTokens.primitivesColorsForeground400
    CalendarDayInk.OnChosen -> KozmosThemeTokens.componentsPrimaryButtonsThemedButtonForegroundContentIdle
    CalendarDayInk.Off -> KozmosDisabled.Ink
}

/** The keys the grid takes, as React's. */
private fun calendarKeyOf(key: Key): CalendarKey? = when (key) {
    Key.DirectionLeft -> CalendarKey.Left
    Key.DirectionRight -> CalendarKey.Right
    Key.DirectionUp -> CalendarKey.Up
    Key.DirectionDown -> CalendarKey.Down
    Key.MoveHome -> CalendarKey.Home
    Key.MoveEnd -> CalendarKey.End
    Key.PageUp -> CalendarKey.PageUp
    Key.PageDown -> CalendarKey.PageDown
    else -> null
}

/**
 * Which month's grid the focus is being handed to as the keyboard's day
 * moves there: that grid takes the focus without bringing the months into
 * view again.
 */
private class CalendarHandoff {
    var to: Int? = null
}

@OptIn(ExperimentalFoundationApi::class)
@Composable
private fun CalendarCore(
    range: Boolean,
    single: LocalDate?,
    start: LocalDate?,
    end: LocalDate?,
    onChoose: (LocalDate, LocalDate?) -> Unit,
    modifier: Modifier,
    min: LocalDate?,
    max: LocalDate?,
    isDateUnavailable: ((LocalDate) -> Boolean)?,
    locale: Locale?,
    disabled: Boolean,
    readOnly: Boolean,
    months: Int,
    month: YearMonth?,
    defaultMonth: YearMonth?,
    onMonthChange: ((YearMonth) -> Unit)?,
    today: LocalDate?,
    autoFocus: Boolean,
    previousMonthLabel: String,
    nextMonthLabel: String,
    startDay: LocalDate? = null
) {
    val names = CalendarNames.of(locale ?: LocalConfiguration.current.locales[0] ?: Locale.getDefault())
    val shownMonths = if (months >= 2) 2 else 1
    val todayDay = today ?: remember { LocalDate.now() }
    val base = CalendarModel(
        range = range, months = shownMonths, single = single, start = start, end = end, min = min, max = max,
        today = todayDay, first = YearMonth.from(todayDay), isUnavailable = isDateUnavailable ?: { false }
    )
    val opening = base.openingMonth(defaultMonth)
    var ownMonth by remember { mutableStateOf(opening) }
    // The keyboard starts on [startDay] where it is shown, else as React's tab stop.
    var focusedDay by remember { mutableStateOf(startDay?.takeIf { base.copy(first = month ?: opening).shows(it) }) }
    // Each key that moves the day scrolls it into view.
    var keyMoves by remember { mutableStateOf(0) }
    var pointerDay by remember { mutableStateOf<LocalDate?>(null) }
    // Which month's grid has the keyboard's focus, by its place among the
    // months shown; none, null.
    var focusedGrid by remember { mutableStateOf<Int?>(null) }
    val gridFocused = focusedGrid.let { it != null && it < shownMonths }
    val model = base.copy(
        first = month ?: ownMonth, focusedDay = focusedDay, pointerDay = pointerDay, gridFocused = gridFocused
    )
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    val keyboard = LocalInputModeManager.current.inputMode == InputMode.Keyboard
    // Each month's grid is a focus target of its own, and the one stop is the
    // month that holds the keyboard's day, as React's one day with tabindex 0:
    // after the month's header, so after the month buttons on the last month.
    val gridFocus = remember { List(2) { FocusRequester() } }
    val activeGrid = YearMonth.from(model.activeDay)
        .let { (it.year - model.first.year) * 12 + it.monthValue - model.first.monthValue }
        .coerceIn(0, shownMonths - 1)
    val handoff = remember { CalendarHandoff() }
    val trackEvent = LocalKozmosAnalytics.current
    val monthsInView = remember { BringIntoViewRequester() }
    val scope = rememberCoroutineScope()

    fun setFirstMonth(next: YearMonth) {
        if (next == model.first) return
        ownMonth = next
        onMonthChange?.invoke(next)
    }

    fun choose(day: LocalDate) {
        val choice = model.choosing(day, disabled, readOnly) ?: return
        focusedDay = day
        val (from, to) = choice
        trackEvent(
            if (range) KozmosAnalyticsEvent(component = "Calendar", eventName = "date_range_changed", properties = listOfNotNull("start" to from.toString(), to?.let { "end" to it.toString() }).toMap())
            else KozmosAnalyticsEvent(component = "Calendar", eventName = "date_selected", properties = mapOf("value" to from.toString()))
        )
        onChoose(from, to)
    }

    // A day tapped or clicked takes the keyboard's day, chosen or not, as
    // React's grid sets it before it chooses: a closed or a read-only day
    // too. Disabled, nothing.
    fun reach(day: LocalDate) {
        if (!disabled) focusedDay = day
    }

    // A key on a month's grid. Only while a grid itself has focus, as React
    // handles them on its table alone: a key on a focused month button is the
    // button's (Space, which a clickable does not take, chose the day; the
    // arrows moved it). The focus is read as the key comes, not as composed.
    fun onGridKey(event: KeyEvent): Boolean {
        if (disabled || focusedGrid == null || event.type != KeyEventType.KeyDown) return false
        return when (event.key) {
            Key.Enter, Key.NumPadEnter, Key.Spacebar -> {
                choose(model.activeDay)
                true
            }
            else -> {
                val key = calendarKeyOf(event.key) ?: return false
                val (next, day) = model.pressing(key, event.isShiftPressed, names.firstDay, rtl)
                setFirstMonth(next)
                focusedDay = day
                // The keyboard moved last: its day shows where a range would end,
                // and is brought into view.
                pointerDay = null
                keyMoves++
                true
            }
        }
    }

    // Month [offset]'s grid: the keyboard's stop while it holds the
    // keyboard's day, and while it still has the focus, until the focus
    // follows the day to the other month (a focused target that stops taking
    // focus clears the whole window's). A focus target and what `focusable`
    // says of it, without `focusable`'s bringing the grid alone into view: the
    // months are brought into view as the focus comes to them, as they were
    // while they were one focus target.
    fun grid(offset: Int): Modifier {
        if (disabled) return Modifier
        val takes = offset == activeGrid || offset == focusedGrid
        val focusedHere = gridFocused && offset == focusedGrid
        return Modifier
            .focusProperties { canFocus = takes }
            .focusRequester(gridFocus[offset])
            .onFocusChanged { state ->
                if (state.isFocused) {
                    val handed = handoff.to == offset
                    handoff.to = null
                    focusedGrid = offset
                    if (!handed) scope.launch { monthsInView.bringIntoView() }
                } else if (focusedGrid == offset) {
                    focusedGrid = null
                }
            }
            .onKeyEvent { onGridKey(it) }
            .semantics {
                focused = focusedHere
                requestFocus {
                    if (takes) gridFocus[offset].requestFocus()
                    takes
                }
            }
            .focusTarget()
    }

    val rem = with(LocalDensity.current) { 16.sp.toDp() }
    val metrics = CalendarMetrics.of(range, rem)

    BoxWithConstraints(modifier) {
        val sideBySide = shownMonths == 2 && maxWidth >= metrics.monthWidth * 2 + CalendarMetrics.monthGap
        val fits = maxWidth >= metrics.monthWidth
        // The days are reached with the keys on their month's grid, the
        // month buttons with Tab.
        val keys = Modifier
            .bringIntoViewRequester(monthsInView)
            .then(if (fits) Modifier else Modifier.horizontalScroll(rememberScrollState()))
        val each: @Composable () -> Unit = {
            for (offset in 0 until shownMonths) {
                CalendarMonth(
                    month = model.first.plusMonths(offset.toLong()),
                    showsButtons = offset == shownMonths - 1,
                    grid = grid(offset),
                    model = model,
                    names = names,
                    metrics = metrics,
                    disabled = disabled,
                    readOnly = readOnly,
                    // Drawn for a keyboard, as React's focus-visible ring: a
                    // calendar opened by touch takes focus and shows none.
                    ringShown = gridFocused && keyboard,
                    keyMoves = keyMoves,
                    previousMonthLabel = previousMonthLabel,
                    nextMonthLabel = nextMonthLabel,
                    choose = ::choose,
                    reach = ::reach,
                    step = { by ->
                        val (next, day) = model.stepping(by)
                        setFirstMonth(next)
                        focusedDay = day
                    },
                    point = { day, inside ->
                        if (range) {
                            if (inside) pointerDay = day else if (pointerDay == day) pointerDay = null
                        }
                    }
                )
            }
        }
        if (sideBySide) {
            Row(keys, horizontalArrangement = Arrangement.spacedBy(CalendarMetrics.monthGap)) { each() }
        } else {
            Column(keys, verticalArrangement = Arrangement.spacedBy(CalendarMetrics.monthGap)) { each() }
        }
        // Here, where the grids are composed: BoxWithConstraints composes its
        // content as it measures, after the calendar's own effects.
        LaunchedEffect(Unit) {
            if (autoFocus && !disabled) runCatching { gridFocus[activeGrid].requestFocus() }
        }
        // A key that moves the keyboard's day to the other month hands the
        // focus to that month's grid, as React's focus follows the day's
        // button from one table to the other.
        LaunchedEffect(activeGrid, focusedGrid) {
            val holding = focusedGrid?.takeIf { it < shownMonths } ?: return@LaunchedEffect
            if (holding != activeGrid) {
                handoff.to = activeGrid
                runCatching { gridFocus[activeGrid].requestFocus() }
            }
        }
    }
}

/**
 * One month: its title and, on the last month, the month buttons; 8 under
 * them, the weekdays and six weeks, the grid that [grid] makes a focus
 * target.
 */
@Composable
private fun CalendarMonth(
    month: YearMonth,
    showsButtons: Boolean,
    grid: Modifier,
    model: CalendarModel,
    names: CalendarNames,
    metrics: CalendarMetrics,
    disabled: Boolean,
    readOnly: Boolean,
    ringShown: Boolean,
    keyMoves: Int,
    previousMonthLabel: String,
    nextMonthLabel: String,
    choose: (LocalDate) -> Unit,
    reach: (LocalDate) -> Unit,
    step: (Long) -> Unit,
    point: (LocalDate, Boolean) -> Unit
) {
    val days = calendarMonthGrid(month, names.firstDay)
    Column(Modifier.width(metrics.monthWidth), verticalArrangement = Arrangement.spacedBy(CalendarMetrics.headerGap)) {
        Row(
            Modifier.heightIn(min = metrics.header),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100)
        ) {
            Text(
                text = names.title(month),
                style = MaterialTheme.typography.bodyMedium,
                fontWeight = FontWeight.Medium,
                color = if (disabled) KozmosDisabled.Ink else KozmosInk.Default,
                modifier = Modifier
                    .weight(1f)
                    // A heading, and a new month is said, as React's polite live title.
                    .semantics {
                        heading()
                        liveRegion = LiveRegionMode.Polite
                    }
            )
            if (showsButtons) {
                Row(horizontalArrangement = Arrangement.spacedBy(metrics.navGap)) {
                    CalendarMonthButton(KozmosPartMarks.ChevronBack, previousMonthLabel, metrics, enabled = !disabled && model.canGoBack) { step(-1) }
                    CalendarMonthButton(KozmosPartMarks.ChevronForward, nextMonthLabel, metrics, enabled = !disabled && model.canGoForward) { step(1) }
                }
            }
        }
        Column(
            verticalArrangement = Arrangement.spacedBy(metrics.gap),
            // Each month is a grid of six weeks by seven days.
            modifier = Modifier
                .semantics { collectionInfo = CollectionInfo(rowCount = 6, columnCount = 7) }
                .then(grid)
        ) {
            // Every day's name says its weekday, so the columns' names are not said here.
            Row(
                Modifier
                    .padding(bottom = CalendarMetrics.px)
                    .clearAndSetSemantics { },
                horizontalArrangement = Arrangement.spacedBy(metrics.gap)
            ) {
                names.weekdays.forEach { weekday ->
                    Box(Modifier.size(metrics.day, metrics.weekdayRow), contentAlignment = Alignment.Center) {
                        Text(
                            text = weekday,
                            style = MaterialTheme.typography.bodySmall,
                            color = KozmosThemeTokens.primitivesColorsForeground400,
                            maxLines = 1,
                            softWrap = false
                        )
                    }
                }
            }
            for (week in 0 until 6) {
                Row(horizontalArrangement = Arrangement.spacedBy(metrics.gap)) {
                    for (column in 0 until 7) {
                        CalendarDay(
                            cell = model.cell(days[week * 7 + column], month, disabled),
                            row = week,
                            column = column,
                            names = names,
                            metrics = metrics,
                            disabled = disabled,
                            readOnly = readOnly,
                            ringShown = ringShown,
                            keyMoves = keyMoves,
                            choose = choose,
                            reach = reach,
                            point = point
                        )
                    }
                }
            }
        }
    }
}

/** A day: another month's, drawn for the eye only, or one that says its full date and its state. */
@OptIn(ExperimentalFoundationApi::class)
@Composable
private fun CalendarDay(
    cell: CalendarCell,
    row: Int,
    column: Int,
    names: CalendarNames,
    metrics: CalendarMetrics,
    disabled: Boolean,
    readOnly: Boolean,
    ringShown: Boolean,
    keyMoves: Int,
    choose: (LocalDate) -> Unit,
    reach: (LocalDate) -> Unit,
    point: (LocalDate, Boolean) -> Unit
) {
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
    if (cell.outside) {
        Box(Modifier.size(metrics.day).clearAndSetSemantics { }, contentAlignment = Alignment.Center) {
            Text(
                text = names.number(cell.day),
                style = MaterialTheme.typography.bodyMedium,
                color = if (disabled) KozmosDisabled.Ink else KozmosThemeTokens.primitivesColorsForeground400,
                maxLines = 1
            )
        }
        return
    }
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val hovered by interaction.collectIsHoveredAsState()
    LaunchedEffect(hovered) { point(cell.day, hovered) }
    // The keyboard's day, once a key has moved it, scrolled into view: the
    // month's own scroller sideways, the panel's down.
    val inView = remember { BringIntoViewRequester() }
    LaunchedEffect(keyMoves, cell.active) {
        if (keyMoves > 0 && cell.active) inView.bringIntoView()
    }
    val fill = calendarDayFill(cell.ends, cell.inRange, cell.today, hovered || (pressed && !readOnly), cell.closed, disabled)
    val ink = calendarDayInk(cell.ends, cell.closed, disabled)
    val name = if (cell.today) "${names.full(cell.day)}, ${names.today}" else names.full(cell.day)
    Box(
        Modifier
            .size(metrics.day)
            .bringIntoViewRequester(inView)
            .kozmosFocusRing(ringShown && cell.active, shape)
            .clip(shape)
            .background(fill.color())
            .hoverable(interaction, enabled = !disabled)
            // The grid takes the keyboard's focus; a day is reached with its keys.
            .focusProperties { canFocus = false }
            .then(
                if (readOnly && !disabled) {
                    Modifier
                } else {
                    Modifier.clickable(
                        interactionSource = interaction,
                        indication = null,
                        enabled = !disabled && !cell.closed,
                        role = Role.Button
                    ) { choose(cell.day) }
                }
            )
            // A closed or read-only day takes no press, and is read so, but a
            // tap on it takes the keyboard's day, as React's grid does: a
            // gesture of its own, which TalkBack is not offered. Inside the
            // clickable, so it has the tap first: a closed day's clickable,
            // disabled, still takes the finger's down, and a detector outside
            // it saw no tap.
            .then(
                if (!disabled && (readOnly || cell.closed)) {
                    Modifier.pointerInput(cell.day) { detectTapGestures(onTap = { reach(cell.day) }) }
                } else {
                    Modifier
                }
            )
            .semantics(mergeDescendants = true) {
                contentDescription = name
                if (cell.selected) selected = true
                if (cell.closed && readOnly) disabled()
                collectionItemInfo = CollectionItemInfo(row, 1, column, 1)
            },
        contentAlignment = Alignment.Center
    ) {
        Text(
            text = names.number(cell.day),
            style = MaterialTheme.typography.bodyMedium,
            color = ink.color(),
            textAlign = TextAlign.Center,
            maxLines = 1,
            overflow = TextOverflow.Clip,
            modifier = Modifier.clearAndSetSemantics { }
        )
    }
}

/**
 * A month button: a 32 square, its chevron in full ink, on the hover fill under
 * the pointer or the finger, as React's. At its limit, or in a disabled
 * calendar, the chevron alone is in the grey of a day that cannot be chosen,
 * with no plate; the days' ring while the keyboard has it.
 */
@Composable
private fun CalendarMonthButton(icon: ImageVector, label: String, metrics: CalendarMetrics, enabled: Boolean, onClick: () -> Unit) {
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val hovered by interaction.collectIsHoveredAsState()
    val focused by interaction.collectIsFocusedAsState()
    val keyboard = LocalInputModeManager.current.inputMode == InputMode.Keyboard
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
    Box(
        Modifier
            .size(metrics.navButton)
            // The days' ring, as React's `.kozmos-calendar-nav-button:focus-visible`:
            // while the button has the keyboard's focus.
            .kozmosFocusRing(focused && keyboard, shape)
            .clip(shape)
            .background(if (enabled && (pressed || hovered)) KozmosThemeTokens.semanticsHoverFill else Color.Transparent)
            .hoverable(interaction, enabled = enabled)
            .clickable(interactionSource = interaction, indication = null, enabled = enabled, role = Role.Button, onClick = onClick)
            .semantics { contentDescription = label },
        contentAlignment = Alignment.Center
    ) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = if (enabled) KozmosInk.Default else KozmosDisabled.Ink,
            modifier = Modifier.size(metrics.navIcon)
        )
    }
}

@Preview(showBackground = true)
@Composable
private fun KozmosCalendarPreview() {
    KozmosMaterialTheme {
        KozmosCalendar(
            value = LocalDate.of(2026, 5, 25),
            onValueChange = {},
            today = LocalDate.of(2026, 5, 22),
            modifier = Modifier.padding(12.dp)
        )
    }
}

@Preview(showBackground = true, widthDp = 700)
@Composable
private fun KozmosCalendarRangePreview() {
    KozmosMaterialTheme {
        KozmosCalendar(
            value = KozmosDateRangeValue(LocalDate.of(2026, 5, 27), LocalDate.of(2026, 6, 3)),
            onValueChange = {},
            months = 2,
            today = LocalDate.of(2026, 5, 22),
            modifier = Modifier.padding(12.dp)
        )
    }
}
