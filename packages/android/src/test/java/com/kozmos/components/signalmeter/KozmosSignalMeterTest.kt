package com.kozmos.components.signalmeter

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.KozmosEmotion
import com.kozmos.components.LiveSemantics
import com.kozmos.components.PartDrawing
import com.kozmos.components.SMALL_PHONE
import com.kozmos.components.filmPart
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** How strongly a thing is heard now (GAP-242), read off what is drawn and what TalkBack is given. */
class KozmosSignalMeterTest {
    private val frames = KeptFrames()
    @get:Rule val paparazzi = Paparazzi(deviceConfig = SMALL_PHONE, snapshotHandler = frames.handler)

    /** A meter 200 wide, at the last frame of [millis]. */
    private fun draw(
        dark: Boolean = false, rtl: Boolean = false, fontScale: Float = 1f, millis: Long = 200, animations: Float = 0f,
        script: suspend LiveSemantics.() -> Unit = {}, each: ((PartDrawing) -> Unit)? = null, meter: @Composable () -> Unit
    ): PartDrawing = paparazzi.filmPart(frames, millis, dark, rtl, fontScale, animations, each = each, content = { Box(Modifier.width(200.dp)) { meter() } }, script = script)

    /** The web's own colours, read off its picture: light, then dark. */
    private val tones = mapOf(
        null to (0xFF1051E8 to 0xFF5887F3),
        KozmosEmotion.Success to (0xFF14653D to 0xFF4BDC93),
        KozmosEmotion.Alert to (0xFF744D03 to 0xFFFAB735),
        KozmosEmotion.Danger to (0xFFB01736 to 0xFFEE7E95)
    )

    private fun PartDrawing.fillTo(colour: Int, top: Float = 0f) =
        extent(Rect(-4f, top, 210f, top + 8f)) { DrawnPixels.matches(it, colour, 8) }

    @Test fun theBarIsProgresssInTheTonesColourAsFarAsItsValue() {
        for (dark in listOf(false, true)) for ((tone, colours) in tones) {
            val on = "$tone, ${if (dark) "dark" else "light"}"
            val colour = (if (dark) colours.second else colours.first).toInt()
            val track = (if (dark) 0xFF2E3138 else 0xFFC7CAD1).toInt()
            val drawn = draw(dark) { KozmosSignalMeter("Signal strength", 60f, tone = tone) }
            val all = checkNotNull(drawn.extent()) { on }
            assertEquals("$on: 8 tall, and nothing else", 8f, all.height, 0.3f)
            assertEquals("$on: as wide as it is given", 200f, all.width, 0.3f)
            val fill = checkNotNull(drawn.fillTo(colour)) { "$on: no fill in ${DrawnPixels.hex(colour)}, but ${DrawnPixels.hex(drawn.at(60f, 4f))}" }
            assertEquals("$on: from the start", 0f, fill.left, 0.5f)
            assertEquals("$on: to its value", 120f, fill.right, 0.5f)
            assertTrue("$on: on the track", DrawnPixels.matches(drawn.at(160f, 4f), track, 3))
        }
    }

    @Test fun aValueOutOfRangeIsTheNearerEndAndWhatIsNoNumberIsNone() {
        for ((value, end) in listOf(-20f to 0f, 0f to 0f, 250f to 200f, Float.NaN to 0f, Float.POSITIVE_INFINITY to 200f, Float.NEGATIVE_INFINITY to 0f)) {
            val drawn = draw { KozmosSignalMeter("Signal strength", value) }
            assertEquals("$value", end, drawn.fillTo(0xFF1051E8.toInt())?.right ?: 0f, 0.5f)
        }
    }

    @Test fun theReadingRunsItsOwnWayOnAPageRightToLeft() {
        for (rtl in listOf(false, true)) {
            val drawn = draw(rtl = rtl) { KozmosSignalMeter("Signal strength", 25f, tone = KozmosEmotion.Success, reading = "−58 dBm") }
            val dark = { it: Int -> DrawnPixels.matches(it, 0xFF14653D.toInt(), 60) }
            val words = checkNotNull(drawn.extent(Rect(-4f, 0f, 204f, 24f), dark)) { "rtl $rtl: no reading" }
            val first = checkNotNull(drawn.extent(Rect(words.left, 0f, words.left + 4f, 24f), dark))
            assertTrue("rtl $rtl: its minus comes first, a low stroke and no letter: $first", first.height < 3f)
        }
    }

