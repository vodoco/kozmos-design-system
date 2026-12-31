package com.kozmos.components.colorpicker

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.compositeOver
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.drawPart
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * The panel's hue and opacity sliders are their own scales: the spectrum, and
 * clear to the colour (GAP-525 on the web). They were filled in the theme's
 * colour, so the hue's said nothing of hues.
 */
class KozmosColorPickerPaintedSlidersTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private var page = Color.Unspecified
    private var ring = 0
    private var filled = 0

    /** The open picker, 320 wide, from 100 down it: its two sliders' tracks are 294 long, 13 in. */
    private fun sliders(dark: Boolean = false, rtl: Boolean = false, enabled: Boolean = true, value: String = "#135BEC", alpha: Float = 0f) =
        paparazzi.drawPart(frames, dark, zoom = 1f) {
            page = KozmosThemeTokens.primitivesColorsBackground0
            filled = KozmosThemeTokens.primitivesColorsTheme600.toArgb()
            ring = (if (enabled) KozmosThemeTokens.primitivesColorsTheme600 else KozmosThemeTokens.semanticsBorderInput).toArgb()
            CompositionLocalProvider(LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr) {
                Box(Modifier.offset(y = (-100).dp).wrapContentHeight(Alignment.Top, unbounded = true)) {
                    Box(Modifier.width(320.dp)) {
                        KozmosColorPicker(value, {}, alpha = alpha, enabled = enabled, presets = emptyList(), defaultExpanded = true)
                    }
                }
            }
        }

    /** The middle of the track under the words [name]: 6 and half a thumb below them. */
    private fun PartDrawing.line(name: String): Float = boxOf(tree.unmerged.first { it.texts == listOf(name) }).bottom + 6f + 10f

    /** Where a share of the scale lies: from half a thumb in to half a thumb in. */
    private fun at(share: Float, rtl: Boolean) = (13 + 10 + 274 * share).let { if (rtl) 320 - it else it }

    private fun PartDrawing.holds(what: String, name: String, share: Float, rtl: Boolean, expected: Color, off: Int, wrong: MutableList<String>) {
        val drawn = at(at(share, rtl), line(name))
        if (!DrawnPixels.matches(drawn, expected.toArgb(), off)) wrong += "$what: $name at $share is ${DrawnPixels.hex(drawn)}, not ${DrawnPixels.hex(expected.toArgb())}"
    }

    @Test fun theHuesTrackIsTheSpectrumAndTheOpacitysRunsFromClearToTheColour() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) for (rtl in listOf(false, true)) for (enabled in listOf(true, false)) {
            val drawing = sliders(dark, rtl, enabled)
            val what = "${if (dark) "dark" else "light"}${if (rtl) ", right to left" else ""}${if (enabled) "" else ", disabled"}"
            for ((sixth, colour) in listOf(1 to Color.Yellow, 2 to Color.Green, 3 to Color.Cyan, 5 to Color.Magenta)) {
                drawing.holds(what, "Hue", sixth / 6f, rtl, colour, 10, wrong)
            }
            val blue = Color(0xFF135BEC)
            for (share in listOf(0.25f, 0.5f, 0.75f, 0.98f)) drawing.holds(what, "Opacity", share, rtl, blue.copy(alpha = share).compositeOver(page), 10, wrong)
            // The thumb on the hue, 220 of 360, ringed over the paint, and no fill behind it.
            val y = drawing.line("Hue")
            val x = at(220 / 360f, rtl)
            val thumb = drawing.extent(Rect(x - 14f, y - 12f, x + 14f, y + 12f)) { DrawnPixels.matches(it, ring, 12) }
            if (thumb == null || !PartDrawing.near(20f, thumb.width, 0.75f)) wrong += "$what: the hue's thumb is ${thumb?.width} wide"
            if (!DrawnPixels.matches(drawing.at(x, y), page.toArgb(), 4)) wrong += "$what: the thumb is not the page's inside"
            if (drawing.count(filled, Rect(23f, y - 3f, 180f, y + 3f)) > 0 && !rtl) wrong += "$what: the hue's track is filled"
        }
        assertEquals("", wrong.joinToString("\n"))
    }
}
