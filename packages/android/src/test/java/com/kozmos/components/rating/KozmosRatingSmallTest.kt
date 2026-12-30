package com.kozmos.components.rating

import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.Press
import com.kozmos.components.UnpaintedIndication
import com.kozmos.components.drawPart
import com.kozmos.components.edgesOfSquare
import com.kozmos.components.live
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.press
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * A small rating, and thumbs up first (GAP-507), as React's `size="sm"` and
 * `thumbsUpFirst`: a star or a thumb of 16 and a thumb's disc of 28, each
 * option still 44 to touch; and up before down, each keeping its value.
 */
class KozmosRatingSmallTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** The width of every mark of [colour] in a row of [box], and how far each one's middle is from the one before. */
    private fun marks(drawing: PartDrawing, box: Rect, colour: Int, pitch: Float): List<Rect> =
        generateSequence(box.left) { it + pitch }.takeWhile { it < box.right - 1 }
            .mapNotNull { left -> drawing.extent(Rect(left, box.top, left + pitch, box.bottom)) { DrawnPixels.matches(it, colour, 40) } }.toList()

    @Test fun aSmallStarIs16AsFarFromTheNextAsItsTargetOrItsRoomToRead() {
        var yellow = 0
        val drawing = paparazzi.drawPart(frames, zoom = 1f) {
            yellow = KozmosThemeTokens.semanticsDataYellow.toArgb()
            Column {
                KozmosRating(5, {}, Modifier.testTag("large"))
                KozmosRating(5, {}, Modifier.testTag("small"), size = KozmosRatingSize.Sm)
                KozmosRating(5, {}, Modifier.testTag("read"), readOnly = true, size = KozmosRatingSize.Sm)
                KozmosRating(5f, Modifier.testTag("score"), size = KozmosRatingSize.Sm)
            }
        }
        fun of(tag: String, pitch: Float) = marks(drawing, drawing.boxOf(drawing.tree.unmerged.first { it.tag == tag }), yellow, pitch)
        val large = of("large", 44f)
        for ((tag, pitch) in listOf("small" to 44f, "read" to 20f, "score" to 20f)) {
            val stars = of(tag, pitch)
            assertEquals("$tag: how many", 5, stars.size)
            // The glyph leaves some of its box empty: two thirds of the large one's.
            for (star in stars) assertEquals("$tag: a star's width", large[0].width * 16 / 24, star.width, 1f)
            stars.zipWithNext { a, b -> assertEquals("$tag: from one to the next", pitch, b.center.x - a.center.x, 0.8f) }
        }
    }

    @Test fun aSmallHalfStarIsFilledToItsMiddleRightToLeftToo() {
        for (rtl in listOf(false, true)) {
            var yellow = 0
            val drawing = paparazzi.drawPart(frames, zoom = 2f) {
                yellow = KozmosThemeTokens.semanticsDataYellow.toArgb()
                CompositionLocalProvider(LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr) {
                    Row { KozmosRating(0.5f, Modifier.testTag("score"), max = 1, size = KozmosRatingSize.Sm) }
                }
            }
            val box = drawing.boxOf(drawing.tree.unmerged.first { it.tag == "score" })
            assertEquals("right to left $rtl: its room", 20f, box.width, 0.5f)
            val filled = checkNotNull(drawing.extent(box) { DrawnPixels.matches(it, yellow, 40) })
            if (rtl) assertEquals(box.center.x, filled.left, 0.7f) else assertEquals(box.center.x, filled.right, 0.7f)
        }
    }

    @Test fun aSmallThumbsDiscIs28And48FromTheNextOr32ToRead() {
        for (readOnly in listOf(false, true)) {
            var ring = 0
            var disc = 0
            val drawing = paparazzi.drawPart(frames, zoom = 1f) {
                ring = KozmosThemeTokens.primitivesColorsTheme600.toArgb()
                disc = KozmosThemeTokens.primitivesColorsBackground100.toArgb()
                KozmosRating(1, {}, Modifier.testTag("thumbs"), KozmosRatingVariant.Thumbs, readOnly = readOnly, size = KozmosRatingSize.Sm)
            }
            val box = drawing.boxOf(drawing.tree.unmerged.first { it.tag == "thumbs" })
            val chosen = checkNotNull(drawing.extent(box) { DrawnPixels.matches(it, ring, 40) })
            val other = checkNotNull(drawing.extent(box) { DrawnPixels.matches(it, disc, 4) })
            assertEquals("read only $readOnly: the chosen disc", 28f, chosen.width, 1f)
            assertEquals("read only $readOnly: the other", 28f, other.width, 1f)
            assertEquals("read only $readOnly: from one to the next", if (readOnly) 32f else 48f, other.center.x - chosen.center.x, 0.8f)
        }
    }

    /** The row's height, and the room left between its two thumbs, as laid out: a thumb's disc is drawn in the middle of its room. */
    private fun thumbsAre(readOnly: Boolean, room: (KozmosRatingSize) -> Float) {
        val wrong = mutableListOf<String>()
        for (size in KozmosRatingSize.entries) {
            var ring = 0
            var disc = 0
            val drawing = paparazzi.drawPart(frames, zoom = 1f) {
                ring = KozmosThemeTokens.primitivesColorsTheme600.toArgb()
                disc = KozmosThemeTokens.primitivesColorsBackground100.toArgb()
                KozmosRating(1, {}, Modifier.testTag("thumbs"), KozmosRatingVariant.Thumbs, readOnly = readOnly, size = size)
            }
            val row = drawing.boxOf(drawing.tree.unmerged.first { it.tag == "thumbs" })
            val chosen = checkNotNull(drawing.extent(row) { DrawnPixels.matches(it, ring, 40) })
            val other = checkNotNull(drawing.extent(row) { DrawnPixels.matches(it, disc, 4) })
            val each = room(size)
            fun expect(what: String, expected: Float, was: Float) {
                if (kotlin.math.abs(expected - was) > 0.8f) wrong += "$size, $what: $was, not $expected"
            }
            expect("the row's height", each, row.height)
            expect("the row's width", each * 2 + 4, row.width)
            expect("between the two rooms", 4f, other.center.x - chosen.center.x - each)
            expect("the first in the middle of its room", row.left + each / 2, chosen.center.x)
            expect("and level", row.center.y, chosen.center.y)
        }
        assertEquals("read only $readOnly", emptyList<String>(), wrong)
    }

    /** React's `.kozmos-rating-option`, 44 square at both sizes: discs of 40 stand 8 apart, and the row is 44 tall. */
    @Test fun aThumbToChooseHasARoomOf44And4ToTheNextAtBothSizes() = thumbsAre(readOnly = false) { 44f }

    /** Nothing to press, so no more than its disc: discs of 40 stand 4 apart, as those of 28 do. */
    @Test fun aThumbToReadIsItsDiscAnd4FromTheNextAtBothSizes() =
        thumbsAre(readOnly = true) { if (it == KozmosRatingSize.Sm) 28f else 40f }

    /** By a pointer, which Compose does not widen: 21 from the middle, each way. */
    @Test fun everySmallMarkIsStill44ToTouch() {
        var stars by mutableIntStateOf(0)
        var thumbs by mutableIntStateOf(0)
        var density = 1f
        paparazzi.live(durationMillis = 6000, content = {
            density = LocalDensity.current.density
            Pressed {
                Column(verticalArrangement = Arrangement.spacedBy(20.dp)) {
                    KozmosRating(stars, { stars = it }, size = KozmosRatingSize.Sm)
                    KozmosRating(thumbs, { thumbs = it }, variant = KozmosRatingVariant.Thumbs, size = KozmosRatingSize.Sm)
                }
            }
        }) {
            for ((name, at) in edgesOfSquare(read().named("Rate 3 out of 5 stars").frame, 44f, density)) {
                stars = 0
                press(at, Press.Pointer)
                assertEquals("the third star, at its $name", 3, stars)
            }
            for ((name, at) in edgesOfSquare(read().named("Good").frame, 44f, density)) {
                thumbs = 0
                press(at, Press.Pointer)
                assertEquals("thumbs up, at its $name", 2, thumbs)
            }
        }
    }

    @Test fun upFirstIsReadAndPressedFirstAndIsStillTwo() {
        var value by mutableIntStateOf(0)
        for (size in KozmosRatingSize.entries) paparazzi.live(content = {
            Pressed { KozmosRating(value, { value = it }, variant = KozmosRatingVariant.Thumbs, size = size, thumbsUpFirst = true) }
        }) {
            value = 0
            frames(2)
            fun options() = read().merged.filter { it.selected != null }
            assertEquals(listOf("Good", "Poor"), options().map { it.description })
            assertEquals("up is drawn first", true, options()[0].frame.left < options()[1].frame.left)
            press(options()[0].frame.center, Press.Pointer)
            assertEquals("the first is up", 2, value)
            assertEquals(listOf(true, false), options().map { it.selected })
            press(options()[1].frame.center, Press.Pointer)
            assertEquals("the second is down", 1, value)
        }
    }

    @Test fun upFirstIsWhereItsMarkIsAndStarsTakeNoNotice() {
        var ring = 0
        var yellow = 0
        val drawing = paparazzi.drawPart(frames, zoom = 1f) {
            ring = KozmosThemeTokens.primitivesColorsTheme600.toArgb()
            yellow = KozmosThemeTokens.semanticsDataYellow.toArgb()
            Column {
                KozmosRating(2, {}, Modifier.testTag("up"), KozmosRatingVariant.Thumbs, readOnly = true, thumbsUpFirst = true)
                KozmosRating(1, {}, Modifier.testTag("stars"), thumbsUpFirst = true)
            }
        }
        fun extent(tag: String, colour: Int) = drawing.boxOf(drawing.tree.unmerged.first { it.tag == tag }).let { box -> box to checkNotNull(drawing.extent(box) { DrawnPixels.matches(it, colour, 40) }) }
        val (thumbs, chosen) = extent("up", ring)
        assertEquals("up, chosen, is at the start", thumbs.left, chosen.left, 1f)
        val (stars, first) = extent("stars", yellow)
        assertEquals("the first star is the one filled", stars.left + 22, first.center.x, 1f)
    }

    /** An old call: discs of 40, 48 from one to the next, down before up. */
    @Test fun aRatingWithNeitherIsAsItWas() {
        var disc = 0
        val drawing = paparazzi.drawPart(frames, zoom = 1f) {
            disc = KozmosThemeTokens.primitivesColorsBackground100.toArgb()
            KozmosRating(0, {}, variant = KozmosRatingVariant.Thumbs)
        }
        assertEquals(listOf("Poor", "Good"), drawing.tree.merged.filter { it.selected != null }.map { it.description })
        val both = checkNotNull(drawing.extent { DrawnPixels.matches(it, disc, 4) })
        assertEquals(88f, both.width, 1f)
        assertEquals(40f, both.height, 1f)
    }

    @Composable
    private fun Pressed(content: @Composable () -> Unit) = KozmosMaterialTheme {
        CompositionLocalProvider(LocalIndication provides UnpaintedIndication, content = content)
    }
}
