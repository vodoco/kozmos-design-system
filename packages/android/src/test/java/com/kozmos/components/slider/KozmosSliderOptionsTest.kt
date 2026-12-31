package com.kozmos.components.slider

import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.wrapContentSize
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.ViewRootForTest
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.live
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.providers.LocalKozmosAnalytics
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * The slider's steps, its several thumbs, its other way round and what it
 * tells as a move ends (GAP-454), by a finger, by the keyboard and by
 * TalkBack. Every slider here is 338 wide, 318 between its thumb's two ends.
 */
class KozmosSliderOptionsTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private var values by mutableStateOf(listOf(0f))
    private val told = mutableListOf<List<Float>>()
    private val kept = mutableListOf<List<Float>>()
    private val events = mutableListOf<String?>()
    private var density = 1f

    private fun start(vararg at: Float) {
        values = at.toList()
        listOf(told, kept, events).forEach { it.clear() }
    }

    /** A slider of [values] from 0 to 100, one thumb or several, each change taken by the app unless it [refuses]. */
    @Composable
    private fun Sample(
        step: Float? = null,
        apart: Int = 0,
        inverted: Boolean = false,
        enabled: Boolean = true,
        rtl: Boolean = false,
        refuses: Boolean = false
    ) {
        density = LocalDensity.current.density
        fun take(all: List<Float>) {
            told += all
            if (!refuses) values = all
        }
        CompositionLocalProvider(
            LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr,
            LocalKozmosAnalytics provides { events += it.properties?.get("value") }
        ) {
            KozmosMaterialTheme {
                Box(Modifier.wrapContentSize(Alignment.TopStart).width(338.dp)) {
                    if (values.size == 1) {
                        KozmosSlider(values.single(), { take(listOf(it)) }, valueRange = 0f..100f, enabled = enabled, step = step,
                            inverted = inverted, onValueCommit = { kept += listOf(it) })
                    } else {
                        KozmosSlider(values, ::take, valueRange = 0f..100f, enabled = enabled, step = step, minStepsBetweenThumbs = apart,
                            inverted = inverted, onValueCommit = { kept += it })
                    }
                }
            }
        }
    }

    private fun LiveSemantics.thumbs(): List<SemanticsNode> {
        val nodes = mutableListOf<SemanticsNode>()
        fun walk(node: SemanticsNode) { nodes += node; node.children.forEach(::walk) }
        walk((view as ViewRootForTest).semanticsOwner.rootSemanticsNode)
        return nodes.filter { it.config.getOrNull(SemanticsActions.SetProgress) != null }
    }

    /** The slider's own box, from its left end. */
    private fun LiveSemantics.box(): Rect = thumbs().map { it.boundsInRoot }.let { all ->
        if (all.size == 1) all.single() else Rect(0f, all.first().top, 338 * density, all.first().bottom)
    }

    private var time = 1_000L

    private fun LiveSemantics.send(action: Int, x: Float, y: Float = 0f) {
        view.setLayerType(View.LAYER_TYPE_SOFTWARE, null)
        (view.parent as? View)?.setLayerType(View.LAYER_TYPE_SOFTWARE, null)
        val box = box()
        time += 16
        view.dispatchTouchEvent(MotionEvent.obtain(1_000L, time, action, box.left + x * density, box.center.y + y * density, 0))
    }

    /** A finger down at [from], in dp from the slider's left end, moved by way of each of [through], and lifted there. */
    private suspend fun LiveSemantics.drag(from: Float, vararg through: Float, down: Float = 0f) {
        send(MotionEvent.ACTION_DOWN, from)
        frames(1)
        var at = from
        for (to in through) {
            repeat(8) {
                at += (to - at) / (8 - it)
                send(MotionEvent.ACTION_MOVE, at, down * (it + 1) / 8)
                frames(1)
            }
        }
        send(MotionEvent.ACTION_UP, at, down)
        frames(3)
    }

    private suspend fun LiveSemantics.key(code: Int, meta: Int = 0) {
        for (action in listOf(KeyEvent.ACTION_DOWN, KeyEvent.ACTION_UP)) view.dispatchKeyEvent(KeyEvent(time, time, action, code, 0, meta))
        frames(3)
    }

    /** Where a value stands on the slider, in dp from its left end. */
    private fun place(value: Float) = 10 + 3.18f * value

    @Test fun aDragGoesByTheSteps() {
        start(50f)
        paparazzi.live(content = { Sample(step = 5f) }) { drag(place(50f), place(71f)) }
        assertEquals("told each step once", listOf(55f, 60f, 65f, 70f), told.map { it.single() })
        assertEquals(listOf(listOf(70f)), kept)
        assertEquals(listOf<String?>("70.0"), events)
    }

    @Test fun aDragThatBeginsNearTheThumbKeepsItsDistanceAndOneFurtherOffComesToTheFinger() {
        val ended = linkedMapOf<Float, Float>()
        for (off in listOf(0f, 20f, -20f, 40f)) {
            start(50f)
            paparazzi.live(content = { Sample() }) { drag(place(50f) + off, place(80f) + off) }
            ended[off] = values.single()
        }
        assertEquals("near it", listOf(80f, 80f, 80f), listOf(0f, 20f, -20f).map { Math.round(ended.getValue(it)).toFloat() })
        assertEquals("further off", 80f + 40f / 3.18f, ended.getValue(40f), 0.5f)
    }

    @Test fun aPressBesideTheThumbBringsItAndOneOnItDoesNot() {
        start(50f)
        paparazzi.live(content = { Sample(step = 5f) }) {
            drag(place(50f) + 8f)
            assertEquals("on the thumb", emptyList<List<Float>>(), told)
            assertEquals(emptyList<List<Float>>(), kept)
            drag(place(50f) + 17f)
            assertEquals("a step beside it", listOf(listOf(55f)), told)
            drag(place(20f))
        }
        assertEquals(listOf(listOf(55f), listOf(20f)), kept)
        assertEquals(listOf<String?>("55.0", "20.0"), events)
    }

    @Test fun aDragDownThePageScrollsItAndMovesNoThumb() {
        start(50f)
        var scrolled = 0
        paparazzi.live(content = {
            val scroll = rememberScrollState()
            scrolled = scroll.value
            Column(Modifier.height(200.dp).verticalScroll(scroll).padding(vertical = 100.dp)) {
                Sample()
                Box(Modifier.height(600.dp))
            }
        }) { drag(place(80f), place(80f) + 3f, down = -60f) }
        assertTrue("the page did not scroll", scrolled > 0)
        assertEquals(emptyList<List<Float>>(), told)
        assertEquals(emptyList<List<Float>>(), kept)
    }

    @Test fun aMoveThatComesBackIsNotToldAsOne() {
        start(50f)
        paparazzi.live(content = { Sample(step = 5f) }) { drag(place(50f), place(80f), place(50f)) }
        assertTrue(told.size > 6)
        assertEquals("the value is what it was", emptyList<List<Float>>(), kept)
        assertEquals(emptyList<String?>(), events)
    }

    @Test fun aDragGoesOnWhereTheAppRefusesIt() {
        start(50f)
        paparazzi.live(content = { Sample(step = 10f, refuses = true) }) { drag(place(50f), place(80f)) }
        assertEquals(listOf(60f, 70f, 80f), told.map { it.single() })
        assertEquals("the last it asked for", listOf(listOf(80f)), kept)
        assertEquals(listOf(50f), values)
    }

    @Test fun theNearestOfSeveralComesAndTheOthersStay() {
        start(20f, 80f)
        paparazzi.live(content = { Sample(step = 5f) }) {
            drag(place(35f))
            drag(place(80f), place(60f))
        }
        assertEquals(listOf(listOf(35f, 80f), listOf(35f, 60f)), kept)
        assertEquals(listOf<String?>("[35.0, 80.0]", "[35.0, 60.0]"), events)
    }

    @Test fun aThumbStopsAtTheNextOrTheStepsShortOfItTheAppAsksFor() {
        for ((apart, stops) in listOf(0 to 60f, 2 to 50f)) {
            start(20f, 60f, 90f)
            paparazzi.live(content = { Sample(step = 5f, apart = apart) }) { drag(place(20f), place(75f)) }
            assertEquals("$apart apart", listOf(stops, 60f, 90f), values)
        }
    }

    @Test fun ofTwoOnOnePointTheOneThatCanGoIsTaken() {
        val ended = listOf(80f, 20f).map { to ->
            start(50f, 50f)
            paparazzi.live(content = { Sample(step = 5f) }) { drag(place(50f), place(to)) }
            values
        }
        assertEquals(listOf(listOf(50f, 80f), listOf(20f, 50f)), ended)
        start(50f, 50f)
        paparazzi.live(content = { Sample(step = 5f) }) { drag(place(70f)) }
        assertEquals("a press beside them", listOf(50f, 70f), values)
    }

    @Test fun invertedAndRightToLeftEachTurnItOnce() {
        for ((inverted, rtl) in listOf(true to false, false to true, true to true)) {
            start(50f)
            paparazzi.live(content = { Sample(step = 5f, inverted = inverted, rtl = rtl) }) { drag(place(20f)) }
            assertEquals("inverted $inverted, right to left $rtl", if (inverted == rtl) 20f else 80f, values.single())
        }
    }

    @Test fun theArrowsGoTheWayTheyPointAndUpIsMore() {
        val keys = listOf(KeyEvent.KEYCODE_DPAD_RIGHT, KeyEvent.KEYCODE_DPAD_LEFT, KeyEvent.KEYCODE_DPAD_UP, KeyEvent.KEYCODE_DPAD_DOWN)
        val went = linkedMapOf<String, List<Float>>()
        for ((inverted, rtl) in listOf(false to false, true to false, false to true)) {
            start(50f)
            paparazzi.live(content = { Sample(step = 5f, inverted = inverted, rtl = rtl) }) {
                view.requestFocus()
                key(KeyEvent.KEYCODE_TAB)
                went["inverted $inverted, right to left $rtl"] = keys.map { code ->
                    values = listOf(50f)
                    frames(2)
                    key(code)
                    values.single()
                }
            }
            assertEquals("each key told once", 4, kept.size)
        }
        assertEquals(
            mapOf(
                "inverted false, right to left false" to listOf(55f, 45f, 55f, 45f),
                "inverted true, right to left false" to listOf(45f, 55f, 55f, 45f),
                "inverted false, right to left true" to listOf(45f, 55f, 55f, 45f)
            ),
            went
        )
    }

    @Test fun theOtherKeysAndAnArrowWithNoStep() {
        start(50f)
        paparazzi.live(content = { Sample() }) {
            view.requestFocus()
            key(KeyEvent.KEYCODE_TAB)
            for ((code, meta) in listOf(
                KeyEvent.KEYCODE_DPAD_RIGHT to 0, KeyEvent.KEYCODE_DPAD_RIGHT to KeyEvent.META_SHIFT_ON, KeyEvent.KEYCODE_PAGE_UP to 0,
                KeyEvent.KEYCODE_PAGE_DOWN to 0, KeyEvent.KEYCODE_MOVE_HOME to 0, KeyEvent.KEYCODE_MOVE_HOME to 0, KeyEvent.KEYCODE_MOVE_END to 0
            )) key(code, meta)
        }
        assertEquals("the second Home moved nothing, and was told to nobody", listOf(51f, 61f, 71f, 61f, 0f, 100f), kept.map { Math.round(it.single()).toFloat() })
    }

    @Test fun theKeyboardMovesTheThumbItIsOn() {
        start(20f, 80f)
        paparazzi.live(content = { Sample(step = 5f) }) {
            view.requestFocus()
            key(KeyEvent.KEYCODE_TAB)
            key(KeyEvent.KEYCODE_DPAD_UP)
            key(KeyEvent.KEYCODE_TAB)
            key(KeyEvent.KEYCODE_DPAD_UP)
            key(KeyEvent.KEYCODE_MOVE_HOME)
        }
        assertEquals(listOf(listOf(25f, 80f), listOf(25f, 85f), listOf(25f, 25f)), kept)
    }

    @Test fun talkBackStepsAndSetsEachThumb() {
        start(20f, 80f)
        paparazzi.live(content = { Sample(step = 5f, inverted = true) }) {
            suspend fun set(index: Int, to: Float): Boolean? = thumbs()[index].config[SemanticsActions.SetProgress].action?.invoke(to).also { frames(3) }
            assertEquals(true, set(0, 25f))
            assertEquals(true, set(1, 43f))
            assertEquals("past the other", true, set(1, 10f))
            assertEquals("no further", false, set(1, 10f))
        }
        assertEquals(listOf(listOf(25f, 80f), listOf(25f, 45f), listOf(25f, 25f)), kept)
        assertEquals("the group's own node is not one", 3, events.size)
    }

    @Test fun disabledItTakesNothing() {
        start(50f)
        paparazzi.live(content = { Sample(enabled = false) }) {
            drag(place(50f), place(80f))
            drag(place(20f))
            view.requestFocus()
            key(KeyEvent.KEYCODE_TAB)
            key(KeyEvent.KEYCODE_DPAD_UP)
            assertEquals(false, thumbs().single().config[SemanticsActions.SetProgress].action?.invoke(70f))
        }
        assertEquals(emptyList<List<Float>>(), told)
        assertEquals(emptyList<List<Float>>(), kept)
    }

    // What TalkBack is told.

    @Test fun eachThumbIsNamedAndTheLabelNamesTheGroup() {
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosSlider(listOf(20f, 50f, 80f), {}, valueRange = 0f..100f, label = "Price", showValue = true, step = 5f,
                    errorMessage = "Too wide.", formatValue = { "${it.toInt()} pounds" })
            }
        }) {
            assertEquals("the message, on each", List(3) { "Too wide." }, thumbs().map { it.config.getOrNull(SemanticsProperties.Error) })
            val tree = read()
            val thumbs = tree.merged.filter { it.progressRange != null }
            assertEquals(listOf("Minimum value", "Value 2", "Maximum value"), thumbs.map { it.description })
            assertEquals(listOf("20 pounds", "50 pounds", "80 pounds"), thumbs.map { it.stateDescription })
            assertEquals("the group's name, once", 1, tree.unmerged.count { it.description == "Price" || "Price" in it.texts })
            assertEquals("the readout was heard", 0, tree.unmerged.count { node -> node.texts.any { "–" in it } })
        }
    }

    @Test fun theAppNamesTheThumbs() {
        val tree = paparazzi.readSemantics {
            KozmosMaterialTheme { KozmosSlider(20f..80f, {}, valueRange = 0f..100f, thumbLabels = listOf("Lowest price", " ")) }
        }
        assertEquals("one left empty takes its own", listOf("Lowest price", "Maximum value"), tree.merged.filter { it.progressRange != null }.map { it.description })
    }

    @Test fun aRangeIsToldAsOne() {
        var range by mutableStateOf(20f..80f)
        val ended = mutableListOf<ClosedFloatingPointRange<Float>>()
        paparazzi.live(content = {
            density = LocalDensity.current.density
            KozmosMaterialTheme {
                Box(Modifier.wrapContentSize(Alignment.TopStart).width(338.dp)) { KozmosSlider(range, { range = it }, valueRange = 0f..100f, step = 5f, onValueCommit = { ended += it }) }
            }
        }) { drag(place(80f), place(60f)) }
        assertEquals(20f..60f, range)
        assertEquals(listOf(20f..60f), ended)
    }

    @Test fun aSliderWithNothingNewSaysAndTellsWhatItDid() {
        var value by mutableStateOf(50f)
        paparazzi.live(content = {
            density = LocalDensity.current.density
            KozmosMaterialTheme { Box(Modifier.wrapContentSize(Alignment.TopStart).width(338.dp)) { KozmosSlider(value, { value = it }, valueRange = 0f..100f, label = "Volume") } }
        }) {
            val slider = read().merged.single { it.progressRange != null }
            assertEquals("Volume", slider.description)
            assertEquals("50 of 0 to 100, freely", listOf<Any?>(50f, 0f..100f, 0), slider.progressRange?.let { listOf(it.current, it.range, it.steps) })
            drag(place(50f), place(70.5f))
        }
        assertEquals("between two steps", 70.5f, value, 0.2f)
    }
}
