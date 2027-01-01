package com.kozmos.components.routinginputgroup

import android.os.SystemClock
import android.view.InputDevice
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.live
import com.kozmos.components.semanticsPaparazzi
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * Decision 345: a point carried by its handle with a finger, as
 * `e2e/RoutePoints.spec.tsx` holds the web's. The row goes with the finger and
 * the ones it passes stand aside; let go, it is moved, in one frame.
 */
class KozmosRoutePointMovesTest {
    /** 360 by 640, 3 pixels to a dp. */
    @get:Rule val paparazzi = semanticsPaparazzi()

    private fun LiveSemantics.top(name: String) = read().merged.single { it.description?.startsWith(name) == true }.frame.top / 3f
    private fun LiveSemantics.handle(name: String): Rect = read().merged.single { it.description == "Move $name" }.frame
    private fun LiveSemantics.tops() = listOf("From", "Stop 1", "Stop 2", "To").map { top(it) }

    /** A finger on the page, its steps in dp down from where it came down. */
    private inner class Finger(val at: Offset, val live: LiveSemantics) {
        private val down = SystemClock.uptimeMillis()
        private var clock = 0L

        suspend fun send(action: Int, by: Float) {
            live.view.setLayerType(View.LAYER_TYPE_SOFTWARE, null)
            clock += 16
            val event = MotionEvent.obtain(
                down, down + clock, action, 1,
                arrayOf(MotionEvent.PointerProperties().apply { id = 0; toolType = MotionEvent.TOOL_TYPE_FINGER }),
                arrayOf(MotionEvent.PointerCoords().apply { x = at.x; y = at.y + by * 3; pressure = 1f; size = 1f }),
                0, 0, 1f, 1f, 0, 0, InputDevice.SOURCE_TOUCHSCREEN, 0
            )
            live.view.dispatchTouchEvent(event)
            event.recycle()
            live.frames(2)
        }

        suspend fun goes(to: Float, from: Float = 0f) { for (step in 1..10) send(MotionEvent.ACTION_MOVE, from + (to - from) * step / 10) }
        suspend fun lifts(at: Float) { send(MotionEvent.ACTION_UP, at); live.frames(2) }
    }

    private suspend fun LiveSemantics.finger(name: String) = Finger(handle(name).center, this).also { it.send(MotionEvent.ACTION_DOWN, 0f) }

    private fun on(route: HeldRoute, animatorScale: Float = 0f, script: suspend LiveSemantics.() -> Unit) =
        paparazzi.live(durationMillis = 8000, content = { RouteSheet(route, animatorScale = animatorScale) }) {
            view.requestFocus()
            script()
        }

    private fun near(what: String, want: List<Float>, got: List<Float>) =
        assertTrue("$what: $got, not $want", want.size == got.size && want.zip(got).all { (a, b) -> kotlin.math.abs(a - b) <= 0.5f })

    @Test fun aPointIsCarriedByItsHandleAndMovedWhereItIsLetGo() {
        val route = HeldRoute("coffee", "pharmacy")
        on(route) {
            val rest = tops()
            val finger = finger("Coffee")
            finger.goes(50f)
            near("Coffee is carried 50 and Pharmacy is out of its way", listOf(0f, 50f, -64f, 0f), tops().zip(rest) { now, was -> now - was })
            assertEquals("nothing is moved until it is let go", emptyList<String>(), route.asked)
            finger.lifts(50f)
            assertEquals(listOf("move stop-1 to 2"), route.asked)
            assertEquals(listOf("Door 6", "Pharmacy", "Coffee", "Dining Hall"), route.names)
            near("the rows stand where they stood", rest, tops())
            assertTrue("it was no press of the handle", read().merged.none { it.description == "Move up" })
        }
    }

    @Test fun anEndGoesPastEveryStopAndNoFurtherThanTheList() {
        val route = HeldRoute("coffee", "pharmacy")
        on(route) {
            val rest = tops()
            val finger = finger("Dining Hall")
            finger.goes(-400f)
            near("no further than the first", listOf(64f, 64f, 64f, -192f), tops().zip(rest) { now, was -> now - was })
            finger.lifts(-400f)
            assertEquals(listOf("Dining Hall", "Door 6", "Coffee", "Pharmacy"), route.names)
        }
    }

    @Test fun aPointPutDownWhereItWasMovesNothingAndIsNoPress() {
        val route = HeldRoute("coffee", "pharmacy")
        on(route) {
            val rest = tops()
            val finger = finger("Coffee")
            finger.goes(20f)
            near("it is lifted", listOf(0f, 20f, 0f, 0f), tops().zip(rest) { now, was -> now - was })
            finger.lifts(20f)
            assertEquals(emptyList<String>(), route.asked)
            near("it is back", rest, tops())
            assertTrue("no steps", read().merged.none { it.description == "Move up" })
        }
    }

    @Test fun aPressThatSlipsALittleIsStillAPress() {
        val route = HeldRoute("coffee", "pharmacy")
        on(route) {
            val rest = tops()
            val finger = finger("Coffee")
            finger.goes(3f)
            near("under 4 nothing is lifted", rest, tops())
            finger.lifts(3f)
            assertEquals(2, read().merged.count { it.description == "Move up" || it.description == "Move down" })
            assertEquals(emptyList<String>(), route.asked)
        }
    }

