package com.kozmos.components.charts

import com.kozmos.components.KozmosEmotion
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.log10
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.sin

/*
 * What a chart is reckoned with, step for step the web's (`packages/charts/src/core`):
 * lengths in dp from the plot's start and top, and every mark as the web's own
 * path. `KozmosChartReckoningTest` holds both to `packages/charts/fixtures/charts.json`.
 */

/** A value axis: where it starts and ends, and the round numbers named on it. */
internal data class ValueAxis(val min: Double, val max: Double, val ticks: List<Double>)

/** 1, 2 or 5 of a power of ten. */
private class RoundStep(val times: Int, val power: Int) {
    /** [count] steps, reckoned so that 3 × 0.1 is 0.3. */
    operator fun times(count: Double): Double =
        if (power < 0) count * times / 10.0.pow(-power) else count * times * 10.0.pow(power)
}

/** The smallest round step that cuts [span] into no more than [parts]. */
private fun roundStep(span: Double, parts: Int): RoundStep {
    val rough = span / parts
    val power = floor(log10(rough)).toInt()
    val share = rough / 10.0.pow(power)
    // A hair over 1, 2 or 5 is a sum's rounding, not a wider step.
    val times = listOf(1, 2, 5).firstOrNull { share <= it * (1 + 1e-9) }
    return if (times == null) RoundStep(1, power + 1) else RoundStep(times, power)
}

/**
 * The axis for these values, in about [parts] parts. Zero is on it unless
 * [domain] says otherwise, and values that are missing are passed over. With
 * nothing but zeros, or nothing at all, it runs from 0 to 1.
 */
internal fun valueAxis(values: List<Double?>, parts: Int = 4, domain: ClosedFloatingPointRange<Double>? = null): ValueAxis {
    val known = values.filterNotNull().filter(Double::isFinite)
    val asked = domain?.takeIf { it.start.isFinite() && it.endInclusive.isFinite() && it.start != it.endInclusive }
    val low = asked?.run { min(start, endInclusive) } ?: min(0.0, known.minOrNull() ?: 0.0)
    val high = asked?.run { max(start, endInclusive) } ?: max(0.0, known.maxOrNull() ?: 0.0)
    if (low == high) return ValueAxis(0.0, 1.0, listOf(0.0, 1.0))

    val cuts = max(1, parts)
    var step = roundStep(high - low, cuts)
    var first = floor(low / (step * 1.0) + 1e-9)
    var last = ceil(high / (step * 1.0) - 1e-9)
    // Rounding both ends out can add two parts: one step wider, then, when the
    // axis runs both ways.
    if (asked == null && last - first > cuts + 1) {
        step = roundStep(step * 1.0 * 1.01, 1)
        first = floor(low / (step * 1.0) + 1e-9)
        last = ceil(high / (step * 1.0) - 1e-9)
    }
    if (asked != null) {
        first = ceil(low / (step * 1.0) - 1e-9)
        last = floor(high / (step * 1.0) + 1e-9)
    }
    // `+ 0.0` turns a negative zero into zero.
    val ticks = generateSequence(first) { it + 1 }.takeWhile { it <= last }.map { step * it + 0.0 }.toList()
    return if (asked != null) ValueAxis(low, high, ticks) else ValueAxis(ticks.first(), ticks.last(), ticks)
}

/** Where a value stands on a length, [from] at the axis's start and [to] at its end. */
internal fun placeOnAxis(value: Double, axis: ValueAxis, from: Double, to: Double): Double =
    from + ((value - axis.min) / (axis.max - axis.min)).coerceIn(0.0, 1.0) * (to - from)

/** A standing bar is never thicker than this, however few there are. */
internal const val ThickestBar = 24.0

/** A lying one's most: its row holds a name and a number too. */
internal const val ThickestRow = 20.0

/** The surface that shows between two bars, or two parts, that touch. */
internal const val PartGap = 2.0

