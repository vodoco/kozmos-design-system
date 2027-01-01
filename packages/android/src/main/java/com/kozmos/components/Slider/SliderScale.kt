package com.kozmos.components.slider

import java.math.BigDecimal
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.roundToLong

/**
 * Where a slider's thumbs may stand: from one end of its range to the other,
 * [step] apart where it has one, and each [apart] steps short of the next.
 * TalkBack goes by the steps, or with [tellsSteps] false by a twentieth of the
 * range, to the step nearest it.
 */
internal class SliderScale(range: ClosedFloatingPointRange<Float>, step: Float?, private val apart: Int, tellsSteps: Boolean = true) {
    val start = range.start
    val end = range.endInclusive.coerceAtLeast(start)

    private val step = step?.takeIf { it.isFinite() && it > 0f }

    /** One arrow key's worth, and what [apart] counts: a step, or a hundredth of the range, React's 1 of 100. */
    private val pace = this.step ?: ((end - start) / 100)

    /** Two values this near are one. */
    private val near = pace / 1000

    /** How many steps lie between the two ends, as Compose counts them for TalkBack: none where it moves freely. */
    val stops: Int = this.step?.takeIf { tellsSteps }?.let { (ceil((end - start) / it - 0.001f).toInt() - 1).coerceAtLeast(0) } ?: 0

    /** How far along the range [value] is drawn, from 0 to 1: one past an end at that end. */
    fun share(value: Float): Float =
        if (end == start || value.isNaN()) 0f else ((value - start) / (end - start)).coerceIn(0f, 1f)

    /** [value] as it is said: its own, and one past an end that end's. */
    fun said(value: Float): Float = if (value.isNaN()) start else value.coerceIn(start, end)

    fun at(share: Float): Float = start + (end - start) * share

    /** The value nearest [target] that the thumb at [index] may take, or its own where there is none. */
    fun settled(values: List<Float>, index: Int, target: Float): Float {
        val own = values[index]
        val (least, most) = room(values, index)
        val wanted = target.coerceIn(least, most)
        val step = step ?: return wanted
        val count = ((wanted - start) / step).roundToLong()
        val nearest = tick(count).let { if (abs(end - wanted) < abs(it - wanted)) end else it }
        return listOf(nearest, tick(count + 1), tick(count - 1)).firstOrNull { it >= least - near && it <= most + near } ?: own
    }

    /**
     * The value [paces] on from the thumb's own, or back where it is negative:
     * by one, the next step there is, the end's among them.
     */
    fun moved(values: List<Float>, index: Int, paces: Int): Float {
        val own = values[index].coerceIn(start, end)
        val step = step
        if (step == null || abs(paces) != 1) return settled(values, index, own + paces * pace)
        val count = ((own - start) / step).roundToLong()
        val around = (-1L..1L).map { tick(count + it) } + start + end
        val next = if (paces > 0) around.filter { it > own + near }.minOrNull() else around.filter { it < own - near }.maxOrNull()
        val (least, most) = room(values, index)
        return next?.takeIf { it >= least - near && it <= most + near } ?: values[index]
    }

    /**
     * What TalkBack or a voice asks for: the nearest step to it, and at least
     * the next one its way, so that no adjustment is lost between two.
     */
    fun asked(values: List<Float>, index: Int, target: Float): Float {
        val settled = settled(values, index, target)
        val own = values[index]
        return if (settled != own || abs(target - own) <= near) settled else moved(values, index, if (target > own) 1 else -1)
    }

    /** From the thumb before to the thumb after, and never less than where the thumb is now. */
    private fun room(values: List<Float>, index: Int): Pair<Float, Float> {
        val own = values[index]
        val gap = apart.coerceAtLeast(0) * pace
        val least = if (index == 0) start else minOf(own, values[index - 1] + gap)
        val most = if (index == values.lastIndex) end else maxOf(own, values[index + 1] - gap)
        return least.coerceIn(start, end) to most.coerceIn(start, end)
    }

    /** The [count]th step from the start, its decimals the step's own: 0.3, not 0.3 and a trace. The end is the last. */
    private fun tick(count: Long): Float =
        (BigDecimal(start.toString()) + BigDecimal(checkNotNull(step).toString()) * BigDecimal(count)).toFloat().coerceIn(start, end)
}
