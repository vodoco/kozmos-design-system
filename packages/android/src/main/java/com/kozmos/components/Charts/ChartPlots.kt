package com.kozmos.components.charts

import kotlin.math.PI
import kotlin.math.atan2
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min

/** Something a plot draws, as a path, for the series it belongs to. */
internal data class PlotMark(val id: String, val ink: SeriesInk, val kind: Kind, val path: String) {
    enum class Kind { Bar, Line, Area, Dot }
}

/** A round number of the axis, and its place along it. */
internal data class PlotTick(val value: Double, val at: Double)

/**
 * A bar's number.
 *
 * @param value Null where nothing was measured.
 * @param centre The middle of its bar, along the steps.
 * @param end The bar's end, along the value axis.
 * @param under The side of zero it is on.
 */
internal data class PlotTotal(val key: String, val value: Double?, val centre: Double, val end: Double, val under: Boolean)

/**
 * A chart's plot, reckoned.
 *
 * @param baseline Where zero, or the axis's start when zero is not on it, stands.
 * @param centres The middle of each step, from the start or the top.
 * @param band How wide the band behind the step being read is. A line has none.
 * @param totals The numbers written on the bars.
 * @param points Each line's points, step by step.
 */
internal data class Plot(
    val axis: ValueAxis,
    val ticks: List<PlotTick>,
    val baseline: Double,
    val centres: List<Double>,
    val slot: Double,
    val band: Double,
    val marks: List<PlotMark>,
    val totals: List<PlotTotal> = emptyList(),
    val points: List<List<LinePoint?>> = emptyList()
)

/** A dot's reach from its point: 4 of colour and a ring of 2. */
internal const val DotReach = 6.0

/** A step's value: its parts together, or null with none of them measured. */
internal fun stepTotal(point: KozmosChartPoint, series: List<KozmosChartSeries>): Double? =
    series.mapNotNull { point.value(it.id) }.takeIf { it.isNotEmpty() }?.sum()

/**
 * Bars in a plot [width] by [height]. Their totals are the highest bar's alone
 * when they stand up, beside an axis, and every bar's when they lie, where
 * they take the axis's place.
 */
internal fun barPlot(
    data: List<KozmosChartPoint>,
    series: List<KozmosChartSeries>,
    width: Double,
    height: Double,
    direction: KozmosBarDirection = KozmosBarDirection.Up,
    layout: KozmosBarLayout = KozmosBarLayout.Parts
): Plot {
    val up = direction == KozmosBarDirection.Up
    val apart = layout == KozmosBarLayout.Beside
    val inks = seriesInks(series.map { it.coloured })
    val beside = if (apart) max(1, series.size) else 1
    val steps = bands(data.size, if (up) width else height, beside, if (up) ThickestBar else ThickestRow)
    // Each step's bars: one of every series, or one bar a series.
    val bars = data.map { point ->
        if (apart) series.map { stack(listOf(it.id), point::value) } else listOf(stack(series.map { it.id }, point::value))
    }
    val reach = bars.flatten().flatMap(::stackEnds)
    val axis = if (up) valueAxis(reach) else tight(reach)
    fun place(value: Double) = if (up) placeOnAxis(value, axis, height, 0.0) else placeOnAxis(value, axis, 0.0, width)

    val marks = mutableListOf<PlotMark>()
    val totals = mutableListOf<PlotTotal>()
    bars.forEachIndexed { stepAt, step ->
        step.forEachIndexed { barAt, parts ->
            val across = steps.centres[stepAt] + steps.offsets[barAt]
            for (drawn in drawnParts(parts, ::place)) {
                val over = drawn.part.to > drawn.part.from
                val end = when {
                    !drawn.part.end -> BarEnd.None
                    up -> if (over) BarEnd.Top else BarEnd.Bottom
                    else -> if (over) BarEnd.Right else BarEnd.Left
                }
                marks += PlotMark(
                    id = drawn.part.id,
                    ink = inks[series.indexOfFirst { it.id == drawn.part.id }],
                    kind = PlotMark.Kind.Bar,
                    path = if (up) barPath(across, drawn.start, steps.thickness, drawn.length, end)
                        else barPath(drawn.start, across, drawn.length, steps.thickness, end)
                )
            }
            val value = stepTotal(data[stepAt], if (apart) listOf(series[barAt]) else series)
            val (low, high) = stackEnds(parts)
            // The far end on the value's side of zero.
            val under = value != null && value < 0
            totals += PlotTotal("${data[stepAt].id}-$barAt", value, across + steps.thickness / 2, place(if (under) low else high), under)
        }
    }
    return Plot(
        axis = axis,
        ticks = axis.ticks.map { PlotTick(it, place(it)) },
        baseline = place(0.0),
        centres = steps.centres,
        slot = steps.slot,
        band = if (up) min(steps.slot, steps.group + 16) else steps.slot,
        marks = marks,
        // Rows too low for a line of words show none.
        totals = if (up) highest(totals) else if (steps.slot / beside < 16) emptyList() else totals
    )
}