/**
 * The steps of a bar chart along a length.
 *
 * @param centres The middle of each step, from the start.
 * @param offsets Where each bar of a step starts, from the step's middle.
 * @param group A step's bars together, with the gaps between them.
 * @param slot One step's share of the length.
 */
internal data class Bands(
    val centres: List<Double>,
    val offsets: List<Double>,
    val thickness: Double,
    val group: Double,
    val slot: Double
)

/** The steps of a bar chart along [length], with [beside] bars side by side in each. */
internal fun bands(steps: Int, length: Double, beside: Int = 1, thickest: Double = ThickestBar): Bands {
    val slot = if (steps > 0) length / steps else length
    val gaps = PartGap * (beside - 1)
    // A fifth of the step at least is air.
    val thickness = min(thickest, max(1.0, (slot * 0.8 - gaps) / beside))
    val group = thickness * beside + gaps
    return Bands(
        centres = List(steps) { slot * (it + 0.5) },
        offsets = List(beside) { it * (thickness + PartGap) - group / 2 },
        thickness = thickness,
        group = group,
        slot = slot
    )
}

/** The points of a line along [length]: edge to edge, and one alone in the middle. */
internal fun pointPlaces(steps: Int, length: Double): List<Double> =
    if (steps == 1) listOf(length / 2) else List(steps) { length * it / (steps - 1) }

/** The step nearest a pointer, or -1 when there is none. */
internal fun nearestStep(at: Double, places: List<Double>): Int = places.indices.minByOrNull { abs(places[it] - at) } ?: -1

/** A name under an axis, and its middle from the plot's start. */
internal data class PlacedName(val step: Int, val centre: Double)

/**
 * The names under an axis that fit: every one, or every second, third and so
 * on, with [gap] clear between two. [widths] are the names' own. A name at an
 * end is moved in until it is inside, and one at the start may stand out by
 * [before], over the foot of the axis's numbers.
 */
internal fun placedNames(widths: List<Double>, centres: List<Double>, length: Double, gap: Double = 8.0, before: Double = 0.0): List<PlacedName> {
    fun placed(step: Int): PlacedName {
        // One wider than the plot is cut to it.
        val half = min(widths[step], length + before) / 2
        return PlacedName(step, max(half - before, min(length - half, centres[step])))
    }
    for (every in 1 until centres.size) {
        val names = centres.indices.step(every).map(::placed)
        val clear = names.zipWithNext().all { (one, next) ->
            next.centre - widths[next.step] / 2 - (one.centre + widths[one.step] / 2) >= gap - 1e-6
        }
        if (clear) return names
    }
    return if (centres.isEmpty()) emptyList() else listOf(placed(0))
}

/** A bar's number where it stands: its middle, its top, and its own size. */
internal data class StandingNumber(val centre: Double, val top: Double, val width: Double, val height: Double)

/**
 * Where a standing bar's number goes: [gap] off the bar's end, over its middle.
 * As with a name under the axis, one at an end is moved in until it is inside.
 */
internal fun standingNumber(
    centre: Double,
    end: Double,
    under: Boolean,
    width: Double,
    height: Double,
    length: Double,
    gap: Double = 4.0,
    before: Double = 0.0
): StandingNumber {
    val half = min(width, length + before) / 2
    return StandingNumber(max(half - before, min(length - half, centre)), if (under) end + gap else end - gap - height, width, height)
}

/**
 * The runs a gridline is drawn in, from the plot's start: one, or what is left
 * of it [clear] of a bar's number it would go through.
 */
internal fun lineRuns(at: Double, length: Double, number: StandingNumber?, clear: Double = 4.0): List<ClosedFloatingPointRange<Double>> {
    if (number == null || at <= number.top || at >= number.top + number.height) return listOf(0.0..length)
    val reach = number.width / 2 + clear
    return listOf(0.0..number.centre - reach, number.centre + reach..length).filter { it.endInclusive > it.start }
}

