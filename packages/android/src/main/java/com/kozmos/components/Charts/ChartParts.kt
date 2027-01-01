package com.kozmos.components.charts

import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.constrainHeight
import androidx.compose.ui.unit.constrainWidth
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.KozmosEmotion
import com.kozmos.components.kozmosNamedRegion
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.kozmosTextStyle
import java.util.Locale
import kotlin.math.max
import kotlin.math.roundToInt

/** What a mark is drawn in: a series's colour from the order, a state's from its emotion. */
internal val SeriesInk.colour: Color
    @Composable get() = when (this) {
        is SeriesInk.Order -> when (colour) {
            SeriesColour.Blue -> KozmosThemeTokens.semanticsDataBlue
            SeriesColour.Orange -> KozmosThemeTokens.semanticsDataOrange
            SeriesColour.Teal -> KozmosThemeTokens.semanticsDataTeal
            SeriesColour.Yellow -> KozmosThemeTokens.semanticsDataYellow
            SeriesColour.Purple -> KozmosThemeTokens.semanticsDataPurple
            SeriesColour.Red -> KozmosThemeTokens.semanticsDataRed
        }
        is SeriesInk.Tone -> when (tone) {
            KozmosEmotion.Themed -> KozmosThemeTokens.primitivesColorsTheme600
            KozmosEmotion.Success -> KozmosThemeTokens.primitivesColorsEmotionalSuccess600
            KozmosEmotion.Alert -> KozmosThemeTokens.primitivesColorsEmotionalAlert600
            KozmosEmotion.Danger -> KozmosThemeTokens.primitivesColorsEmotionalDanger600
            KozmosEmotion.Informative -> KozmosThemeTokens.primitivesColorsEmotionalInfo600
            KozmosEmotion.Neutral -> KozmosThemeTokens.primitivesColorsForeground500
        }
        SeriesInk.Rest -> KozmosThemeTokens.primitivesColorsForeground500
    }

/** A chart's words, and its numbers: figures as wide as one another, so they stand in columns. */
internal object ChartText {
    /** Names and round numbers: 12 on 16, muted. */
    val words: TextStyle @Composable get() = figures(12, 16).copy(color = KozmosThemeTokens.primitivesColorsForeground400)

    /** A bar's number: the same, in the ink. */
    val number: TextStyle @Composable get() = figures(12, 16, FontWeight.SemiBold)

    /** A table's cells and a donut's parts: 14 on 20. */
    val row: TextStyle @Composable get() = figures(14, 20)

    @Composable
    fun figures(size: Int, line: Int, weight: FontWeight = FontWeight.Normal): TextStyle =
        kozmosTextStyle(size.sp, line.sp, weight).copy(color = KozmosInk.Default, fontFeatureSettings = "tnum")
}

/** A number on its own: its minus stays before it, whichever way the page is read. */
internal fun TextStyle.amount(): TextStyle = copy(textDirection = TextDirection.ContentOrLtr)

/** A length that stands by words, and grows with them, as the web's rem. */
internal fun Density.grown(length: Int): Float = length.dp.toPx() * fontScale

@Composable
internal fun grown(length: Int): Dp = length.dp * LocalDensity.current.fontScale

/** The language numbers are written in: the app's, or the one the part is drawn in. */
@Composable
internal fun rememberFormat(locale: Locale?, formatValue: FormatValue?): FormatValue {
    val language = languageOf(locale)
    return formatValue ?: remember(language) { numberFormat(language) }
}

@Composable
internal fun languageOf(locale: Locale?): Locale = locale ?: LocalConfiguration.current.locales[0] ?: Locale.getDefault()

/** A path of the web's, to be drawn scaled by the density. */
internal fun pathOf(path: String): Path = PathParser().parsePathString(path).toPath()

/** As wide as it may be, and 320 where nothing says. */
internal fun Modifier.chartWidth(): Modifier = layout { measurable, constraints ->
    val width = if (constraints.hasBoundedWidth) constraints.maxWidth else constraints.constrainWidth(320.dp.roundToPx())
    val chart = measurable.measure(constraints.copy(minWidth = width, maxWidth = width))
    layout(width, chart.height) { chart.place(0, 0) }
}

internal enum class MarkShape { Box, Line }

/** A series's sign in the legend and in what a step says: its colour, and a state's glyph on it. */
@Composable
internal fun ChartMark(ink: SeriesInk, shape: MarkShape, modifier: Modifier = Modifier) {
    val glyph = (ink as? SeriesInk.Tone)?.tone?.glyph
    val colour = ink.colour
    // Black in both themes: the token's own pair is amber's.
    val pen = KozmosThemeTokens.semanticsEmotionAlertOnfill
    Spacer(
        modifier
            .markSize(ink, shape)
            .drawWithCache {
                val path = glyph?.let(::pathOf)
                onDrawBehind {
                    when {
                        path != null -> {
                            drawCircle(colour)
                            scale(size.width / 16, Offset.Zero) {
                                drawPath(path, pen, style = Stroke(1.5f, cap = StrokeCap.Round, join = StrokeJoin.Round))
                            }
                        }
                        else -> drawRoundRect(colour, cornerRadius = CornerRadius(grown(3)))
                    }
                }
            }
    )
}

