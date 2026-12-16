package com.kozmos.components.timepicker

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
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.ReadSemantics
import com.kozmos.components.live
import com.kozmos.components.popupWindows
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import java.time.Duration
import java.time.LocalTime
import java.util.Locale

/**
 * TimePicker opens React's list of times in Kozmos's Popover (decision 258):
 * every `step` from `min` to `max` on the clock asked for, the chosen time
 * marked and in view, a choice reported and the list closed, its keys, and
 * what TalkBack is told. Until decision 258 it opened Material 3's time
 * picker in a dialog.
 */
class KozmosTimeListTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private fun LiveSemantics.list(): View? = popupWindows(view.rootView).singleOrNull()
    private fun LiveSemantics.readList(): ReadSemantics = readSemanticsOf(checkNotNull(list()) { "no list is open" })

    private fun LiveSemantics.key(code: Int) {
        val on = checkNotNull(list())
        val now = SystemClock.uptimeMillis()
        on.dispatchKeyEvent(KeyEvent(now, now, KeyEvent.ACTION_DOWN, code, 0, 0))
        on.dispatchKeyEvent(KeyEvent(now, now, KeyEvent.ACTION_UP, code, 0, 0))
    }

    private fun page(content: @Composable () -> Unit): @Composable () -> Unit = {
        KozmosMaterialTheme { Column(Modifier.padding(16.dp)) { content() } }
    }

    /**
     * The list writes the locale's own digits, as React's Intl and the
     * calendar's ICU do: Egyptian Arabic's ٠ to ٩, 21:30 as ٢١:٣٠. java.time
     * wrote ASCII digits in every locale until 15 Dec 2026.
     */
    @Test fun theListWritesTheLocalesOwnDigits() {
        val labels = kozmosTimeOptions(null, null, null, kozmosTimeFormatter(Locale.forLanguageTag("ar-EG"), is24Hour = true))
            .map { it.label }
        val ascii = labels.filter { label -> label.any { it in '0'..'9' } }
        assertTrue("written in ASCII digits: ${ascii.take(3)}", ascii.isEmpty())
        assertEquals(
            "21:30 in Egyptian Arabic's digits",
            "\u0662\u0661\u0663\u0660",
            labels[43].filter { it in '\u0660'..'\u0669' }
        )
    }

    @Test fun theListIsEveryStepFromMinToMax() {
        val clock = kozmosTimeFormatter(Locale.US, is24Hour = true)
        val day = kozmosTimeOptions(null, null, null, clock)
        assertEquals("every 30 minutes by default", 48, day.size)
        assertEquals("00:00" to "23:30", day.first().label to day.last().label)
        assertEquals(
            listOf("09:00", "09:15", "09:30", "09:45", "10:00"),
            kozmosTimeOptions(Duration.ofMinutes(15), LocalTime.of(9, 0), LocalTime.of(10, 0), clock).map { it.label }
        )
        assertEquals("under a minute, every 30", 48, kozmosTimeOptions(Duration.ofSeconds(30), null, null, clock).size)
        assertEquals("90 seconds round to 2 minutes", 2, kozmosTimeOptions(Duration.ofSeconds(90), null, null, clock)[1].minutes)
        assertTrue("a min after its max has none", kozmosTimeOptions(null, LocalTime.of(10, 0), LocalTime.of(9, 0), clock).isEmpty())
    }

    @Test fun theListAndTheFieldWriteTheClockAskedFor() {
        fun said(cycle: KozmosTimePickerHourCycle?, locale: Locale, deviceIs24: Boolean? = null): Pair<List<String>, List<String>> {
            var field = emptyList<String>()
            var rows = emptyList<String>()
            paparazzi.live(content = {
                CompositionLocalProvider(LocalKozmosClockIs24Hour provides deviceIs24) {
                    KozmosMaterialTheme {
                        KozmosTimePicker(time = LocalTime.of(21, 30), onTimeSelected = {}, label = "Arrival", hourCycle = cycle, locale = locale, open = true)
                    }
                }
            }) {
                frames(4)
                field = read().named("Arrival").texts
                rows = readList().merged.filter { it.selected != null }.flatMap { it.texts }
            }
            return field to rows
        }
        val (h12Field, h12Rows) = said(KozmosTimePickerHourCycle.H12, Locale.US)
        assertTrue(h12Field.toString(), h12Field.any { it.replace(' ', ' ') == "9:30 PM" })
        assertTrue(h12Rows.toString(), h12Rows.any { it.replace(' ', ' ') == "9:30 PM" })
        val (h23Field, h23Rows) = said(KozmosTimePickerHourCycle.H23, Locale.US)
        assertTrue(h23Field.toString(), h23Field.contains("21:30"))
        assertTrue(h23Rows.toString(), h23Rows.contains("21:30"))
        val (germanField, _) = said(null, Locale.GERMANY, deviceIs24 = true)
        assertTrue("no clock asked for, the device's", germanField.contains("21:30"))
    }

    @Test fun aTimeChosenIsReportedAndClosesTheList() {
        var time by mutableStateOf<LocalTime?>(LocalTime.of(9, 0))
        val chosen = mutableListOf<LocalTime>()
        paparazzi.live(content = page {
            KozmosTimePicker(time = time, onTimeSelected = { chosen += it; time = it }, label = "Arrival", hourCycle = KozmosTimePickerHourCycle.H23)
        }) {
            frames(2)
            assertNull(list())
            read().named("Arrival").click!!.invoke()
            frames(4)
            readList().merged.single { it.texts.contains("10:00") }.click!!.invoke()
            frames(4)
            assertEquals(listOf(LocalTime.of(10, 0)), chosen)
            assertNull("a choice closes it", list())
            assertTrue(read().named("Arrival").texts.contains("10:00"))
        }
    }

    @Test fun theChosenTimeIsMarkedAndScrolledIntoView() {
        var density = 0f
        paparazzi.live(content = page {
            density = LocalDensity.current.density
            KozmosTimePicker(time = LocalTime.of(21, 30), onTimeSelected = {}, label = "Arrival", hourCycle = KozmosTimePickerHourCycle.H23, open = true)
        }) {
            frames(6)
            val tree = readList()
            val list = tree.unmerged.single { it.description == "Arrival" }
            val chosen = tree.merged.single { it.selected == true }
            assertEquals(listOf("21:30"), chosen.texts)
            assertTrue("in view: ${chosen.bounds} in ${list.bounds}", chosen.bounds.top >= list.bounds.top && chosen.bounds.bottom <= list.bounds.bottom + 0.5f)
            assertTrue("no taller than 16 rem", list.frame.height / density <= 256.5f)
            val field = read().named("Arrival")
            assertEquals("as wide as the field", field.bounds.width / density, list.frame.width / density, 1f)
        }
    }

    @Test fun theKeysMoveRoundTheEndsAndChoose() {
        assertEquals(0, kozmosTimeListMoved(47, KozmosTimeListKey.Down, 48))
        assertEquals(47, kozmosTimeListMoved(0, KozmosTimeListKey.Up, 48))
        assertEquals(0, kozmosTimeListMoved(20, KozmosTimeListKey.Home, 48))
        assertEquals(47, kozmosTimeListMoved(20, KozmosTimeListKey.End, 48))
        assertNull(kozmosTimeListMoved(null, KozmosTimeListKey.Down, 0))

        val chosen = mutableListOf<LocalTime>()
        paparazzi.live(content = page {
            KozmosTimePicker(time = LocalTime.of(23, 30), onTimeSelected = { chosen += it }, label = "Arrival", hourCycle = KozmosTimePickerHourCycle.H23, open = true)
        }) {
            frames(4)
            assertEquals("the list takes the keyboard's focus", true, readList().unmerged.single { it.description == "Arrival" }.focused)
            key(KeyEvent.KEYCODE_DPAD_DOWN)
            frames(3)
            key(KeyEvent.KEYCODE_DPAD_DOWN)
            frames(3)
            key(KeyEvent.KEYCODE_ENTER)
            frames(3)
            assertEquals("round the end, then on", listOf(LocalTime.of(0, 30)), chosen)
        }
    }

    @Test fun escapeClosesTheListAndChangesNothing() {
        val chosen = mutableListOf<LocalTime>()
        paparazzi.live(content = page {
            KozmosTimePicker(time = LocalTime.of(9, 0), onTimeSelected = { chosen += it }, label = "Arrival")
        }) {
            frames(2)
            read().named("Arrival").click!!.invoke()
            frames(4)
            key(KeyEvent.KEYCODE_ESCAPE)
            frames(4)
            assertNull(list())
            assertEquals(emptyList<LocalTime>(), chosen)
        }
    }

    @Test fun theListIsAGroupOfSelectableTimesNamedByTheField() {
        paparazzi.live(content = page {
            KozmosTimePicker(time = LocalTime.of(9, 0), onTimeSelected = {}, label = "Arrival", hourCycle = KozmosTimePickerHourCycle.H23, open = true)
        }) {
            frames(4)
            val tree = readList()
            val list = tree.unmerged.single { it.description == "Arrival" }
            assertNotNull("a selectable group", tree.unmerged.firstOrNull { it.selectableGroup != null })
            assertTrue("rows say whether they are chosen", tree.merged.count { it.selected != null } > 4)
            assertEquals(listOf("09:00"), tree.merged.single { it.selected == true }.texts)
            assertTrue(list.bounds.height > 0f)
        }
    }

    @Test fun aMixedFieldOpensOnNoTime() {
        paparazzi.live(content = page {
            KozmosTimePicker(time = LocalTime.of(9, 0), onTimeSelected = {}, label = "Arrival", mixed = true, open = true)
        }) {
            frames(4)
            assertTrue(readList().merged.none { it.selected == true })
        }
    }
}
