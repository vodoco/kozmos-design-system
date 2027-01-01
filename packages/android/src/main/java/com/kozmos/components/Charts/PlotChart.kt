package com.kozmos.components.charts

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.CacheDrawScope
import androidx.compose.ui.draw.DrawResult
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.layout.boundsInWindow
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.TextMeasurer
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntRect
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.roundToIntRect
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosThemeTokens
import java.util.Locale
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/** What a plot draws: bars that stand, bars that lie, or lines. */
private enum class PlotKind { Up, Along, Line }

/** The plot's height, unless the app says. */
private const val PlotHeight = 160

/** A lying bar's row, with one bar in it. */
private const val PlotRow = 34

/**
 * Bars, for amounts side by side: one series, several as parts of one bar, or
 * several bars at each step. Its axis always starts at zero.
 *
 * A person reads a step with a finger on it or drawn across, with a pointer
 * over it, or with the arrows. To TalkBack the chart is one value that goes up
 * and down a step at a time and says each step's words.
 *
 * @param data The steps, in order: a day, a floor, a month.
 * @param series What is measured at each step, in the order it is drawn.
 * @param label What the chart is of, for TalkBack. A title over it is the app's own.
 * @param direction [KozmosBarDirection.Up] from a baseline at the foot, or
 * [KozmosBarDirection.Along], a row a step, for long names.
 * @param layout Several series as parts of one bar, or bars side by side.
 * @param totalLabel What a bar's parts come to, in what a step says and in the table.
 * @param height The plot's height, its axis's names not counted.
 * @param summary The chart in a sentence or two, said with its name. Written in
 * English when it is left out, from the highest and the lowest of each series.
 * @param view The drawing, or the same numbers as a table.
 * @param stepLabel What a step is, such as "Day": the table's first column.
 * @param emptyLabel Said in place of a chart with nothing measured.
 * @param locale The language numbers are written in, the app's own by default.
 * @param formatValue Writes a value everywhere the chart shows one.
 */
@Composable
fun KozmosBarChart(
    data: List<KozmosChartPoint>,
    series: List<KozmosChartSeries>,
    label: String,
    modifier: Modifier = Modifier,
    direction: KozmosBarDirection = KozmosBarDirection.Up,
    layout: KozmosBarLayout = KozmosBarLayout.Parts,
    totalLabel: String = "Total",
    height: Dp? = null,
    summary: String? = null,
    view: KozmosChartView = KozmosChartView.Chart,
    stepLabel: String? = null,
    emptyLabel: String = "No data",
    locale: Locale? = null,
    formatValue: ((Double) -> String)? = null
) {
    PlotChart(
        PlotModel(
            kind = if (direction == KozmosBarDirection.Up) PlotKind.Up else PlotKind.Along,
            data = data,
            series = series,
            height = height,
            layout = layout,
            total = totalLabel.takeIf { layout == KozmosBarLayout.Parts && series.size > 1 }
        ),
        label, modifier, summary, view, stepLabel, emptyLabel, locale, formatValue
    )
}

/**
 * Lines, for what changes over time. A value that is missing breaks its line.
 * It is read as [KozmosBarChart] is.
 *
 * @param data The steps, in order: a day, a floor, a month.
 * @param series What is measured at each step, in the order it is drawn.
 * @param label What the chart is of, for TalkBack. A title over it is the app's own.
 * @param area Tints the room between each line and its baseline.
 * @param domain Where the axis starts and ends, in place of zero and a round number.
 * @param height The plot's height, its axis's names not counted.
 * @param summary The chart in a sentence or two, said with its name. Written in
 * English when it is left out, from the highest and the lowest of each series.
 * @param view The drawing, or the same numbers as a table.
 * @param stepLabel What a step is, such as "Day": the table's first column.
 * @param emptyLabel Said in place of a chart with nothing measured.
 * @param locale The language numbers are written in, the app's own by default.
 * @param formatValue Writes a value everywhere the chart shows one.
 */
@Composable
fun KozmosLineChart(
    data: List<KozmosChartPoint>,
    series: List<KozmosChartSeries>,
    label: String,
    modifier: Modifier = Modifier,
    area: Boolean = false,
    domain: ClosedFloatingPointRange<Double>? = null,
    height: Dp? = null,
    summary: String? = null,
    view: KozmosChartView = KozmosChartView.Chart,
    stepLabel: String? = null,
    emptyLabel: String = "No data",
    locale: Locale? = null,
    formatValue: ((Double) -> String)? = null
) {
    PlotChart(
        PlotModel(PlotKind.Line, data, series, height, area = area, domain = domain),
        label, modifier, summary, view, stepLabel, emptyLabel, locale, formatValue
    )
}

