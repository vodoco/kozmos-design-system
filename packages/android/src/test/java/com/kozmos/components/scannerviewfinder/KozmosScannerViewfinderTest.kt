package com.kozmos.components.scannerviewfinder

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.LiveSemantics
import com.kozmos.components.PartDrawing
import com.kozmos.components.Press
import com.kozmos.components.ReadNode
import com.kozmos.components.SMALL_PHONE
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.filmPart
import com.kozmos.components.press
import com.kozmos.components.traversalOrder
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

private const val LONG = "Point the camera at the code on the wall, and hold it inside the square."
private const val FRAME = "Hold the code inside the square"

/** What is drawn over a camera while a person scans a code (GAP-241): where it stands, on phones and in low boxes, and what it looks like and says. */
class KozmosScannerViewfinderTest {
    private val frames = KeptFrames()
    @get:Rule val paparazzi = Paparazzi(deviceConfig = PHONES, snapshotHandler = frames.handler)

    private var closed = 0
    private var entered = 0

    @Composable private fun Scanner(
        hint: String = LONG, detected: Boolean = false, action: Boolean = true, title: String = "Scan a code", frame: String? = FRAME, modifier: Modifier = Modifier,
        feed: @Composable () -> Unit = { Plain(0xFF3A424E) }
    ) = KozmosScannerViewfinder(
        title = title, closeLabel = "Close the scanner", onClose = { closed++ }, hint = hint, modifier = modifier, frameLabel = frame,
        action = if (action) ({ KozmosButton({ entered++ }, variant = KozmosButtonVariant.Link) { Text("Enter a code instead") } }) else null,
        detected = detected, feed = feed
    )

    private fun film(
        wide: Int = 390, tall: Int = 844, dark: Boolean = false, rtl: Boolean = false, fontScale: Float = 1f, millis: Long = 600,
        script: suspend LiveSemantics.() -> Unit = {}, content: @Composable () -> Unit = { Scanner() }
    ): PartDrawing = paparazzi.filmPart(frames, millis, dark, rtl, fontScale, animations = 0f, script = script, content = { Box(Modifier.size(wide.dp, tall.dp)) { content() } })

    private fun PartDrawing.node(which: (ReadNode) -> Boolean): Rect = boxOf(tree.unmerged.single(which))
    private val PartDrawing.square get() = node { it.description == FRAME }
    private val PartDrawing.close get() = boxOf(tree.merged.single { it.description == "Close the scanner" })
    private val PartDrawing.title get() = node { it.heading }
    private val PartDrawing.hint get() = node { it.liveRegion != null }

    /** The card's top, read off its white between the square and the hint. */
    private fun PartDrawing.cardTop(): Float {
        var y = hint.top
        while (DrawnPixels.matches(at(hint.center.x, y - 1), CARD, 2)) y--
        return y
    }

    @Test fun theSquareIs250AndStaysWhereItIsWhenTheHintChanges() {
        val places = listOf(
            film { Scanner() }, film { Scanner(hint = "Code found.", detected = true) },
            film { Scanner(hint = "$LONG $LONG", action = false) }, film(rtl = true) { Scanner() }
        ).map { it.square }
        for (square in places) {
            assertEquals("$places", 250f, square.width, 0.5f)
            assertEquals("$places", 250f, square.height, 0.5f)
            assertEquals("$places: in the middle across", 195f, square.center.x, 1f)
            // A little above the middle: 40 % down the room in the padding of 16, and the gap and edge over it.
            assertEquals("$places", 16 + 0.4f * 812 + 19, square.center.y, 1f)
        }
    }

    @Test fun inALowBoxItMovesUpThenGrowsSmallerAndNothingMeets() {
        val small = film(320, 568)
        assertEquals("whole on a phone 320 by 568", 250f, small.square.height, 0.5f)
        assertTrue("moved up: ${small.square}", small.square.center.y < 16 + 0.4f * 536 + 19)
        // A low box no phone is on its side: as wide as one, and not as a phone is.
        val low = film(560, 360)
        assertTrue("smaller in a low box: ${low.square}", low.square.height in 90f..150f)
        assertEquals("and square", low.square.height, low.square.width, 0.5f)
        for (drawn in listOf(small, low)) {
            assertTrue("16 under the title and its edge: ${drawn.close}, ${drawn.square}", drawn.square.top - 3 - drawn.close.bottom >= 15.5f)
            assertTrue("16 over the card: ${drawn.square}, ${drawn.cardTop()}", drawn.cardTop() - drawn.square.bottom - 3 >= 15.5f)
        }
        // The card is 448 at its widest, in the middle.
        assertEquals("the hint in it", 448f - 32f, low.hint.width, 0.5f)
        assertEquals(280f, low.hint.center.x, 1f)
    }

