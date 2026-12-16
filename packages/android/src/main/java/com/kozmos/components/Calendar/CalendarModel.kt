package com.kozmos.components.calendar

import android.icu.text.DateFormat
import android.icu.text.NumberFormat
import android.icu.text.RelativeDateTimeFormatter
import android.icu.util.GregorianCalendar
import android.icu.util.ULocale
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.YearMonth
import java.time.ZoneOffset
import java.util.Date
import java.util.Locale
import android.icu.util.Calendar as IcuCalendar
import android.icu.util.TimeZone as IcuTimeZone

/**
 * React's calendar recipe (`packages/react/src/recipes/calendar.ts`) in
 * Kotlin, for [KozmosCalendar] and the pickers that open it (decision 258):
 * a day is a [LocalDate], a month a [YearMonth], in the ISO (Gregorian)
 * calendar React's grid keeps whatever the locale's own.
 */

/** The keys that move the calendar's day, as the WAI-ARIA grid's. */
internal enum class CalendarKey { Left, Right, Up, Down, Home, End, PageUp, PageDown }

/** The 42 days a month's grid shows: six weeks from its first week's start. */
internal fun calendarMonthGrid(month: YearMonth, firstDay: DayOfWeek): List<LocalDate> {
    val first = month.atDay(1)
    val back = (first.dayOfWeek.value - firstDay.value + 7) % 7
    val start = first.minusDays(back.toLong())
    return List(42) { start.plusDays(it.toLong()) }
}

/** The first day of [from]'s week, the week starting on [firstDay]. */
internal fun calendarWeekStart(from: LocalDate, firstDay: DayOfWeek): LocalDate =
    from.minusDays(((from.dayOfWeek.value - firstDay.value + 7) % 7).toLong())

/**
 * The day a navigation key moves to from [from]: the arrows a day or a week
 * (left and right as the page reads, [rtl]), Home and End the week's ends
 * from the locale's first day, Page Up and Page Down a month, with [shift] a
 * year, on the month's last day where it is shorter. React's
 * `calendarKeyTarget`.
 */
internal fun calendarKeyTarget(key: CalendarKey, shift: Boolean, from: LocalDate, firstDay: DayOfWeek, rtl: Boolean): LocalDate {
    val back = if (rtl) 1L else -1L
    return when (key) {
        CalendarKey.Left -> from.plusDays(back)
        CalendarKey.Right -> from.minusDays(back)
        CalendarKey.Up -> from.minusDays(7)
        CalendarKey.Down -> from.plusDays(7)
        CalendarKey.Home -> calendarWeekStart(from, firstDay)
        CalendarKey.End -> calendarWeekStart(from, firstDay).plusDays(6)
        CalendarKey.PageUp -> from.minusMonths(if (shift) 12 else 1)
        CalendarKey.PageDown -> from.plusMonths(if (shift) 12 else 1)
    }
}

/**
 * The range after [day] is chosen, as React's: the start alone when there is
 * none or both ends are chosen; else both ends, in order, whichever was
 * chosen first.
 */
internal fun calendarRangeAfter(start: LocalDate?, end: LocalDate?, day: LocalDate): Pair<LocalDate, LocalDate?> {
    if (start == null || end != null) return day to null
    return if (day.isBefore(start)) day to start else start to day
}

/**
 * What a calendar names in its locale, formatted as React's `calendarNames`
 * formats them with `Intl.DateTimeFormat` (`calendar: "gregory"`, in UTC),
 * and with ICU, which Intl is built on: the month as `{ month: "long", year:
 * "numeric" }` ("May 2026"), a day as `{ dateStyle: "full" }` ("Monday, May
 * 25, 2026"), a weekday as `{ weekday: "short" }` ("Mon", German "Mo"), a
 * day's number without grouping, all in the locale's own digits (Egyptian
 * Arabic's "٢٥"). The first day of the week is the locale's (en-US Sunday,
 * de-DE Monday, ar-EG Saturday). A locale whose own calendar is another
 * (Thai's Buddhist, Saudi Arabic's Islamic) is named in the Gregorian
 * calendar, as React's grid is.
 */
