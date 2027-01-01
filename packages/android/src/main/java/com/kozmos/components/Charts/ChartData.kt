package com.kozmos.components.charts

import com.kozmos.components.KozmosEmotion

/**
 * What a bar or a line chart measures at each step, as React's `ChartSeries`.
 *
 * @param label Its name, in the legend, the table and what a step says.
 * @param tone A state's colour, in place of one from the order. Its name and
 * its glyph go with it. [KozmosEmotion.Themed] is the client's own colour, and
 * no state.
 * @param place Its own place in the order of colours, 1 to 6, for an app that
 * shows some of its series at a time: without it a series takes the next free
 * place, so leaving one out would repaint those after it.
 */
data class KozmosChartSeries(
    val id: String,
    val label: String,
    val tone: KozmosEmotion? = null,
    val place: Int? = null
) {
    internal val coloured get() = Coloured(tone, place)
}

/**
 * One step of a bar or a line chart: a day, a floor, a month.
 *
 * @param values Each series's value by its id. A missing one, or null, was not
 * measured: it is not zero.
 */
data class KozmosChartPoint(
    val id: String,
    val label: String,
    val values: Map<String, Number?>
) {
    /** A series's value, or null where it was not measured. */
    internal fun value(id: String): Double? = values[id]?.toDouble()?.takeIf(Double::isFinite)
}

/** A part of a donut's whole, as React's `DonutPart`: its name, how much it is and its colour. */
data class KozmosDonutPart(
    val id: String,
    val label: String,
    val value: Number,
    val tone: KozmosEmotion? = null,
    val place: Int? = null
) {
    internal val amount: Double get() = value.toDouble()
    internal val coloured get() = Coloured(tone, place)
}

/** The drawing, or the same numbers as a table. */
enum class KozmosChartView { Chart, Table }

/**
 * Which way bars grow: [Up] from a baseline at the foot, or [Along] from the
 * start of the line, one row a step, for names too long to stand side by side.
 */
enum class KozmosBarDirection { Up, Along }

/** Several series in one bar, one part after the other, or in bars side by side. */
enum class KozmosBarLayout { Parts, Beside }

/** A donut's width: 144, or 192. */
enum class KozmosDonutSize(internal val across: Int, internal val thickness: Int) {
    Md(144, 20),
    Lg(192, 24)
}

/**
 * At most [most] parts, the smallest folded into one last part, [other], whose
 * own value is not read. The others keep the order they came in. Six colours
 * can be told apart, so a donut of more parts than that has to be folded first.
 */
fun foldSmall(parts: List<KozmosDonutPart>, other: KozmosDonutPart, most: Int = 6): List<KozmosDonutPart> {
    if (parts.size <= most) return parts
    val kept = parts.sortedByDescending { it.amount }.take(most - 1).map { it.id }.toSet()
    return parts.filter { it.id in kept } + other.copy(value = parts.filter { it.id !in kept }.sumOf { it.amount })
}
