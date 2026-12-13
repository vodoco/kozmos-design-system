package com.kozmos.components.dialog

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.layout.boundsInRoot
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawn
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosColors
import com.kozmos.tokens.KozmosColorsDark
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * Decision 245 (GAP-360) on Compose, as drawn: the close's glyph is
 * Foreground/400, muted grey, where #684 moved it from Foreground/500; and
 * over media the close sits on the dialog's surface with no edge, where it
 * had a Border/Subtle ring. [KozmosDialogCloseTest] reads only its name and
 * whether it is there.
 *
 * Read off `KozmosDialogPanel` drawn on a magenta page, at twice the
 * density, in light and dark. The media is pure red, so what is not red
 * where the close is over it is the close.
 */
class KozmosDialogCloseLookTest {
    private val frames = KeptFrames()

    @get:Rule
    val paparazzi = pixelsPaparazzi(frames)

    private val page = 0xFFFF00FF.toInt()
    private val red = 0xFFFF0000.toInt()
    private fun mode(dark: Boolean) = if (dark) "dark" else "light"
    private fun surface(dark: Boolean) =
        (if (dark) KozmosColorsDark.semanticsSurface0 else KozmosColors.semanticsSurface0).toArgb()
    private fun muted(dark: Boolean) =
        (if (dark) KozmosColorsDark.primitivesColorsForeground400 else KozmosColors.primitivesColorsForeground400).toArgb()

    /** The drawn frame, the panel in its pixels, and a dp in its pixels. */
    private class Drawn(val drawn: DrawnPixels, val panel: Rect, val dp: Float) {
        fun at(x: Float, y: Float) = drawn.argb(x.roundToInt(), y.roundToInt())
    }

    private fun draw(dark: Boolean, media: Boolean): Drawn {
        var canvas = IntSize(1, 1)
        var density = 1f
        var panel = Rect.Zero
        val drawn = paparazzi.drawn(frames) {
            val base = LocalDensity.current
            CompositionLocalProvider(
                LocalKozmosUseDarkTokens provides dark,
                LocalDensity provides Density(base.density * 2f, base.fontScale)
            ) {
                density = LocalDensity.current.density
                KozmosMaterialTheme {
                    Box(Modifier.fillMaxSize().background(Color(page)).onGloballyPositioned { canvas = it.size }) {
                        KozmosDialogPanel(
                            onDismissRequest = {},
                            content = KozmosDialogContent(title = "Interested in Analytics?"),
                            modifier = Modifier.padding(16.dp).onGloballyPositioned { panel = it.boundsInRoot() },
                            media = if (media) {
                                KozmosDialogMedia { Box(Modifier.fillMaxWidth().height(80.dp).background(Color(red))) }
                            } else null
                        )
                    }
                }
            }
        }
        val scale = drawn.width.toFloat() / canvas.width
        return Drawn(
            drawn,
            Rect(panel.left * scale, panel.top * scale, panel.right * scale, panel.bottom * scale),
            density * scale
        )
    }

    private fun distance(a: Int, b: Int) =
        listOf(16, 8, 0).maxOf { kotlin.math.abs((a shr it and 0xFF) - (b shr it and 0xFF)) }

    @Test
    fun theClosesGlyphIsForegroundFourHundredInLightAndDark() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            val d = draw(dark, media = false)
            // The close's target, 24 in from the panel's top and end, 48 at
            // most: its glyph is what is drawn farthest from the surface.
            val right = d.panel.right - 24 * d.dp
            val top = d.panel.top + 24 * d.dp
            var glyph = surface(dark)
            for (y in top.toInt() until (top + 48 * d.dp).toInt()) for (x in (right - 48 * d.dp).toInt() until right.toInt()) {
                val read = d.drawn.argb(x, y)
                if (distance(read, surface(dark)) > distance(glyph, surface(dark))) glyph = read
            }
            println("Decision 245 Android: ${mode(dark)} close glyph ${DrawnPixels.hex(glyph)}, Foreground/400 ${DrawnPixels.hex(muted(dark))}")
            if (!DrawnPixels.matches(glyph, muted(dark), 6)) {
                wrong += "${mode(dark)}: the glyph is ${DrawnPixels.hex(glyph)}, not Foreground/400 ${DrawnPixels.hex(muted(dark))}"
            }
        }
        assertTrue(wrong.joinToString("\n"), wrong.isEmpty())
    }

    @Test
    fun overMediaTheCloseSitsOnTheSurfaceWithNoEdgeInLightAndDark() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            val d = draw(dark, media = true)
            // The close is inscribed in the media's top end corner, both 24
            // in, so it touches the media's end and top edges; the media is
            // round it toward the start and the bottom. Read the circle's
            // start edge, the first not red along its rows, and its bottom
            // edge, the last not red down its columns.
            val right = d.panel.right - 24 * d.dp
            val top = d.panel.top + 24 * d.dp
            var start = Int.MAX_VALUE
            for (y in (top + 8 * d.dp).toInt() until (top + 40 * d.dp).toInt()) {
                for (x in (right - 64 * d.dp).toInt() until (right - 24 * d.dp).toInt()) {
                    if (!DrawnPixels.matches(d.drawn.argb(x, y), red, 40)) { start = minOf(start, x); break }
                }
            }
            var bottom = Int.MIN_VALUE
            for (x in (right - 40 * d.dp).toInt() until (right - 8 * d.dp).toInt()) {
                for (y in (top + 64 * d.dp).toInt() downTo (top + 24 * d.dp).toInt()) {
                    if (!DrawnPixels.matches(d.drawn.argb(x, y), red, 40)) { bottom = maxOf(bottom, y); break }
                }
            }
            if (start == Int.MAX_VALUE || bottom == Int.MIN_VALUE) {
                wrong += "${mode(dark)}: no close drawn over the media"
                continue
            }
            val wide = right - start
            val tall = bottom + 1 - top
            println("Decision 245 Android: ${mode(dark)} close over media ${wide / d.dp}dp wide, ${tall / d.dp}dp tall")
            if (kotlin.math.abs(wide - tall) > 2 * d.dp) {
                wrong += "${mode(dark)}: the close is not a circle in the media's corner: ${wide / d.dp}dp wide, ${tall / d.dp}dp tall"
                continue
            }
            val radius = (wide + tall) / 4
            val cx = right - radius
            val cy = top + radius
            // Four directions toward the start and the bottom, clear of the
            // glyph: 1.25dp inside the circle reads the surface, where a 1dp
            // edge would read Border/Subtle, and 1.5dp outside it the media.
            for (step in listOf(3, 5, 7, 9)) {
                val angle = step * Math.PI / 8
                fun at(r: Float) = d.at(cx + r * cos(angle).toFloat(), cy + r * sin(angle).toFloat())
                val inside = at(radius - 1.25f * d.dp)
                if (!DrawnPixels.matches(inside, surface(dark), 6)) {
                    wrong += "${mode(dark)}: just inside the close's circle at ${step}π/8 reads ${DrawnPixels.hex(inside)}, not the surface ${DrawnPixels.hex(surface(dark))}"
                }
                val outside = at(radius + 1.5f * d.dp)
                if (!DrawnPixels.matches(outside, red, 6)) {
                    wrong += "${mode(dark)}: just outside the close at ${step}π/8 reads ${DrawnPixels.hex(outside)}, not the media"
                }
            }
        }
        assertTrue(wrong.joinToString("\n"), wrong.isEmpty())
    }
}
