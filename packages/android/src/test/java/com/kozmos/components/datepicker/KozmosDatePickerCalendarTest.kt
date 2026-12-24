package com.kozmos.components.datepicker

import android.content.res.Configuration
import android.os.SystemClock
import android.view.KeyEvent
import android.view.View
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.ReadNode
import com.kozmos.components.ReadSemantics
import com.kozmos.components.daterangepicker.KozmosDateRangePicker
import com.kozmos.components.daterangepicker.KozmosDateRangeValue
import com.kozmos.components.live
import com.kozmos.components.popupWindows
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import java.time.LocalDate
import java.util.Locale

/**
 * DatePicker and DateRangePicker open Kozmos's own calendar in Kozmos's
 * Popover, under the field at its start, as React's do (decision 258): a
 * choice is reported and closes it, a dismissal changes nothing, a mixed
 * field opens on no day, a disabled or read-only one opens nothing, and a
 * range closes on its end. Until decision 258 they opened Material 3's
 * pickers in a dialog.
 */
class KozmosDatePickerCalendarTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val may = { day: Int -> LocalDate.of(2026, 5, day) }

    private fun mayDay(day: Int) = "${may(day).dayOfWeek.name.lowercase().replaceFirstChar { it.uppercase() }}, May $day, 2026"

    /** The open panel's window, if one is open. */
    private fun LiveSemantics.panel(): View? = popupWindows(view.rootView).singleOrNull()

    private fun LiveSemantics.readPanel(): ReadSemantics = readSemanticsOf(checkNotNull(panel()) { "no panel is open" })

    private fun ReadSemantics.day(day: Int): ReadNode = merged.single { it.description == mayDay(day) || it.description?.startsWith("${mayDay(day)},") == true }

    private fun LiveSemantics.key(on: View, code: Int) {
        val now = SystemClock.uptimeMillis()
        on.dispatchKeyEvent(KeyEvent(now, now, KeyEvent.ACTION_DOWN, code, 0, 0))
        on.dispatchKeyEvent(KeyEvent(now, now, KeyEvent.ACTION_UP, code, 0, 0))
    }

    private fun page(content: @Composable () -> Unit): @Composable () -> Unit = {
        KozmosMaterialTheme { Column(Modifier.padding(16.dp)) { content() } }
    }

    @Test fun theFieldOpensTheCalendarUnderItAtItsStart() {
        var density = 0f
        paparazzi.live(content = page {
            density = LocalDensity.current.density
            KozmosDatePicker(date = may(25), onDateSelected = {}, label = "Visit date", locale = Locale.US, today = may(22))
        }) {
            frames(2)
            assertNull("closed, there is no panel", panel())
            val field = read().named("Visit date")
            field.click!!.invoke()
            frames(4)
            val window = checkNotNull(panel()) { "the field opened no panel" }
            val tree = readSemanticsOf(window)
            // The panel, not its window, which has room round it for its shadow.
            val pane = checkNotNull(tree.unmerged.firstOrNull { it.paneTitle == "Visit date" }) { "no pane named by the field" }
            assertEquals(true, tree.day(25).selected)
            assertTrue("the keyboard is on the calendar", tree.unmerged.any { it.focused == true })
            val at = IntArray(2).also(window::getLocationOnScreen)
            val page = IntArray(2).also(view::getLocationOnScreen)
            assertEquals("under the field, 6 below it", 6f, (at[1] + pane.bounds.top - page[1] - field.bounds.bottom) / density, 1f)
            assertEquals("at its start", 0f, (at[0] + pane.bounds.left - page[0] - field.bounds.left) / density, 1f)
        }
    }

    @Test fun aDayChosenIsReportedAndClosesTheCalendar() {
        var date by mutableStateOf<LocalDate?>(may(25))
        val chosen = mutableListOf<LocalDate>()
        val opens = mutableListOf<Boolean>()
        paparazzi.live(content = page {
            KozmosDatePicker(
                date = date, onDateSelected = { chosen += it; date = it }, label = "Visit date",
                locale = Locale.US, today = may(22), onOpenChange = { opens += it }
            )
        }) {
            frames(2)
            read().named("Visit date").click!!.invoke()
            frames(4)
            readPanel().day(27).click!!.invoke()
            frames(4)
            assertEquals(listOf(may(27)), chosen)
            assertNull("a choice closes it", panel())
            assertEquals(listOf(true, false), opens)
            assertTrue("the field says the new date", read().named("Visit date").texts.contains("May 27, 2026"))
            assertEquals("focus goes back to the field", true, read().named("Visit date").focused)
        }
    }

    @Test fun closingWithoutAChoiceChangesNothing() {
        val chosen = mutableListOf<LocalDate>()
        paparazzi.live(content = page {
            KozmosDatePicker(date = may(25), onDateSelected = { chosen += it }, label = "Visit date", locale = Locale.US, today = may(22))
        }) {
            frames(2)
            read().named("Visit date").click!!.invoke()
            frames(4)
            key(checkNotNull(panel()), KeyEvent.KEYCODE_ESCAPE)
            frames(4)
            assertNull("Escape closes it", panel())
            assertEquals(emptyList<LocalDate>(), chosen)
            assertTrue(read().named("Visit date").texts.contains("May 25, 2026"))
        }
    }

    @Test fun aMixedFieldOpensOnNoDay() {
        paparazzi.live(content = page {
            KozmosDatePicker(date = may(25), onDateSelected = {}, label = "Visit date", mixed = true, locale = Locale.US, today = may(22), open = true)
        }) {
            frames(4)
            val tree = readPanel()
            assertTrue("no day is chosen", tree.merged.none { it.selected == true })
            assertNotNull("today's month is shown", tree.merged.singleOrNull { it.words == "May 2026" })
        }
    }

    @Test fun disabledAndReadOnlyFieldsOpenNothing() {
        paparazzi.live(content = page {
            KozmosDatePicker(date = may(25), onDateSelected = {}, label = "Disabled", enabled = false, open = true)
            KozmosDatePicker(date = may(25), onDateSelected = {}, label = "Read only", readOnly = true, open = true)
        }) {
            frames(4)
            assertNull("held open, neither opens", panel())
            assertFalse(read().named("Disabled").enabled)
            assertNull("read only, nothing to press", read().named("Read only").click)
        }
    }

    @Test fun theRangeOpensOneCalendarAndClosesOnItsEnd() {
        var value by mutableStateOf(KozmosDateRangeValue())
        val chosen = mutableListOf<KozmosDateRangeValue>()
        paparazzi.live(content = page {
            KozmosDateRangePicker(
                value = value, onValueChange = { chosen += it; value = it },
                locale = Locale.US, today = may(1)
            )
        }) {
            frames(2)
            read().named("Start date").click!!.invoke()
            frames(4)
            readPanel().day(21).click!!.invoke()
            frames(4)
            assertNotNull("a start alone keeps it open", panel())
            readPanel().day(27).click!!.invoke()
            frames(4)
            assertNull("the end closes it", panel())
            assertEquals(listOf(KozmosDateRangeValue(may(21), null), KozmosDateRangeValue(may(21), may(27))), chosen)
        }
    }

    /**
     * Opened from the end's field, the keyboard starts on the end's day, as
     * React's range focuses `[data-day=end]`: the right arrow goes from the
     * 29th to the 30th, and Enter starts a range there. It started on the
     * start's day, the 25th.
     */
    @Test fun theRangeOpenedFromItsEndStartsTheKeyboardOnTheEnd() {
        val chosen = mutableListOf<KozmosDateRangeValue>()
        paparazzi.live(content = page {
            KozmosDateRangePicker(
                value = KozmosDateRangeValue(may(25), may(29)), onValueChange = { chosen += it },
                locale = Locale.US, today = may(1)
            )
        }) {
            frames(2)
            read().named("End date").click!!.invoke()
            frames(4)
            val open = checkNotNull(panel()) { "no panel is open" }
            key(open, KeyEvent.KEYCODE_DPAD_RIGHT)
            frames(3)
            key(open, KeyEvent.KEYCODE_ENTER)
            frames(3)
            assertEquals("the arrow went on from the end's day", listOf(KozmosDateRangeValue(may(30), null)), chosen)
        }
    }

    /**
     * A start chosen alone is forgotten whenever the panel closes, however
     * it closes: here its caller, holding `open` and keeping whole ranges
     * only, closes it on the start. Opened again, the next day starts a
     * range from the caller's; it ended the forgotten start's, 21 to 27,
     * when only the picker's own closing forgot it.
     */
    @Test fun aPanelClosedByItsCallerForgetsAHalfChosenRange() {
        var open by mutableStateOf(false)
        var value by mutableStateOf(KozmosDateRangeValue(may(25), may(29)))
        val chosen = mutableListOf<KozmosDateRangeValue>()
        paparazzi.live(content = page {
            KozmosDateRangePicker(
                value = value,
                onValueChange = { next ->
                    chosen += next
                    if (next.end != null) value = next else open = false
                },
                open = open, onOpenChange = { open = it }, locale = Locale.US, today = may(1)
            )
        }) {
            frames(2)
            read().named("Start date").click!!.invoke()
            frames(4)
            readPanel().day(21).click!!.invoke()
            frames(4)
            assertNull("its caller closed it", panel())
            read().named("Start date").click!!.invoke()
            frames(4)
            readPanel().day(27).click!!.invoke()
            frames(4)
            assertEquals(listOf(KozmosDateRangeValue(may(21), null), KozmosDateRangeValue(may(27), null)), chosen)
        }
    }

    @Test fun aRangeShowsTwoMonthsWhereTheWindowHasRoomAndOneWhereNot() {
        fun months(widthDp: Int, months: Int? = null): Int {
            var count = 0
            paparazzi.live(content = {
                val wide = Configuration(LocalConfiguration.current).apply { screenWidthDp = widthDp }
                CompositionLocalProvider(LocalConfiguration provides wide) {
                    KozmosMaterialTheme {
                        KozmosDateRangePicker(
                            value = KozmosDateRangeValue(may(21), may(27)), onValueChange = {},
                            months = months, locale = Locale.US, today = may(1), open = true
                        )
                    }
                }
            }) {
                frames(4)
                count = readPanel().merged.count { it.heading }
            }
            return count
        }
        assertEquals("React's 662 and wider: two", 2, months(700))
        assertEquals("narrower: one", 1, months(400))
        assertEquals("as asked", 1, months(700, months = 1))
    }

    @Test fun aMixedRangeOpensOnNoRange() {
        paparazzi.live(content = page {
            KozmosDateRangePicker(
                value = KozmosDateRangeValue(may(21), may(27)), onValueChange = {}, mixed = true,
                locale = Locale.US, today = may(1), open = true
            )
        }) {
            frames(4)
            assertTrue(readPanel().merged.none { it.selected == true })
        }
    }
}
