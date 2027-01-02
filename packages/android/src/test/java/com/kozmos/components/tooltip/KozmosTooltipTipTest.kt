package com.kozmos.components.tooltip

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.boundsInRoot
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.readSemantics
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import kotlin.math.roundToInt
import androidx.compose.ui.graphics.toArgb
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * A side tooltip's tip points at its trigger, as React's Radix arrow does.
 * KozmosTooltip places a Right tooltip to the trigger's physical right and a
 * Left one to its physical left, in either reading direction, as React's
 * Radix sides and Figma's are; Leading and Trailing (the owner's decision, 21
 * Oct) are the side reading starts and ends on. So a Right tooltip's tip is at
 * the bubble's physical left, pointing left, and a Left one's at its physical
 * right, pointing right; a Leading one's is a Left one's left to right and a
 * Right one's right to left.
 * Right to left, Compose's bubble put the tip at its start, now the right,
 * while the tip's path stayed physical: it stood on the far side, pointing
 * into the bubble. iOS had the same defect (#356).
 *
 * Read off the bubble as the popup draws it (Paparazzi draws only the root
 * window, never a Popup's), at twice the density, on a magenta page.
 */
class KozmosTooltipTipTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val page = 0xFFFF00FF.toInt()

    @Test fun eachSidesTipPointsAtItsTriggerInBothDirections() {
        // Every side, the four physical ones and Leading and Trailing.
        assertTrue(KozmosTooltipSide.values().map { it.name }.containsAll(listOf("Leading", "Trailing")))
        val wrong = mutableListOf<String>()
        for (direction in listOf(LayoutDirection.Ltr, LayoutDirection.Rtl)) {
            for (side in KozmosTooltipSide.values()) {
                var canvas = IntSize(1, 1)
                var density = 1f
                var row = Rect.Zero
                paparazzi.readSemantics {
                    val base = LocalDensity.current
                    CompositionLocalProvider(
                        LocalLayoutDirection provides direction,
                        LocalDensity provides Density(base.density * 2f, base.fontScale)
                    ) {
                        density = LocalDensity.current.density
                        KozmosMaterialTheme {
                            Box(Modifier.fillMaxSize().background(Color(page)).onGloballyPositioned { canvas = it.size }) {
                                Box(Modifier.padding(24.dp)) {
                                    TooltipBubble(
                                        text = "Aufzug",
                                        side = side,
                                        modifier = Modifier.onGloballyPositioned { row = it.boundsInRoot() }
                                    )
                                }
                            }
                        }
                    }
                }
                val drawn = DrawnPixels(checkNotNull(frames.last))
                val scale = drawn.width.toFloat() / canvas.width
                fun at(x: Float, y: Float) = drawn.argb((x * scale).roundToInt(), (y * scale).roundToInt())
                // The surface's shadow falls on the tip and the page beside
                // it, so a colour is read by kind, not matched exactly: the
                // page is magenta, shaded or not; the tip a light neutral,
                // and its line and the bubble's #C7CAD1.
                fun channels(c: Int) = listOf(c shr 16 and 0xFF, c shr 8 and 0xFF, c and 0xFF)
                fun isPage(c: Int) = channels(c).let { (r, g, b) -> r > 0x90 && b > 0x90 && g < 0x50 }
                fun isTip(c: Int) = channels(c).let { it.min() > 0xE8 && it.max() - it.min() < 0x10 }
                fun isLine(c: Int) = DrawnPixels.matches(c, 0xFFC7CAD1.toInt(), 0x12)
                val dp = density
                // The bubble's end toward its trigger, and the way into the
                // bubble from there: a Right tooltip's trigger is to its left,
                // a Top one's below it.
                // Leading and Trailing are the physical side reading starts
                // and ends on: Left and Right left to right, mirrored right to left.
                val physical = when (side) {
                    KozmosTooltipSide.Leading -> if (direction == LayoutDirection.Rtl) KozmosTooltipSide.Right else KozmosTooltipSide.Left
                    KozmosTooltipSide.Trailing -> if (direction == LayoutDirection.Rtl) KozmosTooltipSide.Left else KozmosTooltipSide.Right
                    else -> side
                }
                val vertical = physical == KozmosTooltipSide.Top || physical == KozmosTooltipSide.Bottom
                val end = when (physical) {
                    KozmosTooltipSide.Right -> row.left
                    KozmosTooltipSide.Left -> row.right
                    KozmosTooltipSide.Top -> row.bottom
                    else -> row.top
                }
                val inward = if (physical == KozmosTooltipSide.Right || physical == KozmosTooltipSide.Bottom) 1 else -1
                // A point [depth] dp in from the end, [across] dp off the tip's middle line.
                fun sample(depth: Float, across: Float): Int {
                    val along = end + inward * depth * dp
                    return if (vertical) at(row.center.x + across * dp, along) else at(along, row.center.y + across * dp)
                }
                val case = "$direction $side" + if (physical != side) " ($physical)" else ""
                // A tip 4dp long and 8 across, 1 of it over the bubble's edge,
                // so its point is 1dp in from the end. Half a dp in, 3 off the
                // middle, is the page beside the point; 2.9dp in, on the
                // middle, the tip inside its line.
                val besidePoint = sample(0.5f, -3f)
                if (!isPage(besidePoint)) wrong += "$case: no point at the trigger's end: beside it is ${DrawnPixels.hex(besidePoint)}, not the page"
                val point = sample(2.9f, 0f)
                if (!isTip(point)) wrong += "$case: no tip at the trigger's end: ${DrawnPixels.hex(point)}"
                // The bubble's line goes on round the tip (GAP-665): in the
                // middle of it, 3.5dp in, on either side.
                for (across in listOf(-1.8f, 1.8f)) {
                    val line = sample(3.5f, across)
                    if (!isLine(line)) wrong += "$case: no line down the tip, $across off its middle: ${DrawnPixels.hex(line)}"
                }
                // And not across it: 4.5dp in is the middle of the bubble's
                // edge, which the tip lies over.
                val root = sample(4.5f, 0f)
                if (!isTip(root)) wrong += "$case: the bubble's edge runs across the tip: ${DrawnPixels.hex(root)}"
                // On its ends the bubble is round right beside the tip.
                val beside = sample(4.5f, 6f)
                if (vertical && !isLine(beside)) wrong += "$case: no edge on the bubble beside the tip: ${DrawnPixels.hex(beside)}"
            }
        }
        assertTrue(wrong.joinToString("; "), wrong.isEmpty())
    }

    @Test fun eachSidesTipIsTheBubblesColourInBothThemes() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) for (direction in LayoutDirection.values()) for (side in KozmosTooltipSide.values()) {
            var canvas = IntSize(1, 1)
            var density = 1f
            var fill = 0
            var row = Rect.Zero
            paparazzi.readSemantics {
                val base = LocalDensity.current
                CompositionLocalProvider(
                    LocalKozmosUseDarkTokens provides dark,
                    LocalLayoutDirection provides direction,
                    LocalDensity provides Density(base.density * 2f, base.fontScale)
                ) {
                    density = LocalDensity.current.density
                    KozmosMaterialTheme {
                        fill = KozmosThemeTokens.primitivesColorsBackground0.toArgb()
                        Box(Modifier.fillMaxSize().background(Color(page)).onGloballyPositioned { canvas = it.size }) {
                            Box(Modifier.padding(24.dp)) {
                                TooltipBubble(text = "Aufzug", side = side, modifier = Modifier.onGloballyPositioned { row = it.boundsInRoot() })
                            }
                        }
                    }
                }
            }
            val drawn = DrawnPixels(checkNotNull(frames.last))
            val scale = drawn.width.toFloat() / canvas.width
            val dp = density
            // The tip's middle, 3dp in from the trigger's end, inside its
            // line, Leading and Trailing resolved to their physical side.
            val (x, y) = when (side.physical(direction)) {
                KozmosTooltipSide.Right -> (row.left + 3 * dp) to row.center.y
                KozmosTooltipSide.Left -> (row.right - 3 * dp) to row.center.y
                KozmosTooltipSide.Top -> row.center.x to (row.bottom - 3 * dp)
                else -> row.center.x to (row.top + 3 * dp)
            }
            val tip = drawn.argb((x * scale).roundToInt(), (y * scale).roundToInt())
            if (!DrawnPixels.matches(tip, fill, 4)) {
                wrong += "${if (dark) "dark" else "light"} $direction $side: the tip is ${DrawnPixels.hex(tip)}, not the bubble's ${DrawnPixels.hex(fill)}"
            }
        }
        assertTrue(wrong.joinToString("; "), wrong.isEmpty())
    }
}