internal class CalendarNames(val locale: Locale) {
    private val gregorian: ULocale = ULocale.forLocale(locale).setKeywordValue("calendar", "gregorian")
    private val utc: IcuTimeZone = IcuTimeZone.getTimeZone("UTC")

    val firstDay: DayOfWeek = IcuCalendar.getInstance(utc, gregorian).firstDayOfWeek.let { first ->
        // ICU counts Sunday as 1, java.time Monday as 1.
        DayOfWeek.of(((first + 5) % 7) + 1)
    }

    private fun made(format: DateFormat): DateFormat = format.apply {
        calendar = GregorianCalendar(utc, gregorian)
        timeZone = utc
    }

    private val titles = made(DateFormat.getInstanceForSkeleton("yMMMM", gregorian))
    private val fulls = made(DateFormat.getDateInstance(DateFormat.FULL, gregorian))
    private val weekday = made(DateFormat.getInstanceForSkeleton("EEE", gregorian))
    private val numbers = NumberFormat.getInstance(gregorian).apply { isGroupingUsed = false }

    private fun at(day: LocalDate): Date = Date.from(day.atStartOfDay(ZoneOffset.UTC).toInstant())

    /** The weekdays' short names, from the first day of the week. */
    val weekdays: List<String> = List(7) { weekday.format(at(calendarWeekStart(LocalDate.of(2026, 5, 20), firstDay).plusDays(it.toLong()))) }

    /** The locale's own word for today, said after today's date. */
    val today: String = RelativeDateTimeFormatter.getInstance(gregorian)
        .format(RelativeDateTimeFormatter.Direction.THIS, RelativeDateTimeFormatter.AbsoluteUnit.DAY)

    fun title(month: YearMonth): String = titles.format(at(month.atDay(1)))
    fun full(day: LocalDate): String = fulls.format(at(day))
    fun number(day: LocalDate): String = numbers.format(day.dayOfMonth.toLong())

    companion object {
        private val made = HashMap<Locale, CalendarNames>()

        /** The names for [locale], made once. */
        @Synchronized fun of(locale: Locale): CalendarNames = made.getOrPut(locale) { CalendarNames(locale) }
    }
}

/**
 * What a day draws and says, from React's `Calendar`: a neighbouring month's
 * day is drawn for the eye only; a day in the month says its full date and
 * whether it is chosen ([selected], React's `aria-selected`: the chosen day,
 * or a chosen range's every day), an end of the range ([ends], drawn
 * theme/500), between the ends ([inRange], drawn theme/100, the pointer's or
 * the keyboard's end too while a range has only its start), today, or closed
 * (out of bounds or unavailable, and not while the calendar is disabled).
 * [active] is the day that takes the keyboard's focus.
 */
internal data class CalendarCell(
    val day: LocalDate,
    val outside: Boolean,
    val selected: Boolean,
    val ends: Boolean,
    val inRange: Boolean,
    val today: Boolean,
    val closed: Boolean,
    val active: Boolean
)

/**
 * React's Calendar without its drawing: which days are shown and how, which
 * day takes focus, and where a key, a month button or a choice leads.
 */
