package com.kozmos.components.calendar

import android.os.SystemClock
import android.view.KeyEvent
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.requiredWidth
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.InputMode
import androidx.compose.ui.input.InputModeManager
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalInputModeManager
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.Press
import com.kozmos.components.ReadNode
import com.kozmos.components.ReadSemantics
import com.kozmos.components.daterangepicker.KozmosDateRangeValue
import com.kozmos.components.live
import com.kozmos.components.press
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.YearMonth
import java.util.Locale
import kotlin.math.abs

/**
 * KozmosCalendar is React's Calendar (decision 258): its grid, its names,
 * its choices, its bounds, its keys and what TalkBack is told, read here
 * against React's own rules (`packages/react/src/recipes/calendar.ts` and
 * `Calendar.tsx`). Until decision 258 it was Material 3's date picker.
 */
class KozmosCalendarTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val may = { day: Int -> LocalDate.of(2026, 5, day) }
    private val june = { day: Int -> LocalDate.of(2026, 6, day) }

    /** The days TalkBack reads: those placed in a week's row. */
    private fun ReadSemantics.days(): List<ReadNode> = merged.filter { it.collectionItem != null }

    /** The day of May 2026 named [name] in full, as React names it in en-US. */
    private fun ReadSemantics.day(name: String): ReadNode {
        val found = days().filter { it.description == name || it.description?.startsWith("$name,") == true }
        check(found.size == 1) { "expected one day named \"$name\", found ${days().map { it.description }}" }
        return found.single()
    }

    /** One month's grid, its one focus stop: the one node that takes focus and is no button. */
    private fun ReadSemantics.grid(): ReadNode {
        val found = unmerged.filter { it.requestFocus != null && it.role == null }
        check(found.size == 1) { "expected one grid, found ${found.size}: ${found.map { it.description ?: it.texts }}" }
        return found.single()
    }

    @OptIn(ExperimentalComposeUiApi::class)
    private val keyboard = object : InputModeManager {
        override val inputMode = InputMode.Keyboard
        override fun requestInputMode(inputMode: InputMode) = false
    }

    private fun mayDay(day: Int) = "${may(day).dayOfWeek.name.lowercase().replaceFirstChar { it.uppercase() }}, May $day, 2026"

    /** A focus stop of the page's own, before or after the calendar. */
    @Composable private fun Stop(name: String) {
        Box(Modifier.size(8.dp).semantics { contentDescription = name }.focusable())
    }

    /**
     * Where the keyboard's focus is: a stop or a month button by its name, a
     * month's grid by the title over it, and a node that takes focus and
     * says nothing, as the focus target round the months was, as "months".
     */
    private fun ReadSemantics.focusedStop(): String {
        val focused = unmerged.filter { it.focused == true }
        check(focused.size <= 1) { "${focused.size} nodes have the focus: ${focused.map { it.description }}" }
        val node = focused.singleOrNull() ?: return "nothing"
        if (node.collectionColumns != null) {
            val title = merged.filter { it.heading && it.frame.bottom <= node.frame.top }
                .minByOrNull { (node.frame.top - it.frame.bottom) + abs(node.frame.left - it.frame.left) }
            return "${title?.words} grid"
        }
        return node.description ?: "months"
    }

    /**
     * Where the focus goes, [count] times, one way: the Tab key, or Shift
     * and Tab, pressed as a keyboard presses them, which also puts the window
     * in keyboard mode. The host view must have the focus first.
     */
    private suspend fun LiveSemantics.stops(back: Boolean, count: Int): List<String> {
        val seen = mutableListOf<String>()
        repeat(count) {
            key(KeyEvent.KEYCODE_TAB, if (back) KeyEvent.META_SHIFT_ON or KeyEvent.META_SHIFT_LEFT_ON else 0)
            frames(2)
            seen += read().focusedStop()
        }
        return seen
    }

    private suspend fun LiveSemantics.key(code: Int, meta: Int = 0) {
        val now = SystemClock.uptimeMillis()
        view.dispatchKeyEvent(KeyEvent(now, now, KeyEvent.ACTION_DOWN, code, 0, meta))
        view.dispatchKeyEvent(KeyEvent(now, now, KeyEvent.ACTION_UP, code, 0, meta))
        frames(3)
    }

    @Test fun theGridStartsOnTheLocalesFirstDayAndTheKeysMoveAsReacts() {
        val sunday = calendarMonthGrid(YearMonth.of(2026, 5), DayOfWeek.SUNDAY)
        assertEquals(42, sunday.size)
        assertEquals(LocalDate.of(2026, 4, 26), sunday.first())
        assertEquals(june(6), sunday.last())
        assertEquals(LocalDate.of(2026, 4, 27), calendarMonthGrid(YearMonth.of(2026, 5), DayOfWeek.MONDAY).first())
        assertEquals(LocalDate.of(2026, 4, 25), calendarMonthGrid(YearMonth.of(2026, 5), DayOfWeek.SATURDAY).first())

        fun key(key: CalendarKey, from: LocalDate = may(25), shift: Boolean = false, first: DayOfWeek = DayOfWeek.SUNDAY, rtl: Boolean = false) =
            calendarKeyTarget(key, shift, from, first, rtl)
        assertEquals(may(26), key(CalendarKey.Right))
        assertEquals(may(24), key(CalendarKey.Left))
        assertEquals("right to left, the arrows are mirrored", may(24), key(CalendarKey.Right, rtl = true))
        assertEquals(may(26), key(CalendarKey.Left, rtl = true))
        assertEquals(may(18), key(CalendarKey.Up))
        assertEquals(june(1), key(CalendarKey.Down))
        assertEquals(may(24), key(CalendarKey.Home))
        assertEquals(may(30), key(CalendarKey.End))
        assertEquals("a week from Monday", may(25), key(CalendarKey.Home, first = DayOfWeek.MONDAY))
        assertEquals(may(31), key(CalendarKey.End, first = DayOfWeek.MONDAY))
        assertEquals(LocalDate.of(2026, 4, 25), key(CalendarKey.PageUp))
        assertEquals(june(25), key(CalendarKey.PageDown))
        assertEquals(LocalDate.of(2025, 5, 25), key(CalendarKey.PageUp, shift = true))
        assertEquals(LocalDate.of(2027, 5, 25), key(CalendarKey.PageDown, shift = true))
        assertEquals("on the month's last day where it is shorter", LocalDate.of(2026, 2, 28), key(CalendarKey.PageUp, from = LocalDate.of(2026, 3, 31)))
    }

    @Test fun theLocaleNamesTheMonthTheDaysAndTheWeekdays() {
        val us = CalendarNames.of(Locale.US)
        assertEquals(DayOfWeek.SUNDAY, us.firstDay)
        assertEquals("May 2026", us.title(YearMonth.of(2026, 5)))
        assertEquals("Monday, May 25, 2026", us.full(may(25)))
        assertEquals(listOf("Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"), us.weekdays)
        assertEquals("5", us.number(may(5)))
        assertEquals("today", us.today)

        val german = CalendarNames.of(Locale.GERMANY)
        assertEquals(DayOfWeek.MONDAY, german.firstDay)
        assertEquals("Mai 2026", german.title(YearMonth.of(2026, 5)))
        assertEquals("Montag, 25. Mai 2026", german.full(may(25)))
        assertEquals("Mo", german.weekdays.first())

        val arabic = CalendarNames.of(Locale.forLanguageTag("ar-EG"))
        assertEquals(DayOfWeek.SATURDAY, arabic.firstDay)
        assertEquals("the locale's own digits", "٢٥", arabic.number(may(25)))

        // Thai's own calendar is Buddhist; the grid and its names are Gregorian, as React's.
        assertTrue(CalendarNames.of(Locale.forLanguageTag("th-TH")).title(YearMonth.of(2026, 5)).contains("2026"))
    }

    @Test fun oneDayIsChosenEachTimeTheChosenOneToo() {
        var value by mutableStateOf<LocalDate?>(may(25))
        val chosen = mutableListOf<LocalDate>()
        paparazzi.live(content = {
            KozmosMaterialTheme { KozmosCalendar(locale = Locale.US, value = value, onValueChange = { chosen += it; value = it }, today = may(22)) }
        }) {
            frames(2)
            assertEquals(true, read().day(mayDay(25)).selected)
            read().day(mayDay(27)).click!!.invoke()
            frames(3)
            read().day(mayDay(27)).click!!.invoke()
            frames(3)
            assertEquals(listOf(may(27), may(27)), chosen)
            assertEquals(true, read().day(mayDay(27)).selected)
            assertEquals(false, read().day(mayDay(25)).selected == true)
            // A day the host sets is drawn at once; one it refuses is not.
            value = may(12)
            frames(3)
            assertEquals(true, read().day(mayDay(12)).selected)
        }
    }

    @Test fun aRangeIsAStartThenAnEndInOrderThenStartsAgain() {
        var value by mutableStateOf(KozmosDateRangeValue())
        val chosen = mutableListOf<KozmosDateRangeValue>()
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosCalendar(locale = Locale.US, value = value, onValueChange = { chosen += it; value = it }, defaultMonth = YearMonth.of(2026, 5), today = may(1))
            }
        }) {
            frames(2)
            for (day in listOf(21, 25, 3, 1)) {
                read().day(mayDay(day)).click!!.invoke()
                frames(3)
            }
            assertEquals(
                "a start, then both ends in order (rising), a new start, then both ends in order (falling)",
                listOf(
                    KozmosDateRangeValue(may(21), null),
                    KozmosDateRangeValue(may(21), may(25)),
                    KozmosDateRangeValue(may(3), null),
                    KozmosDateRangeValue(may(1), may(3))
                ),
                chosen
            )
            val tree = read()
            assertEquals("each day of a chosen range is selected, as React's aria-selected", listOf(true, true, true), (1..3).map { tree.day(mayDay(it)).selected })
            assertFalse(tree.day(mayDay(4)).selected == true)
        }
    }

    @Test fun aRangesEndIsPreviewedFromThePointerOrTheKeyboard() {
        val open = CalendarModel(range = true, months = 1, start = may(21), today = may(1), first = YearMonth.of(2026, 5))
        assertFalse(open.cell(may(23), YearMonth.of(2026, 5), disabled = false).inRange)
        val pointed = open.copy(pointerDay = may(25))
        assertTrue(pointed.cell(may(23), YearMonth.of(2026, 5), disabled = false).inRange)
        assertFalse("an end is drawn as an end, not the band", pointed.cell(may(21), YearMonth.of(2026, 5), disabled = false).inRange)
        val keyed = open.copy(gridFocused = true, focusedDay = may(18))
        assertTrue("the keyboard's day, before the start", keyed.cell(may(19), YearMonth.of(2026, 5), disabled = false).inRange)
        val ended = open.copy(end = may(22), pointerDay = may(28))
        assertFalse("a range with both ends shows no preview", ended.cell(may(25), YearMonth.of(2026, 5), disabled = false).inRange)
    }

    @Test fun eachDayIsOneElementNamedByItsFullDateInItsWeeksRow() {
        val tree = paparazzi.readSemantics {
            KozmosMaterialTheme { KozmosCalendar(value = may(25), onValueChange = {}, today = may(22), locale = Locale.US) }
        }
        val days = tree.days()
        assertEquals("May's 31 days, the neighbouring months' unsaid", 31, days.size)
        assertEquals("Friday, May 1, 2026", days.first().description)
        assertEquals("the first week's sixth column", 0 to 5, days.first().collectionItem)
        assertEquals("the sixth week's first column", 5 to 0, tree.day(mayDay(31)).collectionItem)
        assertEquals("today says so after its date", "Friday, May 22, 2026, today", tree.day(mayDay(22)).description)
        assertEquals(true, tree.day(mayDay(25)).selected)
        assertTrue(days.all { it.role == Role.Button })
        val grid = tree.unmerged.single { it.collectionColumns != null }
        assertEquals(6 to 7, grid.collectionRows to grid.collectionColumns)
        val title = tree.saying("May 2026")
        assertTrue("the title is a heading", title.heading)
        assertEquals("a new month is said", LiveRegionMode.Polite, title.liveRegion)
        assertTrue("the weekdays are not said: each day's name has its weekday", tree.merged.none { it.words == "Sun" || it.words == "Sat" })
        assertEquals(Role.Button, tree.named("Previous month").role)
        assertEquals(Role.Button, tree.named("Next month").role)
    }

    @Test fun todayIsTheDevicesUnlessItIsSet() {
        val now = LocalDate.now()
        val tree = paparazzi.readSemantics {
            KozmosMaterialTheme { KozmosCalendar(value = null, onValueChange = {}, locale = Locale.US) }
        }
        val name = CalendarNames.of(Locale.US).full(now)
        assertEquals("$name, today", tree.days().single { it.description?.startsWith(name) == true }.description)
    }

    @Test fun theMonthButtonsMoveTheMonthAndStopAtTheBounds() {
        val months = mutableListOf<YearMonth>()
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosCalendar(locale = Locale.US, value = may(25), onValueChange = {}, min = may(18), max = june(12), onMonthChange = { months += it }, today = may(22))
            }
        }) {
            frames(2)
            assertFalse("May holds the earliest day", read().named("Previous month").enabled)
            read().named("Next month").click!!.invoke()
            frames(3)
            assertEquals(listOf(YearMonth.of(2026, 6)), months)
            assertNotNull(read().merged.singleOrNull { it.words == "June 2026" })
            assertFalse("June holds the latest day", read().named("Next month").enabled)
            read().named("Previous month").click!!.invoke()
            frames(3)
            assertEquals(listOf(YearMonth.of(2026, 6), YearMonth.of(2026, 5)), months)
        }
        val bounded = CalendarModel(range = false, months = 2, today = may(1), first = YearMonth.of(2026, 5), max = june(12))
        assertEquals("two months end on the latest day's month", YearMonth.of(2026, 5), bounded.clampMonth(YearMonth.of(2026, 9)))
        assertEquals("the keyboard stops on the latest day", YearMonth.of(2026, 5) to june(12), bounded.moving(june(30)))
    }

    @Test fun closedDaysAreReachedAndReadButNotChosen() {
        val chosen = mutableListOf<LocalDate>()
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosCalendar(locale = Locale.US, value = may(25), onValueChange = { chosen += it }, min = may(18), isDateUnavailable = { it.dayOfWeek.value >= 6 }, today = may(1))
            }
        }) {
            frames(2)
            val tree = read()
            assertFalse("a weekend the product closes", tree.day(mayDay(23)).enabled)
            assertFalse("a day before min", tree.day(mayDay(17)).enabled)
            assertTrue(tree.day(mayDay(22)).enabled)
            tree.day(mayDay(23)).click?.invoke()
            frames(3)
            assertEquals(emptyList<LocalDate>(), chosen)
        }
    }

    @Test fun disabledNothingIsReachedOrChosen() {
        paparazzi.live(content = {
            KozmosMaterialTheme {
                Column {
                    Stop("Before")
                    KozmosCalendar(locale = Locale.US, value = may(25), onValueChange = {}, disabled = true, today = may(1))
                    Stop("After")
                }
            }
        }) {
            frames(2)
            view.requestFocus()
            val tree = read()
            assertTrue("every day and month button is disabled", tree.merged.filter { it.role == Role.Button }.none { it.enabled })
            assertEquals("a keyboard's Tab reaches nothing in it", listOf("Before", "After"), stops(back = false, count = 2))
            assertEquals("the chosen day is still read", true, tree.day(mayDay(25)).selected)
        }
    }

    @Test fun readOnlyDaysAreReadNotChosen() {
        val chosen = mutableListOf<LocalDate>()
        paparazzi.live(content = {
            KozmosMaterialTheme { KozmosCalendar(locale = Locale.US, value = may(25), onValueChange = { chosen += it }, readOnly = true, today = may(1), isDateUnavailable = { it == may(29) }) }
        }) {
            frames(2)
            val tree = read()
            assertTrue("no day offers a press", tree.days().none { it.click != null })
            assertTrue("the days are not disabled: they are read", tree.day(mayDay(27)).enabled)
            assertFalse("a closed day is", tree.day(mayDay(29)).enabled)
            assertEquals(true, tree.day(mayDay(25)).selected)
            assertTrue("the months still move", tree.named("Next month").enabled)
            assertEquals(emptyList<LocalDate>(), chosen)
        }
    }

    @Test fun theKeysMoveTheDayAndChooseIt() {
        var value by mutableStateOf<LocalDate?>(may(25))
        val chosen = mutableListOf<LocalDate>()
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosCalendar(locale = Locale.US, value = value, onValueChange = { chosen += it; value = it }, today = may(1), autoFocus = true)
            }
        }) {
            frames(3)
            assertTrue("autoFocus puts the keyboard on the grid", read().unmerged.any { it.focused == true })
            key(KeyEvent.KEYCODE_DPAD_RIGHT)
            key(KeyEvent.KEYCODE_ENTER)
            key(KeyEvent.KEYCODE_PAGE_DOWN)
            assertNotNull("Page Down shows the next month", read().merged.singleOrNull { it.words == "June 2026" })
            key(KeyEvent.KEYCODE_MOVE_HOME)
            key(KeyEvent.KEYCODE_SPACE)
            key(KeyEvent.KEYCODE_DPAD_DOWN)
            key(KeyEvent.KEYCODE_PAGE_UP, KeyEvent.META_SHIFT_ON)
            key(KeyEvent.KEYCODE_NUMPAD_ENTER)
            assertEquals(listOf(may(26), june(21), LocalDate.of(2025, 6, 28)), chosen)
        }
    }

    /**
     * A key on a focused month button is the button's, as React takes the
     * grid's keys on its table alone. Space, which a clickable does not take,
     * chose the keyboard's day, and the arrows and Page Down moved it, as the
     * keys went on from the button to the months round it (15 Dec 2026).
     */
    @Test fun aKeyOnAMonthButtonIsNotTheGrids() {
        val chosen = mutableListOf<LocalDate>()
        val months = mutableListOf<YearMonth>()
        paparazzi.live(content = {
            CompositionLocalProvider(LocalInputModeManager provides keyboard) {
                KozmosMaterialTheme {
                    KozmosCalendar(
                        locale = Locale.US, value = may(25), onValueChange = { chosen += it },
                        onMonthChange = { months += it }, today = may(1), autoFocus = true
                    )
                }
            }
        }) {
            frames(3)
            assertEquals("autoFocus puts the keyboard on the grid", true, read().grid().focused)
            assertTrue("Next month took no focus", read().named("Next month").requestFocus!!.invoke())
            frames(3)
            assertEquals("the keyboard is on Next month", true, read().named("Next month").focused)
            key(KeyEvent.KEYCODE_SPACE)
            key(KeyEvent.KEYCODE_DPAD_RIGHT)
            key(KeyEvent.KEYCODE_PAGE_DOWN)
            assertEquals("Space on a month button chose the grid's day", emptyList<LocalDate>(), chosen)
            assertEquals("a key on a month button moved the grid's month", emptyList<YearMonth>(), months)
            assertNotNull("May is still shown", read().merged.singleOrNull { it.words == "May 2026" })
            // Back on the grid, the keyboard's day is still the 25th.
            assertTrue("the grid took no focus", read().grid().requestFocus!!.invoke())
            frames(3)
            key(KeyEvent.KEYCODE_ENTER)
            assertEquals("the keyboard's day moved while a month button had focus", listOf(may(25)), chosen)
        }
    }

    /**
     * A tap on a closed day takes the keyboard's day, as React's grid sets it
     * before it refuses the choice: the left arrow goes from Saturday the
     * 23rd, closed, to Friday the 22nd. The keyboard stayed on today, the
     * 1st, and its arrow went to April's 30th.
     */
    @Test fun aTapOnAClosedDayTakesTheKeyboardsDay() {
        val chosen = mutableListOf<LocalDate>()
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosCalendar(
                    locale = Locale.US, value = null, onValueChange = { chosen += it },
                    isDateUnavailable = { it.dayOfWeek.value >= 6 }, today = may(1), autoFocus = true
                )
            }
        }) {
            frames(3)
            press(read().day(mayDay(23)).frame.center, Press.Finger)
            assertEquals("a closed day is not chosen", emptyList<LocalDate>(), chosen)
            assertFalse("and is still read as one", read().day(mayDay(23)).enabled)
            key(KeyEvent.KEYCODE_DPAD_LEFT)
            key(KeyEvent.KEYCODE_ENTER)
            assertEquals("the keyboard's day is not the closed day tapped", listOf(may(22)), chosen)
        }
    }

    /**
     * A tap on a read-only day takes the keyboard's day, as React's grid
     * does: the right arrow goes from the 31st, tapped, to June. The keyboard
     * stayed on the 25th, and its arrow went to the 26th.
     */
    @Test fun aTapOnAReadOnlyDayTakesTheKeyboardsDay() {
        val months = mutableListOf<YearMonth>()
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosCalendar(
                    locale = Locale.US, value = may(25), onValueChange = {}, readOnly = true,
                    onMonthChange = { months += it }, today = may(1), autoFocus = true
                )
            }
        }) {
            frames(3)
            press(read().day(mayDay(31)).frame.center, Press.Finger)
            assertTrue("a read-only day offers no press", read().day(mayDay(31)).click == null)
            key(KeyEvent.KEYCODE_DPAD_RIGHT)
            assertEquals("the keyboard's day is not the read-only day tapped", listOf(YearMonth.of(2026, 6)), months)
        }
    }

    /**
     * Tab goes through the calendar as through React's DOM: each month's
     * header, the month buttons in the last month's, and under each header
     * its grid, whose one stop is the keyboard's day. One month: the
     * buttons, then the day. Two months, the day in the first: the day, then
     * the buttons; in the second: the buttons, then the day. A key that moves
     * the day to the other month takes the focus with it, and Shift-Tab
     * walks back the same way. The months were one focus target round the
     * buttons, which Tab reached before them (15 Dec 2026).
     */
    @Test fun tabReachesTheMonthButtonsAndTheDayInReactsOrder() {
        val chosen = mutableListOf<LocalDate>()
        fun page(months: Int, autoFocus: Boolean = false, durationMillis: Long = 3000, script: suspend LiveSemantics.() -> Unit) {
            paparazzi.live(durationMillis = durationMillis, content = {
                KozmosMaterialTheme {
                    Column {
                        Stop("Before")
                        Box(Modifier.requiredWidth(700.dp)) {
                            KozmosCalendar(
                                locale = Locale.US, value = may(25), onValueChange = { chosen += it },
                                months = months, today = may(1), autoFocus = autoFocus
                            )
                        }
                        Stop("After")
                    }
                }
            }) {
                frames(2)
                // The host view takes the window's focus first, as a window
                // does: until it has it, no key moves the focus in it.
                view.requestFocus()
                script()
            }
        }

        page(months = 1) {
            assertEquals(
                "one month, Tab", listOf("Before", "Previous month", "Next month", "May 2026 grid", "After"),
                stops(back = false, 5)
            )
            assertEquals(
                "one month, Shift-Tab", listOf("May 2026 grid", "Next month", "Previous month", "Before"),
                stops(back = true, 4)
            )
        }
        page(months = 2) {
            assertEquals(
                "two months, the day in the first, Tab", listOf("Before", "May 2026 grid", "Previous month", "Next month", "After"),
                stops(back = false, 5)
            )
            assertEquals(
                "two months, the day in the first, Shift-Tab", listOf("Next month", "Previous month", "May 2026 grid", "Before"),
                stops(back = true, 4)
            )
        }
        page(months = 2, autoFocus = true, durationMillis = 5000) {
            assertEquals("autoFocus, the day's month", "May 2026 grid", read().focusedStop())
            // Monday the 25th, a week on: Monday, June 1, in the second month.
            key(KeyEvent.KEYCODE_DPAD_DOWN)
            frames(2)
            assertEquals("a key to June takes the focus to June's grid", "June 2026 grid", read().focusedStop())
            key(KeyEvent.KEYCODE_DPAD_DOWN)
            key(KeyEvent.KEYCODE_ENTER)
            assertEquals("June's grid takes the keys", listOf(june(8)), chosen)
            assertEquals("two months, the day in the second, Tab", listOf("After"), stops(back = false, 1))
            assertEquals(
                "two months, the day in the second, Shift-Tab", listOf("June 2026 grid", "Next month", "Previous month", "Before"),
                stops(back = true, 4)
            )
            assertEquals(
                "two months, the day in the second, Tab", listOf("Previous month", "Next month", "June 2026 grid"),
                stops(back = false, 3)
            )
            // Two weeks back, to May 25th: the focus goes back to May's grid.
            key(KeyEvent.KEYCODE_DPAD_UP)
            key(KeyEvent.KEYCODE_DPAD_UP)
            frames(2)
            assertEquals("a key to May takes the focus back to May's grid", "May 2026 grid", read().focusedStop())
            assertEquals("and Tab goes on to the month buttons", listOf("Previous month"), stops(back = false, 1))
        }
    }

    @Test fun rightToLeftTheArrowsAreMirrored() {
        val chosen = mutableListOf<LocalDate>()
        paparazzi.live(content = {
            CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
                KozmosMaterialTheme { KozmosCalendar(locale = Locale.US, value = may(25), onValueChange = { chosen += it }, today = may(1), autoFocus = true) }
            }
        }) {
            frames(3)
            key(KeyEvent.KEYCODE_DPAD_RIGHT)
            key(KeyEvent.KEYCODE_ENTER)
            assertEquals(listOf(may(24)), chosen)
            val tree = read()
            assertTrue("the week runs from the right", tree.day(mayDay(24)).bounds.left > tree.day(mayDay(25)).bounds.left)
        }
    }

    @Test fun twoMonthsSitSideBySideWhereTheyFitAndStackWhereTheyDoNot() {
        fun titles(width: Int): Pair<ReadNode, ReadNode> {
            val tree = paparazzi.readSemantics {
                KozmosMaterialTheme {
                    Box(Modifier.requiredWidth(width.dp)) {
                        KozmosCalendar(locale = Locale.US, value = KozmosDateRangeValue(may(27), june(3)), onValueChange = {}, months = 2, today = may(1))
                    }
                }
            }
            return tree.saying("May 2026") to tree.saying("June 2026")
        }
        val (mayWide, juneWide) = titles(700)
        assertEquals("side by side, 12 apart", mayWide.frame.top, juneWide.frame.top, 0.5f)
        assertTrue(juneWide.frame.left > mayWide.frame.right)
        val (mayNarrow, juneNarrow) = titles(360)
        assertTrue("stacked: June under May", juneNarrow.frame.top > mayNarrow.frame.bottom)
        assertEquals(mayNarrow.frame.left, juneNarrow.frame.left, 0.5f)
    }

    @Test fun atTwiceTheFontSizeNothingIsClippedTheMonthScrollsSideways() {
        var density = 0f
        var rem = 0f
        val tree = paparazzi.readSemantics {
            val device = LocalDensity.current
            density = device.density
            val doubled = Density(device.density, 2f)
            rem = with(doubled) { 16.sp.toDp().value }
            CompositionLocalProvider(LocalDensity provides doubled) {
                KozmosMaterialTheme {
                    Box(Modifier.width(360.dp)) { KozmosCalendar(locale = Locale.US, value = may(25), onValueChange = {}, today = may(1)) }
                }
            }
        }
        val day = tree.day(mayDay(25))
        // Android 14 scales text past 1.3 times less than linearly: a 16sp rem is about 28dp at 2.
        assertTrue("the text is larger", rem > 24f)
        assertEquals("a day grows with the text: 2.25 rem", 2.25f * rem, day.frame.height / density, 0.5f)
        val scroller = tree.unmerged.singleOrNull { it.horizontalScroll != null }
        assertNotNull("a month 600 wide in 360 scrolls sideways", scroller)
        assertTrue(scroller!!.horizontalScrollMax!! > 0f)
    }

    /**
     * At twice the font size the month is wider than its room and scrolls
     * sideways: a keyboard's arrow to a day out of view brings it into view,
     * as a browser scrolls a focused day into view. Saturday the 30th is past
     * the right edge of a 360 room; the arrows did not scroll to it.
     */
    @Test fun anArrowToADayOutOfViewScrollsItIntoView() {
        paparazzi.live(content = {
            val device = LocalDensity.current
            CompositionLocalProvider(LocalDensity provides Density(device.density, 2f)) {
                KozmosMaterialTheme {
                    Box(Modifier.width(360.dp)) {
                        KozmosCalendar(locale = Locale.US, value = may(25), onValueChange = {}, today = may(1), autoFocus = true)
                    }
                }
            }
        }) {
            frames(3)
            val before = read().day(mayDay(30))
            assertTrue("Saturday the 30th is in view: ${before.bounds} of ${before.frame}", before.bounds.width < before.frame.width - 1f)
            repeat(5) { key(KeyEvent.KEYCODE_DPAD_RIGHT) }
            frames(30)
            val after = read().day(mayDay(30))
            assertEquals("the arrows reached Saturday the 30th out of view: ${after.bounds}", after.frame.width, after.bounds.width, 1f)
        }
    }

    @Test fun theMonthIsDrawnAtReactsSize() {
        var density = 0f
        val tree = paparazzi.readSemantics {
            density = LocalDensity.current.density
            KozmosMaterialTheme { KozmosCalendar(locale = Locale.US, value = may(25), onValueChange = {}, today = may(1), modifier = Modifier.testTag("calendar")) }
        }
        val calendar = tree.unmerged.single { it.tag == "calendar" }.frame
        val grid = tree.unmerged.single { it.collectionColumns != null }.frame
        val first = tree.day(mayDay(1)).frame
        val last = tree.day(mayDay(31)).frame
        fun dp(px: Float) = px / density
        assertEquals("seven 36 days 8 apart, as React's touch grid", 300f, dp(calendar.width), 0.5f)
        assertEquals("a 32 header, 8, the weekdays' 24, 8, six 36 weeks 8 apart", 328f, dp(calendar.height), 0.5f)
        assertEquals(36f, dp(first.width), 0.5f)
        assertEquals("the weeks start under the header and the weekdays", 32f + 8f + 24f + 8f, dp(first.top - calendar.top), 0.5f)
        assertEquals(dp(calendar.bottom), dp(last.bottom), 0.5f)
        assertEquals(300f, dp(grid.width), 0.5f)
        // React's touch grid: "the buttons' 4 becomes 12", the 44 target less the 32 button.
        val previous = tree.named("Previous month").frame
        val next = tree.named("Next month").frame
        assertEquals(32f, dp(next.width), 0.5f)
        assertEquals("the next month's button at the header's end", dp(calendar.right), dp(next.right), 0.5f)
        assertEquals("the month buttons 12 apart", 12f, dp(next.left - previous.right), 0.5f)
    }

    @Test fun theSizesAndColoursAreReacts() {
        val one = CalendarMetrics.of(range = false, rem = 16.dp)
        assertEquals(listOf(36f, 8f, 32f, 32f, 16f, 12f, 20f, 300f), listOf(one.day, one.gap, one.header, one.navButton, one.navIcon, one.navGap, one.weekdayRow, one.monthWidth).map { it.value })
        val range = CalendarMetrics.of(range = true, rem = 16.dp)
        assertEquals(listOf(40f, 4f, 304f), listOf(range.day, range.gap, range.monthWidth).map { it.value })
        assertEquals("twice the text, twice the size", 72f, CalendarMetrics.of(range = false, rem = 32.dp).day.value)

        assertEquals(CalendarDayFill.Chosen, calendarDayFill(selected = true, inRange = false, today = true, hovered = true, closed = false, disabled = false))
        assertEquals(CalendarDayFill.Band, calendarDayFill(selected = false, inRange = true, today = true, hovered = true, closed = false, disabled = false))
        assertEquals(CalendarDayFill.Hover, calendarDayFill(selected = false, inRange = false, today = true, hovered = true, closed = false, disabled = false))
        assertEquals("a closed day takes no hover", CalendarDayFill.Today, calendarDayFill(selected = false, inRange = false, today = true, hovered = true, closed = true, disabled = false))
        assertEquals(CalendarDayFill.None, calendarDayFill(selected = false, inRange = false, today = false, hovered = false, closed = false, disabled = false))
        assertEquals(CalendarDayInk.OnChosen, calendarDayInk(selected = true, closed = false))
        assertEquals("the closed rule comes after the chosen one", CalendarDayInk.Muted, calendarDayInk(selected = true, closed = true))
        assertEquals(CalendarDayInk.Text, calendarDayInk(selected = false, closed = false))
    }

    @Test fun oneDayTakesFocusTheChosenOneElseTodayInsideTheBounds() {
        val base = CalendarModel(range = false, months = 1, today = may(22), first = YearMonth.of(2026, 5))
        assertEquals(may(22), base.activeDay)
        assertEquals(may(25), base.copy(single = may(25)).activeDay)
        assertEquals(may(27), base.copy(single = may(25), focusedDay = may(27)).activeDay)
        assertEquals("not shown, the first shown day", may(1), base.copy(today = june(3)).activeDay)
        assertEquals("never before the earliest day", may(10), base.copy(min = may(10), today = june(3)).activeDay)
        assertNull(base.cell(LocalDate.of(2026, 4, 30), YearMonth.of(2026, 5), disabled = false).let { if (it.outside) null else it })
    }
}