/** Lying bars name their own values, so they fill the length: no round numbers. */
private fun tight(reach: List<Double>): ValueAxis {
    val low = min(0.0, reach.minOrNull() ?: 0.0)
    val high = max(0.0, reach.maxOrNull() ?: 0.0)
    return if (low == high) ValueAxis(0.0, 1.0, emptyList()) else ValueAxis(low, high, emptyList())
}

/** The highest bar's number, or the lowest's with none over zero. The first of two alike. */
private fun highest(totals: List<PlotTotal>): List<PlotTotal> {
    val known = totals.filter { it.value != null && it.value != 0.0 }
    val high = known.maxByOrNull { it.value!! } ?: return emptyList()
    return listOf(if (high.value!! < 0) known.minBy { it.value!! } else high)
}

/** Lines in a plot [width] by [height], a dot's reach in from both sides. */
internal fun linePlot(
    data: List<KozmosChartPoint>,
    series: List<KozmosChartSeries>,
    width: Double,
    height: Double,
    area: Boolean = false,
    domain: ClosedFloatingPointRange<Double>? = null
): Plot {
    val inks = seriesInks(series.map { it.coloured })
    val axis = valueAxis(data.flatMap { point -> series.map { point.value(it.id) } }, domain = domain)
    val inside = max(0.0, width - DotReach * 2)
    val centres = pointPlaces(data.size, inside).map { it + DotReach }
    fun place(value: Double) = placeOnAxis(value, axis, height, 0.0)
    val baseline = place(0.0)
    val points = series.map { one -> data.mapIndexed { step, point -> point.value(one.id)?.let { LinePoint(centres[step], place(it)) } } }
    fun of(kind: PlotMark.Kind, path: (List<LinePoint?>) -> String) = series.mapIndexedNotNull { at, one ->
        path(points[at]).takeIf { it.isNotEmpty() }?.let { PlotMark(one.id, inks[at], kind, it) }
    }
    return Plot(
        axis = axis,
        ticks = axis.ticks.map { PlotTick(it, place(it)) },
        baseline = baseline,
        centres = centres,
        slot = if (data.size > 1) inside / (data.size - 1) else inside,
        band = 0.0,
        marks = (if (area) of(PlotMark.Kind.Area) { areaPath(it, baseline) } else emptyList()) +
            of(PlotMark.Kind.Line, ::linePath) +
            // A value with none measured beside it has no line to stand on.
            of(PlotMark.Kind.Dot) { line -> runs(line).filter { it.size == 1 }.joinToString("") { (at) -> dotPath(at.x, at.y) } },
        points = points
    )
}

/** A part of a donut as an arc to stroke. */
internal data class DonutSegment(val ring: RingSegment, val ink: SeriesInk, val path: String)

/** A donut [size] across, its ring [thickness] wide. */
internal fun donutPlot(parts: List<KozmosDonutPart>, size: Double, thickness: Double): List<DonutSegment> {
    val inks = seriesInks(parts.map { it.coloured })
    val radius = (size - thickness) / 2
    return ringSegments(parts.map { it.id to it.amount }, 2 * PI * radius).map { ring ->
        DonutSegment(ring, inks[parts.indexOfFirst { it.id == ring.id }], arcPath(size / 2, radius, ring.from, ring.to))
    }
}

/** The part a point of the donut is on, or null off the ring. [reach] widens the ring for a finger. */
internal fun partAt(x: Double, y: Double, segments: List<RingSegment>, size: Double, thickness: Double, reach: Double): String? {
    val across = x - size / 2
    val down = y - size / 2
    val away = hypot(across, down)
    if (away < size / 2 - thickness - reach || away > size / 2 + reach) return null
    val turn = (atan2(across, -down) / (2 * PI) + 1) % 1
    // A gap belongs to the segment before it, and the last one's to the last.
    return (segments.lastOrNull { turn >= it.from } ?: segments.lastOrNull())?.id
}
