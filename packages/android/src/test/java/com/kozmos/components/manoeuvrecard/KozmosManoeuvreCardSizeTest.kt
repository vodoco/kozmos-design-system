package com.kozmos.components.manoeuvrecard

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.layout.boundsInRoot
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.ViewRootForTest
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.contracts.KozmosDirectionKind
import com.kozmos.components.drawn
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosColors
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * The card's size by its own width (decision 235, 2 Dec 2026): from 343dp
 * wide — a 375dp phone's card — the instruction is 24sp medium on a 30sp
 * line, the detail 17sp on 22sp and the arrow 40dp in a 40dp box; below it,
 * the compact card, the web's and SwiftUI's (GAP-339): the instruction 20sp
 * semibold on 25sp, the detail 14sp on 20sp, and the 24dp arrow in a 32dp
 * box. What is measured is what the
 * card lays out and draws: its text's own layout, where its words start, and
 * the arrow's drawn extent.
 */
class KozmosManoeuvreCardSizeTest {
    private val frames = KeptFrames()

    /** A screen wide enough for a 408dp card and its page around it. */
    @get:Rule
    val paparazzi = Paparazzi(
        deviceConfig = DeviceConfig.PIXEL_5.copy(screenWidth = 1440),
        snapshotHandler = frames.handler
    )

    private fun SemanticsNode.flatten(): List<SemanticsNode> = listOf(this) + children.flatMap { it.flatten() }

    /** What a card drew, in dp and sp. */
    private class Drawn(
        val instruction: TextLayoutResult,
        val detail: TextLayoutResult,
        val density: Density,
        /** From the card's leading edge to its words: 16, the arrow's box, 12. */
        val wordsInset: Float,
        /** The arrow's drawn extent, the larger of its width and height. */
        val glyph: Float
    ) {
        /**
         * How far apart the lines are: the middle line of three, as the
         * first takes the font's padding above it and the last below.
         */
        fun pitch(layout: TextLayoutResult): Float {
            val d = layout.layoutInput.density
            return (layout.getLineTop(2) - layout.getLineTop(1)) / d.density / d.fontScale
        }
    }

    /** The theme card [width] wide on a black page, with three-line words. */
    private fun drawn(width: Int): Drawn {
        var instruction: TextLayoutResult? = null
        var detail: TextLayoutResult? = null
        var density: Density? = null
        var card: Rect? = null
        var words: Rect? = null
        val pixels = paparazzi.drawn(frames) {
            val view = LocalView.current
            density = LocalDensity.current
            // Paparazzi's root holds its child to the whole screen: a box
            // with nothing of its own lets the page take its width.
            Box {
            Box(
                Modifier
                    .background(Color.Black)
                    .padding(16.dp)
                    .width(width.dp)
                    .onGloballyPositioned {
                        val nodes = (view as ViewRootForTest).semanticsOwner.unmergedRootSemanticsNode.flatten()
                        fun layout(text: String): Pair<TextLayoutResult, Rect> {
                            val node = nodes.first { node ->
                                node.config.getOrNull(SemanticsProperties.Text)?.any { it.text == text } == true
                            }
                            val results = mutableListOf<TextLayoutResult>()
                            node.config[SemanticsActions.GetTextLayoutResult].action?.invoke(results)
                            return results.single() to node.boundsInRoot
                        }
                        layout("H\nH\nH").let { (result, bounds) -> instruction = result; words = bounds }
                        detail = layout("D\nD\nD").first
                        card = nodes.first {
                            it.config.getOrNull(SemanticsProperties.ContentDescription) == listOf("Current manoeuvre")
                        }.boundsInRoot
                    }
            ) {
                KozmosMaterialTheme {
                    KozmosManoeuvreCard(type = KozmosDirectionKind.Right, instruction = "H\nH\nH", detail = "D\nD\nD",
                        expanded = false, onToggle = {}) {}
                }
            }
            }
        }
        val d = checkNotNull(density)
        val cardBounds = checkNotNull(card) { "the card was never laid out" }
        assertEquals("the card is not $width wide", width.toFloat(), cardBounds.width / d.density, 0.5f)
        return Drawn(
            instruction = checkNotNull(instruction),
            detail = checkNotNull(detail),
            density = d,
            wordsInset = (checkNotNull(words).left - cardBounds.left) / d.density,
            glyph = glyphExtent(pixels, width)
        )
    }

    /**
     * The arrow's drawn extent in dp: the light pixels on the theme fill
     * before the words, in the frame as Paparazzi scales it, measured
     * against the card's own drawn width.
     */
    private fun glyphExtent(pixels: DrawnPixels, width: Int): Float {
        val fill = KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle.toArgb()
        var left = Int.MAX_VALUE; var right = -1; var top = Int.MAX_VALUE
        for (y in 0 until pixels.height) for (x in 0 until pixels.width) {
            if (DrawnPixels.matches(pixels.argb(x, y), fill, tolerance = 3)) {
                left = minOf(left, x); right = maxOf(right, x); top = minOf(top, y)
            }
        }
        assertTrue("no theme fill drawn", right > left)
        val scale = (right - left + 1).toFloat() / width
        // The arrow's box ends at most 56 in, the words start 60 in at the least.
        val x0 = left; val x1 = left + (58 * scale).toInt()
        val y0 = top; val y1 = top + (60 * scale).toInt()
        var gl = Int.MAX_VALUE; var gr = -1; var gt = Int.MAX_VALUE; var gb = -1
        for (y in y0 until minOf(y1, pixels.height)) for (x in x0 until minOf(x1, pixels.width)) {
            if (DrawnPixels.lightness(pixels.argb(x, y)) > 600) {
                gl = minOf(gl, x); gr = maxOf(gr, x); gt = minOf(gt, y); gb = maxOf(gb, y)
            }
        }
        assertTrue("no arrow drawn", gr >= gl)
        return maxOf(gr - gl + 1, gb - gt + 1) / scale
    }

