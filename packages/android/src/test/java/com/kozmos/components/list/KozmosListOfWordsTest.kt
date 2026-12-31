package com.kozmos.components.list

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.width
import androidx.compose.material3.LocalContentColor
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.drawPart
import com.kozmos.components.heardNodes
import com.kozmos.components.live
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * A list of words, numbered or bulleted, React's List with a `marker`
 * (GAP-502): where its marks and its words stand, what they are drawn in, and
 * what TalkBack hears. The measures are the web's, read off its page: words 28
 * in under numbers and 20 under bullets, 4 between items.
 */
class KozmosListOfWordsTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val black = Color.Black.toArgb()

    private fun draw(rtl: Boolean = false, fontScale: Float = 1f, content: @Composable () -> Unit): PartDrawing = paparazzi.drawPart(frames, zoom = 2f) {
        CompositionLocalProvider(
            LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr,
            LocalDensity provides Density(LocalDensity.current.density, fontScale)
        ) { Box(Modifier.width(140.dp)) { content() } }
    }

    /** What is drawn of an item's mark: the ink of its first line outside its words' column. */
    private fun PartDrawing.mark(words: String, room: Float, line: Float = 20f, rtl: Boolean = false): Rect {
        val box = boxOf(tree.unmerged.single { it.texts == listOf(words) })
        val within = if (rtl) Rect(box.right - room, box.top, box.right + 14f, box.top + line) else Rect(box.left - 14f, box.top, box.left + room, box.top + line)
        return checkNotNull(extent(within) { ((it shr 8) and 0xFF) < 128 }) { "no mark before \"$words\"" }
    }

    private fun assertNear(what: String, expected: Float, actual: Float, by: Float = 0.8f) =
        assertTrue("$what: $actual, not $expected", PartDrawing.near(actual, expected, by))

    @Test fun numbersEndBeforeTheWordsDotUnderDotAndATenthStepMovesNothing() {
        for (start in listOf(1, 9, 98)) {
            val drawing = draw { KozmosList(KozmosListMarker.Number, start = start) { repeat(3) { KozmosListItem("Hall") } } }
            for (n in start..start + 2) {
                val mark = drawing.mark("$n. Hall", 28f)
                assertNear("$n's dot ends 4 before the words", 23.3f, mark.right)
                val box = drawing.boxOf(drawing.tree.saying("$n. Hall"))
                assertNear("$n's row", (n - start) * 24f, box.top)
                assertNear("one line", 20f, box.height)
                val words = checkNotNull(drawing.extent(Rect(box.left + 26f, box.top, box.right + 2f, box.bottom)))
                assertNear("$n's words", 29.3f, words.left)
            }
        }
        // Three digits do not fit the room, and reach out before the list's start.
        val hundred = draw { KozmosList(KozmosListMarker.Number, start = 1000) { KozmosListItem("Hall") } }.mark("1000. Hall", 28f)
        assertTrue("1000 starts before the list: ${hundred.left}", hundred.left < 0f)
    }

    @Test fun aBulletIsTheBrowsersDisc() {
        val mark = draw { KozmosList(KozmosListMarker.Bullet) { KozmosListItem("Hall") } }.mark("Hall", 19f)
        assertNear("start", 4f, mark.left, 0.4f)
        assertNear("end, 11 before the words", 9f, mark.right, 0.4f)
        assertNear("on the line's middle", 10f, mark.center.y, 0.4f)
        assertNear("round", mark.width, mark.height, 0.4f)
    }

    @Test fun rightToLeftTheMarksAreAtTheRightAndADotAtItsNumbersLeft() {
        val drawing = draw(rtl = true) { KozmosList(KozmosListMarker.Number, start = 9) { repeat(2) { KozmosListItem("مكتب") } } }
        for (n in 9..10) {
            val box = drawing.boxOf(drawing.tree.saying("$n. مكتب"))
            assertNear("at the page's right", 140f, box.right)
            val mark = drawing.mark("$n. مكتب", 28f, rtl = true)
            assertNear("$n's dot, 4 from the words", 140f - 23.3f, mark.left)
            // The first ink from the left is the dot's: low on the line, and low only.
            val dot = checkNotNull(drawing.extent(Rect(mark.left - 0.5f, box.top, mark.left + 1.5f, box.bottom)) { ((it shr 8) and 0xFF) < 128 })
            assertTrue("$n's first ink is its dot, ${dot.height} tall", dot.height < 3f)
        }
        val bullet = draw(rtl = true) { KozmosList(KozmosListMarker.Bullet) { KozmosListItem("مكتب") } }.mark("مكتب", 19f, rtl = true)
        assertNear("the bullet", 131f, bullet.left, 0.4f)
    }

    @Test fun allOfItGrowsWithTheReadersText() {
        // How much the platform grows a text of 14: less than twice at twice.
        var grown = 0f
        val drawing = draw(fontScale = 2f) {
            grown = with(LocalDensity.current) { 14.sp.toDp().value / 14f }
            KozmosList(KozmosListMarker.Number, start = 98) {
                repeat(2) { KozmosListItem("Hall", content = { KozmosList(KozmosListMarker.Bullet) { KozmosListItem("Bed") } }) }
            }
        }
        assertTrue("the text grows: $grown", grown > 1.5f)
        val first = drawing.boxOf(drawing.tree.saying("98. Hall"))
        assertNear("a line of the largest text", 20f * grown, first.height)
        val mark = drawing.mark("98. Hall", 28f * grown, 20f * grown)
        assertNear("98's dot", 23.3f * grown, mark.right, 1.2f)
        assertTrue("98 is inside the list: ${mark.left}", mark.left >= -0.5f)
        val nested = drawing.tree.merged.filter { it.texts == listOf("Bed") }.map(drawing::boxOf)
        assertNear("4 under the words", 24f * grown, nested[0].top)
        assertNear("where the words are", 28f * grown, nested[0].left)
        assertNear("4 to the next item", 48f * grown, drawing.boxOf(drawing.tree.saying("99. Hall")).top)
    }

    @Test fun aStepThatWrapsGoesOnUnderItsWords() {
        val drawing = draw { KozmosList(KozmosListMarker.Number) { KozmosListItem("Hall Hall Hall Hall Hall Hall") } }
        val box = drawing.boxOf(drawing.tree.merged.single { it.texts.isNotEmpty() })
        assertTrue("it wraps: ${box.height}", box.height >= 39f)
        val second = checkNotNull(drawing.extent(Rect(box.left, box.top + 20f, box.right + 2f, box.top + 40f)))
        assertNear("the second line starts", 29.3f, second.left)
    }

    @Test fun marksAndWordsAreInTheColourRoundThem() {
        val drawing = draw {
            CompositionLocalProvider(LocalContentColor provides Color.Red) {
                KozmosList(KozmosListMarker.Number) { KozmosListItem("Hall") }
            }
        }
        val sheet = Rect(-2f, -2f, 140f, 22f)
        assertEquals("nothing in the default ink", 0, drawing.count(black, sheet))
        val red = Color.Red.toArgb()
        assertTrue("the number", drawing.count(red, Rect(0f, 0f, 26f, 20f)) > 3)
        assertTrue("the words", drawing.count(red, Rect(28f, 0f, 60f, 20f)) > 10)
    }

    @Test fun thereIsNoFrameAndNoLine() {
        val drawing = draw { KozmosList(KozmosListMarker.Bullet) { KozmosListItem("Hall"); KozmosListItem("Hall") } }
        val drawn = checkNotNull(drawing.extent())
        assertTrue("only marks and words: $drawn", drawn.left > 3f && drawn.right < 60f && drawn.bottom < 44f)
    }

    /** The steps of an answer, a list of its own under the second. */
    @Composable private fun Steps(more: Boolean = false) = KozmosList(KozmosListMarker.Number) {
        KozmosListItem("Open the map")
        if (more) KozmosListItem("Choose the floor")
        KozmosListItem("Press a desk", content = {
            KozmosList(KozmosListMarker.Bullet) {
                KozmosListItem("a window seat")
                KozmosListItem("two screens")
            }
        })
        // In a box of the app's: numbered all the same.
        Box { KozmosListItem("Press Book") }
    }

    @Test fun talkBackHearsAListOfSoManyAndEachStepsNumber() {
        val heard = paparazzi.heardNodes({ KozmosMaterialTheme { Steps() } })
        assertEquals(
            listOf("1. Open the map", "2. Press a desk", "a window seat", "two screens", "3. Press Book"),
            heard.filter { it.said != null }.map { it.said }
        )
        assertEquals("each a stop of its own", 5, heard.count { it.isStop && it.said != null })
        val lists = heard.mapNotNull { it.info.collectionInfo }
        assertEquals("two lists, of 3 and of 2", listOf(3, 2), lists.map { it.rowCount })
        assertEquals("each item's place", listOf(0, 1, 0, 1, 2), heard.mapNotNull { it.info.collectionItemInfo?.rowIndex })
    }

    @Test fun aStepThatComesInTheMiddleTakesItsPlace() {
        var more by mutableStateOf(false)
        paparazzi.live(content = { KozmosMaterialTheme { Steps(more) } }) {
            frames(2)
            fun steps() = read().merged.mapNotNull { it.words }.filter { it.first().isDigit() }
            assertEquals(listOf("1. Open the map", "2. Press a desk", "3. Press Book"), steps())
            more = true
            frames(3)
            assertEquals(listOf("1. Open the map", "2. Choose the floor", "3. Press a desk", "4. Press Book"), steps())
            more = false
            frames(3)
            assertEquals(listOf("1. Open the map", "2. Press a desk", "3. Press Book"), steps())
        }
    }

    @Test fun aRowOfAListInAFrameIsARowUnderAStepToo() {
        val drawing = draw {
            KozmosList(KozmosListMarker.Number) {
                KozmosListItem("Hall", content = { KozmosList(Modifier.testTag("rows")) { KozmosListItem("Bed", showDivider = false) } })
            }
        }
        assertNear("a row's height and its frame", 50f, drawing.boxOf(drawing.tree.unmerged.single { it.tag == "rows" }).height)
    }
}
