package com.kozmos.components.poiresultlist

import android.os.SystemClock
import android.view.MotionEvent
import android.view.View
import androidx.compose.foundation.ScrollState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.gestures.animateScrollBy
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.adaptivemapshell.KozmosAdaptiveMapShell
import com.kozmos.components.adaptivemapshell.KozmosMapPanelDetent
import com.kozmos.components.adaptivemapshell.kozmosPanelScrollEndPadding
import com.kozmos.components.live
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosPOIPresentation
import com.kozmos.contracts.KozmosPOIResultAction
import com.kozmos.contracts.KozmosPOIResultActionPresentation
import com.kozmos.contracts.KozmosPOIResultPresentation
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** `scrollSelectedIntoView` (GAP-442): where the selected result is in what scrolls its list, in dp, frame by frame. */
class KozmosPOIResultListRevealTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private enum class In { Column, LazyColumn, Sheet }

    private inner class Scene(val kind: In = In.Column, val animated: Boolean = true, count: Int = 14) {
        var on by mutableStateOf(true)
        var selected by mutableStateOf<String?>(null)
        var items by mutableStateOf<List<KozmosPOIResultListEntry>>((0 until count).map(::item))
        var height by mutableStateOf(500.dp)
        var redrawn by mutableStateOf(0)
        var under by mutableStateOf(0.dp)
        val column = ScrollState(0)
        val lazy = LazyListState()
        val page = ScrollState(0)
        lateinit var scope: CoroutineScope

        @Composable
        private fun Results() = KozmosPOIResultList(
            items, "$redrawn results", { selected = it }, Modifier.padding(bottom = under), selectedPoiId = selected, scrollSelectedIntoView = on,
            onAction = { _, _ -> }
        )

        @Composable
        fun Content() = KozmosMaterialTheme {
            scope = rememberCoroutineScope()
            CompositionLocalProvider(LocalKozmosAnimatorScale provides if (animated) 1f else 0f) {
                Box(Modifier.fillMaxSize()) { when (kind) {
                    // On a page that scrolls too, which is to stay where it is.
                    In.Column -> Column(Modifier.fillMaxSize().verticalScroll(page)) {
                        Box(Modifier.fillMaxWidth().height(height).testTag("list")) {
                            Column(Modifier.fillMaxSize().verticalScroll(column)) { Results() }
                        }
                        Box(Modifier.fillMaxWidth().height(900.dp))
                    }
                    In.LazyColumn -> Box(Modifier.fillMaxWidth().height(height).testTag("list")) {
                        LazyColumn(Modifier.fillMaxSize(), state = lazy, verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            item { Results() }
                            items(3) { Box(Modifier.fillMaxWidth().height(600.dp)) }
                        }
                    }
                    In.Sheet -> KozmosAdaptiveMapShell(
                        map = { Box(Modifier.fillMaxSize()) },
                        panel = {
                            LazyColumn(Modifier.testTag("list"), contentPadding = PaddingValues(bottom = kozmosPanelScrollEndPadding())) { item { Results() } }
                        },
                        panelDetents = listOf(KozmosMapPanelDetent.Medium, KozmosMapPanelDetent.Large), panelDetent = KozmosMapPanelDetent.Medium
                    )
                } }
            }
        }
    }

    private fun run(scene: Scene, millis: Long = 9000, script: suspend LiveSemantics.() -> Unit) =
        paparazzi.live(durationMillis = millis, content = { scene.Content() }, script = script)

    private val LiveSemantics.dp get() = view.resources.displayMetrics.density
    private fun LiveSemantics.inDp(at: Rect) = Rect(at.left / dp, at.top / dp, at.right / dp, at.bottom / dp)
    private fun LiveSemantics.list(): Rect = inDp(read().unmerged.single { it.tag == "list" }.frame)
    /** A result's card in the list, from the list's top, however far out of it. */
    private fun LiveSemantics.place(name: String): Rect =
        inDp(read().merged.single { it.placed && it.click != null && it.words?.contains("Place $name.") == true }.frame).translate(0f, -list().top)
    private suspend fun LiveSemantics.settle() = frames(26)

    /** Below, it comes to 12 over the foot; above, to 12 under the top; in view, nothing moves. Nor does the page around it, ever. */
    @Test fun aSelectedResultComesIntoViewByTheLeastDistance() {
        for (kind in listOf(In.Column, In.LazyColumn)) for (animated in listOf(true, false)) {
            val scene = Scene(kind, animated)
            run(scene) {
                val named = "$kind, animated $animated"
                scene.selected = "9"
                settle()
                assertEquals("$named: 12 over the foot", 488f, place("9").bottom, 1f)
                scene.selected = "8"
                settle()
                assertEquals("$named: one in view moved", 488f, place("9").bottom, 1f)
                scene.selected = "2"
                settle()
                assertEquals("$named: 12 under the top", 12f, place("2").top, 1f)
                assertEquals("$named: the page moved", 0, scene.page.value)
            }
        }
    }

    /** The first and the last have what is beside them, and the page takes nothing of a scroll that goes no further. */
    @Test fun atTheListsEndsItGoesToThemAndNoFurther() {
        val scene = Scene()
        run(scene) {
            scene.selected = "13"
            settle()
            assertEquals(500f, place("13").bottom, 1f)
            assertEquals(scene.column.maxValue, scene.column.value)
            assertEquals("the page moved", 0, scene.page.value)
            scene.selected = "0"
            settle()
            assertEquals(0, scene.column.value)
        }
    }

    /**
     * GAP-628: Compose does not tell a part in one item of a lazy list whether
     * more comes after it, and a scroll asked for where nothing does moves the
     * page round it. So the last result comes to the foot, the page stays, and
     * room under the list in its own item is counted.
     */
    @Test fun theLastInALazyItemComesToTheFootOrToTheRoomUnderIt() {
        for (under in listOf(0, 12)) {
            val scene = Scene(In.LazyColumn)
            scene.under = under.dp
            run(scene) {
                scene.selected = "13"
                settle()
                assertEquals("$under under the list", 500f - under, place("13").bottom, 1f)
                assertTrue("there is more below", scene.lazy.canScrollForward)
            }
        }
    }

    /** Off, which it is until asked for, nothing moves; turned on, it brings in what it has not. */
    @Test fun offNothingMovesAndTurnedOnItBringsInWhatItHasNot() {
        val scene = Scene()
        scene.on = false
        scene.selected = "9"
        run(scene) {
            settle()
            assertEquals(0, scene.column.value)
            scene.on = true
            settle()
            assertEquals(488f, place("9").bottom, 1f)
        }
    }

    @Test fun theFirstSelectionIsBroughtInAsTheListAppears() {
        val scene = Scene()
        scene.selected = "9"
        run(scene) {
            settle()
            assertEquals(488f, place("9").bottom, 1f)
        }
    }

    /** A pin's tap that comes before the results brings its result in as they arrive, and a new list of the same ones moves nothing. */
    @Test fun aSelectionWaitsForItsResultAndIsBroughtInOnce() {
        val scene = Scene()
        val all = scene.items
        scene.items = all.take(5)
        run(scene) {
            scene.selected = "9"
            settle()
            assertEquals(0, scene.column.value)
            scene.items = all
            settle()
            assertEquals(488f, place("9").bottom, 1f)
            scene.scope.launch { scene.column.scrollTo(0) }
            frames(4)
            scene.items = all.toList()
            scene.redrawn++
            settle()
            assertEquals("brought in again", 0, scene.column.value)
            // Its result gone and back is a new one.
            scene.items = all.take(5)
            settle()
            scene.items = all
            settle()
            assertEquals(488f, place("9").bottom, 1f)
        }
    }

    /** Scrolled out of a lazy list and back, the list is drawn anew, and still brings nothing in again. */
    @Test fun scrolledOutOfALazyListAndBackItMovesNothing() {
        val scene = Scene(In.LazyColumn, animated = false)
        run(scene) {
            scene.selected = "9"
            settle()
            scene.scope.launch { scene.lazy.scrollToItem(2) }
            settle()
            assertTrue("it is out of sight", read().merged.none { it.words?.contains("Place 9.") == true && it.placed })
            scene.scope.launch { scene.lazy.scrollToItem(0) }
            settle()
            assertEquals(0, scene.lazy.firstVisibleItemIndex)
            assertEquals("brought in again", 0, scene.lazy.firstVisibleItemScrollOffset)
        }
    }

    private suspend fun LiveSemantics.finger(action: Int, y: Float) {
        // Drawn in software: a ripple takes layoutlib's hardware renderer down.
        view.setLayerType(View.LAYER_TYPE_SOFTWARE, null)
        (view.parent as? View)?.setLayerType(View.LAYER_TYPE_SOFTWARE, null)
        val x = view.width / 2f
        if (action == MotionEvent.ACTION_DOWN) down = SystemClock.uptimeMillis()
        val event = MotionEvent.obtain(down, SystemClock.uptimeMillis(), action, x, (list().top + y) * dp, 0)
        view.dispatchTouchEvent(event)
        event.recycle()
        frames(1)
    }
    private var down = 0L

    /** While a finger is on the list nothing moves but by it; once it has left, and the list has come to rest, the result comes in. */
    @Test fun itWaitsForAFingerToLeaveTheList() {
        val scene = Scene()
        run(scene) {
            finger(MotionEvent.ACTION_DOWN, 300f)
            scene.selected = "9"
            settle()
            assertEquals("moved under a finger", 0, scene.column.value)
            for (step in 1..6) finger(MotionEvent.ACTION_MOVE, 300f - 10 * step)
            repeat(8) { finger(MotionEvent.ACTION_MOVE, 240f) }
            val dragged = scene.column.value / dp
            assertTrue("dragged by $dragged", dragged in 20f..60f)
            settle()
            assertEquals("moved under a finger that rests", dragged, scene.column.value / dp, 0.1f)
            finger(MotionEvent.ACTION_UP, 240f)
            settle()
            assertEquals(488f, place("9").bottom, 1f)
        }
    }

    /** A finger that comes down on the way ends it, where it is, for good. */
    @Test fun aFingerThatComesDownEndsIt() {
        val scene = Scene()
        run(scene) {
            scene.selected = "9"
            while (scene.column.value == 0) frames(1)
            frames(2)
            finger(MotionEvent.ACTION_DOWN, 300f)
            frames(1)
            val at = scene.column.value
            assertTrue("it had got there", place("9").bottom > 520f)
            settle()
            assertEquals("went on under a finger", at, scene.column.value)
            finger(MotionEvent.ACTION_UP, 300f)
            settle()
            assertEquals("went on once it left", at, scene.column.value)
        }
    }

    /** A scroll the product has under way comes to its end first. */
    @Test fun itWaitsForTheListsOwnScroll() {
        val scene = Scene()
        run(scene) {
            val seen = mutableListOf<Int>()
            scene.scope.launch { scene.column.animateScrollBy(300 * dp, tween(1000)) }
            frames(2)
            scene.selected = "0"
            repeat(60) { frames(1); seen += scene.column.value }
            assertTrue("it reached ${seen.max()}", seen.max() >= (300 * dp).toInt() - 1)
            assertEquals("and then the first came in", 0, scene.column.value)
        }
    }

    /** With the actions its selection opens, all of it. */
    @Test fun itIsBroughtInWithTheActionsItOpens() {
        val scene = Scene()
        scene.items = (0 until 14).map { item(it, actions = true) }
        run(scene) {
            val closed = place("9").height
            scene.selected = "9"
            settle()
            val go = inDp(read().merged.single { it.placed && "Go" in it.texts }.frame).bottom - list().top
            assertTrue("its actions end at $go, its card was $closed", go in 420f..488f)
        }
    }

    /** One taller than the view comes in by its top, where its name is. */
    @Test fun oneTallerThanTheViewComesInByItsTop() {
        val scene = Scene()
        scene.height = 60.dp
        run(scene) {
            assertTrue(place("9").height > 60f)
            scene.selected = "9"
            settle()
            assertEquals(12f, place("9").top, 1f)
        }
    }

    /** In the shell's sheet, a result comes in where the sheet shows it, not under the screen's edge. */
    @Test fun inASheetItComesIntoWhatTheSheetShows() {
        val scene = Scene(In.Sheet, count = 20)
        run(scene) {
            scene.selected = "9"
            settle()
            val foot = inDp(read().merged.first().frame).bottom - list().top
            val end = place("9").bottom
            assertTrue("it ends at $end and the screen at $foot", end in foot - 60f..foot - 12f)
        }
    }

    private fun LiveSemantics.group(): Rect =
        inDp(read().unmerged.single { it.description == "Group" }.frame).translate(0f, -list().top)

    /** Folded away in its group, it brings the group in, which stays closed. */
    @Test fun aFoldedMemberBringsItsGroupIn() {
        val scene = Scene()
        scene.items = (0 until 9).map(::item) + group(6) + (30 until 36).map(::item)
        run(scene) {
            scene.selected = "103"
            settle()
            assertEquals(488f, group().bottom, 1f)
            assertNull("it opened", read().merged.firstOrNull { it.words?.contains("Place 103.") == true && it.placed })
            assertTrue(read().merged.any { "Show 5 more" in it.texts })
        }
    }

    /** In an open group that scrolls inside itself, the member comes into view in the group, and all of the group in the list; from the first drawing too. */
    @Test fun aMemberOfAnOpenGroupComesInInItsGroup() {
        for (first in listOf(false, true)) {
            val scene = Scene()
            scene.items = (0 until 9).map(::item) + group(40, open = true) + (30 until 36).map(::item)
            if (first) scene.selected = "125"
            run(scene) {
                if (!first) {
                    settle()
                    assertEquals(0, scene.column.value)
                    scene.selected = "125"
                }
                settle(); settle()
                assertEquals("first $first: the whole group", 0f, group().top, 1.5f)
                val member = place("125")
                assertTrue("first $first: $member", member.top >= -1f && member.bottom <= 456f)
            }
        }
    }

    /** Off, a group still shows its own chosen member, as it does alone. */
    @Test fun offAGroupStillShowsItsOwn() {
        val scene = Scene()
        scene.on = false
        scene.items = (0 until 9).map(::item) + group(40, open = true)
        run(scene) {
            settle()
            scene.selected = "125"
            settle(); settle()
            assertTrue("${place("125")}", place("125").run { top >= -1f && bottom <= 456f })
        }
    }

    private fun item(index: Int, actions: Boolean = false) = KozmosPOIResultListItem(
        KozmosPOIPresentation(id = "$index", name = "Place $index."),
        KozmosPOIResultPresentation(
            poiId = "$index", resultIndex = index + 1,
            actions = if (actions) listOf(KozmosPOIResultActionPresentation(KozmosPOIResultAction.Navigate, "Go")) else emptyList()
        )
    )
    private fun item(index: Int) = item(index, actions = false)
    private fun group(count: Int, open: Boolean = false) =
        KozmosPOIResultListGroup("coffee", (100 until 100 + count).map(::item), label = "Group", defaultExpanded = open)
}