/** @param total What a bar's parts come to, or null where nothing is added up. */
private data class PlotModel(
    val kind: PlotKind,
    val data: List<KozmosChartPoint>,
    val series: List<KozmosChartSeries>,
    val height: Dp?,
    val layout: KozmosBarLayout = KozmosBarLayout.Parts,
    val area: Boolean = false,
    val domain: ClosedFloatingPointRange<Double>? = null,
    val total: String? = null
) {
    val rows get() = kind == PlotKind.Along

    /** What is written at each step: its series's values, then what they come to. */
    fun values(step: Int, format: FormatValue): List<String> =
        series.map { written(data[step].value(it.id), format) } +
            listOfNotNull(total?.let { written(stepTotal(data[step], series), format) })

    fun plot(width: Double, height: Double): Plot = when (kind) {
        PlotKind.Line -> linePlot(data, series, width, height, area, domain)
        PlotKind.Up -> barPlot(data, series, width, height, KozmosBarDirection.Up, layout)
        PlotKind.Along -> barPlot(data, series, width, height, KozmosBarDirection.Along, layout)
    }

    /** In dp. A row holds words, so it grows with them. */
    fun height(fontScale: Float): Double {
        height?.let { return it.value.toDouble() }
        if (!rows) return PlotHeight.toDouble()
        val row = if (layout == KozmosBarLayout.Beside && series.size > 1) series.size * 18 + 12 else PlotRow
        return data.size * row * max(1.0, fontScale.toDouble())
    }
}

@Composable
private fun PlotChart(
    model: PlotModel,
    label: String,
    modifier: Modifier,
    summary: String?,
    view: KozmosChartView,
    stepLabel: String?,
    emptyLabel: String,
    locale: Locale?,
    formatValue: FormatValue?
) {
    val format = rememberFormat(locale, formatValue)
    val density = LocalDensity.current
    val (data, series) = model.data to model.series
    if (view == KozmosChartView.Table) {
        if (data.isEmpty()) return ChartEmpty(label, emptyLabel, modifier)
        val columns = series.map { it.label } + listOfNotNull(model.total)
        return ChartTable(label, stepLabel, columns, data.mapIndexed { step, point -> ChartRow(point.label, model.values(step, format)) }, modifier)
    }
    if (data.all { stepTotal(it, series) == null }) {
        return ChartEmpty(label, emptyLabel, modifier, max(model.height(density.fontScale).toFloat(), PlotRow.toFloat()).dp)
    }

    val inks = remember(series) { seriesInks(series.map { it.coloured }) }
    val colours = plotColours(inks)
    val measurer = rememberTextMeasurer()
    val (words, number) = ChartText.words to ChartText.number
    val drawing = remember(model, format, density, measurer, words, number) { PlotDrawing(model, format, density, measurer, words, number) }
    val reading = remember { ChartReading() }
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    val placed = remember { arrayOfNulls<LayoutCoordinates>(1) }
    val shape = if (model.kind == PlotKind.Line) MarkShape.Line else MarkShape.Box
    val named = series.size > 1 || series.any { it.tone != null }

    Column(modifier.chartWidth()) {
        Box(Modifier.onGloballyPositioned { placed[0] = it }) {
            Spacer(
                Modifier
                    .fillMaxWidth()
                    .height(with(density) { drawing.height.toDp() })
                    .chartReader(
                        reading = reading,
                        count = data.size,
                        along = if (model.rows) StepDirection.Down else StepDirection.Across,
                        said = said(label, summary ?: chartSummary(data, series, format)),
                        words = { stepWords(data[it], series, format, model.total) },
                        across = !model.rows,
                        under = { at, size, touch -> drawing.stepUnder(if (rtl) at.copy(x = size.width - at.x) else at, size.width, touch) },
                        ring = { size -> drawing.room(size.width.roundToInt()).box.let { if (rtl) it.turned(size.width) else it } }
                    )
                    .drawWithCache { plotDrawing(drawing, colours, reading) }
            )
            if (reading.open) {
                val at = reading.step.coerceAtMost(data.lastIndex)
                val values = model.values(at, format)
                ChartTip(
                    title = data[at].label,
                    lines = values.mapIndexed { one, value ->
                        // What the parts come to has no sign, and starts where they do.
                        if (one < series.size) TipLine(value, series[one].label, inks[one].takeIf { named })
                        else TipLine(value, model.total.orEmpty(), inks[0], marked = false)
                    },
                    shape = shape,
                    within = { placed[0]?.takeIf { it.isAttached }?.boundsInWindow()?.roundToIntRect() },
                    onEnd = { reading.open = false },
                    place = { tip, chart -> drawing.tipPlace(at, tip, chart.width) },
                    most = { drawing.tipRoom(placed[0]?.size?.width ?: 0) }
                )
            }
        }
        if (named) ChartLegend(series.mapIndexed { one, it -> it.label to inks[one] }, shape)
    }
}

