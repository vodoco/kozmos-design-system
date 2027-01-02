package com.kozmos.components.poiresultcard

import android.os.SystemClock
import android.view.KeyEvent
import android.view.MotionEvent
import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.ReadNode
import com.kozmos.components.adaptivemapshell.KozmosAdaptiveMapShell
import com.kozmos.components.adaptivemapshell.KozmosMapPanelDetent
import com.kozmos.components.adaptivemapshell.KozmosMapPanelPresentation
import com.kozmos.components.adaptivemapshell.kozmosPanelScrollEndPadding
import com.kozmos.components.live
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.poiresultgroup.KozmosPOIResultGroup
import com.kozmos.components.poiresultlist.KozmosPOIResultListItem
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosPOIPresentation
import com.kozmos.contracts.KozmosPOIResultPresentation
import kotlin.math.abs
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * An open group scrolls inside itself (decision 293), read frame by frame in
 * a list that scrolls, and in the shell's sheet under a finger: its height,
 * the list's place, its members' and Hide's, in dp.
 */
class KozmosPOIResultGroupScrollTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    /** What the groups are in. */
    private enum class In { Column, WrappedColumn, LazyColumn, Sheet, SidePanel, NoScroller }

    private inner class Scene(val counts: List<Int>, val kind: In = In.Column, val animated: Boolean = true) {
        val open = mutableStateListOf<Int>()
        var selected by mutableStateOf<String?>(null)
        var height by mutableStateOf(500.dp)
        /** A product's own row in the panel, over the list. */
        var above = 0.dp
        var detent by mutableStateOf<KozmosMapPanelDetent>(KozmosMapPanelDetent.Medium)
        var detents = listOf(KozmosMapPanelDetent.Collapsed, KozmosMapPanelDetent.Medium, KozmosMapPanelDetent.Large)
        var name: (Int, Int) -> String = { group, index -> "$group-$index" }
        val column = ScrollState(0)
        val lazy = LazyListState()

        fun items(group: Int) = (0 until counts[group]).map { index ->
            KozmosPOIResultListItem(
                KozmosPOIPresentation(id = name(group, index), name = "Phone Pod $group-$index"),
                KozmosPOIResultPresentation(poiId = name(group, index), resultIndex = index + 1)
            )
        }

        @Composable
        private fun Group(group: Int) = KozmosPOIResultGroup(
            items = items(group), expanded = group in open, selectedPoiId = selected,
            onSelect = { selected = it }, modifier = Modifier.testTag("group-$group"),
            onExpandedChange = { if (it) open += group else open -= group }
        )

        @Composable
        private fun List(modifier: Modifier, padding: PaddingValues = PaddingValues(0.dp)) = LazyColumn(
            modifier, state = lazy, contentPadding = padding, verticalArrangement = Arrangement.spacedBy(12.dp)
        ) { items(counts.size) { Group(it) } }

        @Composable
        fun Content() = KozmosMaterialTheme {
            CompositionLocalProvider(LocalKozmosAnimatorScale provides if (animated) 1f else 0f) {
                // The host's own size is not the list's to take.
                Box(Modifier.fillMaxSize()) { when (kind) {
                    In.Column, In.WrappedColumn -> Box(Modifier.fillMaxWidth().height(height).testTag("list")) {
                        Column(
                            (if (kind == In.Column) Modifier.fillMaxSize() else Modifier.fillMaxWidth()).verticalScroll(column),
                            verticalArrangement = Arrangement.spacedBy(12.dp)
                        ) { counts.indices.forEach { Group(it) } }
                    }
                    In.LazyColumn -> Box(Modifier.fillMaxWidth().height(height).testTag("list")) { List(Modifier.fillMaxSize()) }
                    In.NoScroller -> Box(Modifier.fillMaxWidth().height(height).testTag("list")) { Group(0) }
                    In.Sheet, In.SidePanel -> CompositionLocalProvider(
                        // Half the density: 720 by 1280, a tablet with the panel asked for beside its map (decision 337).
                        LocalDensity provides if (kind == In.SidePanel) Density(LocalDensity.current.density / 2) else LocalDensity.current
                    ) {
                        KozmosAdaptiveMapShell(
                            map = { Box(Modifier.fillMaxSize()) },
                            panel = {
                                Column {
                                    if (above > 0.dp) Box(Modifier.fillMaxWidth().height(above))
                                    List(Modifier.testTag("list"), PaddingValues(bottom = kozmosPanelScrollEndPadding()))
                                }
                            },
                            panelDetents = detents, panelDetent = detent, onPanelDetentChange = { detent = it },
                            panelPresentation = if (kind == In.SidePanel) KozmosMapPanelPresentation.Side else KozmosMapPanelPresentation.Auto
                        )
                    }
                } }
            }
        }
    }

    private fun run(scene: Scene, millis: Long = 6000, script: suspend LiveSemantics.() -> Unit) =
        paparazzi.live(durationMillis = millis, content = { scene.Content() }, script = script)

    private val LiveSemantics.dp get() = view.resources.displayMetrics.density
    private fun LiveSemantics.inDp(at: Rect) = Rect(at.left / dp, at.top / dp, at.right / dp, at.bottom / dp)
    private fun LiveSemantics.list(): Rect = inDp(read().unmerged.single { it.tag == "list" }.frame)
    /** Where a group is in its list, unclipped. */
    private fun LiveSemantics.group(index: Int, top: Float = list().top): Rect =
        inDp(read().unmerged.single { it.tag == "group-$index" }.frame).translate(0f, -top)
    private fun LiveSemantics.members(group: Int): List<ReadNode> =
        read().merged.filter { it.placed && it.words?.startsWith("Phone Pod $group-") == true }
    private fun LiveSemantics.member(name: String): ReadNode? = read().merged.singleOrNull { it.placed && it.words == "Phone Pod $name" }
    private fun LiveSemantics.hide(): ReadNode? = read().merged.singleOrNull { "Hide" in it.texts }
    private suspend fun LiveSemantics.settle() = frames(16)

    /** Every frame's group and list from [change] on. */
    private suspend fun LiveSemantics.watch(group: Int, frames: Int = 16, each: (Rect) -> Unit = {}, change: () -> Unit): List<Rect> {
        change()
        return (0 until frames).map { frames(1); group(group).also(each) }
    }

    /** Opened, it is as tall as the list shows, its top at the list's, and its members scroll above Hide. */
    @Test fun anOpenGroupFillsWhatItsListShowsAndScrollsInside() {
        for (kind in listOf(In.Column, In.WrappedColumn, In.LazyColumn)) {
            val scene = Scene(listOf(12, 250, 12), kind, animated = false)
            run(scene) {
                val closed = group(1)
                assertTrue("$kind: $closed", closed.top > 100f)
                scene.open += 1
                settle()
                assertEquals("$kind: its top is at the list's", 0f, group(1).top, 1f)
                assertEquals("$kind: it is as tall as the list shows", 500f, group(1).height, 1f)
                assertEquals("$kind: Hide is at the list's foot", list().bottom, inDp(hide()!!.frame).bottom, 1f)
                assertNotNull("$kind: its first member is not in view", member("1-0"))
                val inside = read().unmerged.first { it.scrollBy != null && inDp(it.frame).height in 440f..460f }
                inside.scrollBy!!(0f, 900 * dp)
                frames(40)
                assertEquals("$kind: scrolling its members moves neither it nor its list", 0f, group(1).top, 1f)
                assertEquals("$kind: its members did not scroll", null, member("1-0"))
                assertNotNull("$kind", member("1-12"))

                scene.open.clear()
                settle()
                assertEquals("$kind: closed as it was", closed.height, group(1).height, 1f)
                assertTrue("$kind: folded out of view: ${group(1)}", group(1).top >= -1f && group(1).bottom <= 501f)
                scene.open += 1
                settle()
                assertNotNull("$kind: not from its first member again", member("1-0"))
            }
        }
    }

    /** One that needs less takes less. */
    @Test fun aGroupThatNeedsLessTakesLess() {
        val scene = Scene(listOf(3, 3, 3), animated = false)
        run(scene) {
            val closed = group(0).height
            scene.open += 0
            settle()
            assertTrue("${group(0)}", group(0).height in closed * 1.8f..420f)
            assertEquals(3, members(0).size)
        }
    }

    /** Where one whole member and Hide do not fit, it opens in full and the list alone scrolls; and it is sized again as soon as they do. */
    @Test fun whereNoMemberFitsItOpensInFullAndFollowsTheListsSize() {
        val scene = Scene(listOf(12, 12), animated = false)
        scene.height = 110.dp
        run(scene) {
            scene.open += 0
            settle()
            assertTrue("${group(0)}", group(0).height > 12 * 60)
            for (height in listOf(500, 420, 560)) {
                scene.height = height.dp
                frames(4)
                assertEquals(height.toFloat(), group(0).height, 1f)
            }
            scene.height = 110.dp
            frames(4)
            assertTrue("${group(0)}", group(0).height > 12 * 60)
        }
    }

    /** Drawn open from the start it is sized the same way, though no member has been laid out when it first asks. */
    @Test fun drawnOpenWhereNoMemberFitsItIsInFullFromTheStart() {
        for (kind in listOf(In.Column, In.LazyColumn, In.Sheet)) {
            val scene = Scene(listOf(12, 12), kind, animated = false)
            scene.height = 110.dp
            // With one detent there is no grip: 16 above the list, 16 below it.
            scene.detents = listOf(KozmosMapPanelDetent.Height(142.dp))
            scene.detent = scene.detents.single()
            scene.open += 0
            run(scene) {
                val drawn = (0 until 8).map { frames(1); group(0).height }
                assertTrue("$kind: it stays at $drawn, in ${list()}", drawn.last() > 12 * 60)
            }
        }
    }

    /** Of 250 members, only what comes into view is composed: opened, and drawn open the first time. */
    @Test fun itsMembersAreComposedAsTheyComeIntoView() {
        for (kind in listOf(In.Column, In.WrappedColumn, In.LazyColumn, In.Sheet)) {
            for (first in listOf(false, true)) {
                val scene = Scene(listOf(12, 250, 12), kind)
                if (first) scene.open += 1
                run(scene) {
                    var most = 0
                    fun composed() = read().merged.count { it.words?.startsWith("Phone Pod 1-") == true }
                    if (!first) {
                        assertEquals("$kind", 1, composed())
                        scene.open += 1
                    }
                    repeat(20) { frames(1); most = maxOf(most, composed()) }
                    assertTrue("$kind, open at first $first: of 250 members $most were composed", most in 4..20)
                }
            }
        }
    }

    /** Its height and the list's move to it are one movement, both ways; closing keeps its members drawn until it ends. */
    @Test fun itOpensAndClosesInOneMovement() {
        for (kind in listOf(In.Column, In.LazyColumn)) {
            // A list that scrolls already, so it can follow from the first frame.
            val scene = Scene(listOf(12, 250, 12, 12, 12, 12, 12), kind)
            run(scene) {
                for (opening in listOf(true, false)) {
                    val before = group(1)
                    val drawn = watch(1) { if (opening) scene.open += 1 else scene.open.clear() }
                    val after = group(1)
                    val way = "$kind, ${if (opening) "opening" else "closing"} from $before to $after"
                    assertTrue(way, abs(after.height - before.height) > 300)
                    val moving = drawn.filter { abs(it.height - before.height) > 1 && abs(it.height - after.height) > 1 }
                    assertTrue("$way: ${moving.size} frames on the way", moving.size >= 5)
                    moving.zipWithNext { a, b ->
                        assertTrue("$way: from ${a.height} to ${b.height}", (b.height - a.height) * (if (opening) 1 else -1) >= -0.5f)
                    }
                    if (opening) {
                        for (frame in moving) {
                            val grown = (frame.height - before.height) / (after.height - before.height)
                            val come = (before.top - frame.top) / (before.top - after.top)
                            assertEquals("$way: the height and the list are not one", grown, come, 0.03f)
                        }
                    }
                }
            }
        }
    }

    /** It goes on the standard curve over the standard time. */
    @Test fun itMovesOnTheStandardMotion() {
        val scene = Scene(listOf(12, 250, 12))
        run(scene) {
            val before = group(1).height
            val heights = watch(1, frames = 14) { scene.open += 1 }.map { (it.height - before) / (500 - before) }
            // 33 ms a frame: 0 and 280 are two frames of rest around seven.
            val start = heights.indexOfFirst { it > 0.001f }
            val curve = com.kozmos.tokens.KozmosMotion.semanticsMotionEasingStandard
            for (step in 0..7) {
                val at = ((step + 1) * 1000f / 30) / com.kozmos.tokens.KozmosMotion.semanticsMotionDurationStandard
                assertEquals("frame $step of $heights", curve.transform(at.coerceAtMost(1f)), heights[start + step], 0.02f)
            }
        }
    }

    /** The last group of a list that did not scroll: the list follows as soon as there is anything to scroll. */
    @Test fun theLastGroupOfAShortListEndsInView() {
        for (kind in listOf(In.Column, In.WrappedColumn, In.LazyColumn)) {
            val scene = Scene(listOf(12, 12, 250), kind)
            run(scene) {
                val closed = group(2)
                val drawn = watch(2, frames = 20) { scene.open += 2 }
                assertTrue("$kind", drawn.count { it.height > closed.height + 1 && it.height < 490 } >= 4)
                assertEquals("$kind", 0f, group(2).top, 1f)
                assertEquals("$kind", 500f, group(2).height, 1f)
                assertTrue("$kind: it went past its end: ${drawn.maxOf { it.height }}", drawn.all { it.height < 545 })
                scene.open.clear()
                frames(20)
                assertEquals("$kind", closed.height, group(2).height, 1f)
                assertTrue("$kind: folded out of view: ${group(2)}", group(2).top >= -1f && group(2).bottom <= 501f)
            }
        }
    }

    /** With animations removed it is at its end at once. */
    @Test fun withoutAnimationsItJumps() {
        val scene = Scene(listOf(12, 250, 12), animated = false)
        run(scene) {
            for (opening in listOf(true, false)) {
                val before = group(1)
                val drawn = watch(1) { if (opening) scene.open += 1 else scene.open.clear() }
                val after = group(1)
                assertTrue(abs(after.height - before.height) > 300)
                assertEquals("drawn on the way", emptyList<Float>(),
                    drawn.map { it.height }.filter { abs(it - before.height) > 1 && abs(it - after.height) > 1 })
            }
        }
    }

    /** Pressed again on its way, it turns back from where it is. */
    @Test fun pressedAgainItTurnsBackFromWhereItIs() {
        val scene = Scene(listOf(12, 250, 12))
        run(scene) {
            val closed = group(1)
            var turned: Float? = null
            val drawn = watch(1, frames = 24, each = {
                if (turned == null && it.height > closed.height + 100) { turned = it.height; scene.open.clear() }
            }) { scene.open += 1 }
            val peak = drawn.maxOf { it.height }
            assertTrue("it went on to its end first: $turned to $peak", peak < turned!! + 130)
            assertEquals(closed.height, group(1).height, 1f)
            drawn.dropWhile { it.height < peak }.zipWithNext { a, b -> assertTrue("it jumped from ${a.height} to ${b.height}", a.height - b.height < 160) }
        }
    }

    /** A product that scrolls the list on the way has it where it put it, and the group still opens in full. */
    @Test fun aProductThatScrollsTheListWins() {
        for (kind in listOf(In.Column, In.LazyColumn)) {
            val scene = Scene(listOf(12, 250, 12, 12, 12, 12, 12, 12), kind)
            run(scene) {
                val closed = group(1)
                val top = closed.top
                var did = false
                watch(1, each = {
                    if (!did && it.height > closed.height + 60) {
                        did = true
                        // To 20dp from its start, wherever it is by now.
                        val by = it.top * dp - (top - 20) * dp
                        if (kind == In.Column) scene.column.dispatchRawDelta(by) else scene.lazy.dispatchRawDelta(by)
                    }
                }) { scene.open += 1 }
                assertTrue(did)
                assertEquals("$kind", top - 20, group(1).top, 1f)
                assertEquals("$kind", 500f, group(1).height, 1f)
            }
        }
    }

    /** A member newly selected comes into view in its group, and the group in its list. */
    @Test fun aSelectedMemberComesIntoViewInItsGroupAndTheGroupInItsList() {
        for (animated in listOf(true, false)) {
            val scene = Scene(listOf(12, 250, 12, 12, 12, 12, 12, 12), animated = animated)
            run(scene) {
                scene.open += 1
                settle()
                for (selected in listOf("1-120", "1-7", "1-9")) {
                    scene.column.dispatchRawDelta(-10_000f)
                    frames(2)
                    assertTrue(group(1).top > 50)
                    scene.selected = selected
                    frames(40)
                    assertEquals("$selected: the group", 0f, group(1).top, 1f)
                    val row = member(selected) ?: error("$selected is not in view, animated $animated: ${members(1).map { it.words }}")
                    val at = inDp(row.frame).translate(0f, -list().top)
                    assertTrue("$selected at $at, animated $animated", at.top >= -1f && at.bottom <= 500f - 46f)
                }
            }
        }
    }

    /** TalkBack folds it from any member, by an action with Hide's words, beside the card's own; closed, a member has none. */
    @Test fun everyMemberOfAnOpenGroupTakesHideAsAnAction() {
        val changes = mutableListOf<Boolean>()
        paparazzi.live(content = {
            KozmosMaterialTheme {
                Box(Modifier.fillMaxSize()) {
                    KozmosPOIResultGroup(
                        items = Scene(listOf(5)).items(0), onSelect = {}, onExpandedChange = { changes += it },
                        hideLabel = "Einklappen", onOpen = {}, openLabel = "Details"
                    )
                }
            }
        }) {
            assertEquals(setOf("Details"), members(0).single().customActions.keys)
            read().merged.single { "Show 4 more" in it.texts }.click!!()
            settle()
            assertEquals(List(5) { setOf("Details", "Einklappen") }, members(0).map { it.customActions.keys })
            assertTrue(members(0)[3].customActions.getValue("Einklappen")())
            settle()
            assertEquals(setOf("Details"), members(0).single().customActions.keys)
            assertEquals(listOf(true, false), changes)
        }
    }

    /** Escape goes from a member to Hide, and folds nothing; on Hide, and in a closed group, it is not taken. */
    @Test fun escapeGoesFromAMemberToHide() {
        val scene = Scene(listOf(250))
        run(scene) {
            fun escape(): Boolean {
                val now = SystemClock.uptimeMillis()
                return listOf(KeyEvent.ACTION_DOWN, KeyEvent.ACTION_UP).map { view.dispatchKeyEvent(KeyEvent(now, now, it, KeyEvent.KEYCODE_ESCAPE, 0)) }.any { it }
            }
            view.requestFocus()
            member("0-0")!!.requestFocus!!()
            frames(2)
            assertFalse("a closed group took Escape", escape())
            scene.open += 0
            settle()
            member("0-2")!!.requestFocus!!()
            frames(2)
            assertEquals(true, member("0-2")!!.focused)
            assertTrue("Escape was not taken", escape())
            frames(2)
            assertEquals(true, hide()!!.focused)
            assertEquals(listOf(0), scene.open.toList())
            assertFalse("Hide took Escape", escape())
        }
    }

    /** A product may hold one place twice in a group. */
    @Test fun twoMembersOfOneIdAreBothDrawn() {
        val scene = Scene(listOf(4), animated = false)
        scene.name = { _, index -> "${index / 2}" }
        run(scene) {
            scene.open += 0
            settle()
            assertEquals(4, members(0).size)
        }
    }

    /** In a box of its own that does not scroll it is no taller than the box, and Hide is in it. */
    @Test fun withNothingToScrollItFillsTheBoxItIsIn() {
        val scene = Scene(listOf(250), In.NoScroller)
        run(scene) {
            scene.open += 0
            settle()
            assertEquals(500f, group(0).height, 1f)
            assertEquals(list().bottom, inDp(hide()!!.frame).bottom, 1f)
        }
    }

    // MARK: in the shell

    /** A finger that goes [by] dp down the screen from [from], and lifts where it has stopped. */
    private suspend fun LiveSemantics.drag(from: Float, by: Float, steps: Int = 20) {
        val x = view.width / 2f
        val down = SystemClock.uptimeMillis()
        fun send(action: Int, y: Float) = view.dispatchTouchEvent(MotionEvent.obtain(down, SystemClock.uptimeMillis(), action, x, y * dp, 0))
        send(MotionEvent.ACTION_DOWN, from)
        for (step in 1..steps) { frames(1); send(MotionEvent.ACTION_MOVE, from + by * step / steps) }
        repeat(4) { frames(1); send(MotionEvent.ACTION_MOVE, from + by) }
        send(MotionEvent.ACTION_UP, from + by)
        settle()
    }

    private val LiveSemantics.screen get() = view.height / dp

    /** Where Hide ends in a sheet: 16 above the screen's edge, inside the sheet's line and the group's. */
    private val LiveSemantics.sheetFoot get() = screen - 16 - 2

    /**
     * In the shell's sheet: open at medium, Hide is in view above the screen's
     * edge and the group's top at the list's. A drag up is the sheet's below
     * the largest detent, and the group's there; one down scrolls the group
     * back, then the list, and only then pulls the sheet.
     */
    @Test fun aDragOnAnOpenGroupInTheSheetScrollsItBackBeforeItPullsTheSheet() {
        val scene = Scene(listOf(12, 250, 12), In.Sheet)
        run(scene, millis = 14_000) {
            val top = group(0, 0f).top
            scene.open += 1
            frames(20)
            assertEquals("its top is not at the list's", top, group(1, 0f).top, 1f)
            val foot = inDp(hide()!!.frame).bottom
            assertEquals("Hide is not 16 above the screen's edge at medium", sheetFoot, foot, 1f)

            drag(from = foot - 120, by = -300f)
            assertEquals("a drag up below the largest detent is the sheet's", KozmosMapPanelDetent.Large, scene.detent)
            assertNotNull("it scrolled the group too", member("1-0"))
            assertEquals(sheetFoot, inDp(hide()!!.frame).bottom, 1f)
            val grown = group(1, 0f)
            assertTrue("the group did not grow with the sheet: $grown", grown.height > 480)

            drag(from = 500f, by = -330f)
            assertEquals("the group did not take the drag up", null, member("1-0"))
            assertEquals("the group moved", grown, group(1, 0f))
            drag(from = 200f, by = 150f)
            assertEquals("a short drag down pulled the sheet", KozmosMapPanelDetent.Large, scene.detent)
            assertEquals("a short drag down scrolled all of it back", null, member("1-0"))
            assertEquals("a short drag down moved the list", grown, group(1, 0f))
            drag(from = 200f, by = 170f)
            assertEquals("the sheet was pulled before the list was back", KozmosMapPanelDetent.Large, scene.detent)
            assertNotNull("the group is not back", member("1-0"))
            // What is left of the way is the list's, then the sheet's.
            drag(from = 200f, by = 420f, steps = 40)
            assertTrue("the list is not back", group(0, 0f).top >= top - 1)
            assertEquals(KozmosMapPanelDetent.Medium, scene.detent)
        }
    }

    /** At the members' end the same drag goes on to the list, as Compose's nested scrolling has it. */
    @Test fun aDragPastTheMembersEndGoesOnToTheList() {
        val scene = Scene(listOf(8, 12, 12, 12), In.LazyColumn)
        run(scene, millis = 9000) {
            scene.open += 0
            settle()
            assertEquals(500f, group(0).height, 1f)
            drag(from = 400f, by = -380f, steps = 30)
            assertNotNull("the last member is not in view", member("0-7"))
            assertTrue("the list did not go on with the drag: ${group(0)}", group(0).top < -100)
            assertNotNull("the next group is not in view", member("1-0"))
        }
    }

    /** A sheet pulled down to its peek keeps its open group and where that is scrolled to, and composes no more of it. */
    @Test fun aCollapsedSheetKeepsItsGroupsPlace() {
        val scene = Scene(listOf(250, 12), In.Sheet)
        run(scene, millis = 9000) {
            scene.open += 0
            frames(20)
            val medium = group(0, 0f)
            scene.detent = KozmosMapPanelDetent.Large
            frames(20)
            val large = group(0, 0f)
            drag(from = 500f, by = -330f)
            val shown = members(0).first().words
            assertTrue(shown != "Phone Pod 0-0")
            var most = 0
            for (detent in listOf(KozmosMapPanelDetent.Collapsed, KozmosMapPanelDetent.Medium)) {
                scene.detent = detent
                repeat(20) { frames(1); most = maxOf(most, members(0).size) }
                assertEquals("$detent", medium.height, group(0, 0f).height, 1f)
            }
            scene.detent = KozmosMapPanelDetent.Large
            frames(20)
            assertEquals(large, group(0, 0f))
            assertEquals(shown, members(0).first().words)
            assertTrue("$most members were composed", most < 20)
        }
    }

    /** A sheet fitted to its content grows with its group, as one, to the most it can be. */
    @Test fun aSheetFittedToItsContentGrowsWithItsGroup() {
        val scene = Scene(listOf(250), In.Sheet)
        scene.detents = listOf(KozmosMapPanelDetent.Collapsed, KozmosMapPanelDetent.Content)
        scene.detent = KozmosMapPanelDetent.Content
        run(scene) {
            val closed = group(0, 0f)
            val drawn = (0 until 24).map {
                if (it == 0) scene.open += 0
                frames(1)
                inDp(read().merged.single { node -> node.expand != null || node.collapse != null }.frame).bottom to group(0, 0f)
            }
            for ((foot, group) in drawn) assertEquals("Hide left the screen's edge, the group at $group", sheetFoot, foot, 2f)
            assertTrue("$closed", drawn.count { it.second.height > closed.height + 1 && it.second.height < 500 } >= 4)
            assertTrue("${drawn.last()}", drawn.last().second.height > 520)
            assertEquals(drawn.last().second, group(0, 0f))
        }
    }

    /** Beside the map the panel grows with its group, as one, to the most it can be. */
    @Test fun aSidePanelGrowsWithItsGroupToTheMostItCanBe() {
        var most = Rect.Zero
        // A list too long for the panel has it as tall as it goes.
        run(Scene(List(60) { 3 }, In.SidePanel)) { frames(3); most = list() }
        val scene = Scene(listOf(12, 250, 12), In.SidePanel)
        run(scene) {
            frames(3)
            val closed = list()
            assertTrue("$closed of $most", closed.height < most.height - 200)
            val drawn = (0 until 20).map { if (it == 0) scene.open += 1; frames(1); list().height }
            // It is there before the group is, which the list still brings up.
            assertTrue("$drawn", drawn.count { it > closed.height + 1 && it < most.height - 1 } >= 3)
            assertEquals("the panel is not as tall as it goes", most, list())
            assertEquals("its top is not at the list's", 0f, group(1).top, 1f)
            assertTrue("${group(1)} of $most", group(1).height in most.height - 9..most.height)
            assertTrue("Hide is not in view", inDp(hide()!!.frame).bottom <= most.bottom)
            assertTrue("${members(1).size} members were composed", members(1).size in 5..40)
            scene.open.clear()
            frames(20)
            assertEquals(closed, list())
        }
    }

    /** What a product keeps above the list in the panel is not the group's to fill. */
    @Test fun aRowAboveTheListInThePanelIsNotTheGroups() {
        for (kind in listOf(In.Sheet, In.SidePanel)) {
            val scene = Scene(listOf(12, 250, 12), kind)
            scene.above = 90.dp
            run(scene) {
                scene.open += 1
                frames(20)
                assertEquals("$kind: its top is not at the list's", 0f, group(1).top, 1f)
                val foot = inDp(hide()!!.frame).bottom
                if (kind == In.Sheet) {
                    assertEquals("$kind: Hide is not 16 above the screen's edge", sheetFoot, foot, 1f)
                } else {
                    assertTrue("$kind: Hide ends at $foot in ${list()}", foot in list().bottom - 9..list().bottom)
                }
            }
        }
    }

    /** Nothing is asked of the shell while no group is open: its content is as it was. */
    @Test fun closedAgainTheSheetsContentIsAsItWas() {
        val scene = Scene(listOf(12, 250, 12), In.Sheet)
        run(scene, millis = 5000) {
            val before = (0..2).map { group(it, 0f) }
            scene.open += 1
            frames(20)
            scene.open.clear()
            frames(20)
            assertEquals(before, (0..2).map { group(it, 0f) })
        }
    }
}