    /**
     * Under 343dp — 288, a 320dp phone's card — the card is the compact one,
     * the web's and SwiftUI's (GAP-339): 20sp semibold on 25sp lines, the
     * detail 14sp on 20sp, and the 24dp arrow in a 32dp box, so its words
     * start 60 in. The instruction was Material's title large, 22sp on 28sp.
     */
    @Test
    fun aNarrowCardKeepsTheCompactSizes() {
        val card = drawn(288)
        assertEquals(20f, card.instruction.layoutInput.style.fontSize.value, 0.01f)
        assertEquals(FontWeight.SemiBold, card.instruction.layoutInput.style.fontWeight)
        assertEquals("288: the instruction's lines", 25f, card.pitch(card.instruction), 0.5f)
        assertEquals(14f, card.detail.layoutInput.style.fontSize.value, 0.01f)
        assertEquals("288: the detail's lines", 20f, card.pitch(card.detail), 0.5f)
        assertEquals("288: the words do not start after a 32dp box", 60f, card.wordsInset, 0.5f)
        assertTrue("288: the arrow is drawn ${card.glyph}dp, past its 24", card.glyph <= 24.5f)
    }

    /**
     * From 343dp — 408, a large phone's card — the card is the large one:
     * 24sp medium on 30sp lines, the detail 17sp on 22sp, and the arrow 40dp
     * in a 40dp box, so its words start 68 in and the arrow is drawn 40/24
     * the compact card's.
     */
    @Test
    fun aWideCardTakesTheLargeSizes() {
        val card = drawn(408)
        val compact = drawn(288)
        assertEquals(24f, card.instruction.layoutInput.style.fontSize.value, 0.01f)
        assertEquals(FontWeight.Medium, card.instruction.layoutInput.style.fontWeight)
        assertEquals("408: the instruction's lines", 30f, card.pitch(card.instruction), 0.5f)
        assertEquals(17f, card.detail.layoutInput.style.fontSize.value, 0.01f)
        assertEquals("408: the detail's lines", 22f, card.pitch(card.detail), 0.5f)
        assertEquals("408: the words do not start after a 40dp box", 68f, card.wordsInset, 0.5f)
        assertEquals("408: the arrow is ${card.glyph}dp to the compact card's ${compact.glyph}dp, not 40 to 24",
            40f / 24f, card.glyph / compact.glyph, 0.1f)
    }

    /** The switch is the card's own width of 343dp: 343 is large, 342 compact. */
    @Test
    fun theCardIsLargeFromExactlyThreeFortyThree() {
        val at = drawn(343)
        val under = drawn(342)
        assertEquals("343: not the large instruction", 24f, at.instruction.layoutInput.style.fontSize.value, 0.01f)
        assertEquals("343: the instruction's lines", 30f, at.pitch(at.instruction), 0.5f)
        assertEquals("342: not the compact instruction", 20f, under.instruction.layoutInput.style.fontSize.value, 0.01f)
        assertEquals("342: the instruction's lines", 25f, under.pitch(under.instruction), 0.5f)
    }

    /**
     * A product may size what holds the card by its intrinsic size, as a row
     * as tall as its tallest part does, and did before decision 235: the
     * card answers, composes and lays out. A subcomposed card
     * (`BoxWithConstraints`) threw here.
     */
    @Test
    fun aParentMayAskTheCardForItsIntrinsicSize() {
        var row: Rect? = null
        var wide: Rect? = null
        paparazzi.drawn(frames) {
            KozmosMaterialTheme {
                Box {
                    Column {
                        Row(Modifier.width(360.dp).height(IntrinsicSize.Min).onGloballyPositioned { row = it.boundsInRoot() }) {
                            KozmosManoeuvreCard(type = KozmosDirectionKind.Right, instruction = "Turn right", detail = "40 m",
                                expanded = false, onToggle = {}, modifier = Modifier.weight(1f)) {}
                        }
                        Box(Modifier.width(IntrinsicSize.Max).onGloballyPositioned { wide = it.boundsInRoot() }) {
                            KozmosManoeuvreCard(type = KozmosDirectionKind.Right, instruction = "Turn right",
                                expanded = false, onToggle = {}) {}
                        }
                    }
                }
            }
        }
        assertNotNull("the row around the card was never laid out", row)
        assertTrue("the row around the card is ${row?.height}px tall", checkNotNull(row).height > 0f)
        assertNotNull("the box around the card was never laid out", wide)
        assertTrue("the box around the card is ${wide?.width}px wide", checkNotNull(wide).width > 0f)
    }
}
