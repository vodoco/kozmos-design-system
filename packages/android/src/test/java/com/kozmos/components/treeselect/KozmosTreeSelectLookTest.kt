package com.kozmos.components.treeselect

import android.os.Handler
import android.os.Looper
import android.view.Choreographer
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.drawPart
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.live
import com.kozmos.components.looks.commonest
import com.kozmos.components.looks.drawOverlay
import com.kozmos.components.looks.rolesDrawn
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.select.KozmosSelect
import com.kozmos.components.select.KozmosSelectTrigger
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.tree.KozmosTreeNode
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Runnable
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import kotlin.coroutines.CoroutineContext

/** GAP-322's looks: a select's field, a path cut at its start, and a tree in a select's panel. */
@OptIn(ExperimentalMaterial3Api::class)
class KozmosTreeSelectLookTest {
    private val frames = KeptFrames()

    /** 360 by 400, as the list table's: a taller frame is read more coarsely. */
    @get:Rule val paparazzi = Paparazzi(deviceConfig = DeviceConfig.NEXUS_5.copy(screenHeight = 1200), snapshotHandler = frames.handler, supportsRtl = true)

    private val place = listOf(KozmosTreeNode("harbour", "Harbour Medical Centre", listOf(KozmosTreeNode("out", "Outpatients building", listOf(KozmosTreeNode("eye", "Eye clinic waiting room"))))))

    private fun draw(dark: Boolean = false, rtl: Boolean = false, fontScale: Float = 1f, wide: Int = 300, content: @Composable () -> Unit) = paparazzi.drawPart(frames, dark, zoom = 1f) {
        CompositionLocalProvider(
            LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr,
            LocalDensity provides Density(LocalDensity.current.density, fontScale)
        ) { Box(Modifier.width(wide.dp).testTag("field")) { content() } }
    }

    private fun assertSame(what: String, one: PartDrawing, other: PartDrawing, within: Rect) {
        var off = 0
        var y = within.top
        while (y < within.bottom) {
            var x = within.left
            while (x < within.right) {
                if (!DrawnPixels.matches(one.at(x, y), other.at(x, y), 2)) off++
                x += 0.4f
            }
            y += 0.4f
        }
        assertEquals("$what: points that differ", 0, off)
    }

    @Test fun theFieldIsSelectsToThePixel() {
        val one = listOf(KozmosTreeNode("clinic", "Clinic"))
        for (dark in listOf(false, true)) for (rtl in listOf(false, true)) for (fontScale in listOf(1f, 2f)) for (state in listOf("chosen", "empty", "error", "disabled")) {
            val value = if (state == "empty") "" else "clinic"
            val select = draw(dark, rtl, fontScale) {
                KozmosSelect(false, {}, { KozmosSelectTrigger(if (value.isEmpty()) null else "Clinic", "Choose a type", enabled = state != "disabled", error = state == "error") }) {}
            }
            val tree = draw(dark, rtl, fontScale) {
                KozmosTreeSelect(one, value, { _, _ -> }, placeholder = "Choose a type", enabled = state != "disabled", error = state == "error")
            }
            assertSame("$state, dark $dark, rtl $rtl, text $fontScale", select, tree, Rect(-4f, -4f, 304f, 48f))
        }
    }

    @Test fun readOnlyItHasTheReadOnlyGreyAndItsWordsInFullInk() {
        for (dark in listOf(false, true)) {
            val roles = paparazzi.rolesDrawn(frames, dark)
            val drawn = draw(dark) { KozmosTreeSelect(place, "harbour", { _, _ -> }, readOnly = true) }
            assertTrue("its grey", DrawnPixels.matches(drawn.at(200f, 22f), roles.getValue("primitives-colors-background-100"), 3))
            assertTrue("full ink", drawn.count(roles.getValue("primitives-colors-foreground-0"), Rect(12f, 10f, 170f, 34f), 40) > 20)
        }
    }

