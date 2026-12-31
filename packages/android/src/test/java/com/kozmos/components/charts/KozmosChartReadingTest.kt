package com.kozmos.components.charts

import android.os.SystemClock
import android.view.InputDevice
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.ReadNode
import com.kozmos.components.live
import com.kozmos.components.popupWindows
import com.kozmos.components.readSemantics
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.surface.letPressesThrough
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** How a person reads a chart: a finger, a pointer, the arrows and TalkBack. A dp is two pixels here. */
class KozmosChartReadingTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val samples = ChartSamples

    /** A chart 300 wide, 40 in from the page's start and top. */
    private fun chart(
        direction: LayoutDirection = LayoutDirection.Ltr,
        content: @Composable () -> Unit,
        script: suspend LiveSemantics.() -> Unit
    ) = paparazzi.live(content = {
        CompositionLocalProvider(LocalLayoutDirection provides direction, LocalDensity provides Density(2f)) {
            KozmosMaterialTheme {
                Box(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(40.dp)) { Box(Modifier.width(300.dp).padding(bottom = 900.dp)) { content() } }
            }
        }
    }, script = script)

    private fun bars(direction: LayoutDirection = LayoutDirection.Ltr, script: suspend LiveSemantics.() -> Unit) =
        chart(direction, { KozmosBarChart(samples.week, samples.visits, "Visits a day") }, script)

    private fun LiveSemantics.value(): ReadNode = read().merged.single { it.progressRange != null }
    private fun LiveSemantics.said() = value().stateDescription

    /** What the tip says, line by line, or nothing with none open. */
    private fun LiveSemantics.tip(): List<String> = popupWindows(view.rootView).flatMap { readSemanticsOf(it).unmerged }.flatMap { it.texts }

    /** A point of the chart, in dp from its start and top. */
    private fun LiveSemantics.at(x: Float, y: Float): Offset = value().frame.let { Offset(it.left + x * 2, it.top + y * 2) }

    private fun LiveSemantics.send(action: Int, at: Offset, down: Long, tool: Int = MotionEvent.TOOL_TYPE_FINGER, source: Int = InputDevice.SOURCE_TOUCHSCREEN, to: View = view) {
        listOf(view, view.parent as View).forEach { it.setLayerType(View.LAYER_TYPE_SOFTWARE, null) }
        val event = MotionEvent.obtain(
            down, SystemClock.uptimeMillis(), action, 1,
            arrayOf(MotionEvent.PointerProperties().apply { id = 0; toolType = tool }),
            arrayOf(MotionEvent.PointerCoords().apply { x = at.x; y = at.y; pressure = 1f; size = 1f }),
            0, 0, 1f, 1f, 0, 0, source, 0
        )
        if (action in listOf(MotionEvent.ACTION_HOVER_ENTER, MotionEvent.ACTION_HOVER_MOVE, MotionEvent.ACTION_HOVER_EXIT)) to.dispatchGenericMotionEvent(event) else to.dispatchTouchEvent(event)
        event.recycle()
    }

    /** A finger along [path], down at its first point and up at its last. */
    private suspend fun LiveSemantics.finger(path: List<Offset>) {
        val down = SystemClock.uptimeMillis()
        path.forEachIndexed { at, point ->
            send(if (at == 0) MotionEvent.ACTION_DOWN else MotionEvent.ACTION_MOVE, point, down)
            frames(2)
        }
        send(MotionEvent.ACTION_UP, path.last(), down)
        frames(3)
    }

    private suspend fun LiveSemantics.finger(at: Offset) = finger(listOf(at))

    private suspend fun LiveSemantics.pointer(action: Int, at: Offset) {
        send(action, at, SystemClock.uptimeMillis(), MotionEvent.TOOL_TYPE_MOUSE, InputDevice.SOURCE_MOUSE)
        frames(3)
    }

    private suspend fun LiveSemantics.key(code: Int): Boolean {
        val now = SystemClock.uptimeMillis()
        val taken = view.dispatchKeyEvent(KeyEvent(now, now, KeyEvent.ACTION_DOWN, code, 0))
        view.dispatchKeyEvent(KeyEvent(now, now, KeyEvent.ACTION_UP, code, 0))
        frames(3)
        return taken
    }

    /** Word of a press outside its window, as Android gives a tip's: [at] in pixels of the page. */
    private suspend fun LiveSemantics.pressOutside(at: Offset) {
        val window = popupWindows(view.rootView).single().parent as View
        val corner = IntArray(2).also(window::getLocationOnScreen)
        val page = IntArray(2).also(view::getLocationOnScreen)
        send(MotionEvent.ACTION_OUTSIDE, at + Offset((page[0] - corner[0]).toFloat(), (page[1] - corner[1]).toFloat()), SystemClock.uptimeMillis(), to = window)
        frames(3)
    }

    @Test fun toTalkBackItIsOneValueThatSaysEachStep() = bars {
        assertEquals("Visits a day. Mon to Sun. Highest 1,260, Fri; lowest 410, Sun.", value().description)
        assertEquals("Mon: 820", said())
        assertEquals(0f..6f, value().progressRange!!.range)
        assertEquals("nothing else to stop on", listOf(value().description), read().names())
        // A swipe up asks for a twentieth of the range, less than a step.
        assertTrue(value().setProgress!!(0.3f))
        frames(3)
        assertEquals("Tue: 940", said())
        value().setProgress!!(6f)
        frames(3)
        assertEquals("Sun: 410", said())
        assertEquals("no further than the last", false, value().setProgress!!(6.3f))
        value().setProgress!!(5.7f)
        frames(3)
        assertEquals("Sat: 640", said())
        assertEquals("nothing opens over the page", emptyList<String>(), tip())
    }

    @Test fun aFingerReadsTheStepUnderItAndWhatItReadStays() = bars {
        // The fifth bar of seven: the plot is after its numbers.
        finger(at(210f, 100f))
        assertEquals("Fri: 1,260", said())
        assertEquals(listOf("Fri", "1,260", "Visits"), tip())
        finger(at(290f, 200f))
        assertEquals("on a step's name", "Sun: 410", said())
        assertEquals(listOf("Sun", "410", "Visits"), tip())
    }

    @Test fun drawnAcrossAFingerReadsEachStepAndDownItScrollsThePage() = bars {
        finger(listOf(at(50f, 100f), at(90f, 102f), at(170f, 104f), at(250f, 106f)))
        assertEquals("Sat: 640", said())
        finger(listOf(at(250f, 106f), at(251f, 80f), at(252f, 40f), at(252f, 10f)))
        assertEquals("the page took it", emptyList<String>(), tip())
        assertTrue("and moved", value().frame.top < 70f)
    }

    @Test fun aPressPastTheChartEndsItAndOneOnItDoesNot() = bars {
        finger(at(210f, 100f))
        pressOutside(at(100f, 100f))
        assertEquals("the chart's own", 3, tip().size)
        pressOutside(at(100f, 260f))
        assertEquals(emptyList<String>(), tip())
        assertEquals("Fri: 1,260", said())
    }

    /** What is under the tip is still pressed and pointed at, as on the web. */
    @Test fun theTipTakesNoPressAndNoFocus() = bars {
        finger(at(210f, 100f))
        val window = popupWindows(view.rootView).single().parent as View
        val asked = (window.javaClass.getDeclaredField("params").apply { isAccessible = true }.get(window) as WindowManager.LayoutParams)
        assertTrue("no focus", asked.flags and WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE != 0)
        assertTrue("word of a press elsewhere", asked.flags and WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH != 0)
        // A phone gives a window's view what it was asked for with; this host gives it a frame's.
        val phones = View(view.context).apply { layoutParams = asked }
        phones.letPressesThrough()
        assertTrue("no press", asked.flags and WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE != 0)
    }

    @Test fun aPointerReadsWhatItIsOverUntilItLeaves() = bars {
        pointer(MotionEvent.ACTION_HOVER_ENTER, at(210f, 100f))
        assertEquals(listOf("Fri", "1,260", "Visits"), tip())
        pointer(MotionEvent.ACTION_HOVER_MOVE, at(250f, 100f))
        assertEquals("Sat", tip().first())
        pointer(MotionEvent.ACTION_HOVER_MOVE, at(250f, 200f))
        assertEquals("off the plot, on its names", emptyList<String>(), tip())
        pointer(MotionEvent.ACTION_HOVER_MOVE, at(250f, 100f))
        pointer(MotionEvent.ACTION_HOVER_EXIT, at(250f, 300f))
        assertEquals(emptyList<String>(), tip())
    }

    @Test fun theArrowsReadStepByStepFromOneStop() = bars {
        view.requestFocus()
        value().requestFocus!!()
        frames(3)
        assertEquals("the step it is on, as it is reached", listOf("Mon", "820", "Visits"), tip())
        key(KeyEvent.KEYCODE_DPAD_RIGHT)
        assertEquals("Tue: 940", said())
        assertEquals("Tue", tip().first())
        key(KeyEvent.KEYCODE_MOVE_END)
        assertEquals("Sun: 410", said())
        key(KeyEvent.KEYCODE_DPAD_LEFT)
        assertEquals("Sat: 640", said())
        assertTrue("the first Escape is the tip's", key(KeyEvent.KEYCODE_ESCAPE))
        assertEquals(emptyList<String>(), tip())
        assertEquals("the next is the page's", false, key(KeyEvent.KEYCODE_ESCAPE))
        key(KeyEvent.KEYCODE_MOVE_HOME)
        assertEquals("Mon: 820", said())
    }

    @Test fun rightToLeftTheFirstStepIsOnTheRight() = bars(LayoutDirection.Rtl) {
        finger(at(90f, 100f))
        assertEquals("Fri: 1,260", said())
        view.requestFocus()
        value().requestFocus!!()
        key(KeyEvent.KEYCODE_DPAD_LEFT)
        assertEquals("Sat: 640", said())
    }

    @Test fun severalSeriesSayTheirNamesAndWhatTheyComeTo() = chart(content = { KozmosBarChart(samples.floors, samples.people, "People", direction = KozmosBarDirection.Along) }) {
        assertEquals("Level 3: Visitors 120, Staff 60, Contractors 40, Total 220", said())
        finger(at(150f, 34f * 3 + 17f))
        assertEquals("Ground", tip().first())
        assertEquals(listOf("340", "Visitors", "180", "Staff", "95", "Contractors", "615", "Total"), tip().drop(1))
        view.requestFocus()
        value().requestFocus!!()
        key(KeyEvent.KEYCODE_DPAD_UP)
        assertEquals("Level 1", tip().first())
    }

    @Test fun aDonutIsReadOnItsRingAndByItsNames() = chart(content = { KozmosDonutChart(samples.levels, "Levels by status", totalLabel = "levels") }) {
        assertEquals("Levels by status. 20 levels", value().description)
        assertEquals("Published: 11, 55%", said())
        assertEquals("nothing else to stop on", listOf(value().description), read().names())
        // The ring is 144, its first part from the top to past the foot, and its names are under it.
        finger(at(12f, 90f))
        assertEquals("In review: 4, 20%", said())
        assertEquals("its middle says the part", listOf("4", "In review"), read().unmerged.flatMap { it.texts }.take(2))
        finger(at(250f, 144f + 16f + 3 * 32f + 16f))
        assertEquals("the last name", "Not started: 3, 15%", said())
        finger(at(72f, 72f))
        assertEquals("the middle is none of them", listOf("20", "levels"), read().unmerged.flatMap { it.texts }.take(2))
        view.requestFocus()
        value().requestFocus!!()
        key(KeyEvent.KEYCODE_MOVE_HOME)
        key(KeyEvent.KEYCODE_DPAD_DOWN)
        assertEquals("In review: 4, 20%", said())
        key(KeyEvent.KEYCODE_DPAD_RIGHT)
        assertEquals("Failed: 2, 10%", said())
    }

    /** What a person reads in the chart, a row at a time, each number with its column's name. */
    @Test fun asATableEachRowIsOneStop() {
        val read = paparazzi.readSemantics {
            KozmosMaterialTheme { KozmosBarChart(samples.jobs, samples.states, "Jobs by gate", direction = KozmosBarDirection.Along, view = KozmosChartView.Table) }
        }
        assertEquals(
            listOf(
                "Jobs by gate",
                "Gate A: On time 42, Late 6, Missed 2, Total 50",
                "Gate B: On time 30, Late 11, Missed 0, Total 41",
                "Gate C: On time 51, Late 3, Missed 1, Total 55",
                "International arrivals: On time 18, Late 9, Missed 4, Total 31"
            ),
            read.names()
        )
    }

    @Test fun withNothingInThemTheySaySo() {
        @Composable fun all(view: KozmosChartView) = KozmosMaterialTheme {
            androidx.compose.foundation.layout.Column {
                KozmosBarChart(samples.nothing, samples.visits, "Bars", view = view)
                KozmosLineChart(emptyList(), samples.visits, "Lines", view = view, emptyLabel = "Nothing yet")
                KozmosDonutChart(emptyList(), "Donut", view = view)
            }
        }
        assertEquals(listOf("Bars: No data", "Lines: Nothing yet", "Donut: No data"), paparazzi.readSemantics { all(KozmosChartView.Chart) }.names())
        assertEquals("a step that was not measured is still a row", listOf("Bars", "Mon: –", "Tue: –", "Wed: –", "Lines: Nothing yet", "Donut: No data"), paparazzi.readSemantics { all(KozmosChartView.Table) }.names())
    }

    @Test fun oneStepIsAValueThatDoesNotMove() = chart(content = { KozmosLineChart(samples.week.take(1), samples.visits, "Visits") }) {
        val only = read().merged.single { it.description != null }
        assertEquals("Visits. Mon only. 820 throughout.", only.description)
        assertEquals("Mon: 820", only.stateDescription)
        assertEquals(null, only.progressRange)
    }
}
