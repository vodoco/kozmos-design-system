package com.kozmos.components.calendar

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.height
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusDirection
import androidx.compose.ui.focus.FocusManager
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import com.kozmos.components.ReadNode
import com.kozmos.components.ReadSemantics
import com.kozmos.components.daterangepicker.KozmosDateRangeValue
import com.kozmos.components.live
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import java.time.LocalDate

/**
 * KozmosCalendar keeps React's Calendar rules on Material's inline pickers:
 * which days can be chosen, that the host's day is the one drawn, that a tap
 * is passed on (or, read only, undone), and that every day is a 48dp target
 * TalkBack reads as a button, the chosen one selected.
 */
class KozmosCalendarTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val may = { day: Int -> LocalDate.of(2026, 5, day) }

    /** The day [day] of May 2026, as Material names it in the device's locale ("25 May 2026", "May 25, 2026"). */
    private fun ReadSemantics.day(day: Int): ReadNode {
        val pattern = Regex("""(^|\D)$day(\D|$)""")
        val found = merged.filter { node ->
            node.role == Role.Button && node.texts.any { "May" in it && "2026" in it && "," in it && pattern.containsMatchIn(it.replace("2026", "")) }
        }
        check(found.size == 1) { "expected one day $day of May 2026, found ${found.map { it.texts }}" }
        return found.single()
    }

    @Test fun aDayCanBeChosenOnlyInsideTheBoundsAndWhenAvailable() {
        assertTrue(calendarChoosable(may(25), null, null, null, disabled = false))
        assertFalse(calendarChoosable(may(17), may(18), null, null, disabled = false))
        assertTrue(calendarChoosable(may(18), may(18), may(31), null, disabled = false))
        assertFalse(calendarChoosable(LocalDate.of(2026, 6, 13), null, LocalDate.of(2026, 6, 12), null, disabled = false))
        assertFalse(calendarChoosable(may(23), null, null, { it.dayOfWeek.value >= 6 }, disabled = false))
        assertFalse(calendarChoosable(may(25), null, null, null, disabled = true))
    }

    @Test fun theYearsNarrowToTheBoundsAndTheMonthOpensOnTheChosenDay() {
        assertEquals(2026..2027, calendarYears(may(1), LocalDate.of(2027, 1, 1)))
        assertEquals(LocalDate.of(2026, 5, 1), calendarOpeningMonth(may(25)))
        assertEquals(LocalDate.of(2026, 12, 1), calendarOpeningMonth(null, today = LocalDate.of(2026, 12, 15)))
    }

    @Test fun theHostsDayIsChosenEveryDayIsA48dpButtonAndBoundsDisableDays() {
        var density = 0f
        val read = paparazzi.readSemantics {
            density = LocalDensity.current.density
            KozmosMaterialTheme { KozmosCalendar(value = may(25), onValueChange = {}, min = may(18)) }
        }
        assertEquals(true, read.day(25).selected)
        assertEquals(false, read.day(26).selected)
        assertFalse("a day before min cannot be chosen", read.day(17).enabled)
        assertTrue(read.day(18).enabled)
        // The days are named in full ("Monday, 25 May 2026"); the month's own button is "May 2026".
        val days = read.merged.filter { node -> node.role == Role.Button && node.texts.any { "May" in it && "2026" in it && "," in it } }
        assertEquals(31, days.size)
        days.forEach { assertTrue("${it.texts} is under 48dp", it.bounds.height / density >= 47.5f && it.bounds.width / density >= 47.5f) }
    }

    @Test fun anUnavailableDayIsDrawnButCannotBeChosen() {
        val read = paparazzi.readSemantics {
            KozmosMaterialTheme { KozmosCalendar(value = may(25), onValueChange = {}, isDateUnavailable = { it.dayOfWeek.value >= 6 }) }
        }
        assertFalse(read.day(23).enabled)
        assertFalse(read.day(24).enabled)
        assertTrue(read.day(22).enabled)
    }

    @Test fun aTapIsPassedToTheHostAndTheHostsDayIsDrawn() {
        var value by mutableStateOf<LocalDate?>(may(25))
        val chosen = mutableListOf<LocalDate>()
        paparazzi.live(content = {
            KozmosMaterialTheme { KozmosCalendar(value = value, onValueChange = { chosen += it; value = it }) }
        }) {
            read().day(27).click!!.invoke()
            frames(3)
            assertEquals(listOf(may(27)), chosen)
            assertEquals(true, read().day(27).selected)
            assertEquals(false, read().day(25).selected)
            // A day the host sets is drawn at once.
            value = may(12)
            frames(3)
            assertEquals(true, read().day(12).selected)
        }
    }

    @Test fun readOnlyChoosesNothingAndKeepsTheHostsDay() {
        val chosen = mutableListOf<LocalDate>()
        paparazzi.live(content = {
            KozmosMaterialTheme { KozmosCalendar(value = may(25), onValueChange = { chosen += it }, readOnly = true) }
        }) {
            assertTrue("read only, the days can still be reached", read().day(27).enabled)
            read().day(27).click!!.invoke()
            frames(3)
            assertEquals(emptyList<LocalDate>(), chosen)
            assertEquals(true, read().day(25).selected)
            assertEquals(false, read().day(27).selected)
        }
    }

    @Test fun aDayTheHostRefusesIsNotDrawnAsChosen() {
        val asked = mutableListOf<LocalDate>()
        paparazzi.live(content = {
            KozmosMaterialTheme { KozmosCalendar(value = may(25), onValueChange = { asked += it }) }
        }) {
            read().day(27).click!!.invoke()
            frames(3)
            assertEquals(listOf(may(27)), asked)
            assertEquals("the host kept its day, so it is the one drawn", true, read().day(25).selected)
            assertEquals(false, read().day(27).selected)
        }
    }

    @Test fun aRangeTheHostRefusesIsNotDrawnAsChosen() {
        val asked = mutableListOf<KozmosDateRangeValue>()
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosCalendar(value = KozmosDateRangeValue(may(21), may(25)), onValueChange = { asked += it })
            }
        }) {
            read().day(3).click!!.invoke()
            frames(3)
            assertEquals(listOf(KozmosDateRangeValue(may(3), null)), asked)
            assertEquals(false, read().day(3).selected)
            assertEquals(true, read().day(21).selected)
            assertEquals(true, read().day(25).selected)
        }
    }

    @Test fun disabledNothingChoosesADayOrMovesTheMonthOrTheYear() {
        var focus: FocusManager? = null
        paparazzi.live(content = {
            focus = LocalFocusManager.current
            KozmosMaterialTheme { KozmosCalendar(value = may(25), onValueChange = {}, disabled = true) }
        }) {
            val tree = read()
            assertTrue(
                "TalkBack is offered nothing to press, where it was: ${tree.merged.filter { it.click != null }.map { it.words }}",
                tree.merged.none { it.click != null }
            )
            assertFalse("a keyboard's Tab reaches nothing in it", focus!!.moveFocus(FocusDirection.Next))
            assertTrue(
                "the month and the chosen day are still read, disabled: ${tree.merged.map { it.words to it.enabled }}",
                tree.merged.any { !it.enabled && it.words?.contains("2026") == true }
            )
        }
    }

    @Test fun givenLessHeightThanItNeedsTheWeekdaysStayAboveTheWeeks() {
        val read = paparazzi.readSemantics {
            KozmosMaterialTheme { Box(Modifier.height(300.dp)) { KozmosCalendar(value = may(25), onValueChange = {}) } }
        }
        val weekdays = read.unmerged.filter { node ->
            node.description in setOf("Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday")
        }
        check(weekdays.size == 7) { "expected the seven weekdays, found ${read.unmerged.mapNotNull { it.description }}" }
        val firstWeek = read.day(1)
        assertTrue(
            "the weekdays (${weekdays.first().frame}) end above the first week (${firstWeek.frame})",
            weekdays.maxOf { it.frame.bottom } <= firstWeek.frame.top + 0.5f
        )
    }

    @Test fun aRangeChosenInFallingOrderIsBothEndsInOrder() {
        var value by mutableStateOf(KozmosDateRangeValue(may(3), may(5)))
        val chosen = mutableListOf<KozmosDateRangeValue>()
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosCalendar(value = value, onValueChange = { chosen += it; value = it }, min = may(1), max = may(31))
            }
        }) {
            read().day(21).click!!.invoke()
            frames(3)
            read().day(18).click!!.invoke()
            frames(3)
            assertEquals(
                "a day before the start ends the range there, as React's",
                listOf(KozmosDateRangeValue(may(21), null), KozmosDateRangeValue(may(18), may(21))),
                chosen
            )
            assertEquals(true, read().day(18).selected)
            assertEquals(true, read().day(21).selected)
        }
    }

    @Test fun aRangeIsTheStartAloneThenBothEndsInOrder() {
        // A range already chosen opens on its month; a tap after both ends starts again.
        var value by mutableStateOf(KozmosDateRangeValue(may(3), may(5)))
        val chosen = mutableListOf<KozmosDateRangeValue>()
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosCalendar(value = value, onValueChange = { chosen += it; value = it }, min = may(1), max = may(31))
            }
        }) {
            read().day(21).click!!.invoke()
            frames(3)
            read().day(25).click!!.invoke()
            frames(3)
            assertEquals(
                listOf(KozmosDateRangeValue(may(21), null), KozmosDateRangeValue(may(21), may(25))),
                chosen
            )
            assertEquals(true, read().day(21).selected)
            assertEquals(true, read().day(25).selected)
        }
    }
}
