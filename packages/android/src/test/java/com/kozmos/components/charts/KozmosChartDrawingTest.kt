package com.kozmos.components.charts

import android.view.KeyEvent
import android.view.View
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.compositeOver
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.LiveSemantics
import com.kozmos.components.Press
import com.kozmos.components.live
import com.kozmos.components.popupWindows
import com.kozmos.components.press
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import kotlin.math.cos
import kotlin.math.sin
import com.android.resources.Density as Pixels

/**
 * What the charts draw, held to the web's own measures: where bars, lines and
 * rings stand, and what reading a step adds. Drawn at 2x and read in dp, from
 * the corner of a chart 300 wide put 40 in from the page's.
 */
class KozmosChartDrawingTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = Paparazzi(
        deviceConfig = DeviceConfig.PIXEL_5.copy(screenWidth = 760, screenHeight = 960, xdpi = 320, ydpi = 320, density = Pixels.XHIGH, softButtons = false),
        snapshotHandler = frames.handler
    )

    private class Drawing(val pixels: DrawnPixels, val tokens: Tokens) {
        fun at(x: Float, y: Float) = pixels.argb(((x + 40) * 2).toInt(), ((y + 40) * 2).toInt())

        /** The box round every pixel of [colour] in [within]. */
        fun box(colour: Color, within: Rect = Rect(-40f, -40f, 340f, 440f)): Rect {
            var box: Rect? = null
            for (y in ((within.top + 40) * 2).toInt() until ((within.bottom + 40) * 2).toInt()) for (x in ((within.left + 40) * 2).toInt() until ((within.right + 40) * 2).toInt()) {
                if (!DrawnPixels.matches(pixels.argb(x, y), colour.toArgb(), 4)) continue
                val one = Rect(x / 2f - 40, y / 2f - 40, x / 2f - 39.5f, y / 2f - 39.5f)
                box = box?.let { Rect(minOf(it.left, one.left), minOf(it.top, one.top), maxOf(it.right, one.right), maxOf(it.bottom, one.bottom)) } ?: one
            }
            return checkNotNull(box) { "nothing is ${DrawnPixels.hex(colour.toArgb())} in $within" }
        }

        /** How far [colour] goes both ways from a point of it, along or down: what else has it elsewhere is not in it. */
        fun run(colour: Color, x: Float, y: Float, down: Boolean = false): ClosedFloatingPointRange<Float> {
            fun on(at: Int) = (if (down) pixels.argb(((x + 40) * 2).toInt(), at) else pixels.argb(at, ((y + 40) * 2).toInt()))
                .let { DrawnPixels.matches(it, colour.toArgb(), 4) }
            val from = (((if (down) y else x) + 40) * 2).toInt()
            check(on(from)) { "${DrawnPixels.hex(at(x, y))} at $x, $y, not ${DrawnPixels.hex(colour.toArgb())}" }
            val first = generateSequence(from) { it - 1 }.takeWhile { on(it) }.last()
            val last = generateSequence(from) { it + 1 }.takeWhile { on(it) }.last()
            return first / 2f - 40..(last + 1) / 2f - 40
        }
    }

    private class Tokens(val theme: Color, val blue: Color, val orange: Color, val success: Color, val alert: Color, val line: Color, val band: Color, val reading: Color)

    private fun draw(
        direction: LayoutDirection = LayoutDirection.Ltr,
        chart: @Composable () -> Unit,
        script: suspend LiveSemantics.() -> Unit = { }
    ): Drawing {
        lateinit var tokens: Tokens
        frames.last = null
        paparazzi.live(durationMillis = 1200, content = {
            CompositionLocalProvider(LocalLayoutDirection provides direction, LocalDensity provides Density(2f)) {
                KozmosMaterialTheme {
                    val page = KozmosThemeTokens.primitivesColorsBackground0
                    tokens = Tokens(
                        theme = KozmosThemeTokens.primitivesColorsTheme600,
                        blue = KozmosThemeTokens.semanticsDataBlue,
                        orange = KozmosThemeTokens.semanticsDataOrange,
                        success = KozmosThemeTokens.primitivesColorsEmotionalSuccess600,
                        alert = KozmosThemeTokens.primitivesColorsEmotionalAlert600,
                        line = KozmosThemeTokens.semanticsBorderSubtle,
                        band = KozmosThemeTokens.semanticsHoverFill.compositeOver(page),
                        reading = KozmosThemeTokens.primitivesColorsForeground500
                    )
                    Box(Modifier.fillMaxSize().background(page).padding(40.dp)) { Box(Modifier.width(300.dp)) { chart() } }
                }
            }
        }, script = script)
        return Drawing(DrawnPixels(checkNotNull(frames.last) { "nothing was drawn" }), tokens)
    }

    private fun near(what: String, expected: Number, actual: Float, by: Float = 0.6f) = assertEquals(what, expected.toFloat(), actual, by)

    private val samples = ChartSamples
    private val week: @Composable () -> Unit = { KozmosBarChart(samples.week, samples.visits, "Visits") }

    @Test fun aBarStandsOnZeroAsHighAsItsValue() {
        val drawn = draw(chart = week)
        val bars = drawn.box(drawn.tokens.theme)
        // 22 over the plot for its number, then 160 up to 1,500.
        near("the highest", 22 + 160 * (1 - 1260 / 1500f), bars.top)
        near("all of them on zero", 22 + 160, bars.bottom)
        val last = drawn.box(drawn.tokens.theme, Rect(262f, 0f, 300f, 200f))
        near("the last", 22 + 160 * (1 - 410 / 1500f), last.top)
        near("no thicker than 24", 24, last.width)
        val zero = drawn.box(drawn.tokens.line, Rect(200f, 178f, 300f, 190f))
        near("zero's line under them", 182, zero.center.y)
        near("to the chart's end", 300, zero.right)
    }

    /** 1,400 stands on the line of 1,500, at the top of the plot. */
    @Test fun aGridlineStopsBesideABarsNumber() {
        for (way in listOf(LayoutDirection.Ltr, LayoutDirection.Rtl)) {
            val drawn = draw(way, { KozmosBarChart(samples.close, samples.visits, "Visits") })
            val number = drawn.box(Color.Black, Rect(60f, 12f, 240f, 29f))
            fun clear(x: Float) = drawn.at(x, 22f) == Color.White.toArgb()
            assertTrue("$way: clear on both sides of $number", clear(number.left - 2) && clear(number.right + 2))
            assertTrue("$way: and there again past that", !clear(number.left - 8) && !clear(number.right + 8))
        }
    }

    @Test fun aLyingBarStartsAtTheLineAndEndsAtItsNumber() {
        val drawn = draw(chart = { KozmosBarChart(samples.week, samples.visits, "Visits", direction = KozmosBarDirection.Along) })
        val first = drawn.box(drawn.tokens.theme, Rect(0f, 0f, 300f, 34f))
        near("20 thick in a row of 34", 7, first.top)
        near("and to its foot", 27, first.bottom)
        val longest = drawn.box(drawn.tokens.theme, Rect(0f, 34 * 4f, 300f, 34 * 5f))
        near("from one line", first.left, longest.left)
        near("as long as its value", 820 / 1260f, first.width / longest.width, 0.01f)
        val ink = drawn.box(Color.Black, Rect(longest.right, 34 * 4f, 300f, 34 * 5f))
        near("its number 6 past it", 6, ink.left - longest.right, 1.5f)
        assertTrue("and inside the chart: $ink", ink.right <= 300f)
        val line = drawn.box(drawn.tokens.line, Rect(0f, 0f, 300f, 34 * 7f))
        near("their line down every row", 34 * 7, line.height)
        near("over their square ends", first.left, line.right, 1f)
    }

    @Test fun aLineGoesThroughItsValues() {
        val drawn = draw(chart = { KozmosLineChart(samples.months, samples.years, "Visits", formatValue = samples.thousands) })
        // 8 over the plot; its axis goes to 80.
        fun y(value: Int) = 8 + 160 * (1 - value / 80f)
        val end = drawn.box(drawn.tokens.blue, Rect(290f, 0f, 300f, 170f))
        near("its last point is 6 in, and its end round", 300 - 6 + 1, end.right)
        near("at 78", y(78) - 1, end.top)
        near("the other's at 45", y(45) + 1, drawn.box(drawn.tokens.orange, Rect(293f, 0f, 300f, 170f)).bottom, 1f)
    }

    /** A point of the ring, [turn] of the way round from its top, in the middle of its 20. */
    private fun ring(turn: Float) = (2 * Math.PI * turn).let { Offset(72 + 62 * sin(it).toFloat(), 72 - 62 * cos(it).toFloat()) }

    private fun Drawing.on(turn: Float) = ring(turn).let { DrawnPixels.hex(at(it.x, it.y)) }

    @Test fun aDonutsPartsTurnFromTheTopAndTheOneReadStandsOut() {
        val levels: @Composable () -> Unit = { KozmosDonutChart(samples.levels, "Levels", totalLabel = "levels") }
        val rest = draw(chart = levels)
        val (success, alert) = DrawnPixels.hex(rest.tokens.success.toArgb()) to DrawnPixels.hex(rest.tokens.alert.toArgb())
        assertEquals(listOf(success, success, alert, alert), listOf(0.02f, 0.53f, 0.57f, 0.73f).map { rest.on(it) })
        near("144 across", 72, rest.box(rest.tokens.success, Rect(0f, 0f, 160f, 144f)).left + 72 - rest.box(rest.tokens.success, Rect(0f, 0f, 160f, 144f)).left)
        near("to its edge", 144, rest.box(rest.tokens.success, Rect(72f, 0f, 160f, 144f)).right)
        near("20 wide", 124, rest.box(rest.tokens.success, Rect(100f, 71f, 160f, 73f)).left)

        val read = draw(chart = levels) { press(ring(0.65f).let { Offset((it.x + 40) * 2, (it.y + 40) * 2) }, Press.Finger) }
        assertEquals("the part read is as it was", alert, read.on(0.65f))
        val faded = DrawnPixels.hex(rest.tokens.success.copy(alpha = 0.35f).compositeOver(Color.White).toArgb())
        assertEquals("the others at 35 %", faded, read.on(0.3f))
        // Its name's row, the second of 32 under the ring, 8 past it on both sides.
        val row = read.run(read.tokens.band, 150f, 160 + 48f, down = true)
        near("a row of 32", 160 + 32, row.start)
        near("to its foot", 160 + 64, row.endInclusive)
        near("8 past its start", -8, read.run(read.tokens.band, -4f, 160 + 48f).start)
        near("and its end", 308, read.run(read.tokens.band, 304f, 160 + 48f).endInclusive)
    }

    /** Where the tip is drawn: its first words, and what is round them. */
    private fun LiveSemantics.tip(): Rect {
        val window = popupWindows(view.rootView).single()
        val lines = readSemanticsOf(window).unmerged.filter { it.texts.isNotEmpty() }.map { it.frame }
        val (there, here) = IntArray(2).also((window as View)::getLocationInWindow) to IntArray(2).also(view::getLocationInWindow)
        val moved = Offset((there[0] - here[0]) / 2f - 40, (there[1] - here[1]) / 2f - 40)
        return Rect(lines.minOf { it.left } / 2 - 13, lines.minOf { it.top } / 2 - 9, lines.maxOf { it.right } / 2 + 13, lines.maxOf { it.bottom } / 2 + 9).translate(moved)
    }

    @Test fun aStepBeingReadHasABandBehindItAndItsWordsBesideIt() {
        var tip = Rect.Zero
        fun read(x: Float, direction: LayoutDirection = LayoutDirection.Ltr) = draw(direction, week) {
            press(Offset((x + 40) * 2, 280f), Press.Finger)
            tip = tip()
        }
        val drawn = read(95f)
        // The second bar: between its band's edges, which are higher than it.
        val (band, high) = drawn.run(drawn.tokens.band, 95f, 40f) to drawn.run(drawn.tokens.band, 95f, 40f, down = true)
        val bar = drawn.run(drawn.tokens.theme, 95f, 170f)
        near("the band is round its bar", (bar.start + bar.endInclusive) / 2, (band.start + band.endInclusive) / 2)
        assertTrue("wider than it: $band", band.endInclusive - band.start > bar.endInclusive - bar.start + 4)
        near("from the plot's top", 22, high.start, 1f)
        near("the tip is 8 past the band", band.endInclusive + 8, tip.left, 1f)
        near("at the plot's top", 22, tip.top, 1f)

        val later = read(210f)
        near("past the middle it is before it", later.run(later.tokens.band, 210f, 30f).start - 8, tip.right, 1f)

        val turned = read(300 - 95f, LayoutDirection.Rtl)
        near("right to left all is turned over", 300 - band.endInclusive, turned.run(turned.tokens.band, 300 - 95f, 40f).start, 1f)
        near("and the tip on the other side", 300 - band.endInclusive - 8, tip.right, 1f)
    }

    @Test fun aLinesStepHasALineAndADotOnEach() {
        val drawn = draw(chart = { KozmosLineChart(samples.months, samples.years, "Visits", formatValue = samples.thousands) }) {
            press(Offset((294 + 40) * 2f, 200f), Press.Finger)
        }
        val line = drawn.box(drawn.tokens.reading, Rect(285f, 100f, 300f, 170f))
        near("a line down the plot", 168, line.bottom, 1f)
        near("one wide", 1, line.width)
        val dot = drawn.run(drawn.tokens.orange, 294f, 8 + 160 * (1 - 45 / 80f), down = true)
        near("8 of colour", 8, dot.endInclusive - dot.start, 1f)
        near("at its value", 8 + 160 * (1 - 45 / 80f), (dot.start + dot.endInclusive) / 2)
        assertEquals("a ring of the surface round it", "#FFFFFF", DrawnPixels.hex(drawn.at(294f, dot.start - 1.2f)))
    }

    @Test fun theKeyboardsRingGoesRoundThePlot() {
        val drawn = draw(chart = week) {
            view.requestFocus()
            read().merged.single { it.progressRange != null }.requestFocus!!()
            frames(3)
            view.dispatchKeyEvent(KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_ESCAPE))
            frames(3)
        }
        val ring = drawn.box(drawn.tokens.theme, Rect(0f, 0f, 320f, 230f))
        near("4 clear, 2 wide", 300 + 6, ring.right)
        near("over the plot", 22 - 6, ring.top)
        near("and under it", 182 + 6, ring.bottom)
        assertTrue("not round its numbers: $ring", ring.left > 10f)
    }
}