/** Its name, then the chart in a sentence. */
internal fun said(label: String, summary: String): String = if (summary.isBlank()) label else "$label. $summary"

private fun Rect.turned(width: Float) = Rect(width - right, top, width - left, bottom)

/** The colours a plot is drawn in. */
private class PlotColours(
    val inks: Map<SeriesInk, Color>,
    val words: Color,
    val number: Color,
    val grid: Color,
    val band: Color,
    val reading: Color,
    val surface: Color
)

@Composable
private fun plotColours(inks: List<SeriesInk>): PlotColours {
    val drawn = inks.distinct().associateWith { it.colour }
    val words = KozmosThemeTokens.primitivesColorsForeground400
    val number = KozmosInk.Default
    val grid = KozmosThemeTokens.semanticsBorderSubtle
    val band = KozmosThemeTokens.semanticsHoverFill
    val reading = KozmosThemeTokens.primitivesColorsForeground500
    val surface = KozmosThemeTokens.primitivesColorsBackground0
    return remember(drawn, words, number, grid, band, reading, surface) { PlotColours(drawn, words, number, grid, band, reading, surface) }
}

/** Words measured and placed, in pixels from the start and the top. */
private class PlacedWords(val words: TextLayoutResult, val x: Float, val y: Float, val strong: Boolean)

/** A plot at one width: what is reckoned, where it stands in the part, its words, and each gridline's runs in dp. */
private class PlotRoom(val plot: Plot, val box: Rect, val words: List<PlacedWords>, val lines: List<List<ClosedFloatingPointRange<Double>>> = emptyList())

/**
 * A chart's plot, with its axis's numbers before it and its names under it; or,
 * lying, its names before it and its bars' numbers past them. The plot is in
 * dp, as the web's is in px, and everything round it in pixels. What it takes
 * from the start of the line is turned over right to left as it is drawn.
 */
