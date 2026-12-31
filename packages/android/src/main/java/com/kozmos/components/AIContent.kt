package com.kozmos.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.RowScope
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.layout.AlignmentLine
import androidx.compose.ui.layout.FirstBaseline
import androidx.compose.ui.layout.HorizontalAlignmentLine
import androidx.compose.ui.layout.IntrinsicMeasurable
import androidx.compose.ui.layout.IntrinsicMeasureScope
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.Measurable
import androidx.compose.ui.layout.MeasurePolicy
import androidx.compose.ui.layout.MeasureResult
import androidx.compose.ui.layout.MeasureScope
import androidx.compose.ui.layout.Measured
import androidx.compose.ui.layout.ParentDataModifier
import androidx.compose.ui.layout.Placeable
import androidx.compose.ui.layout.layoutId
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.constrainHeight
import androidx.compose.ui.unit.constrainWidth
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosDimensions
import kotlin.math.roundToInt
import kotlin.math.sign

/**
 * An Ai button's content: a Row of [leading], as it is, and of the app's
 * [content], 8 apart and level, in which every icon has the assistant's
 * colours and every word the ink. A child with a line of text in it is words;
 * any other is an icon. An icon the app has put beside words in a row of its
 * own is in the ink with them.
 */
@Composable
internal fun KozmosAIContent(leading: (@Composable () -> Unit)?, content: @Composable RowScope.() -> Unit) {
    var icons by remember { mutableStateOf(emptyList<Rect>()) }
    val ink = KozmosInk.Default
    Layout(
        content = {
            if (leading != null) Box(Modifier.layoutId(Leading)) { leading() }
            CompositionLocalProvider(LocalContentColor provides KozmosUnpainted) {
                ProvideTextStyle(LocalTextStyle.current.copy(color = ink)) { AIRowScope.content() }
            }
        },
        modifier = Modifier.kozmosPainted(KozmosAIColors.mark, ink) { icons },
        measurePolicy = remember { AIRow { icons = it } }
    )
}

/** The spinner's place before the content. */
private val Leading = Any()

/**
 * Compose's Row, its children 8 apart and level, which tells where its icons
 * stand: a Row keeps its children to itself.
 */
private class AIRow(private val iconsAre: (List<Rect>) -> Unit) : MeasurePolicy {
    private val apart = KozmosDimensions.primitivesLayoutSpacing100

    private val IntrinsicMeasurable.weight: Float get() = (parentData as? AIRowPlace)?.weight ?: 0f

    override fun MeasureScope.measure(measurables: List<Measurable>, constraints: Constraints): MeasureResult {
        val gap = apart.roundToPx()
        val room = constraints.maxWidth
        val asked = measurables.map { it.parentData as? AIRowPlace }
        val weights = measurables.map { it.weight }
        // As a Row measures: what has no weight first, in turn, then the rest
        // in what is left; and no room for a gap where there is none.
        val drawn = arrayOfNulls<Placeable>(measurables.size)
        var used = 0
        var last = 0
        measurables.forEachIndexed { i, child ->
            if (weights[i] > 0f) return@forEachIndexed
            val left = if (constraints.hasBoundedWidth) (room - used).coerceAtLeast(0) else Constraints.Infinity
            val placeable = child.measure(Constraints(maxWidth = left, maxHeight = constraints.maxHeight))
            last = if (constraints.hasBoundedWidth) minOf(gap, (left - placeable.width).coerceAtLeast(0)) else gap
            used += placeable.width + last
            drawn[i] = placeable
        }
        val weight = weights.sum()
        if (weight > 0f) {
            val gaps = (weights.count { it > 0f } - 1) * gap
            val shared = ((if (constraints.hasBoundedWidth) room else constraints.minWidth) - used - gaps).coerceAtLeast(0)
            val shares = weights.map { (shared * it / weight).roundToInt() }
            var over = shared - shares.sum()
            measurables.forEachIndexed { i, child ->
                if (weights[i] <= 0f) return@forEachIndexed
                val width = (shares[i] + over.sign).coerceAtLeast(0)
                over -= over.sign
                drawn[i] = child.measure(Constraints(if (asked[i]!!.fill) width else 0, width, maxHeight = constraints.maxHeight))
            }
            used += weights.indices.sumOf { if (weights[it] > 0f) drawn[it]!!.width else 0 } + gaps
        } else {
            used -= last
        }
        val row = drawn.requireNoNulls()
        val width = constraints.constrainWidth(used)
        // Children on a line of their own choosing share it, as in a Row.
        val lines = row.mapIndexed { i, it -> asked[i]?.line?.invoke(it) }
        val above = lines.filterNotNull().maxOrNull() ?: 0
        val below = row.indices.maxOfOrNull { i -> lines[i]?.let { row[i].height - it } ?: 0 } ?: 0
        val height = constraints.constrainHeight(maxOf(above + below, row.maxOfOrNull { it.height } ?: 0))
        val lefts = IntArray(row.size)
        with(Arrangement.spacedBy(apart)) { arrange(width, IntArray(row.size) { row[it].width }, layoutDirection, lefts) }
        val boxes = row.mapIndexed { i, it ->
            val top = lines[i]?.let { above - it } ?: (asked[i]?.align ?: Alignment.CenterVertically).align(it.height, height)
            Rect(Offset(lefts[i].toFloat(), top.toFloat()), Size(it.width.toFloat(), it.height.toFloat()))
        }
        return layout(width, height) {
            iconsAre(boxes.filterIndexed { i, _ -> measurables[i].layoutId != Leading && row[i][FirstBaseline] == AlignmentLine.Unspecified })
            row.forEachIndexed { i, it -> it.place(boxes[i].left.toInt(), boxes[i].top.toInt()) }
        }
    }

