package com.kozmos.components.charts

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.geometry.toRect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.constrainHeight
import com.kozmos.tokens.KozmosThemeTokens
import java.util.Locale
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * The parts of one whole, six at most: [foldSmall] puts the smallest together.
 *
 * A person reads a part with a finger on it, on the ring or by its name, with a
 * pointer over it, or with the arrows. To TalkBack the donut is one value that
 * goes up and down a part at a time and says each part's words.
 *
 * @param parts The parts of the whole, clockwise from the top.
 * @param label What the chart is of, for TalkBack. A title over it is the app's own.
 * @param totalLabel What the middle's number counts, such as "levels".
 * @param size 144 across, or 192.
 * @param valueLabel The table's column of amounts.
 * @param shareLabel The table's column of shares.
 * @param summary The chart in a sentence, said with its name: what the middle
 * holds when it is left out.
 * @param view The drawing, or the same numbers as a table.
 * @param stepLabel What a part is, such as "State": the table's first column.
 * @param emptyLabel Said in place of a whole with no parts.
 * @param locale The language numbers are written in, the app's own by default.
 * @param formatValue Writes a value everywhere the chart shows one.
 * @param total What stands in the middle, in place of all the parts together.
 */
@Composable
fun KozmosDonutChart(
    parts: List<KozmosDonutPart>,
    label: String,
    modifier: Modifier = Modifier,
    totalLabel: String = "",
    size: KozmosDonutSize = KozmosDonutSize.Md,
    valueLabel: String = "Value",
    shareLabel: String = "Share",
    summary: String? = null,
    view: KozmosChartView = KozmosChartView.Chart,
    stepLabel: String? = null,
    emptyLabel: String = "No data",
    locale: Locale? = null,
    formatValue: ((Double) -> String)? = null,
    total: (@Composable () -> Unit)? = null
) {
    val format = rememberFormat(locale, formatValue)
    val language = languageOf(locale)
    val segments = remember(parts, size) { donutPlot(parts, size.across.toDouble(), size.thickness.toDouble()) }
    val shares = remember(parts, segments, language) {
        val share = shareFormat(language)
        parts.map { part -> share(segments.find { it.ring.id == part.id }?.ring?.share ?: 0.0) }
    }
    if (view == KozmosChartView.Table) {
        if (parts.isEmpty()) return ChartEmpty(label, emptyLabel, modifier)
        val rows = parts.mapIndexed { at, part -> ChartRow(part.label, listOf(written(part.amount, format), shares[at])) }
        return ChartTable(label, stepLabel, listOf(valueLabel, shareLabel), rows, modifier)
    }

    val inks = remember(parts) { seriesInks(parts.map { it.coloured }) }
    val whole = format(parts.map { it.amount }.filter { it > 0 }.sum())
    val reading = remember { ChartReading() }
    val places = remember { DonutPlaces() }
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    val read = if (reading.open && segments.isNotEmpty()) reading.step.coerceAtMost(parts.lastIndex) else -1

    DonutLayout(
        size = size,
        places = places,
        modifier = modifier.chartWidth().then(
            if (segments.isEmpty()) Modifier.clearAndSetSemantics { contentDescription = "$label: $emptyLabel" }
            else Modifier.chartReader(
                reading = reading,
                count = parts.size,
                along = StepDirection.Both,
                said = said(label, summary ?: "$whole $totalLabel".trim()),
                words = { "${parts[it].label}: ${written(parts[it].amount, format)}, ${shares[it]}" },
                across = false,
                under = { at, room, touch ->
                    places.partUnder(at, room.width, rtl, size.across) { x, y ->
                        // A finger covers more than the ring is wide.
                        val id = partAt(x, y, segments.map { it.ring }, size.across.toDouble(), size.thickness.toDouble(), if (touch) 12.0 else 2.0)
                        parts.indexOfFirst { it.id == id }
                    }
                },
                ring = { it.toRect() }
            )
        ),
        ring = {
            DonutRing(segments, size, parts.getOrNull(read)?.id) {
                when {
                    segments.isEmpty() -> WholeName(emptyLabel)
                    read >= 0 -> {
                        Whole(written(parts[read].amount, format))
                        WholeName(parts[read].label)
                    }
                    else -> {
                        if (total == null) Whole(whole) else ProvideTextStyle(wholeStyle(0), total)
                        if (totalLabel.isNotEmpty()) WholeName(totalLabel)
                    }
                }
            }
        },
        parts = { parts.forEachIndexed { at, part -> DonutRow(inks[at], part.label, written(part.amount, format), read == at) } }
    )
}

/** Where the ring and the parts' names are, from the donut's start and top. */
private class DonutPlaces {
    var ring: Rect = Rect.Zero
    var rows: List<Rect> = emptyList()