    /** The choice whole beside the arrow, which stays as it is, and the cut 12 in at the path's start. */
    @Test fun aLongPathIsCutAtItsStartAndNeverMovesTheArrow() {
        for (rtl in listOf(false, true)) for (dark in listOf(false, true)) {
            val on = "rtl $rtl, dark $dark"
            val short = draw(dark, rtl) { KozmosTreeSelect(place, "harbour", { _, _ -> }) }
            val long = draw(dark, rtl) { KozmosTreeSelect(place, "eye", { _, _ -> }) }
            // Alone in a tree: the same name, whole.
            val alone = draw(dark, rtl) { KozmosTreeSelect(listOf(KozmosTreeNode("eye", "Eye clinic waiting room")), "eye", { _, _ -> }) }
            fun ink(of: PartDrawing, within: Rect) = checkNotNull(of.extent(within) { !DrawnPixels.matches(it, of.page, 30) }) { on }
            val left = drawn(long, rtl)
            val arrow = Rect(left + if (rtl) 2f else 264f, 6f, left + if (rtl) 36f else 298f, 38f)
            assertSame("$on: the arrow", short, long, arrow)
            val words = Rect(left + if (rtl) 36f else 4f, 10f, left + if (rtl) 296f else 264f, 34f)
            val path = ink(long, words)
            assertTrue("$on: 12 in at both ends: $path in $words", path.left >= words.left + (if (rtl) 0f else 8f) - 0.5f && path.right <= words.right - (if (rtl) 8f else 0f) + 0.5f)
            assertTrue("$on: as long as there is room, less a letter at most: ${path.width}", path.width > 240f)
            // The last name against the same name alone. Right to left it is at the left end, in Latin letters too, as on the web.
            val name = ink(alone, words)
            sameInk("$on: the choice", alone, name, long, if (rtl) path.left else path.right - name.width)
        }
    }

    /** Right to left the path runs from the right, and each name keeps its own letters' direction: one of two scripts is drawn as it is alone. */
    @Test fun rightToLeftAPathRunsFromTheRightWhateverItsLetters() {
        for ((first, last) in listOf("Block B" to "Ward 4", "Block B" to "عيادة Eye 3", "عيادة Eye 3" to "Ward 4", "عيادة" to "Ward 4")) {
            val on = "$first, then $last"
            val path = draw(rtl = true) { KozmosTreeSelect(under(first, last), last, { _, _ -> }) }
            assertEquals("said as it is given, with nothing of what orders it", listOf("$first, $last"), path.tree.merged.flatMap { it.texts })
            val left = drawn(path, true)
            fun ink(of: PartDrawing) = checkNotNull(of.extent(Rect(left + 36f, 10f, left + 296f, 34f)) { !DrawnPixels.matches(it, of.page, 30) }) { on }
            val whole = ink(path)
            for (name in listOf(first, last)) {
                // By itself in a tree: the same name.
                val alone = draw(rtl = true) { KozmosTreeSelect(under(name), name, { _, _ -> }) }
                val box = ink(alone)
                sameInk("$on: $name", alone, box, path, if (name == first) whole.right - box.width else whole.left)
            }
        }
    }

    private fun under(vararg names: String): List<KozmosTreeNode> = names.foldRight(emptyList()) { name, below -> listOf(KozmosTreeNode(name, name, below)) }

    /** [name]'s words in [alone] against those from [from] in [other], 6 of them at a time: their ink, as a cut may fall between two pixels. */
    private fun sameInk(what: String, alone: PartDrawing, name: Rect, other: PartDrawing, from: Float) {
        fun strips(of: PartDrawing, from: Float) = generateSequence(0f) { it + 6f }.takeWhile { it < name.width }.map { x ->
            of.count(of.page, Rect(from + x, 10f, from + x + 6f, 34f), 90).toFloat() / of.count(of.page, Rect(from + x, 10f, from + x + 6f, 34f), 255)
        }.toList()
        strips(alone, name.left).zip(strips(other, from)).forEachIndexed { at, (whole, cut) -> assertEquals("$what is whole, ${at * 6} in", whole, cut, 0.09f) }
    }