    /** A call, a notification or another finger's gesture: the system takes the pointer, and the point is put back. */
    @Test fun aPointerTakenAwayPutsThePointBack() {
        val route = HeldRoute("coffee", "pharmacy")
        on(route) {
            val rest = tops()
            val finger = finger("Coffee")
            finger.goes(80f)
            finger.send(MotionEvent.ACTION_CANCEL, 80f)
            frames(2)
            near("put back", rest, tops())
            assertEquals(emptyList<String>(), route.asked)
        }
    }

    @Test fun escapePutsALiftedPointBackAndTheRestOfTheDragMovesNothing() {
        val route = HeldRoute("coffee", "pharmacy")
        on(route) {
            val rest = tops()
            val finger = finger("Coffee")
            finger.goes(50f)
            val now = SystemClock.uptimeMillis()
            for (action in listOf(KeyEvent.ACTION_DOWN, KeyEvent.ACTION_UP)) view.dispatchKeyEvent(KeyEvent(now, now, action, KeyEvent.KEYCODE_ESCAPE, 0, 0))
            frames(3)
            near("put back", rest, tops())
            finger.goes(120f, from = 50f)
            near("and it stays", rest, tops())
            finger.lifts(120f)
            assertEquals(emptyList<String>(), route.asked)
            assertTrue("nor is it a press", read().merged.none { it.description == "Move up" })
        }
    }

    /** The app changed the points under the finger: the point is put back, and letting go moves nothing. */
    @Test fun pointsThatChangeMeanwhilePutItBack() {
        val route = HeldRoute("coffee", "pharmacy")
        on(route) {
            val finger = finger("Coffee")
            finger.goes(50f)
            route.points = route.points.filter { it.id != "stop-2" }
            frames(3)
            val rest = listOf("From", "Stop", "To").map { top(it) }
            near("64 from one to the next", listOf(64f, 64f), rest.zipWithNext { a, b -> b - a })
            finger.goes(70f, from = 50f)
            near("and it stays", rest, listOf("From", "Stop", "To").map { top(it) })
            finger.lifts(70f)
            assertEquals(emptyList<String>(), route.asked)
        }
    }

    /** The rows make room over 200 ms; with animations off, at once. */
    @Test fun theOthersGlideAsideAndWithLessMotionDoNot() {
        for ((scale, glides) in listOf(1f to true, 0f to false)) on(HeldRoute("coffee", "pharmacy"), animatorScale = scale) {
            val rest = top("Stop 2")
            val finger = finger("Coffee")
            finger.send(MotionEvent.ACTION_MOVE, 20f)
            finger.send(MotionEvent.ACTION_MOVE, 50f)
            val soon = top("Stop 2") - rest
            assertTrue("at $scale it was $soon away as the finger passed", if (glides) soon > -60f else soon == -64f)
            frames(12)
            assertEquals("and there in the end", -64f, top("Stop 2") - rest, 0.5f)
            finger.lifts(50f)
            assertEquals("let go, no row glides", rest, top("Stop 2"), 0.5f)
        }
    }

    /** In a sheet that scrolls the handle carries its point, and what scrolls is the sheet by any other part of the list. */
    @Test fun theSheetDoesNotScrollByAHandle() {
        val route = HeldRoute("coffee", "pharmacy")
        val sheet = ScrollState(0)
        paparazzi.live(durationMillis = 8000, content = {
            Box { Box(Modifier.height(420.dp)) { Column(Modifier.verticalScroll(sheet)) { RouteSheet(route); Spacer(Modifier.height(400.dp)) } } }
        }) {
            val finger = finger("Pharmacy")
            finger.goes(-90f)
            assertEquals("the sheet stays", 0, sheet.value)
            finger.lifts(-90f)
            assertEquals(listOf("Door 6", "Pharmacy", "Coffee", "Dining Hall"), route.names)
            val place = Finger(read().merged.single { it.description?.startsWith("Stop 2") == true }.frame.center, this)
            place.send(MotionEvent.ACTION_DOWN, 0f)
            place.goes(-90f)
            assertTrue("the sheet scrolls by a place", sheet.value > 0)
            place.lifts(-90f)
            assertEquals("and that is no press", 1, route.asked.size)
        }
    }

    /** Carried past the foot of the sheet, the point is scrolled to, and goes on. */
    @Test fun theSheetFollowsAPointCarriedPastItsFoot() {
        val route = HeldRoute("coffee", "pharmacy", "library")
        val sheet = ScrollState(0)
        paparazzi.live(durationMillis = 8000, content = {
            Box { Box(Modifier.height(240.dp)) { Column(Modifier.verticalScroll(sheet)) { RouteSheet(route) } } }
        }) {
            val finger = finger("Coffee")
            finger.goes(120f)
            frames(20)
            assertTrue("the sheet went with it: ${sheet.value}", sheet.value > 0)
            val row = read().merged.single { it.description?.startsWith("Stop 1") == true }.frame
            assertTrue("and the point is all there: $row", row.top >= 0f && row.bottom <= 240f * 3 + 1f)
            finger.lifts(120f)
            assertEquals("the last of five", listOf("move stop-1 to 4"), route.asked)
        }
    }
}