    @Test fun onAPhoneOnItsSideTheCardStandsBesideTheSquareWhichKeepsItsSize() {
        for (rtl in listOf(false, true)) {
            val side = film(740, 360, rtl = rtl)
            val name = "right to left $rtl: ${side.square}"
            assertEquals(name, 250f, side.square.width, 0.5f)
            assertEquals(name, 250f, side.square.height, 0.5f)
            assertEquals("$name: in the middle across", 370f, side.square.center.x, 1f)
            assertEquals("$name: and down", 180f, side.square.center.y, 1f)
            assertEquals("the close 16 from the top", 16f, side.close.top, 0.5f)
            assertEquals("and from its side", 16f, if (rtl) 740 - side.close.right else side.close.left, 0.5f)
            // The card is the column's 210 wide, 16 from the end, its middle the square's.
            assertEquals("the hint in the card", 210f - 32f, side.hint.width, 0.5f)
            assertEquals("at the end", 32f, if (rtl) side.hint.left else 740 - side.hint.right, 0.5f)
            val card = side.extent(Rect(side.hint.center.x - 1, 0f, side.hint.center.x + 1, 360f)) { it == CARD }!!
            assertEquals("the card's middle", 180f, card.center.y, 1f)
        }
        // A smaller phone: columns of 180, and the square in what they leave.
        val small = film(667, 375)
        assertEquals("${small.square}", 667f - 32 - 2 * (180 + 16) - 6, small.square.width, 0.5f)
        assertEquals("the hint in a card of 180", 148f, small.hint.width, 0.5f)
    }

    @Test fun whereEven96IsTooMuchItAllScrolls() {
        var down: ReadNode? = null
        val drawn = film(320, 240, script = {
            val scroll = read().unmerged.single { it.scrollBy != null }
            scroll.scrollBy!!(0f, 1000f)
            frames(10)
            down = read().unmerged.single { it.liveRegion != null }
        })
        assertEquals("the square at its smallest", 90f, drawn.square.height, 0.5f)
        assertTrue("the card's words are in view at the end: ${down!!.bounds}", down!!.bounds.height == down!!.frame.height)
        assertTrue("the square went up with the rest", drawn.square.top < 0f)
        // What dims the picture goes with it: clear in the square that is left, dim beside it.
        assertEquals(CLEAR, drawn.at(160f, drawn.square.bottom - 4))
        assertEquals(DIM, drawn.at(40f, drawn.square.bottom - 4))
    }

    @Test fun thePictureIsDimmed45PerCentButForTheSquareInItsWhiteEdge() {
        val drawn = film()
        val square = drawn.square
        for ((x, y) in listOf(5f to 5f, 5f to 838f, 384f to 300f, 195f to square.top - 5, square.left - 5 to 300f, 195f to square.bottom + 5)) {
            assertEquals("dim at $x, $y: ${DrawnPixels.hex(drawn.at(x, y))}", DIM, drawn.at(x, y))
        }
        for ((x, y) in listOf(195f to square.top + 2, square.left + 2 to 360f, square.right - 3 to 360f, 195f to 360f, 195f to square.bottom - 3)) {
            assertEquals("clear at $x, $y: ${DrawnPixels.hex(drawn.at(x, y))}", CLEAR, drawn.at(x, y))
        }
        // 3 of white, all of it outside the square.
        for (i in 1..3) for ((x, y) in listOf(square.left - i to 360f, square.right - 1 + i to 360f, 195f to square.top - i, 195f to square.bottom - 1 + i)) {
            assertEquals("the edge at $x, $y", WHITE, drawn.at(x, y))
        }
        // A corner of 24, 27 outside: its middle is 7.9 in from the edge's corner each way.
        val corner = drawn.extent(Rect(square.left - 3, square.top - 3, square.left + 24, square.top + 24)) { it == WHITE }!!
        assertEquals("$corner", square.left - 3, corner.left, 1f)
        assertTrue("outside the corner it is dim", DrawnPixels.matches(drawn.at(square.left + 2, square.top + 2), DIM, 3))
        assertTrue("inside it the edge", drawn.at(square.left + 6, square.top + 6) == WHITE)
        // The header and the card stand over the dimming.
        assertEquals("the card", CARD, drawn.at(30f, drawn.hint.center.y))
        assertTrue("the title is white", drawn.count(WHITE, drawn.title, 2) > 50)
    }