    /** In Arabic, and left to right, the path is the plain words, as a select draws them. */
    @Test fun aPathInTheAppsOwnLettersIsPlainWords() {
        for ((rtl, names) in listOf(true to listOf("مبنى", "الطابق 2", "عيادة"), false to listOf("Harbour", "Level 2", "Clinic"))) {
            val select = draw(rtl = rtl) { KozmosSelect(false, {}, { KozmosSelectTrigger(names.joinToString(" › "), "Choose") }) {} }
            assertSame("rtl $rtl", select, draw(rtl = rtl) { KozmosTreeSelect(under(*names.toTypedArray()), names.last(), { _, _ -> }) }, Rect(-4f, -4f, 304f, 48f))
        }
    }

    private fun drawn(of: PartDrawing, rtl: Boolean) = if (rtl) of.boxOf(of.tree.unmerged.single { it.tag == "field" }).left else 0f

    /**
     * No frame draws the rows anywhere but where the choice is in view, also on a
     * busy phone, where what waits for a list to be laid out runs a frame late.
     */
    @Test fun itsRowsAreFirstSeenAtTheChoice() {
        val many = (1..20).map { KozmosTreeNode("b$it", "Building $it", listOf(KozmosTreeNode("b$it-1", "Level $it"))) }
        val drawn = mutableListOf<DrawnPixels>()
        var open by mutableStateOf(false)
        val main = Handler(Looper.getMainLooper())
        val late = object : CoroutineDispatcher() {
            override fun dispatch(context: CoroutineContext, block: Runnable) {
                main.postDelayed(block, 50)
            }
        }
        paparazzi.live(effectContext = late, content = {
            CompositionLocalProvider(LocalKozmosAnimatorScale provides 0f) {
                KozmosMaterialTheme { Box(Modifier.fillMaxSize().background(Color.White).padding(16.dp)) { KozmosTreeSelect(many, "b15-1", { _, _ -> }, expanded = open) } }
            }
        }) {
            frames(4)
            open = true
            // Every frame, whenever this script is woken.
            val choreographer = Choreographer.getInstance()
            val each = object : Choreographer.FrameCallback {
                override fun doFrame(frameTimeNanos: Long) {
                    this@KozmosTreeSelectLookTest.frames.last?.let { drawn += DrawnPixels(it) }
                    choreographer.postFrameCallback(this)
                }
            }
            choreographer.postFrameCallback(each)
            frames(12)
            choreographer.removeFrameCallback(each)
        }
        // The check is the one blue mark: the lowest row's, once any row is drawn. 70 down, past the field and the list's own room.
        fun DrawnPixels.rows(counts: (Int) -> Boolean): List<Int> {
            val dp = width / 360f
            return ((70 * dp).toInt() until height).filter { y -> ((30 * dp).toInt() until (330 * dp).toInt()).any { x -> counts(argb(x, y)) } }
        }
        val isBlue = { it: Int -> (it and 0xFF) > 170 && (it shr 16 and 0xFF) < 90 }
        val isInk = { it: Int -> (it and 0xFF) < 70 }
        val at = drawn.last().rows(isBlue)
        assertTrue("the choice is in view at the end", at.isNotEmpty())
        val seen = drawn.filter { it.rows(isInk).size > 20 }
        assertTrue("some frames draw no rows yet, or this proves nothing: ${seen.size} of ${drawn.size}", seen.size in 1 until drawn.size)
        assertEquals("frames that draw the rows and the choice elsewhere", emptyList<List<Int>>(), seen.map { it.rows(isBlue) }.filter { it != at })
    }

