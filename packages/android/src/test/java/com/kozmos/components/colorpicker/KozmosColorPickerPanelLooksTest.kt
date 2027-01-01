package com.kozmos.components.colorpicker

import androidx.compose.foundation.background
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.Press
import com.kozmos.components.drawPart
import com.kozmos.components.live
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.press
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * The open picker's presets and value boxes, as drawn. A preset is a rounded
 * square, as the field's swatch is (decision 318), its first and last columns
 * on the edges the palette box and the sliders start and end on; a value
 * stands in the middle of its box.
 */
class KozmosColorPickerPanelLooksTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** Nine, no two alike, and none a colour the panel draws elsewhere. */
    private val presets = listOf("#22C55E", "#B91C1C", "#0F766E", "#CA8A04", "#EC4899", "#7C3AED", "#A16207", "#0EA5E9", "#BE185D")

    private fun rgb(hex: String) = (0xFF000000 or hex.drop(1).toLong(16)).toInt()

    /** The picker, open and as tall as it is: the window at this size would squash it. [from] is how far down it is looked at. */
    @Composable
    private fun Whole(from: Int = 0, picker: @Composable () -> Unit) =
        Box(Modifier.offset(y = (-from).dp).wrapContentHeight(Alignment.Top, unbounded = true)) { picker() }

    /** Each preset's fill, inside its line. */
    private fun PartDrawing.swatches(): Map<String, Rect> {
        // Under the palette box: the area above has every colour in it.
        val from = boxOf(tree.unmerged.first { it.texts == listOf("Kozmos Design System 2.0") }).bottom + 8f
        val sheet = sheet
        return presets.associateWith { hex ->
            val colour = rgb(hex)
            checkNotNull(extent(Rect(sheet.left, from, sheet.right, sheet.bottom)) { DrawnPixels.matches(it, colour, 3) }) { "$hex is not drawn" }.inflate(1f)
        }
    }

    @Test fun aPresetIsARoundedSquare() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            var ring = 0
            var line = 0
            val drawn = paparazzi.drawPart(frames, dark) {
                ring = KozmosThemeTokens.primitivesColorsTheme600.toArgb()
                line = KozmosThemeTokens.semanticsBorderInput.toArgb()
                Whole(from = 370) { KozmosColorPicker("#22C55E", {}, presets = presets.take(3), defaultExpanded = true) }
            }
            val theme = if (dark) "dark" else "light"
            val from = drawn.boxOf(drawn.tree.unmerged.first { it.texts == listOf("Kozmos Design System 2.0") }).bottom + 8f
            fun swatch(hex: String) = checkNotNull(
                drawn.extent(Rect(0f, from, 150f, drawn.sheet.bottom)) { DrawnPixels.matches(it, rgb(hex), 3) }
            ).inflate(1f)
            val plain = swatch("#B91C1C")
            fun hold(what: String, good: Boolean) { if (!good) wrong += "$theme: $what" }
            hold("a preset is ${plain.width} by ${plain.height}, not 32", PartDrawing.near(32f, plain.width) && PartDrawing.near(32f, plain.height))
            // On the diagonal a corner of 8 starts 2.3 in, and a circle of 32 4.7.
            hold("its corner is filled", drawn.at(plain.left + 1.2f, plain.top + 1.2f) == drawn.page)
            hold("its corner is a circle's", DrawnPixels.matches(drawn.at(plain.left + 4f, plain.top + 4f), rgb("#B91C1C"), 3))
            hold("its line is not the input's", DrawnPixels.matches(drawn.at(plain.center.x, plain.top + 0.5f), line, 24))
            val chosen = checkNotNull(drawn.extent(Rect(0f, from, 150f, drawn.sheet.bottom)) { it == ring })
            hold("the ring is ${chosen.width} by ${chosen.height}, not 40", PartDrawing.near(40f, chosen.width) && PartDrawing.near(40f, chosen.height))
            // A corner of 12, 2 thick, is from 3.5 to 4.9 in on the diagonal; a circle of 40 starts 5.9 in.
            hold("the ring's corner is a circle's", DrawnPixels.matches(drawn.at(chosen.left + 4.2f, chosen.top + 4.2f), ring, 40))
            hold("the ring is not 2 thick", drawn.at(chosen.left + 1f, chosen.center.y) == ring && drawn.at(chosen.left + 3f, chosen.center.y) == drawn.page)
        }
        assertEquals("", wrong.joinToString("\n"))
    }

    /** The web's ring: 2 of the page's own surface, 1 of the input's edge round it, and the square's colour inside. */
    @Test fun theSquaresHandleIsARingRoundItsColour() {
        for (dark in listOf(false, true)) {
            var line = 0
            val drawn = paparazzi.drawPart(frames, dark, zoom = 1f) {
                line = KozmosThemeTokens.semanticsBorderInput.toArgb()
                Whole { Box(Modifier.width(320.dp)) { KozmosColorPicker("#40BF40", {}, presets = emptyList(), defaultExpanded = true) } }
            }
            // To a pixel of the frame, 0.85. Half way across, 50 and 50, in the 142 inside its line; the panel is 8 under the field's 44.
            val middle = Offset(13f + 294f / 2, 44f + 8f + 13f + 72f)
            val ring = checkNotNull(drawn.extent(Rect(middle.x - 14f, middle.y - 14f, middle.x + 14f, middle.y + 14f)) { it == drawn.page }) { "no ring" }
            assertEquals("dark $dark: the ring's width", 20f, ring.width, 1f)
            assertEquals("its height", 20f, ring.height, 1f)
            assertEquals("its middle", middle.x, ring.center.x, 0.75f)
            assertEquals("down the square", middle.y, ring.center.y, 0.75f)
            // Half the green's saturation, half its light: 64, 128, 64 but for the square's own way of mixing.
            val inside = drawn.at(middle.x, middle.y)
            assertTrue("inside it is ${DrawnPixels.hex(inside)}", !DrawnPixels.matches(inside, drawn.page, 60) && (inside shr 8 and 0xFF) > (inside shr 16 and 0xFF))
            assertTrue("no line round it", drawn.count(line, Rect(ring.left - 1.2f, middle.y - 1f, ring.left, middle.y + 1f), 40) > 0)
        }
    }

    @Test fun thePresetsRunFromEdgeToEdge() {
        val wrong = mutableListOf<String>()
        for (rtl in listOf(false, true)) for (width in listOf(328, 290, 200)) {
            val drawn = paparazzi.drawPart(frames, zoom = 1f) {
                CompositionLocalProvider(LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr) {
                    Whole(from = 200) { Box(Modifier.width(width.dp)) { KozmosColorPicker("#1051E8", {}, presets = presets, defaultExpanded = true) } }
                }
            }
            val name = "$width wide, ${if (rtl) "right to left" else "left to right"}"
            // From the inline start, less the panel's 12 and its line.
            val placed = drawn.swatches().map { (hex, box) -> hex to (if (rtl) width - box.right else box.left) - 13f to box }
            val rows = placed.groupBy { Math.round(it.second.top / 10) }.values.toList()
            val columns = rows.first().map { it.first.second }
            println("$name: columns at ${columns.map { "%.1f".format(it) }}, rows of ${rows.map { it.size }}")
            val inner = width - 26f
            val step = (inner - 32f) / (columns.size - 1)
            columns.forEachIndexed { at, x -> if (!PartDrawing.near(at * step, x, 1f)) wrong += "$name: column $at is at $x, not ${at * step}" }
            if (step < 44f || (inner - 32f) / columns.size >= 44f) wrong += "$name: ${columns.size} columns, $step apart"
            for (row in rows.drop(1)) row.forEachIndexed { at, (named, _) ->
                if (!PartDrawing.near(columns[at], named.second, 1f)) wrong += "$name: ${named.first} is at ${named.second}, not under column $at"
            }
            rows.zipWithNext().forEach { (a, b) ->
                val apart = b.first().second.top - a.first().second.top
                if (!PartDrawing.near(44f, apart, 1f)) wrong += "$name: rows $apart apart"
            }
        }
        assertEquals("", wrong.joinToString("\n"))
    }

    /** The target reaches 6 past the panel's content, where the first and the last column stand on its edges. */
    @Test fun aPressBesideAPresetChoosesIt() {
        val wrong = mutableListOf<String>()
        for (how in Press.values()) for ((at, hex) in listOf(0 to "#22C55E", 6 to "#A16207")) for (side in listOf(-1, 1)) {
            var chosen = ""
            var density = 1f
            paparazzi.live(content = {
                density = LocalDensity.current.density
                KozmosMaterialTheme {
                    Box(Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground0).padding(16.dp)) {
                        Box(Modifier.width(328.dp)) { KozmosColorPicker("#1051E8", { chosen = it }, presets = presets, defaultExpanded = true) }
                    }
                }
            }) {
                val targets = read().merged.filter { it.click != null }.map { it.frame }
                val palette = read().unmerged.first { it.texts == listOf("Kozmos Design System 2.0") }.frame
                val target = targets.filter { it.top > palette.bottom }.sortedWith(compareBy({ it.top }, { it.left }))[at]
                val content = 29f + if (at == 0) 0f else 302f - 32f
                val middle = (content + 16f) * density
                if (!PartDrawing.near(target.width / density, 44f, 0.5f) || !PartDrawing.near(target.height / density, 44f, 0.5f)) {
                    wrong += "$hex's target is ${target.width / density} by ${target.height / density}"
                }
                press(Offset(middle + side * 21f * density, target.center.y), how)
                frames(2)
            }
            if (chosen != hex) wrong += "$how, 21 to the ${if (side < 0) "left" else "right"} of $hex's middle chose \"$chosen\""
        }
        assertEquals(emptyList<String>(), wrong)
    }

    @Test fun aValueStandsInTheMiddleOfItsBox() {
        val wrong = mutableListOf<String>()
        for (format in KozmosColorPickerFormat.values()) for (scale in listOf(1f, 1.3f, 2f)) {
            val drawn = paparazzi.drawPart(frames, zoom = 1f) {
                CompositionLocalProvider(LocalDensity provides Density(LocalDensity.current.density, scale)) {
                    Whole { KozmosColorPicker("#FFEEDD", {}, format = format, presets = emptyList(), defaultExpanded = true) }
                }
            }
            val words = when (format) {
                KozmosColorPickerFormat.Hex -> listOf("100")
                KozmosColorPickerFormat.Rgb -> listOf("255", "238", "221", "100")
                KozmosColorPickerFormat.Hsl -> listOf("30", "93")
            }
            for (word in words) {
                // Inside the box's line, which is 4 in from the 44 it is touched by.
                val text = drawn.boxOf(drawn.tree.unmerged.last { it.editableText == word }).deflate(6f)
                fun out(from: Float, step: Float, at: (Float) -> Int): Float {
                    var here = from
                    while (DrawnPixels.matches(at(here), drawn.page, 6) && kotlin.math.abs(here - from) < 60f) here += step
                    return here
                }
                // Outward from the word to its box's line, and the word's own ink.
                val ink = checkNotNull(drawn.extent(text)) { "$word draws nothing" }
                val left = out(ink.left - 1.5f, -0.25f) { drawn.at(it, ink.center.y) }
                val right = out(ink.right + 1.5f, 0.25f) { drawn.at(it, ink.center.y) }
                val top = out(ink.top - 1.5f, -0.25f) { drawn.at(ink.center.x, it) }
                val bottom = out(ink.bottom + 1.5f, 0.25f) { drawn.at(ink.center.x, it) }
                val name = "$format at $scale, \"$word\""
                // A tabular 1 has more room before it than after, and more at a larger size.
                if (!PartDrawing.near((left + right) / 2, ink.center.x, 1.3f * scale)) wrong += "$name: ${ink.left - left} before it, ${right - ink.right} after"
                if (!PartDrawing.near((top + bottom) / 2, ink.center.y, 1.3f * scale)) wrong += "$name: ${ink.top - top} over it, ${bottom - ink.bottom} under"
                // Between its two lines, 1 each.
                if (bottom - top < 33f) wrong += "$name: its box is ${bottom - top} tall inside its line"
            }
        }
        assertEquals("", wrong.joinToString("\n"))
    }
}