    /** The part a point is on, by its name or on the ring, or -1. [on] is asked in the ring's own measure, [across] wide. */
    fun partUnder(at: Offset, width: Int, rtl: Boolean, across: Int, on: (x: Double, y: Double) -> Int): Int {
        val row = rows.indexOfFirst { it.contains(if (rtl) at.copy(x = width - at.x) else at) }
        if (row >= 0) return row
        // The ring turns one way whichever way the page is read.
        val left = if (rtl) width - ring.right else ring.left
        val by = across / ring.width.toDouble()
        return on((at.x - left) * by, (at.y - ring.top) * by)
    }
}

/** The ring with its parts' names beside it, or under it where they have less room than the ring. */
@Composable
private fun DonutLayout(
    size: KozmosDonutSize,
    places: DonutPlaces,
    modifier: Modifier,
    ring: @Composable () -> Unit,
    parts: @Composable () -> Unit
) {
    Layout(contents = listOf(ring, parts), modifier = modifier) { (rings, rows), constraints ->
        val width = constraints.maxWidth
        val across = min(grown(size.across).roundToInt(), width)
        val placedRing = rings.single().measure(Constraints.fixed(across, across))
        val aside = grown(20).roundToInt()
        val beside = rows.isEmpty() || width - across - aside >= grown(KozmosDonutSize.Md.across)
        val room = if (beside) max(0, width - across - aside) else width
        val placedRows = rows.map { it.measure(Constraints(minWidth = room, maxWidth = room)) }
        val list = placedRows.sumOf { it.height }
        val height = if (beside) max(across, list) else across + grown(16).roundToInt() + list
        layout(width, constraints.constrainHeight(height)) {
            val from = Offset(0f, if (beside) (height - across) / 2f else 0f)
            places.ring = Rect(from, Size(across.toFloat(), across.toFloat()))
            placedRing.placeRelative(0, from.y.roundToInt())
            val start = if (beside) across + aside else 0
            var top = if (beside) (height - list) / 2 else height - list
            places.rows = placedRows.map { row ->
                row.placeRelative(start, top)
                Rect(Offset(start.toFloat(), top.toFloat()), Size(room.toFloat(), row.height.toFloat())).also { top += row.height }
            }
        }
    }
}

/** The ring, and what is in its middle. */
@Composable
private fun DonutRing(segments: List<DonutSegment>, size: KozmosDonutSize, read: String?, middle: @Composable () -> Unit) {
    val colours = segments.map { it.ink.colour }
    val track = KozmosThemeTokens.primitivesColorsBackground100
    Box(
        Modifier.fillMaxSize().drawWithCache {
            val drawn = segments.map { pathOf(it.path) }
            val stroke = Stroke(size.thickness.toFloat())
            val by = this.size.width / size.across
            onDrawBehind {
                scale(by, Offset.Zero) {
                    if (segments.isEmpty()) drawCircle(track, (size.across - size.thickness) / 2f, Offset(size.across / 2f, size.across / 2f), style = stroke)
                    drawn.forEachIndexed { at, path ->
                        drawPath(path, colours[at], alpha = if (read == null || segments[at].ring.id == read) 1f else 0.35f, style = stroke)
                    }
                }
            }
        },
        contentAlignment = Alignment.Center
    ) {
        // 24 in from the ring's outside.
        Column(
            Modifier.fillMaxSize(1 - 48f / size.across),
            verticalArrangement = Arrangement.Center,
            horizontalAlignment = Alignment.CenterHorizontally
        ) { middle() }
    }
}

/** Long numbers are set smaller, so they stay inside the ring. */
@Composable
private fun wholeStyle(length: Int): TextStyle = when {
    length > 8 -> ChartText.figures(14, 20, FontWeight.SemiBold)
    length > 5 -> ChartText.figures(20, 24, FontWeight.SemiBold)
    else -> ChartText.figures(28, 32, FontWeight.SemiBold)
}

@Composable
private fun Whole(number: String) = Text(number, style = wholeStyle(number.length).amount(), maxLines = 1, softWrap = false)

@Composable
private fun WholeName(name: String) =
    Text(name, style = ChartText.words, textAlign = TextAlign.Center, maxLines = 1, overflow = TextOverflow.Ellipsis)

/** A part by name, with its sign before it and its amount at the end. */
@Composable
private fun DonutRow(ink: SeriesInk, name: String, amount: String, read: Boolean) {
    val fill = KozmosThemeTokens.semanticsHoverFill
    Row(
        Modifier
            .heightIn(min = grown(32))
            .drawBehind {
                // 8 past the row on both sides.
                if (read) grown(8).let { drawRoundRect(fill, Offset(-it, 0f), Size(size.width + 2 * it, size.height), CornerRadius(it)) }
            },
        horizontalArrangement = Arrangement.spacedBy(grown(8)),
        verticalAlignment = Alignment.CenterVertically
    ) {
        // Every name starts on one line, whichever sign is before it.
        val state = (ink as? SeriesInk.Tone)?.tone?.glyph != null
        ChartMark(ink, MarkShape.Box, if (state) Modifier else Modifier.padding(horizontal = grown(3)))
        Text(name, Modifier.weight(1f), style = ChartText.row)
        Text(amount, style = ChartText.figures(14, 20, FontWeight.SemiBold).amount(), maxLines = 1, softWrap = false)
    }
}