private class PlotDrawing(
    private val model: PlotModel,
    private val format: FormatValue,
    private val density: Density,
    private val measurer: TextMeasurer,
    private val words: TextStyle,
    private val number: TextStyle
) {
    val rows = model.rows
    val inks = seriesInks(model.series.map { it.coloured })
    private val tall = model.height(density.fontScale)

    // What is written does not depend on the width, only where it stands.
    private val any = model.plot(1.0, tall)
    private val names = model.data.map { measure(it.label, words) }
    private val numbers = any.ticks.map { measure(format(it.value), words.amount()) }

    /** Rows too low for a line of words show no numbers. */
    private val written = any.totals
        .takeIf { !model.rows || any.slot / barsAStep >= 16 * density.fontScale }.orEmpty()
        .map { measure(written(it.value, format), number.amount()) }
    private val barsAStep get() = if (model.layout == KozmosBarLayout.Beside) max(1, model.series.size) else 1
    private val under = written.isNotEmpty() && any.totals.any { it.under }

    private val over = when (model.kind) {
        PlotKind.Up -> grown(22)
        PlotKind.Line -> grown(8)
        PlotKind.Along -> 0f
    }

    /** A bar that hangs from the axis has its number between it and the names. */
    private val gap = grown(if (under) 22 else 8)

    val height: Int = (over + px(tall) + if (model.rows) 0f else gap + grown(16)).roundToInt()

    private var last: Pair<Int, PlotRoom>? = null

    fun room(width: Int): PlotRoom = last?.takeIf { it.first == width }?.second ?: reckon(width.toFloat()).also { last = width to it }

    private fun grown(length: Int) = density.grown(length)
    private fun px(length: Double) = (length * density.density).toFloat()
    private fun dp(length: Float) = length.toDouble() / density.density

    private fun measure(text: String, style: TextStyle) = measurer.measure(text, style, softWrap = false, maxLines = 1)

    /** Words as they are, or cut to [most]. */
    private fun cut(words: TextLayoutResult, most: Float) =
        if (words.size.width <= most) words
        else measurer.measure(words.layoutInput.text, words.layoutInput.style, TextOverflow.Ellipsis, softWrap = false, maxLines = 1, constraints = Constraints(maxWidth = max(0, most.toInt())))

    private fun reckon(width: Float): PlotRoom = if (model.rows) lying(width) else standing(width)

    private fun standing(width: Float): PlotRoom {
        val before = numbersWidth
        val box = Rect(before, over, max(before + 1, width), over + px(tall))
        val plot = model.plot(dp(box.width), tall)
        val placed = mutableListOf<PlacedWords>()
        plot.ticks.forEachIndexed { at, tick ->
            val words = numbers[at]
            placed += PlacedWords(words, before - grown(8) - words.size.width, box.top + px(tick.at) - words.size.height / 2f, strong = false)
        }
        placedNames(names.map { dp(it.size.width.toFloat()) }, plot.centres, dp(box.width), before = dp(before)).forEach { (step, centre) ->
            val words = cut(names[step], box.width)
            placed += PlacedWords(words, box.left + px(centre) - words.size.width / 2f, box.bottom + gap, strong = false)
        }
        // One bar's number stands in the plot, and the lines stop beside it.
        val number = plot.totals.firstOrNull()?.let {
            val (wide, high) = written.first().size
            standingNumber(it.centre, it.end, it.under, dp(wide.toFloat()), dp(high.toFloat()), dp(box.width), gap = dp(grown(4)), before = dp(before))
        }
        if (number != null) placed += PlacedWords(written.first(), box.left + px(number.centre - number.width / 2), box.top + px(number.top), strong = true)
        return PlotRoom(plot, box, placed, plot.ticks.map { lineRuns(it.at, dp(box.width), number, clear = dp(grown(4))) })
    }

    private fun lying(width: Float): PlotRoom {
        val column = min(width * 0.4f, names.maxOf { it.size.width } + grown(8))
        val spare = if (written.isEmpty()) 0f else grown(6) + written.maxOf { it.size.width }
        val start = column + if (under) spare else 0f
        val box = Rect(start, 0f, max(start + 1, width - spare), px(tall))
        val plot = model.plot(dp(box.width), tall)
        val placed = mutableListOf<PlacedWords>()
        plot.centres.forEachIndexed { step, centre ->
            val words = cut(names[step], column - grown(8))
            placed += PlacedWords(words, column - grown(8) - words.size.width, px(centre) - words.size.height / 2f, strong = false)
        }
        written.forEachIndexed { at, words ->
            val total = plot.totals[at]
            val end = box.left + px(total.end)
            placed += PlacedWords(words, if (total.under) end - px(6.0) - words.size.width else end + px(6.0), px(total.centre) - words.size.height / 2f, strong = true)
        }
        return PlotRoom(plot, box, placed)
    }

    /** The axis's numbers, and what is clear after them. */
    private val numbersWidth: Float get() = (numbers.maxOfOrNull { it.size.width } ?: 0) + grown(8)

    /** The step a point is on. A finger on a step's name, or past its bar, is on it too; a pointer has to be over the plot. */
    fun stepUnder(at: Offset, width: Int, touch: Boolean): Int {
        val room = room(width)
        if (!touch && !room.box.contains(at)) return -1
        return nearestStep(dp(if (model.rows) at.y - room.box.top else at.x - room.box.left), room.plot.centres)
    }

    /** How wide what a step says may be: it may stand over the axis's numbers, and a little past a standing plot's end. */
    fun tipRoom(width: Int): Int = if (model.rows) width else width + px(8.0).roundToInt()

    /** Beside the step being read, on the side with more room; or under a lying bar's row, and over a lower one's. */
    fun tipPlace(step: Int, tip: IntSize, width: Int): IntOffset {
        val room = room(width)
        val (plot, box) = room.plot to room.box
        val centre = plot.centres[step]
        val most = tipRoom(width) - tip.width
        if (model.rows) {
            val reach = px(plot.slot / 2 + 4)
            val top = if (step > 0 && centre > tall / 2) px(centre) - reach - tip.height else px(centre) + reach
            return IntOffset(min(width / 4, most).coerceAtLeast(0), top.roundToInt())
        }
        val clear = px((plot.band / 2).takeIf { it > 0 } ?: 4.0) + px(8.0)
        val at = box.left + px(centre)
        // As far off as it can stand: it gives way before it leaves the plot.
        val start = if (dp(at - box.left) > dp(box.width) / 2) max(0f, at - clear - tip.width) else min(at + clear, most.toFloat())
        return IntOffset(start.roundToInt().coerceAtLeast(0), box.top.roundToInt())
    }
}