    @Test fun aCodeThatIsReadTurnsTheEdgeGreenWithATickInTheMiddle() {
        for ((dark, disc, tick) in listOf(Triple(false, 0xFFCBF5E0, 0xFF14653D), Triple(true, 0xFF14653D, 0xFF4BDC93))) {
            val drawn = film(dark = dark) { Scanner(detected = true) }
            val (square, middle) = drawn.square to drawn.square.center
            assertTrue("dark $dark: the edge is ${DrawnPixels.hex(drawn.at(195f, square.top - 2))}", DrawnPixels.matches(drawn.at(195f, square.top - 2), 0xFF2BD17E.toInt(), 6))
            val mark = drawn.extent(square.inflate(-10f)) { !DrawnPixels.matches(it, CLEAR, 30) }!!
            assertEquals("dark $dark: a disc of 56, $mark", 56f, mark.width, 1f)
            assertEquals("dark $dark", middle.y, mark.center.y, 1f)
            assertTrue("dark $dark: its surface", DrawnPixels.matches(drawn.at(middle.x - 20, middle.y), disc.toInt(), 3))
            assertTrue("dark $dark: its tick", drawn.count(tick.toInt(), mark, 30) > 20)
        }
        assertEquals("none before", 0, film().let { drawn -> drawn.count(0xFFCBF5E0.toInt(), drawn.square, 6) })
    }

    @Test fun itIsDarkUntilThereIsAPicture() {
        for ((dark, clear, dim) in listOf(Triple(false, 64, 35), Triple(true, 0, 0))) {
            val drawn = paparazzi.filmPart(frames, 600, dark, animations = 0f, content = {
                Box(Modifier.size(390.dp, 844.dp)) { KozmosScannerViewfinder("Scan", "Close the scanner", {}, "Point at the code.", frameLabel = FRAME) }
            })
            assertEquals("dark $dark", clear.toFloat(), (drawn.at(195f, 360f) and 0xFF).toFloat(), 2f)
            assertEquals("dark $dark", dim.toFloat(), (drawn.at(5f, 360f) and 0xFF).toFloat(), 2f)
        }
    }

    @Test fun itStandsClearOfTheBarsAndANotchButNotTwice() {
        val upright = film(script = { bars(status = 40, navigation = 48); frames(4) })
        assertEquals("8 under the status bar", 48f, upright.close.top, 0.5f)
        assertEquals("the card 16 over the navigation bar", 844f - 48 - 16, lowest(upright), 1f)
        assertTrue("the picture runs under both", upright.at(5f, 3f) == DIM && upright.at(5f, 840f) == DIM)
        val side = film(740, 360, script = { bars(left = 30, right = 20); frames(4) })
        assertEquals("16 past the notch", 46f, side.close.left, 0.5f)
        assertEquals("in the middle of what is left", 30 + 690 / 2f, side.square.center.x, 1f)
        // In a page that keeps clear of them itself.
        val kept = film(script = { bars(status = 40, navigation = 48); frames(4) }) { Box(Modifier.consumeWindowInsets(WindowInsets.safeDrawing)) { Scanner() } }
        assertEquals(16f, kept.close.top, 0.5f)
        assertEquals(828f, lowest(kept), 1f)
    }

    /** The card's foot, read off its white below the action. */
    private fun lowest(drawn: PartDrawing): Float = drawn.extent(Rect(190f, drawn.hint.top, 192f, 844f)) { it == CARD }!!.bottom

    @Test fun rightToLeftTheWordsAndTheCloseChangeSidesAndThePictureDoesNot() {
        val (left, right) = listOf(false, true).map { rtl -> film(rtl = rtl) { Scanner { Wall() } } }
        assertEquals(16f, left.close.left, 0.5f)
        assertEquals("the title 12 from it", 72f, left.title.left, 0.5f)
        assertEquals(390f - 16f, right.close.right, 0.5f)
        assertEquals(390f - 72f, right.title.right, 0.5f)
        // The label on the wall, left of the middle in both.
        for (y in 340..440 step 10) for (x in 75..315 step 10) assertEquals("at $x, $y", left.at(x.toFloat(), y.toFloat()), right.at(x.toFloat(), y.toFloat()))
    }