    override fun IntrinsicMeasureScope.minIntrinsicWidth(measurables: List<IntrinsicMeasurable>, height: Int) =
        across(measurables) { it.minIntrinsicWidth(height) }

    override fun IntrinsicMeasureScope.maxIntrinsicWidth(measurables: List<IntrinsicMeasurable>, height: Int) =
        across(measurables) { it.maxIntrinsicWidth(height) }

    override fun IntrinsicMeasureScope.minIntrinsicHeight(measurables: List<IntrinsicMeasurable>, width: Int) =
        tall(measurables, width) { child, room -> child.minIntrinsicHeight(room) }

    override fun IntrinsicMeasureScope.maxIntrinsicHeight(measurables: List<IntrinsicMeasurable>, width: Int) =
        tall(measurables, width) { child, room -> child.maxIntrinsicHeight(room) }

    private fun Density.gaps(children: List<*>) = (children.size - 1).coerceAtLeast(0) * apart.roundToPx()

    private fun Density.across(children: List<IntrinsicMeasurable>, of: (IntrinsicMeasurable) -> Int): Int {
        val (weighed, plain) = children.partition { it.weight > 0f }
        val each = weighed.maxOfOrNull { (of(it) / it.weight).roundToInt() } ?: 0
        return plain.sumOf(of) + (each * weighed.sumOf { it.weight.toDouble() }).roundToInt() + gaps(children)
    }

    private fun Density.tall(children: List<IntrinsicMeasurable>, width: Int, of: (IntrinsicMeasurable, Int) -> Int): Int {
        val bounded = width != Constraints.Infinity
        var left = if (bounded) (width - gaps(children)).coerceAtLeast(0) else Constraints.Infinity
        val (weighed, plain) = children.partition { it.weight > 0f }
        val tallest = plain.maxOfOrNull { child ->
            val across = minOf(child.maxIntrinsicWidth(Constraints.Infinity), left)
            if (bounded) left -= across
            of(child, across)
        } ?: 0
        val unit = left / weighed.sumOf { it.weight.toDouble() }
        return maxOf(tallest, weighed.maxOfOrNull { of(it, if (bounded) (unit * it.weight).roundToInt() else Constraints.Infinity) } ?: 0)
    }
}

/** What a child of [KozmosAIContent] asked of its row. */
private data class AIRowPlace(
    val weight: Float = 0f,
    val fill: Boolean = true,
    val align: Alignment.Vertical? = null,
    val line: ((Placeable) -> Int?)? = null
)

private class AIRowPlaceModifier(private val change: AIRowPlace.() -> AIRowPlace) : ParentDataModifier {
    override fun Density.modifyParentData(parentData: Any?): Any = (parentData as? AIRowPlace ?: AIRowPlace()).change()
}

/** A Row's scope for [KozmosAIContent], which has to know its children: the app's content asks the same of it. */
private object AIRowScope : RowScope {
    private fun Modifier.asks(change: AIRowPlace.() -> AIRowPlace) = then(AIRowPlaceModifier(change))

    override fun Modifier.weight(weight: Float, fill: Boolean): Modifier {
        require(weight > 0f) { "invalid weight $weight; must be greater than zero" }
        return asks { copy(weight = weight, fill = fill) }
    }

    override fun Modifier.align(alignment: Alignment.Vertical): Modifier = asks { copy(align = alignment) }

    override fun Modifier.alignBy(alignmentLine: HorizontalAlignmentLine): Modifier =
        asks { copy(line = { child -> child[alignmentLine].takeIf { it != AlignmentLine.Unspecified } ?: 0 }) }

    override fun Modifier.alignByBaseline(): Modifier = alignBy(FirstBaseline)

    override fun Modifier.alignBy(alignmentLineBlock: (Measured) -> Int): Modifier = asks { copy(line = alignmentLineBlock) }
}