    @Test fun theReadingStandsOverTheBarAtTheStartAndTheWordsUnderIt() {
        for (rtl in listOf(false, true)) {
            val drawn = draw(rtl = rtl) { KozmosSignalMeter("Signal strength", 25f, tone = KozmosEmotion.Success, reading = "−58 dBm", description = "Strong") }
            val tag = checkNotNull(drawn.extent(Rect(-4f, -4f, 204f, 26f)) { DrawnPixels.matches(it, 0xFFCBF5E0.toInt(), 4) }) { "no Tag in its tone" }
            assertEquals("rtl $rtl: 24 tall", 24f, tag.height, 0.5f)
            assertEquals("rtl $rtl: at the start", if (rtl) 200f else 0f, if (rtl) tag.right else tag.left, 0.5f)
            assertTrue("rtl $rtl: as wide as its words: ${tag.width}", tag.width in 50f..90f)
            // 8 under the Tag.
            val fill = checkNotNull(drawn.fillTo(0xFF14653D.toInt(), top = 32f)) { "no bar at 32" }
            assertEquals("rtl $rtl: the bar fills from the start", if (rtl) 200f else 0f, if (rtl) fill.right else fill.left, 0.5f)
            assertEquals("rtl $rtl: a quarter of it", 50f, fill.width, 1.1f)
            assertTrue("rtl $rtl: nothing between", drawn.extent(Rect(-4f, 24.5f, 204f, 31.5f)) == null)
            // 14 on a line of 20, 8 under the bar: muted.
            val words = checkNotNull(drawn.extent(Rect(-4f, 46f, 204f, 80f))) { "no words" }
            assertTrue("rtl $rtl: in the line from 48 to 68: $words", words.top >= 48f && words.bottom <= 68f)
            assertTrue("rtl $rtl: at the start: $words", if (rtl) words.right in 196f..200f else words.left in 0f..4f)
            assertTrue("rtl $rtl: muted", drawn.count(0xFF5E6473.toInt(), words, 14) > 20)
            assertEquals("rtl $rtl: no black in them", 0, drawn.count(0xFF000000.toInt(), words, 30))
        }
    }

    @Test fun atTwiceTheTextSizeItsWordsWrapAndTheTagGrows() {
        val words = "Strong · about 2 m away. The bar fills as you move closer."
        val drawn = draw(fontScale = 2f) { KozmosSignalMeter("Signal strength", 50f, tone = KozmosEmotion.Success, reading = "−58 dBm", description = words) }
        val tag = checkNotNull(drawn.extent(Rect(-4f, -4f, 204f, 60f)) { DrawnPixels.matches(it, 0xFFCBF5E0.toInt(), 4) })
        assertEquals("the Tag holds a line of 32", 40f, tag.height, 0.6f)
        assertTrue("the bar is under it", drawn.fillTo(0xFF14653D.toInt(), top = tag.bottom + 8f) != null)
        val node = drawn.boxOf(drawn.tree.merged.single { it.description != null })
        val ink = checkNotNull(drawn.extent(Rect(-8f, tag.bottom + 20f, 240f, 400f)))
        assertTrue("more than one line: $ink", ink.height > 80f)
        assertTrue("all of it inside the meter's own box: $ink in $node", ink.left >= -0.5f && ink.right <= 200.5f && ink.bottom <= node.bottom + 0.5f)
    }

    /** One thing, one sentence, and nothing that TalkBack would say again as it changes. */
    @Test fun talkBackHearsOneMeterWithOneSentence() {
        fun heard(meter: @Composable () -> Unit): String {
            val tree = draw(meter = meter).tree
            val said = tree.merged.filter { it.words != null }
            assertEquals("$said", 1, said.size)
            val node = said.single()
            assertNull("not a progress bar", node.progressRange)
            assertNull("no state, which is said as it changes", node.stateDescription)
            assertNull("not live", node.liveRegion)
            assertNull(node.click)
            return checkNotNull(node.description)
        }
        assertEquals(
            "Signal strength, strong, about 2 metres",
            heard { KozmosSignalMeter("Signal strength", 78f, reading = "−58 dBm", description = "Strong · about 2 m away", valueText = "strong, about 2 metres") }
        )
        assertEquals("Signal strength, Strong", heard { KozmosSignalMeter("Signal strength", 78f, reading = "−58 dBm", description = "Strong") })
        assertEquals("Signal strength, −58 dBm", heard { KozmosSignalMeter("Signal strength", 78f, reading = "−58 dBm", description = "") })
        assertEquals("Signal strength, 78%", heard { KozmosSignalMeter("Signal strength", 78f) })
    }

    @Test fun itMovesToANewValueAndColourIn150MsAndIsThereAtOnceWithTheAnimationsOff() {
        var value by mutableFloatStateOf(10f)
        var tone by mutableStateOf(KozmosEmotion.Danger)
        /** Where the bar ends and its colour, in every frame of a film at 30 a second. */
        fun moments(animations: Float): List<Pair<Float, Int>> = buildList {
            value = 10f; tone = KozmosEmotion.Danger
            draw(
                millis = 1000, animations = animations, script = { frames(5); value = 90f; tone = KozmosEmotion.Success },
                // Where the track begins: the fill's own colour moves too.
                each = { drawn -> add((0..800).map { it / 4f }.first { it >= 199.5f || DrawnPixels.matches(drawn.at(it, 4f), 0xFFC7CAD1.toInt(), 3) && it > 3f } to drawn.at(10f, 4f)) }
            ) { KozmosSignalMeter("Signal strength", value, tone = tone) }
        }
        val moved = moments(1f)
        assertEquals("it was at 10: $moved", 20f, moved.first().first, 0.6f)
        assertEquals("it is at 90: $moved", 180f, moved.last().first, 0.6f)
        assertTrue(DrawnPixels.matches(moved.last().second, 0xFF14653D.toInt(), 3))
        val between = moved.filter { it.first in 21f..179f }
        assertTrue("on its way for 150 ms, 33 a frame: $between", between.size in 2..5)
        assertEquals("one way: $between", between.sortedBy { it.first }, between)
        assertTrue("its colour too: $between", between.any { (_, ink) -> listOf(0xFFB01736, 0xFF14653D).none { DrawnPixels.matches(ink, it.toInt(), 3) } })
        val still = moments(0f)
        assertEquals("at once: $still", 180f, still.last().first, 0.6f)
        assertTrue("and never between: $still", still.none { it.first in 21f..179f })
    }
}