/** The data colours, in the order several series take them: every neighbour can be told apart by a colour-blind reader. */
internal enum class SeriesColour { Blue, Orange, Teal, Yellow, Purple, Red }

/** What a mark is drawn in: a tone, a colour from the order, or the grey of a series past the sixth. */
internal sealed interface SeriesInk {
    data class Tone(val tone: KozmosEmotion) : SeriesInk
    data class Order(val colour: SeriesColour) : SeriesInk
    data object Rest : SeriesInk
}

/** What gives a series, or a part, its colour: its own tone, or its place in the order. */
internal class Coloured(val tone: KozmosEmotion?, val place: Int?)

/**
 * Each series's colour. One series alone takes the theme's, the client's own.
 * Six colours can be told apart: a seventh series is grey.
 */
internal fun seriesInks(series: List<Coloured>): List<SeriesInk> {
    if (series.size == 1 && series[0].tone == null && series[0].place == null) return listOf(SeriesInk.Tone(KozmosEmotion.Themed))
    val free = generateSequence(1) { it + 1 }.filter { at -> series.none { it.place == at } }.iterator()
    return series.map { one ->
        one.tone?.let(SeriesInk::Tone)
            ?: SeriesColour.entries.getOrNull((one.place ?: free.next()) - 1)?.let(SeriesInk::Order)
            ?: SeriesInk.Rest
    }
}

/**
 * A state's glyph, on a 16 square: a tone's colour is never its only sign.
 * Kozmos's own `check`, `x-close`, `alert-circle` and `info-circle` without
 * their rings, and `minus`. The theme's colour is no state, and has none.
 */
internal val KozmosEmotion.glyph: String?
    get() = when (this) {
        KozmosEmotion.Success -> "M4.75 8.25L7 10.5L11.25 5.75"
        KozmosEmotion.Alert -> "M8 4.5V8.25M8 11.25H8.01"
        KozmosEmotion.Danger -> "M10.75 5.25L5.25 10.75M5.25 5.25L10.75 10.75"
        KozmosEmotion.Informative -> "M8 11.5V7.75M8 4.75H8.01"
        KozmosEmotion.Neutral -> "M5 8H11"
        KozmosEmotion.Themed -> null
    }

/**
 * A part of one bar.
 *
 * @param from Where it starts on the value axis, nearer zero than [to].
 * @param end The last part on its side of zero: the one with the rounded end.
 */
internal data class StackPart(val id: String, val from: Double, val to: Double, val end: Boolean)

/**
 * One bar in parts, in the order of [ids]. Values over zero go one way from it
 * and values under it the other, so neither hides the other. A part that is
 * zero or missing is left out.
 */
internal fun stack(ids: List<String>, value: (String) -> Double?): List<StackPart> {
    var over = 0.0
    var under = 0.0
    val parts = ids.mapNotNull { id ->
        val amount = value(id)?.takeIf { it.isFinite() && it != 0.0 } ?: return@mapNotNull null
        val from = if (amount > 0) over else under
        val to = from + amount
        if (amount > 0) over = to else under = to
        StackPart(id, from, to, end = false)
    }
    val ends = setOf(parts.indexOfLast { it.to > it.from }, parts.indexOfLast { it.to < it.from })
    return parts.mapIndexed { at, part -> if (at in ends) part.copy(end = true) else part }
}

/** Both ends of a bar in parts, for its axis. */
internal fun stackEnds(parts: List<StackPart>): List<Double> =
    listOf(min(0.0, parts.minOfOrNull { it.to } ?: 0.0), max(0.0, parts.maxOfOrNull { it.to } ?: 0.0))

/** A part as a length: its nearer end to the start, and how long it is drawn. */
internal data class DrawnPart(val part: StackPart, val start: Double, val length: Double)

/**
 * The parts as lengths, [place] turning a value into its place. Each gives up
 * the gap at the end that touches the next one, and one too small to see is
 * drawn 1 long.
 */