    @Test fun atTwiceTheTextSizeTheSquareGivesWayAndNothingIsCut() {
        for ((wide, tall) in listOf(390 to 844, 320 to 568)) {
            val drawn = film(wide, tall, fontScale = 2f) { Scanner(title = "Scan a code on the wall") }
            val words = drawn.tree.unmerged.filter { it.textLayout != null }
            assertEquals(3, words.size)
            for (node in words) {
                assertTrue("$wide: ${node.texts} is whole", !node.textLayout!!.hasVisualOverflow && node.textLayout.layoutInput.density.fontScale == 2f)
            }
            assertTrue("$wide: the title is clear of the square: ${drawn.title}, ${drawn.square}", drawn.title.bottom + 15 <= drawn.square.top - 3)
            assertTrue("$wide: the card is clear of the square: ${drawn.square}, ${drawn.cardTop()}", drawn.cardTop() - 15 >= drawn.square.bottom + 3)
            assertTrue("$wide: the square gives way first: ${drawn.square}", if (wide == 390) drawn.square.height == 250f else drawn.square.height in 90f..200f)
        }
    }

    @Test fun aTitleOfTwoLinesLeavesTheCloseInItsCorner() {
        val drawn = film(320, 568) { Scanner(title = "Scan the code on the wall beside the lift") }
        assertTrue("two lines: ${drawn.title}", drawn.title.height > 50f)
        assertEquals(16f, drawn.close.top, 0.5f)
        assertEquals(16f, drawn.title.top, 0.5f)
    }

    @Test fun talkBackHearsTheTitleAsAHeadingTheSquareOnceAndANewHintWhereItIs() {
        var hint by mutableStateOf(LONG)
        var order: List<String> = emptyList()
        var before: ReadNode? = null
        val drawn = film(script = {
            order = view.traversalOrder()
            before = read().unmerged.single { it.liveRegion != null }
            hint = "Code found."
            frames(4)
        }) { Scanner(hint = hint, detected = hint != LONG) }
        assertEquals(listOf("Close the scanner", "Scan a code", FRAME, LONG, "Enter a code instead"), order)
        val said = drawn.tree.unmerged.single { it.liveRegion != null }
        assertEquals(LiveRegionMode.Polite, said.liveRegion)
        assertEquals("the same place says the new one", before!!.id, said.id)
        assertEquals(listOf("Code found."), said.texts)
        assertEquals(listOf("Scan a code"), drawn.tree.merged.filter { it.heading }.flatMap { it.texts })
        assertEquals(Role.Image, drawn.tree.merged.single { it.description == FRAME }.role)
        assertEquals("the tick is not read", 5, drawn.tree.merged.count { it.words != null })
        // With no name for it the square is not read at all.
        assertEquals(4, film { Scanner(frame = null, detected = true) }.tree.merged.count { it.words != null })
    }

    @Test fun theCloseAndTheActionTakeAPressAcross48() {
        film(millis = 3000, script = {
            val density = view.resources.displayMetrics.density
            fun middle(node: ReadNode) = node.frame.center
            val close = middle(read().merged.single { it.description == "Close the scanner" })
            val action = middle(read().merged.single { "Enter a code instead" in it.texts })
            for (way in listOf(-23f, 23f)) {
                press(close + Offset(way * density, 0f), Press.Finger)
                press(close + Offset(0f, way * density), Press.Finger)
                press(action + Offset(0f, way * density), Press.Finger)
            }
        })
        assertEquals("the close", 4, closed)
        assertEquals("the action", 2, entered)
    }

    private companion object {
        const val WHITE = -1
        const val CARD = -1
        val CLEAR = 0xFF3A424E.toInt()
        /** #3A424E under 45 % black. */
        val DIM = 0xFF20242B.toInt()
    }
}

/** The title over a picture as white as it is, at two pixels a dp. */
class KozmosViewfinderWordsTest {
    private val frames = KeptFrames()
    @get:Rule val paparazzi = Paparazzi(deviceConfig = SMALL_PHONE, snapshotHandler = frames.handler)

    @Test fun whiteWordsReadOverAWhitePicture() {
        val drawn = paparazzi.filmPart(frames, 600, animations = 0f, content = {
            Box(Modifier.size(320.dp, 460.dp)) { KozmosScannerViewfinder("Scan a code", "Close", {}, "Point at the code.") { Plain(0xFFFFFFFF) } }
        })
        val title = drawn.boxOf(drawn.tree.unmerged.single { it.heading })
        val reads = drawn.whiteWordsRead(Rect(title.left, title.top, title.left + 120, title.bottom))
        assertTrue("$reads to 1", reads >= 4.5)
    }
}