    /** The panel is a select's, 12 round its rows; the chosen row's corner is 4 and its check at its end. */
    @Test fun theListIsATreeInASelectsPanel() {
        val types = listOf(
            KozmosTreeNode("aviation", "Aviation", meta = "12 sites"),
            KozmosTreeNode("healthcare", "Healthcare", listOf(KozmosTreeNode("clinic", "Clinic", meta = "9 sites", icon = KozmosPointrIcons.SearchMd))),
            KozmosTreeNode("retail", "Retail")
        )
        for (dark in listOf(false, true)) for (rtl in listOf(false, true)) {
            val on = "dark $dark, rtl $rtl"
            val roles = paparazzi.rolesDrawn(frames, dark)
            val open = listOf("clinic", "retail").associateWith { value ->
                paparazzi.drawOverlay(frames, dark, rtl, roles) { KozmosTreeSelect(types, value, { _, _ -> }, Modifier.width(300.dp), defaultExpanded = true) }.drawing
            }
            val drawn = open.getValue("clinic")
            fun PartDrawing.row(name: String) = boxOf(tree.merged.single { it.selected != null && name in it.texts })
            val panel = drawn.boxOf(drawn.tree.merged.single { it.scrollBy != null })
            assertEquals("$on: as wide as its field", 300f, panel.width, 0.5f)
            assertEquals("$on: 4 under it", 48f, panel.top, 0.5f)
            val row = drawn.row("Clinic")
            assertEquals("$on: 12 at the left", 12f, row.left - panel.left, 0.5f)
            assertEquals("$on: 12 at the right", 12f, panel.right - row.right, 0.5f)
            assertEquals("$on: 12 over the first", 12f, drawn.row("Aviation").top - panel.top, 0.5f)
            assertEquals("$on: 12 under the last", 12f, panel.bottom - drawn.row("Retail").bottom, 0.5f)

            val fill = drawn.commonest(row.deflate(4f))
            assertTrue("$on: it is filled", !DrawnPixels.matches(fill, drawn.page, 3))
            assertTrue("$on: a corner of 4, not a field's 12", DrawnPixels.matches(drawn.at(row.left + 2.2f, row.top + 2.2f), fill, 6) && !DrawnPixels.matches(drawn.at(row.left + 0.3f, row.top + 0.3f), fill, 3))

            val end = if (rtl) Rect(row.left + 8f, row.top, row.left + 24f, row.bottom) else Rect(row.right - 24f, row.top, row.right - 8f, row.bottom)
            val check = checkNotNull(drawn.extent(end) { DrawnPixels.matches(it, roles.getValue("primitives-colors-theme-600"), 30) }) { "$on: no check" }
            assertEquals("$on: on the row's middle", row.center.y, check.center.y, 1f)
            assertNull("$on: no other row has one", drawn.row("Retail").let { r -> drawn.extent(Rect(r.left, r.top, r.right, r.bottom)) { DrawnPixels.matches(it, roles.getValue("primitives-colors-theme-600"), 30) } })
            // Its place is kept: no words move as the choice does.
            fun PartDrawing.words(name: String) = boxOf(tree.unmerged.single { name in it.texts && it.textLayout != null })
            for (name in listOf("Aviation", "12 sites", "Healthcare", "Retail")) assertEquals("$on: $name", open.getValue("retail").words(name).left, drawn.words(name).left, 0.3f)
            val meta = drawn.words("9 sites")
            assertEquals("$on: 8 between the meta and the check's place", 8f, if (rtl) meta.left - end.right else end.left - meta.right, 0.5f)

            // An icon of its own is drawn, 16 at 8 past the arrow's place; the tree's folder and file are not.
            fun marks(name: String) = drawn.row(name).let { r ->
                val from = 8f + 16f + 8f + if (name == "Clinic") 20f else 0f
                val box = if (rtl) Rect(r.right - from - 16f, r.top + 6f, r.right - from, r.bottom - 6f) else Rect(r.left + from, r.top + 6f, r.left + from + 16f, r.bottom - 6f)
                box to drawn.words(name)
            }
            marks("Clinic").let { (icon, words) ->
                assertNotNull("$on: its own icon", drawn.extent(icon) { !DrawnPixels.matches(it, fill, 40) })
                assertEquals("$on: 8 before its words", 8f, if (rtl) icon.left - words.right else words.left - icon.right, 0.5f)
            }
            for (name in listOf("Aviation", "Healthcare")) marks(name).let { (icon, words) ->
                assertEquals("$on: $name's words where an icon would be", if (rtl) icon.right else icon.left, if (rtl) words.right else words.left, 0.5f)
            }
        }
    }
}