internal fun drawnParts(parts: List<StackPart>, place: (Double) -> Double): List<DrawnPart> = parts.map { part ->
    val near = place(part.from)
    val far = place(part.to)
    val length = max(1.0, abs(far - near) - if (part.end) 0.0 else PartGap)
    DrawnPart(part, if (far < near) near - length else near, length)
}

/** A bar's rounded end. The end on the baseline is square. */
private const val BarCorner = 4.0

/** Two decimals, as the web writes them: a half goes up, and nothing stands after the last figure that counts. */
private fun n(value: Double): String {
    val hundredths = floor(value * 100 + 0.5).toLong()
    val size = abs(hundredths)
    val part = "%02d".format(java.util.Locale.ROOT, size % 100).trimEnd('0')
    return (if (hundredths < 0) "-" else "") + size / 100 + if (part.isEmpty()) "" else ".$part"
}

/** The side a bar's value is on, the one that is rounded; [None] is a part with another part after it. */
internal enum class BarEnd { Top, Bottom, Left, Right, None }

/** A bar's outline. One shorter than the corner rounds by what it has. */
internal fun barPath(x: Double, y: Double, width: Double, height: Double, end: BarEnd): String {
    val right = x + width
    val bottom = y + height
    val along = end == BarEnd.Left || end == BarEnd.Right
    val c = if (end == BarEnd.None) 0.0 else max(0.0, minOf(BarCorner, if (along) width else height, (if (along) height else width) / 2))
    if (c == 0.0) return "M${n(x)},${n(y)}H${n(right)}V${n(bottom)}H${n(x)}Z"
    fun turn(toX: Double, toY: Double) = "A${n(c)},${n(c)} 0 0 1 ${n(toX)},${n(toY)}"
    return when (end) {
        BarEnd.Top -> "M${n(x)},${n(bottom)}V${n(y + c)}${turn(x + c, y)}H${n(right - c)}${turn(right, y + c)}V${n(bottom)}Z"
        BarEnd.Bottom -> "M${n(right)},${n(y)}V${n(bottom - c)}${turn(right - c, bottom)}H${n(x + c)}${turn(x, bottom - c)}V${n(y)}Z"
        BarEnd.Left -> "M${n(right)},${n(bottom)}H${n(x + c)}${turn(x, bottom - c)}V${n(y + c)}${turn(x + c, y)}H${n(right)}Z"
        else -> "M${n(x)},${n(y)}H${n(right - c)}${turn(right, y + c)}V${n(bottom - c)}${turn(right - c, bottom)}H${n(x)}Z"
    }
}

/** A point of a line, from the plot's start and top. */
internal data class LinePoint(val x: Double, val y: Double)

/** A point's dot, 4 round it. */
internal fun dotPath(x: Double, y: Double): String =
    "M${n(x)},${n(y - 4)}A4,4 0 0 1 ${n(x)},${n(y + 4)}A4,4 0 0 1 ${n(x)},${n(y - 4)}"

/** The unbroken runs of a line: a missing value ends one. */
internal fun runs(points: List<LinePoint?>): List<List<LinePoint>> {
    val found = mutableListOf<MutableList<LinePoint>>()
    points.forEachIndexed { at, point ->
        if (point == null) return@forEachIndexed
        if (at == 0 || points[at - 1] == null) found += mutableListOf(point) else found.last() += point
    }
    return found
}

private fun through(run: List<LinePoint>): String =
    run.withIndex().joinToString("") { (at, point) -> "${if (at == 0) "M" else "L"}${n(point.x)},${n(point.y)}" }

/** A line, broken where a value is missing. A run of one is a point, which the chart draws as a dot. */
internal fun linePath(points: List<LinePoint?>): String = runs(points).filter { it.size > 1 }.joinToString("", transform = ::through)

/** The wash between a line and its baseline. */
internal fun areaPath(points: List<LinePoint?>, baseline: Double): String = runs(points).filter { it.size > 1 }
    .joinToString("") { "${through(it)}L${n(it.last().x)},${n(baseline)}L${n(it.first().x)},${n(baseline)}Z" }

