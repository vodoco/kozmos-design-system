package com.kozmos.components.charts

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import java.util.Locale
import kotlin.math.roundToInt

/**
 * What the colours or the sizes of a chart on a map stand for, and its places
 * as a table. Give it to a person beside or over the map: to TalkBack it is one
 * value that goes up and down a place at a time and says what each one has.
 *
 * @param chart What [KozmosMapChart.spacesByValue], [KozmosMapChart.heatmap],
 * [KozmosMapChart.placesByValue] or [KozmosMapChart.flows] answered.
 * @param label What the map shows, for TalkBack. A title over it is the app's own.
 * @param summary The map in a sentence or two, said with its name. Written in
 * English when it is left out, from the highest and the lowest.
 * @param view The colours or the sizes, or the places as a table.
 * @param stepLabel What a place is, such as "Space": the table's first column.
 * @param valueLabel The table's column of values.
 * @param lessLabel The cool end of a heatmap's colours.
 * @param moreLabel The warm end.
 * @param emptyLabel A space with nothing measured, and said in place of a legend with nothing in it.
 * @param locale The language numbers are written in, the app's own by default.
 * @param formatValue Writes a value everywhere the legend shows one.
 */
@Composable
fun KozmosMapChartLegend(
    chart: KozmosMapChart,
    label: String,
    modifier: Modifier = Modifier,
    summary: String? = null,
    view: KozmosChartView = KozmosChartView.Chart,
    stepLabel: String? = null,
    valueLabel: String = "Value",
    lessLabel: String = "Less",
    moreLabel: String = "More",
    emptyLabel: String = "No data",
    locale: Locale? = null,
    formatValue: ((Double) -> String)? = null
) {
    val format = rememberFormat(locale, formatValue)
    val rows = chart.rows
    val values = rows.mapNotNull { it.value.known }
    if (rows.isEmpty() || view == KozmosChartView.Chart && values.isEmpty()) return ChartEmpty(label, emptyLabel, modifier)
    if (view == KozmosChartView.Table) {
        return ChartTable(label, stepLabel, listOf(valueLabel), rows.map { ChartRow(it.label, listOf(written(it.value.known, format))) }, modifier)
    }
    var step by remember { mutableIntStateOf(0) }
    val said = said(label, summary ?: placesSummary(rows, format))
    Box(
        modifier.chartWidth().clearAndSetSemantics {
            steps(said, rows.size, step.coerceAtMost(rows.lastIndex), { "${rows[it].label}: ${written(rows[it].value.known, format)}" }) { step = it }
        }
    ) {
        when (val keys = chart.keys) {
            is MapChartKeys.Ramp -> Warmth(keys.colours, lessLabel, moreLabel)
            is MapChartKeys.Sizes -> Sizes(keys, format)
            is MapChartKeys.Steps -> {
                val whole = (values + keys.steps.mapNotNull { it.from }).all { it % 1 == 0.0 }
                Steps(
                    keys.steps.map { it.colour },
                    if (keys.steps.size > 1) keys.steps.map { stepRange(it.from, it.to, format, whole) }
                    // One colour: all there is.
                    else listOf(listOf(values.min(), values.max()).distinct().joinToString("–", transform = format)),
                    keys.empty,
                    emptyLabel
                )
            }
        }
    }
}

/** A colour of the map's own as a small square, before what it stands for. */
@Composable
private fun Key(colour: Color, words: String, amount: Boolean = true) =
    Row(horizontalArrangement = Arrangement.spacedBy(grown(6)), verticalAlignment = Alignment.CenterVertically) {
        Spacer(Modifier.size(grown(10)).background(colour, RoundedCornerShape(grown(3))))
        Text(words, style = if (amount) ChartText.words.amount() else ChartText.words)
    }

