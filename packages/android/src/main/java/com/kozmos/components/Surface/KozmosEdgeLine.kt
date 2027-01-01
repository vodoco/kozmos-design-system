package com.kozmos.components.surface

import androidx.compose.foundation.layout.padding
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.CacheDrawScope
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Outline
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathOperation
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.addOutline
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import kotlin.math.ceil

/** One edge of a panel: the one that faces the page. */
internal enum class KozmosEdge { Start, End, Top, Bottom }

/**
 * A panel's line on [edge] alone, inside its [shape], as React's `border-l` or
 * `border-t` draws it: 1 along the edge, and running out round the corners at
 * its two ends. A border all round drew a line along the screen's own edges.
 */
internal fun Modifier.kozmosEdgeLine(edge: KozmosEdge, shape: Shape, color: Color): Modifier = kozmosEdgeLine(setOf(edge), shape, color)

/** The same on each of [edges], where more than one faces the page. */
internal fun Modifier.kozmosEdgeLine(edges: Set<KozmosEdge>, shape: Shape, color: Color): Modifier = drawWithCache {
    val line = edgeLine(edges, shape, size)
    onDrawWithContent {
        drawContent()
        drawPath(line, color)
    }
}

/** That line for a panel [size] large, from the corner of what draws it. */
internal fun CacheDrawScope.edgeLine(edge: KozmosEdge, shape: Shape, size: Size): Path = edgeLine(setOf(edge), shape, size)

private fun CacheDrawScope.edgeLine(edges: Set<KozmosEdge>, shape: Shape, size: Size): Path {
    val thick = ceil(1.dp.toPx())
    val rtl = layoutDirection == LayoutDirection.Rtl
    val left = if ((if (rtl) KozmosEdge.End else KozmosEdge.Start) in edges) thick else 0f
    val right = if ((if (rtl) KozmosEdge.Start else KozmosEdge.End) in edges) thick else 0f
    val top = if (KozmosEdge.Top in edges) thick else 0f
    val bottom = if (KozmosEdge.Bottom in edges) thick else 0f

    val outline = shape.createOutline(size, layoutDirection, this)
    val outer = when (outline) {
        is Outline.Rounded -> outline.roundRect
        else -> RoundRect(outline.bounds)
    }
    fun CornerRadius.less(x: Float, y: Float) = CornerRadius((this.x - x).coerceAtLeast(0f), (this.y - y).coerceAtLeast(0f))
    val inside = Path().apply {
        addRoundRect(
            RoundRect(
                outer.left + left, outer.top + top, outer.right - right, outer.bottom - bottom,
                outer.topLeftCornerRadius.less(left, top),
                outer.topRightCornerRadius.less(right, top),
                outer.bottomRightCornerRadius.less(right, bottom),
                outer.bottomLeftCornerRadius.less(left, bottom)
            )
        )
    }
    return Path().apply { op(Path().apply { addOutline(outline) }, inside, PathOperation.Difference) }
}

/** Inside that line, where the contents' 16 is measured from: the other edges have none. */
internal fun Modifier.kozmosInsideEdge(edge: KozmosEdge): Modifier = when (edge) {
    KozmosEdge.Start -> padding(start = KozmosCorner.Edge)
    KozmosEdge.End -> padding(end = KozmosCorner.Edge)
    KozmosEdge.Top -> padding(top = KozmosCorner.Edge)
    KozmosEdge.Bottom -> padding(bottom = KozmosCorner.Edge)
}