/** The room of a mark: 10 square, 12 of line, or a state's 16. */
@Composable
internal fun Modifier.markSize(ink: SeriesInk, shape: MarkShape): Modifier = when {
    (ink as? SeriesInk.Tone)?.tone?.glyph != null -> size(grown(16))
    shape == MarkShape.Line -> size(grown(12), grown(3))
    else -> size(grown(10))
}

/** The series by name, under the plot. Every step says them, so TalkBack does not meet them here. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
internal fun ChartLegend(items: List<Pair<String, SeriesInk>>, shape: MarkShape) {
    FlowRow(
        modifier = Modifier.padding(top = grown(12)).clearAndSetSemantics { },
        horizontalArrangement = Arrangement.spacedBy(grown(16)),
        verticalArrangement = Arrangement.spacedBy(grown(4))
    ) {
        items.forEach { (label, ink) ->
            Row(horizontalArrangement = Arrangement.spacedBy(grown(6)), verticalAlignment = Alignment.CenterVertically) {
                ChartMark(ink, shape)
                Text(label, style = ChartText.words)
            }
        }
    }
}

/** What stands in place of a chart, or of its table, with nothing in it. */
@Composable
internal fun ChartEmpty(label: String, words: String, modifier: Modifier, height: Dp = 0.dp) {
    Box(
        modifier.chartWidth().heightIn(min = height).clearAndSetSemantics { contentDescription = "$label: $words" },
        contentAlignment = Alignment.Center
    ) {
        Text(words, style = ChartText.row, color = KozmosThemeTokens.primitivesColorsForeground400, textAlign = TextAlign.Center)
    }
}

/** A chart's numbers by step, or by part: what its table lists. */
internal class ChartRow(val name: String, val values: List<String>)

/**
 * The same numbers as a table: names at the start, numbers at the end, a line
 * under each row. TalkBack meets a row at a time, each number with its
 * column's name. Narrower than its words, it scrolls sideways.
 */
@Composable
internal fun ChartTable(label: String, stepLabel: String?, columns: List<String>, rows: List<ChartRow>, modifier: Modifier) {
    val line = KozmosThemeTokens.semanticsBorderSubtle
    Layout(
        modifier = modifier
            .kozmosNamedRegion(label)
            .chartWidth()
            .horizontalScroll(rememberScrollState()),
        content = {
            (listOf(ChartRow(stepLabel.orEmpty(), columns)) + rows).forEachIndexed { at, row ->
                TableRow(row, columns, head = at == 0, line)
            }
        }
    ) { measurables, constraints ->
        // Each row is its cells: their columns are as wide as the widest in them,
        // and what is over is shared by how wide each is, as a page's table is.
        val count = columns.size + 1
        val gap = grown(16).roundToInt()
        val cells = measurables.chunked(count + 1)
        val natural = IntArray(count) { column ->
            cells.maxOf { it[column].maxIntrinsicWidth(Constraints.Infinity) } + if (column == 0) 0 else gap
        }
        val total = natural.sum()
        val width = max(constraints.minWidth, total)
        val ends = IntArray(count)
        natural.indices.fold(0) { from, column ->
            val end = if (column == count - 1) width else from + natural[column] + ((width - total).toLong() * natural[column] / max(1, total)).toInt()
            end.also { ends[column] = it }
        }
        val heights = IntArray(cells.size)
        val placed = cells.mapIndexed { at, row ->
            row.take(count).map { it.measure(Constraints()) }.also { all ->
                heights[at] = max(grown(32).roundToInt(), all.maxOf { it.height } + 2 * grown(4).roundToInt())
            }
        }
        val spans = cells.mapIndexed { at, row -> row[count].measure(Constraints.fixed(width, heights[at])) }
        layout(width, constraints.constrainHeight(heights.sum())) {
            var top = 0
            placed.forEachIndexed { at, row ->
                spans[at].placeRelative(0, top)
                row.forEachIndexed { column, cell ->
                    cell.placeRelative(if (column == 0) 0 else ends[column] - cell.width, top + (heights[at] - cell.height) / 2)
                }
                top += heights[at]
            }
        }
    }
}

/** A row's cells, then its line, which is what TalkBack meets of it. */
@Composable
private fun TableRow(row: ChartRow, columns: List<String>, head: Boolean, line: Color) {
    val style = if (head) ChartText.words else ChartText.row
    (listOf(row.name) + row.values).forEachIndexed { at, words ->
        Text(words, Modifier.clearAndSetSemantics { }, style = if (at == 0 || head) style else style.amount(), maxLines = 1, softWrap = false)
    }
    val said = "${row.name}: " + (row.values.singleOrNull() ?: columns.zip(row.values).joinToString(", ") { (name, value) -> "$name $value" })
    Spacer(
        Modifier
            .fillMaxWidth()
            .clearAndSetSemantics { if (!head) contentDescription = said }
            .drawWithCache {
                val width = 1.dp.toPx().roundToInt().coerceAtLeast(1)
                onDrawBehind { drawRect(line, Offset(0f, size.height - width), Size(size.width, width.toFloat())) }
            }
    )
}