/** Everything a plot is, in one drawing, and what the step being read adds. */
private fun CacheDrawScope.plotDrawing(drawing: PlotDrawing, colours: PlotColours, reading: ChartReading): DrawResult {
    val room = drawing.room(size.width.roundToInt())
    val (plot, box) = room.plot to room.box
    val marks = plot.marks.map { it to pathOf(it.path) }
    val rows = drawing.rows
    val hair = 1.dp.toPx().roundToInt().coerceAtLeast(1).toFloat()
    val round = CornerRadius(grown(8))
    return onDrawBehind {
        val read = if (reading.open) reading.step.coerceAtMost(plot.centres.lastIndex) else -1
        val centre = if (read < 0) 0f else plot.centres[read].toFloat() * density
        fromStart {
            if (read >= 0 && rows) {
                // 8 past the row on both sides.
                val slot = plot.slot.toFloat() * density
                drawRoundRect(colours.band, Offset(-grown(8), box.top + centre - slot / 2), Size(size.width + 2 * grown(8), slot), round)
            } else if (read >= 0 && plot.band > 0) {
                val band = plot.band.toFloat() * density
                drawRoundRect(colours.band, Offset(box.left + centre - band / 2, box.top), Size(band, box.height), round)
            }
            /** A line a pixel can hold, so none is two of half its colour. */
            fun upright(at: Float, colour: Color) = drawRect(colour, Offset((at - hair / 2).roundToInt().toFloat(), box.top), Size(hair, box.height))
            if (!rows) plot.ticks.forEachIndexed { line, (value, at) ->
                val y = (box.top + at.toFloat() * density - hair / 2).roundToInt().toFloat()
                room.lines[line].forEach {
                    val (start, end) = it.start.toFloat() * density to it.endInclusive.toFloat() * density
                    drawRect(colours.grid, Offset(box.left + start, y), Size(end - start, hair), alpha = if (value == 0.0) 1f else 0.6f)
                }
            }
            if (read >= 0 && plot.points.isNotEmpty()) upright(box.left + centre, colours.reading)
            translate(box.left, box.top) {
                scale(density, Offset.Zero) {
                    marks.forEach { (mark, path) ->
                        val ink = colours.inks.getValue(mark.ink)
                        when (mark.kind) {
                            PlotMark.Kind.Bar, PlotMark.Kind.Dot -> drawPath(path, ink)
                            PlotMark.Kind.Area -> drawPath(path, ink, alpha = 0.12f)
                            PlotMark.Kind.Line -> drawPath(path, ink, style = Stroke(2f, cap = StrokeCap.Round, join = StrokeJoin.Round))
                        }
                    }
                }
            }
            // The line bars stand on lies over their square ends.
            if (rows) upright(box.left + plot.baseline.toFloat() * density, colours.grid)
            if (read >= 0) plot.points.forEachIndexed { one, line ->
                val point = line[read] ?: return@forEachIndexed
                val at = Offset(box.left + point.x.toFloat() * density, box.top + point.y.toFloat() * density)
                drawCircle(colours.surface, DotReach.toFloat() * density, at)
                drawCircle(colours.inks.getValue(drawing.inks[one]), (DotReach.toFloat() - 2) * density, at)
            }
        }
        room.words.forEach {
            val x = if (layoutDirection == LayoutDirection.Rtl) size.width - it.x - it.words.size.width else it.x
            drawText(it.words, if (it.strong) colours.number else colours.words, Offset(x.roundToInt().toFloat(), it.y.roundToInt().toFloat()))
        }
    }
}

/** Draws from the start of the line: turned over right to left. */
private fun DrawScope.fromStart(block: DrawScope.() -> Unit) =
    if (layoutDirection == LayoutDirection.Rtl) withTransform({ scale(-1f, 1f) }, block) else block()
