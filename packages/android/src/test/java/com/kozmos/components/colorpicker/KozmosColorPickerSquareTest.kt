package com.kozmos.components.colorpicker

import android.view.KeyEvent
import android.view.MotionEvent
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.bottomsheet.KozmosBottomSheet
import com.kozmos.components.live
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** The panel's square of saturation and lightness, by a finger, the keyboard and TalkBack (GAP-615). */
class KozmosColorPickerSquareTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private val bench = PickerBench()

    private fun picker(rtl: Boolean = false, script: suspend PickerBench.(LiveSemantics) -> Unit) =
        paparazzi.live(durationMillis = 2000, content = { bench.Picker(rtl) }) { bench.script(this) }

    /** The colour of the hue 220 at a saturation and a lightness. */
    private fun blue(s: Int, l: Int) = HslColor(220, s, l).hex

    @Test fun aPressPutsTheRingThereAtOnceAndADragMovesItOn() {
        for (rtl in listOf(false, true)) {
            bench.start("#135BEC")
            picker(rtl) { on ->
                with(on) {
                    send(MotionEvent.ACTION_DOWN, at(.25f, .25f))
                    assertEquals("before the finger moves or lifts, right to left $rtl", listOf(blue(25, 75)), told)
                    assertEquals("not told as chosen yet", emptyList<Any>(), events)
                    frames(2)
                    assertEquals("25 percent saturation, 75 percent lightness", square().stateDescription)
                    // Less than a drag is held for, elsewhere.
                    send(MotionEvent.ACTION_MOVE, at(.26f, .25f))
                    send(MotionEvent.ACTION_MOVE, at(.6f, .7f))
                    send(MotionEvent.ACTION_UP, at(.6f, .7f))
                    frames(3)
                }
            }
            assertEquals(listOf(blue(25, 75), blue(26, 75), blue(60, 30)), bench.told)
            assertEquals("chosen once", listOf<Any>("ColorPicker" to blue(60, 30)), bench.events)
        }
    }

    @Test fun aDragThatLeavesTheSquareIsHeldToItsEdges() {
        bench.start("#135BEC")
        val said = mutableListOf<String?>()
        picker { on ->
            with(on) {
                val middle = at(.5f, .5f)
                for ((x, y) in listOf(1.5f to -.6f, -.4f to 1.8f, 1.2f to .4f)) {
                    drag(middle, at(x, y))
                    said += square().stateDescription
                }
            }
        }
        assertEquals(
            listOf("100 percent saturation, 100 percent lightness", "0 percent saturation, 0 percent lightness", "100 percent saturation, 60 percent lightness"),
            said
        )
    }

    @Test fun aDragBegunOnTheSquareScrollsNoPage() {
        bench.start("#135BEC")
        var scrolled = -1
        paparazzi.live(durationMillis = 2000, content = {
            val scroll = rememberScrollState()
            scrolled = scroll.value
            Column(Modifier.verticalScroll(scroll).padding(vertical = 40.dp)) {
                bench.Picker()
                Box(Modifier.height(900.dp))
            }
        }) {
            with(bench) {
                drag(at(.5f, .9f), at(.5f, .1f))
                assertEquals("the page", 0, scrolled)
                assertEquals("50 percent saturation, 90 percent lightness", square().stateDescription)
                val beside = square().frame.let { Offset(it.left + 20, it.top - 40 * density) }
                drag(beside, beside - Offset(0f, 100 * density))
            }
        }
        assertTrue("a drag beside it does not scroll the page either, or this proves nothing", scrolled > 0)
    }

    @Test fun aDragBegunOnTheSquareLeavesItsSheetWhereItIs() {
        bench.start("#135BEC")
        var dismissed = 0
        paparazzi.live(content = {
            KozmosMaterialTheme { KozmosBottomSheet(onDismissRequest = { dismissed++ }) { bench.Picker() } }
        }) {
            frames(30)
            with(bench) {
                window = sheet()
                val before = square().frame
                val top = at(.5f, .1f)
                send(MotionEvent.ACTION_DOWN, top)
                for (step in 1..12) {
                    send(MotionEvent.ACTION_MOVE, top + Offset(0f, 30f * step * density))
                    frames(1)
                }
                assertEquals("while it is dragged", before, square().frame)
                send(MotionEvent.ACTION_UP, top + Offset(0f, 360f * density))
                frames(20)
                assertEquals("50 percent saturation, 0 percent lightness", square().stateDescription)
                assertEquals("after it", before, square().frame)
            }
        }
        assertEquals("dismissed", 0, dismissed)
    }

    @Test fun anotherFingerIsNotLookedAt() {
        bench.start("#135BEC")
        picker { on ->
            with(on) {
                send(MotionEvent.ACTION_DOWN, at(.2f, .5f))
                send(MotionEvent.ACTION_POINTER_DOWN or (1 shl MotionEvent.ACTION_POINTER_INDEX_SHIFT), at(.2f, .5f), at(.9f, .1f))
                send(MotionEvent.ACTION_MOVE, at(.3f, .5f), at(.8f, .2f))
                send(MotionEvent.ACTION_POINTER_UP or (1 shl MotionEvent.ACTION_POINTER_INDEX_SHIFT), at(.3f, .5f), at(.8f, .2f))
                send(MotionEvent.ACTION_MOVE, at(.4f, .5f))
                send(MotionEvent.ACTION_UP, at(.4f, .5f))
                frames(2)
            }
        }
        assertEquals(listOf(blue(20, 50), blue(30, 50), blue(40, 50)), bench.told)
        assertEquals(1, bench.events.size)
    }

    @Test fun theHueIsHeldOnBlackWhiteAndGrey() {
        bench.start("#135BEC")
        picker { on ->
            with(on) {
                for ((name, there) in listOf("black" to at(.5f, 1.2f), "white" to at(.5f, -.2f), "grey" to at(-.2f, .5f))) {
                    drag(at(.5f, .5f), there)
                    assertEquals(name, 220f, named("Hue").progressRange?.current)
                }
                assertEquals(listOf<Any?>("#000000", "#FFFFFF", "#808080"), events.map { it.second })
                drag(at(.5f, .5f), at(1.2f, .5f))
                assertEquals("and comes back with the colour", blue(100, 50), told.last())
            }
        }
    }

    @Test fun aMoveIsToldAnalyticsOnceAndNotWhereNothingChanged() {
        bench.start(blue(50, 50))
        picker { on ->
            with(on) {
                drag(at(.5f, .5f))
                assertEquals("a press on the ring", emptyList<String>(), told)
                drag(at(.5f, .5f), at(.8f, .5f), at(.5f, .5f))
                assertTrue(told.size > 6)
            }
        }
        assertEquals("the colour is what it was", emptyList<Any>(), bench.events)
        // This one stands between two whole places, so where it was put back is another colour.
        bench.start("#1492A6")
        picker { on -> with(on) { drag(at(.78f, .64f), at(.3f, .64f), at(.78f, .64f)) } }
        assertEquals("it is not what it was", listOf<Any>("ColorPicker" to "#1490A3"), bench.events)
    }

    @Test fun aDragGoesOnWhereTheAppRefusesIt() {
        bench.start(blue(50, 50))
        bench.takes = {}
        picker { on ->
            with(on) {
                drag(at(.2f, .5f), at(.4f, .5f))
                assertEquals("the ring is where the colour is", "50 percent saturation, 50 percent lightness", square().stateDescription)
            }
        }
        assertEquals(blue(20, 50), bench.told.first())
        assertEquals(blue(40, 50), bench.told.last())
        assertEquals("each colour once", bench.told.distinct(), bench.told)
    }

    @Test fun theArrowsMoveItByOneAndWithShiftByTenInEitherDirection() {
        for (rtl in listOf(false, true)) {
            bench.start(blue(50, 50))
            val said = mutableListOf<String?>()
            picker(rtl) { on ->
                with(on) {
                    focus("Choose saturation and lightness")
                    for (shift in listOf(false, true)) for (code in listOf(KeyEvent.KEYCODE_DPAD_RIGHT, KeyEvent.KEYCODE_DPAD_UP, KeyEvent.KEYCODE_DPAD_LEFT, KeyEvent.KEYCODE_DPAD_DOWN)) {
                        assertEquals("taken", listOf(true), key(code, shift = shift))
                        said += square().stateDescription!!.filter { it.isDigit() || it == ',' }
                    }
                }
            }
            assertEquals("right to left $rtl", listOf("51,50", "51,51", "50,51", "50,50", "60,50", "60,60", "50,60", "50,50"), said)
            assertEquals("each is a choice", listOf(51 to 50, 51 to 51, 50 to 51, 50 to 50, 60 to 50, 60 to 60, 50 to 60, 50 to 50).map { (s, l) -> "ColorPicker" to blue(s, l) }, bench.events)
        }
    }

    @Test fun anArrowAtAnEdgeIsTakenAndTellsNothingAndOtherKeysAreNotTaken() {
        bench.start("#FFFFFF")
        picker { on ->
            with(on) {
                focus("Choose saturation and lightness")
                assertEquals(listOf(true, true), key(KeyEvent.KEYCODE_DPAD_UP, KeyEvent.KEYCODE_DPAD_LEFT))
                assertEquals(true, square().focused)
                assertEquals(emptyList<String>(), told)
                key(KeyEvent.KEYCODE_MOVE_HOME, KeyEvent.KEYCODE_PAGE_DOWN, KeyEvent.KEYCODE_ENTER, KeyEvent.KEYCODE_SPACE)
                assertEquals(emptyList<String>(), told)
            }
        }
    }

    @Test fun talkBackIsToldBothAndMovesItTenAtATime() {
        bench.start(blue(85, 55))
        picker { on ->
            with(on) {
                assertEquals("85 percent saturation, 55 percent lightness", square().stateDescription)
                val range = checkNotNull(square().progressRange)
                // AndroidComposeViewAccessibilityDelegateCompat's own step.
                assertEquals("a swipe", 10f, (range.range.endInclusive - range.range.start) / (range.steps + 1))
                assertEquals(85f, range.current)
                assertEquals(listOf("Lighter", "Darker", "More saturated", "Less saturated"), square().customActions.keys.toList())
                val said = listOf("Lighter", "Darker", "Darker", "More saturated", "More saturated", "More saturated", "Less saturated").map {
                    val moved = square().customActions.getValue(it)()
                    frames(3)
                    square().stateDescription!!.filter { char -> char.isDigit() || char == ',' } to moved
                }
                assertEquals(
                    "held to the ends, and an end says it moved nothing",
                    listOf("85,65" to true, "85,55" to true, "85,45" to true, "95,45" to true, "100,45" to true, "100,45" to false, "90,45" to true), said
                )
                assertEquals(6, events.size)
            }
        }
    }

    @Test fun talkBacksSwipeMovesTheSaturation() {
        bench.start(blue(85, 55))
        picker { on ->
            with(on) {
                for ((to, now) in listOf(95f to 95, 105f to 100, 90f to 90)) {
                    square().setProgress!!(to)
                    frames(3)
                    assertEquals("$now percent saturation, 55 percent lightness", square().stateDescription)
                }
            }
        }
    }

    @Test fun oneThatIsNotToBeChangedTakesNothing() {
        for (readOnly in listOf(true, false)) {
            bench.start("#135BEC")
            bench.readOnly = readOnly
            bench.enabled = readOnly
            picker { on ->
                with(on) {
                    assertEquals("said to be unusable", false, square().enabled)
                    assertEquals("and what it is", "85 percent saturation, 50 percent lightness", square().stateDescription)
                    assertEquals(emptySet<String>(), square().customActions.keys)
                    assertEquals(null, square().setProgress)
                    drag(at(.2f, .2f), at(.8f, .8f))
                }
            }
            assertEquals("read only $readOnly", emptyList<String>(), bench.told)
            assertEquals(emptyList<Any>(), bench.events)
        }
    }

    @Test fun oneTakenAwayInTheMiddleOfADragStopsThere() {
        bench.start("#135BEC")
        picker { on ->
            with(on) {
                send(MotionEvent.ACTION_DOWN, at(.2f, .5f))
                frames(2)
                enabled = false
                frames(2)
                send(MotionEvent.ACTION_MOVE, at(.6f, .5f))
                send(MotionEvent.ACTION_UP, at(.6f, .5f))
                frames(2)
            }
        }
        assertEquals(listOf(blue(20, 50)), bench.told)
    }
}