/**
 * A segment of the donut, in turns from 12 o'clock, clockwise, 0 to 1.
 *
 * @param share Its share of the whole, for its words.
 * @param from Where it is drawn, its half of each gap taken off.
 */
internal data class RingSegment(val id: String, val share: Double, val from: Double, val to: Double)

/**
 * The donut's segments, clockwise from 12 o'clock in both reading directions,
 * as a circular Progress fills. [gap] and [least] are lengths on the middle of
 * the ring, and [around] its length: a segment too small to see is drawn
 * [least] long, taken from the others by their size. A segment of nothing, or
 * less, has no part of the ring.
 */
internal fun ringSegments(parts: List<Pair<String, Double>>, around: Double, gap: Double = PartGap, least: Double = 2.0): List<RingSegment> {
    val drawn = parts.filter { (_, value) -> value.isFinite() && value > 0 }
    val total = drawn.sumOf { it.second }
    if (drawn.isEmpty()) return emptyList()
    if (drawn.size == 1) return listOf(RingSegment(drawn[0].first, 1.0, 0.0, 1.0))

    // Each segment's turn, its gap included. The small ones are settled first;
    // what they take comes off the rest, which can make another too small.
    val floor = min((gap + least) / around, 1.0 / drawn.size)
    val small = mutableSetOf<String>()
    var turn: (Double) -> Double
    while (true) {
        val rest = drawn.filter { it.first !in small }
        val left = 1 - small.size * floor
        val sum = rest.sumOf { it.second }
        turn = { it / sum * left }
        val found = rest.filter { turn(it.second) < floor - 1e-12 }
        if (found.isEmpty()) break
        small += found.map { it.first }
    }
    // With more segments than there is room for, the gaps shrink with them.
    val half = floor * gap / (gap + least) / 2
    var at = 0.0
    return drawn.map { (id, value) ->
        val size = if (id in small) floor else turn(value)
        RingSegment(id, value / total, at + half, at + size - half).also { at += size }
    }
}

/** A segment as an arc to stroke, round [centre] at [radius]. A whole turn is two halves. */
internal fun arcPath(centre: Double, radius: Double, from: Double, to: Double): String {
    fun at(turn: Double): String {
        val angle = turn * 2 * PI
        return "${n(centre + radius * sin(angle))},${n(centre - radius * cos(angle))}"
    }
    fun arc(end: Double, long: Boolean) = "A${n(radius)},${n(radius)} 0 ${if (long) 1 else 0} 1 ${at(end)}"
    if (to - from >= 1 - 1e-9) return "M${at(from)}${arc(from + 0.5, false)}${arc(from + 1, false)}"
    return "M${at(from)}${arc(to, to - from > 0.5)}"
}

/** The way a chart's steps run on the screen. */
internal enum class StepDirection { Across, Down, Both }

/** The keys a chart answers. */
internal enum class ChartKey { ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home, End }

/**
 * The step an arrow key goes to, or null when the key is not the chart's.
 * [along] is the way the steps run: across, where left and right follow the
 * reading direction, down, or both, as round a donut whose parts are listed
 * beside it. Nothing is chosen at -1: the first key goes to an end.
 */
internal fun stepForKey(key: ChartKey, at: Int, steps: Int, along: StepDirection, rtl: Boolean = false): Int? {
    if (steps == 0) return null
    val on = when (key) {
        ChartKey.Home -> return 0
        ChartKey.End -> return steps - 1
        ChartKey.ArrowUp, ChartKey.ArrowDown -> (key == ChartKey.ArrowDown).takeIf { along != StepDirection.Across }
        ChartKey.ArrowLeft, ChartKey.ArrowRight -> ((key == ChartKey.ArrowRight) != rtl).takeIf { along != StepDirection.Down }
    } ?: return null
    return if (on) { if (at < 0) 0 else min(steps - 1, at + 1) } else if (at < 0) steps - 1 else max(0, at - 1)
}
