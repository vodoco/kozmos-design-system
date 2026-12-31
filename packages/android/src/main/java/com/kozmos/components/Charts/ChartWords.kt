package com.kozmos.components.charts

import java.math.RoundingMode
import java.text.NumberFormat
import java.util.Locale

/** What stands for a value that was not measured. */
internal const val NoValue = "–"

internal typealias FormatValue = (Double) -> String

/** A number as the app's language writes it: 1,260 in en-US, 1.260 in de-DE. */
internal fun numberFormat(locale: Locale): FormatValue {
    val format = NumberFormat.getNumberInstance(locale).apply {
        maximumFractionDigits = 3
        roundingMode = RoundingMode.HALF_UP
    }
    return format::format
}

/** A share of the whole as a whole per cent, and never 0 % or 100 % for a part that is neither. */
internal fun shareFormat(locale: Locale): FormatValue {
    val format = NumberFormat.getPercentInstance(locale).apply {
        maximumFractionDigits = 0
        roundingMode = RoundingMode.HALF_UP
    }
    return { share -> format.format(if (share > 0 && share < 1) share.coerceIn(0.01, 0.99) else share) }
}

internal fun written(value: Double?, format: FormatValue): String = if (value == null || !value.isFinite()) NoValue else format(value)

/** A step in words, as the chart says it: "August: This year 61K, Last year 39K". */
internal fun stepWords(point: KozmosChartPoint, series: List<KozmosChartSeries>, format: FormatValue, totalLabel: String? = null): String {
    val values = series.map { it.label to written(point.value(it.id), format) } +
        listOfNotNull(totalLabel?.let { it to written(stepTotal(point, series), format) })
    return "${point.label}: " + (values.singleOrNull()?.second ?: values.joinToString(", ") { (label, value) -> "$label $value" })
}

/** The highest and the lowest of what was measured, in English: the first of two alike. */
private fun extremes(known: List<Pair<String, Double>>, format: FormatValue): String {
    val high = known.maxBy { it.second }
    val low = known.minBy { it.second }
    return if (high.second == low.second) "${format(high.second)} throughout."
        else "Highest ${format(high.second)}, ${high.first}; lowest ${format(low.second)}, ${low.first}."
}

/**
 * The chart in a sentence, in English: its ends and, for each series, its
 * highest and lowest. An app in another language gives its own `summary`.
 */
internal fun chartSummary(data: List<KozmosChartPoint>, series: List<KozmosChartSeries>, format: FormatValue): String {
    if (data.isEmpty()) return ""
    val range = if (data.size == 1) "${data[0].label} only." else "${data.first().label} to ${data.last().label}."
    val lines = series.mapNotNull { one ->
        val known = data.mapNotNull { point -> point.value(one.id)?.let { point.label to it } }
        if (known.isEmpty()) return@mapNotNull null
        val words = extremes(known, format)
        if (series.size > 1) "${one.label}: ${words.replaceFirstChar { it.lowercase(Locale.ROOT) }}" else words
    }
    return (listOf(range) + lines).joinToString(" ")
}

/** What a map's places have, in the same words: they stand in no order. */
internal fun placesSummary(rows: List<KozmosMapChartValue>, format: FormatValue): String =
    rows.mapNotNull { row -> row.value.known?.let { row.label to it } }.let { if (it.isEmpty()) "" else extremes(it, format) }

/**
 * One step of a map's colours, as its legend writes it: 0–49, 50–99, 400+ when
 * everything counted is [whole]; <0.5, 0.5–1, 1+ when it is not.
 */
internal fun stepRange(from: Double?, to: Double?, format: FormatValue, whole: Boolean): String {
    if (to == null) return if (from == null) "" else "${format(from)}+"
    val last = if (whole) to - 1 else to
    if (from == null) return when {
        !whole || to <= 0 -> "<${format(to)}"
        last == 0.0 -> format(0.0)
        else -> "${format(0.0)}–${format(last)}"
    }
    return if (last <= from) format(from) else "${format(from)}–${format(last)}"
}