@Composable
private fun Steps(colours: List<Color>, ranges: List<String>, empty: Color?, emptyLabel: String) {
    Column(verticalArrangement = Arrangement.spacedBy(grown(8))) {
        Scale(
            wide = {
                colours.zip(ranges).forEach { (colour, range) ->
                    Column {
                        Spacer(Modifier.fillMaxWidth().padding(bottom = grown(4)).height(grown(8)).background(colour, RoundedCornerShape(grown(2))))
                        Text(range, Modifier.padding(end = grown(6)), style = ChartText.words.amount(), maxLines = 1, softWrap = false)
                    }
                }
            },
            narrow = {
                Column(verticalArrangement = Arrangement.spacedBy(grown(8))) {
                    colours.zip(ranges).forEach { (colour, range) -> Key(colour, range) }
                }
            }
        )
        // Not a step of the scale: a key of its own, under it.
        if (empty != null) Key(empty, emptyLabel, amount = false)
    }
}

/**
 * The steps side by side, each as wide as the others or as its words; or one
 * below another where the room is narrow, or their words are long.
 */
@Composable
private fun Scale(wide: @Composable () -> Unit, narrow: @Composable () -> Unit) {
    Layout(contents = listOf(wide, narrow)) { (steps, list), constraints ->
        val width = constraints.maxWidth
        val gap = grown(2).roundToInt()
        val least = steps.map { it.maxIntrinsicWidth(Constraints.Infinity) }
        val room = width - gap * (steps.size - 1)
        if (width <= grown(288) || least.sum() > room) {
            val one = list.single().measure(Constraints(maxWidth = width))
            return@Layout layout(width, one.height) { one.placeRelative(0, 0) }
        }
        val widths = shared(room, least)
        val placed = steps.mapIndexed { at, step -> step.measure(Constraints.fixedWidth(widths[at])) }
        layout(width, placed.maxOf { it.height }) {
            var start = 0
            placed.forEach { step ->
                step.placeRelative(start, 0)
                start += step.width + gap
            }
        }
    }
}

/** [room] in equal parts, but no part less than its own [least]. */
private fun shared(room: Int, least: List<Int>): List<Int> {
    val fixed = mutableSetOf<Int>()
    while (true) {
        val rest = least.indices - fixed
        val left = room - fixed.sumOf { least[it] }
        val part = if (rest.isEmpty()) 0 else left / rest.size
        val over = rest.filter { least[it] > part }
        if (over.isEmpty()) {
            // The pixels that are left over go to the first ones.
            val more = left - part * rest.size
            return least.indices.map { if (it in fixed) least[it] else part + if (rest.indexOf(it) < more) 1 else 0 }
        }
        fixed += over
    }
}

@Composable
private fun Warmth(colours: List<Color>, less: String, more: String) {
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    val shades = (if (rtl) colours.reversed() else colours).let { if (it.size == 1) it + it else it }
    Column(verticalArrangement = Arrangement.spacedBy(grown(4))) {
        Spacer(Modifier.fillMaxWidth().height(grown(8)).background(Brush.horizontalGradient(shades), RoundedCornerShape(grown(2))))
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text(less, style = ChartText.words)
            Text(more, style = ChartText.words)
        }
    }
}

/** Each as large as it is on the map, whatever size the words are. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun Sizes(keys: MapChartKeys.Sizes, format: FormatValue) {
    FlowRow(
        horizontalArrangement = Arrangement.spacedBy(grown(24)),
        verticalArrangement = Arrangement.spacedBy(grown(8), Alignment.CenterVertically)
    ) {
        keys.sizes.forEach { (value, size) ->
            Row(
                Modifier.align(Alignment.CenterVertically),
                horizontalArrangement = Arrangement.spacedBy(grown(8)),
                verticalAlignment = Alignment.CenterVertically
            ) {
                if (keys.circle) Spacer(Modifier.size(size.dp).background(keys.colour.copy(alpha = 0.8f), CircleShape))
                else Spacer(Modifier.size(grown(32), size.dp).background(keys.colour, CircleShape))
                Text(format(value), style = ChartText.words.amount())
            }
        }
    }
}
