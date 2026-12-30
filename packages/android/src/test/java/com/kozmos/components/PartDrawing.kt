package com.kozmos.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import kotlin.math.abs
import kotlin.math.roundToInt

/**
 * A part drawn on the page, background/0 unless a ground is given, and read back in dp from the corner
 * it was put at: what colour a point is, how far the drawing reaches, and
 * where its nodes are.
 */
class PartDrawing internal constructor(
    private val pixels: DrawnPixels,
    val tree: ReadSemantics,
    /** Pixels of the frame to a dp: Paparazzi scales its frames. */
    private val pixelsPerDp: Float,
    private val density: Float,
    val page: Int
) {
    /** All of the page that was drawn, in dp from the part's corner. */
    val sheet: Rect get() = Rect(-Margin, -Margin, dp(pixels.width), dp(pixels.height))

    /** The colour at a point. */
    fun at(x: Float, y: Float): Int = pixels.argb(pixel(x), pixel(y))

    /** Where, in dp, the middle of the pixel [at] reads is: up to half a pixel off it. */
    fun middle(x: Float): Float = dp(pixel(x)) + 0.5f / pixelsPerDp

    /** A node's box, in dp from the part's corner. */
    fun boxOf(node: ReadNode): Rect = node.frame.let {
        Rect(it.left / density - Margin, it.top / density - Margin, it.right / density - Margin, it.bottom / density - Margin)
    }

    /** The box round every pixel [counts] takes, in dp; by default, every one that is not the page's. */
    fun extent(within: Rect? = null, counts: (Int) -> Boolean = { !DrawnPixels.matches(it, page, 6) }): Rect? {
        var left = Int.MAX_VALUE
        var top = Int.MAX_VALUE
        var right = -1
        var bottom = -1
        val xs = if (within == null) 0 until pixels.width else pixel(within.left) until pixel(within.right)
        val ys = if (within == null) 0 until pixels.height else pixel(within.top) until pixel(within.bottom)
        for (y in ys) for (x in xs) if (counts(pixels.argb(x, y))) {
            if (x < left) left = x
            if (x > right) right = x
            if (y < top) top = y
            if (y > bottom) bottom = y
        }
        if (right < 0) return null
        return Rect(dp(left), dp(top), dp(right + 1), dp(bottom + 1))
    }

    /** How many pixels in [within] are within [tolerance] of [colour]. */
    fun count(colour: Int, within: Rect, tolerance: Int = 6): Int {
        var found = 0
        for (y in pixel(within.top) until pixel(within.bottom)) for (x in pixel(within.left) until pixel(within.right)) {
            if (DrawnPixels.matches(pixels.argb(x, y), colour, tolerance)) found++
        }
        return found
    }

    private fun pixel(at: Float) = ((at + Margin) * pixelsPerDp).roundToInt()

    private fun dp(at: Int) = at / pixelsPerDp - Margin

    companion object {
        /** The page left round the part, in dp. */
        internal const val Margin = 16f

        fun near(a: Float, b: Float, by: Float = 0.75f) = abs(a - b) <= by
    }
}

/**
 * Draws [content] in Kozmos's theme, or in [theme], [zoom] times the size: the
 * window is 360 dp wide at one, 180 at two.
 */
fun Paparazzi.drawPart(
    frames: KeptFrames,
    dark: Boolean = false,
    zoom: Float = 2f,
    ground: @Composable () -> Color = { KozmosThemeTokens.primitivesColorsBackground0 },
    theme: @Composable (@Composable () -> Unit) -> Unit = { KozmosMaterialTheme(content = it) },
    content: @Composable () -> Unit
): PartDrawing {
    var canvas = IntSize(1, 1)
    var density = 1f
    var page = 0
    frames.last = null
    val tree = readSemantics {
        val base = LocalDensity.current
        CompositionLocalProvider(
            LocalKozmosUseDarkTokens provides dark,
            LocalDensity provides Density(base.density * zoom, base.fontScale)
        ) {
            density = LocalDensity.current.density
            theme {
                page = ground().toArgb()
                Box(
                    Modifier.fillMaxSize()
                        .background(ground())
                        .onGloballyPositioned { canvas = it.size }
                ) { Box(Modifier.padding(PartDrawing.Margin.dp)) { content() } }
            }
        }
    }
    val pixels = DrawnPixels(checkNotNull(frames.last) { "nothing was drawn" })
    return PartDrawing(pixels, tree, pixels.width.toFloat() / canvas.width * density, density, page)
}
