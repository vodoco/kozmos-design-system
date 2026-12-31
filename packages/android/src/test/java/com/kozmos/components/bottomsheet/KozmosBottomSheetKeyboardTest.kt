package com.kozmos.components.bottomsheet

import android.graphics.Insets
import android.os.SystemClock
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.WindowInsets
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.ReadNode
import com.kozmos.components.input.KozmosInput
import com.kozmos.components.live
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.search.hardwareKey
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * A field in a sheet stays over the keyboard (GAP-621): Material 3 1.1.2
 * takes a sheet taller than half its room to half open as a keyboard comes,
 * with whatever is at its foot. The keyboard is told to the sheet's window a
 * frame at a time, as a phone tells it, and the field is read in each.
 */
class KozmosBottomSheetKeyboardTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private var density = 1f
    private var asked = 0

    /** A sheet of [over] dp, then a field at its foot. */
    private fun sheet(over: Int, dismissible: Boolean = true, scale: Float = 1f, script: suspend LiveSemantics.(View) -> Unit) {
        // Made here: a state written outside a frame stops the frames of the tests that follow.
        val open = mutableStateOf(true)
        asked = 0
        paparazzi.live(durationMillis = 9000, content = {
            CompositionLocalProvider(LocalKozmosAnimatorScale provides scale) {
                KozmosMaterialTheme {
                    if (open.value) KozmosBottomSheet({ asked++; open.value = false }, dismissible = dismissible) {
                        Column(Modifier.verticalScroll(rememberScrollState())) {
                            Text("Report")
                            Spacer(Modifier.height(over.dp))
                            KozmosInput("", {}, label = "Note")
                        }
                    }
                }
            }
        }) {
            density = view.resources.displayMetrics.density
            frames(1)
            script(checkNotNull(window()))
        }
    }

    /** What the sheet's window holds: its keys are the window's own, its parent. */
    private fun LiveSemantics.window(): View? {
        fun find(view: View): View? = if (view.javaClass.simpleName == "ModalBottomSheetWindow") (view as ViewGroup).getChildAt(0) else (view as? ViewGroup)?.let { group ->
            (0 until group.childCount).firstNotNullOfOrNull { find(group.getChildAt(it)) }
        }
        return find(view.rootView)
    }

    private fun View.nodes(): List<ReadNode> = readSemanticsOf(this).merged
    private fun Rect.inDp() = Rect(left / density, top / density, right / density, bottom / density)
    private fun View.field() = nodes().single { it.setText != null }.frame.inDp()
    private fun View.grip() = nodes().single { it.expand != null || it.collapse != null || it.description?.contains("Drag handle") == true }
    private fun View.half() = nodes().any { it.expand != null }

    /** The keyboard, [tall] dp of the window's foot, as the phone tells a window of it. */
    private fun View.keyboard(tall: Float) = dispatchApplyWindowInsets(
        WindowInsets.Builder().setInsets(WindowInsets.Type.ime(), Insets.of(0, 0, 0, (tall * this@KozmosBottomSheetKeyboardTest.density).toInt())).setVisible(WindowInsets.Type.ime(), tall > 0).build()
    )

    private val steps = listOf(4f, 30f, 80f, 140f, 190f, 225f, 243f, 250f)

    /** A keyboard of 250 comes, or goes, over eight frames; how far over it the field's foot is in each, and for [after] more. */
    private suspend fun LiveSemantics.keyboard(on: View, comes: Boolean, after: Int = 40): List<Float> {
        val foot = on.height / density
        val way = if (comes) steps else steps.reversed().drop(1) + 0f
        return (way + List(after) { way.last() }).mapIndexed { i, tall ->
            if (i < way.size) on.keyboard(tall)
            frames(1)
            foot - tall - on.field().bottom
        }
    }

    private suspend fun LiveSemantics.type(on: View) {
        on.nodes().single { it.setText != null }.requestFocus!!()
        frames(2)
    }

    private suspend fun LiveSemantics.wholeFirst(on: View) {
        frames(30)
        assertTrue("it opens half open", on.half())
        on.grip().expand!!()
        frames(30)
        assertTrue("it is whole", !on.half())
    }

    @Test fun aWholeSheetStaysWholeInEveryFrame() = sheet(over = 240) { on ->
        wholeFirst(on)
        type(on)
        val rest = on.height / density - on.field().bottom
        val came = keyboard(on, comes = true)
        assertTrue("its field keeps its place over the keyboard, $rest: $came", came.all { it in rest - 1..rest + 1 })
        val went = keyboard(on, comes = false)
        assertTrue("and as the keyboard goes: $went", went.all { it in rest - 1..rest + 1 })
        assertTrue("it stays whole", !on.half())
    }

    @Test fun aHalfOpenSheetGoesWholeWithTheKeyboard() = listOf(steps, listOf(250f)).forEach { way -> sheet(over = 440) { on ->
        frames(30)
        type(on)
        val foot = on.height / density
        assertTrue("half open, its field is under the screen's foot, or this proves nothing", on.half() && on.field().bottom > foot)
        val tops = mutableListOf(on.grip().frame.top / density)
        for (tall in way + List(40) { 250f }) {
            on.keyboard(tall)
            frames(1)
            tops += on.grip().frame.top / density
        }
        assertTrue("it only rises: $tops", tops.zipWithNext().all { (was, now) -> now <= was + .5f })
        assertTrue("it is not there at once: $tops", tops.count { it < tops.first() - 1 && it > tops.last() + 1 } >= 5)
        assertTrue("it is whole", !on.half())
        val field = on.field()
        assertTrue("its field is over the keyboard: $field in ${foot - 250}", field.top >= 0 && field.bottom <= foot - 250 + .5f)
        keyboard(on, comes = false)
        assertTrue("it stays whole", !on.half())
        // It is Material's again: half open where it is sent there.
        on.grip().collapse!!()
        frames(40)
        assertTrue("until it is moved", on.half())
        assertEquals(tops.first(), on.grip().frame.top / density, 1f)
    } }

    /** Shorter than half the screen, and taller than half of what the keyboard leaves of it. */
    @Test fun aSheetThatHasNoHalfStaysToo() = sheet(over = 150) { on ->
        frames(30)
        assertTrue("it has no half", on.nodes().none { it.expand != null || it.collapse != null })
        type(on)
        val rest = on.height / density - on.field().bottom
        val came = keyboard(on, comes = true)
        assertTrue("$rest: $came", came.all { it in rest - 1..rest + 1 })
        val went = keyboard(on, comes = false)
        assertTrue("$rest: $went", went.all { it in rest - 1..rest + 1 })
    }

    /** Material takes a sheet for closed where its room changes while it is on its way: it is not to be on its way then. */
    @Test fun howeverTheKeyboardMovesTheFieldKeepsItsPlace() {
        fun evenly(from: Int, to: Int, count: Int) = (1..count).map { from + (to - from) * it / count.toFloat() }
        val ways = mapOf(
            "all at once" to listOf(270f) + List(3) { 270f } + 0f,
            "in small steps" to evenly(0, 270, 24) + evenly(270, 0, 24),
            "with a rest on the way" to evenly(0, 120, 3) + List(4) { 120f } + evenly(120, 270, 3) + List(5) { 270f } + evenly(270, 90, 3) + List(4) { 90f } + evenly(90, 0, 2),
            "turned back half way" to evenly(0, 160, 3) + evenly(160, 0, 3) + evenly(0, 270, 4) + evenly(270, 100, 3) + evenly(100, 270, 3) + evenly(270, 0, 3),
            // Material's own state follows as the keyboard rests: the next move may come just then.
            "again and again, at every moment" to (0..8).flatMap { rest -> listOf(135f, 270f) + List(rest) { 270f } + listOf(135f, 0f) + List(rest) { 0f } },
            "taller, and less tall" to evenly(0, 200, 4) + List(8) { 200f } + 270f + List(8) { 270f } + 200f + List(4) { 200f } + evenly(200, 0, 3)
        )
        for (over in listOf(150, 240)) for ((way, talls) in ways) sheet(over) { on ->
            if (over == 240) wholeFirst(on) else frames(30)
            type(on)
            val foot = on.height / density
            val rest = foot - on.field().bottom
            val seen = (talls + List(20) { 0f }).map { tall -> on.keyboard(tall); frames(1); foot - tall - on.field().bottom }
            assertTrue("$over, $way, $rest: $seen", seen.all { it in rest - 1..rest + 1 })
            assertTrue("$over, $way: it is still there", window() != null && !on.half())
        }
    }

    @Test fun itIsThereAtOnceWhereThingsAreKeptStill() = sheet(over = 440, scale = 0f) { on ->
        frames(30)
        type(on)
        val before = on.grip().frame.top / density
        val tops = List(20) { on.keyboard(4f); frames(1); on.grip().frame.top / density }
        assertTrue("from $before: $tops", tops.last() < before - 100)
        assertTrue("it is where it was or where it goes, and nowhere between: $tops", tops.all { it > before - 5 || it < tops.last() + 1 } && tops[2] < before - 100)
    }

    /** A finger goes by [way], a frame at each point, and lifts at the last. */
    private suspend fun LiveSemantics.touch(on: View, way: List<Offset>) {
        val start = SystemClock.uptimeMillis()
        for ((i, at) in way.withIndex()) {
            val action = if (i == 0) MotionEvent.ACTION_DOWN else if (i == way.lastIndex) MotionEvent.ACTION_UP else MotionEvent.ACTION_MOVE
            MotionEvent.obtain(start, start + i * 16L, action, at.x, at.y, 0).let { on.dispatchTouchEvent(it); it.recycle() }
            frames(1)
        }
    }

    private suspend fun LiveSemantics.tops(on: View, count: Int) = List(count) { frames(1); on.grip().frame.top / density }

    /** A finger drags the grip by [down] dp, in [count] frames. */
    private suspend fun LiveSemantics.drag(on: View, down: Float, count: Int) {
        val from = on.grip().frame.center
        touch(on, List(count + 2) { from + Offset(0f, down * density * minOf(it, count) / count) })
    }

    @Test fun itIsNotLeftHalfOpenOverAKeyboardAndIsClosedAsBefore() {
        for (dismissible in listOf(true, false)) sheet(over = 440, dismissible = dismissible) { on ->
            frames(30)
            type(on)
            keyboard(on, comes = true)
            val top = on.grip().frame.top / density
            // Material's own grip offers it and is refused; the one drawn for a sheet that is not dismissible does not.
            assertEquals("$dismissible: TalkBack is offered Collapse", dismissible, on.grip().collapse != null)
            on.grip().collapse?.invoke()
            val still = tops(on, 30)
            assertTrue("$dismissible: TalkBack's collapse moves nothing, $top: $still", still.all { it in top - 1..top + 1 })
            drag(on, 120f, 30)
            val back = tops(on, 40)
            assertTrue("$dismissible: a drag to half goes straight back: $back", back.first() > top + 20 && back.zipWithNext().all { (was, now) -> now <= was + .5f })
            assertEquals("$dismissible", top, back.last(), 1f)
            assertTrue(!on.half())
        }
        for (way in listOf("a drag", "its scrim")) sheet(over = 240) { on ->
            frames(30)
            type(on)
            keyboard(on, comes = true)
            if (way == "a drag") drag(on, 360f, 12) else touch(on, List(2) { Offset(on.width / 2f, 8 * density) })
            frames(40)
            assertEquals("$way closes it", 1, asked)
            assertNull(window())
        }
    }

    /** Its field takes the focus as it opens, and the keyboard comes while it slides in. */
    @Test fun aSheetThatOpensOnItsFieldEndsWhole() {
        for (over in listOf(150, 240, 440)) for (after in listOf(1, 3, 6, 10)) sheet(over) { on ->
            frames(after)
            type(on)
            val foot = on.height / density
            keyboard(on, comes = true)
            assertNotNull("$over, after $after", window())
            val field = on.field()
            assertTrue("$over, after $after: its field is over the keyboard: $field in ${foot - 250}", field.top >= 0 && field.bottom <= foot - 250 + .5f)
            assertTrue("$over, after $after: it is whole", !on.half())
        }
    }

    @Test fun aFingerTakesItAsSoonAsTheKeyboardStands() = sheet(over = 440) { on ->
        frames(30)
        type(on)
        keyboard(on, comes = true, after = 7)
        val top = on.grip().frame.top / density
        drag(on, 120f, 8)
        val back = tops(on, 40)
        assertTrue("it went with the finger from $top: $back", back.first() > top + 20)
        assertEquals("and back", top, back.last(), 1f)
    }

    private fun back(on: View) = listOf(KeyEvent.ACTION_DOWN, KeyEvent.ACTION_UP).forEach { (on.parent as View).dispatchKeyEvent(hardwareKey(it, KeyEvent.KEYCODE_BACK)) }

    /** Material's back takes a sheet that is fully open to half open, and one that is half open away. */
    @Test fun backWaitsForTheKeyboard() = sheet(over = 440) { on ->
        frames(30)
        type(on)
        keyboard(on, comes = true)
        val top = on.grip().frame.top / density
        back(on)
        val tops = tops(on, 40)
        assertTrue("it keeps its place, $top: $tops", tops.all { it in top - 1..top + 4 } && !on.half())
        keyboard(on, comes = false)
        assertEquals(0, asked)
        back(on)
        frames(40)
        assertTrue("then half open", on.half())
        back(on)
        frames(40)
        assertEquals("then away", 1, asked)
        assertNull(window())
    }

    /** The page's own keyboard, on its way out as the sheet opens. */
    @Test fun aKeyboardThePageLeftUpIsNotTheSheets() = sheet(over = 440) { on ->
        on.keyboard(250f)
        frames(4)
        assertNotNull(window())
        for (tall in steps.reversed().drop(1) + 0f) { on.keyboard(tall); frames(1) }
        frames(40)
        assertTrue("it opens half open", on.half())
        type(on)
        keyboard(on, comes = true)
        assertTrue("and is whole for its own", !on.half())
    }
}