internal data class CalendarModel(
    val range: Boolean,
    val months: Int,
    val single: LocalDate? = null,
    val start: LocalDate? = null,
    val end: LocalDate? = null,
    val min: LocalDate? = null,
    val max: LocalDate? = null,
    val today: LocalDate,
    /** The first month shown. */
    val first: YearMonth,
    /** The day the keyboard last reached, while shown. */
    val focusedDay: LocalDate? = null,
    /** The day under the pointer, which shows where a range would end. */
    val pointerDay: LocalDate? = null,
    val gridFocused: Boolean = false,
    val isUnavailable: (LocalDate) -> Boolean = { false }
) {
    /** Out of bounds, or a day the product closes. */
    fun unavailable(day: LocalDate): Boolean =
        (min != null && day.isBefore(min)) || (max != null && day.isAfter(max)) || isUnavailable(day)

    private val lowMonth: YearMonth? get() = min?.let(YearMonth::from)

    /** The first month shown can be no later than leaves the last one on the latest day's month. */
    private val highMonth: YearMonth? get() = max?.let { YearMonth.from(it).minusMonths((months - 1).toLong()) }

    fun clampMonth(month: YearMonth): YearMonth {
        var clamped = month
        highMonth?.let { if (clamped.isAfter(it)) clamped = it }
        lowMonth?.let { if (clamped.isBefore(it)) clamped = it }
        return clamped
    }

    /** The month a calendar opens on: [defaultMonth], else the value's, else today's, within the bounds. */
    fun openingMonth(defaultMonth: YearMonth?): YearMonth =
        clampMonth(defaultMonth ?: YearMonth.from(single ?: start ?: end ?: today))

    val firstShown: LocalDate get() = first.atDay(1)
    val lastShown: LocalDate get() = first.plusMonths((months - 1).toLong()).atEndOfMonth()

    fun shows(day: LocalDate?): Boolean = day != null && !day.isBefore(firstShown) && !day.isAfter(lastShown)

    /**
     * The day that takes focus: the one the keyboard last reached, while it is
     * shown; else the chosen day, the range's start, today, or the first
     * month's first day; never outside the bounds.
     */
    val activeDay: LocalDate
        get() {
            var day = listOf(focusedDay, single, start, today).firstOrNull { shows(it) } ?: firstShown
            min?.let { if (day.isBefore(it)) day = it }
            max?.let { if (day.isAfter(it)) day = it }
            return day
        }

    /** While a range has a start and no end, the day under the pointer or the focus shows where it would end. */
    val previewEnd: LocalDate?
        get() = if (!range || start == null || end != null) null else pointerDay ?: if (gridFocused) activeDay else null

    val canGoBack: Boolean get() = lowMonth?.let { first.isAfter(it) } ?: true
    val canGoForward: Boolean get() = highMonth?.let { first.isBefore(it) } ?: true

    fun cell(day: LocalDate, month: YearMonth, disabled: Boolean): CalendarCell {
        if (YearMonth.from(day) != month) {
            return CalendarCell(day, outside = true, selected = false, ends = false, inRange = false,
                today = false, closed = false, active = false)
        }
        val ends = if (range) day == start || day == end else day == single
        val low = start?.let { s -> listOfNotNull(s, end ?: previewEnd).min() }
        val high = start?.let { s -> listOfNotNull(s, end ?: previewEnd).max() }
        val between = range && low != null && high != null && !day.isBefore(low) && !day.isAfter(high)
        val chosen = range && start != null && end != null && !day.isBefore(start) && !day.isAfter(end)
        return CalendarCell(
            day = day,
            outside = false,
            selected = chosen || ends,
            ends = ends,
            inRange = between && !ends,
            today = day == today,
            closed = !disabled && unavailable(day),
            active = !disabled && day == activeDay
        )
    }

    /** What a choice of [day] makes, or null where it is refused: disabled, read only, or a closed day. */
    fun choosing(day: LocalDate, disabled: Boolean, readOnly: Boolean): Pair<LocalDate, LocalDate?>? {
        if (disabled || readOnly || unavailable(day)) return null
        return if (range) calendarRangeAfter(start, end, day) else day to null
    }

    /** Where focus goes on its way to [day]: the bounds keep it, and the months move to show it. React's `focusDay`. */
    fun moving(to: LocalDate): Pair<YearMonth, LocalDate> {
        var target = to
        min?.let { if (target.isBefore(it)) target = it }
        max?.let { if (target.isAfter(it)) target = it }
        val next = when {
            target.isBefore(firstShown) -> clampMonth(YearMonth.from(target))
            target.isAfter(lastShown) -> clampMonth(YearMonth.from(target).minusMonths((months - 1).toLong()))
            else -> first
        }
        return next to target
    }

    /** A key's move from the day that takes focus. */
    fun pressing(key: CalendarKey, shift: Boolean, firstDay: DayOfWeek, rtl: Boolean): Pair<YearMonth, LocalDate> =
        moving(calendarKeyTarget(key, shift, activeDay, firstDay, rtl))

    /** A month button's move: the months by one, within the bounds, and the day that takes focus with them. */
    fun stepping(by: Long): Pair<YearMonth, LocalDate> = clampMonth(first.plusMonths(by)) to activeDay.plusMonths(by)
}
