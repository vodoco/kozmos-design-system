package com.kozmos.components.tooltip

import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Path
import kotlin.math.hypot

/**
 * The pointer of a tooltip's bubble and a tour step's card: a triangle from
 * its two ends on the bubble to its tip. It is filled with the bubble's own
 * edge, and over it a smaller one with the surface, [line] in from the two
 * free sides, so the bubble's thin line runs round the whole shape, as the
 * web's does (GAP-665). Without it the pointer, on a page of the bubble's own
 * colour, was only a gap in the line: in the dark it was not to be seen at
 * all. The two share the side that meets the bubble, over its edge, so no
 * line runs across there.
 */
internal fun kozmosBubblePointer(start: Offset, end: Offset, tip: Offset, line: Float = 0f): Path {
    val middle = (start + end) / 2f
    val half = (end - start).getDistance() / 2f
    val deep = (tip - middle).getDistance()
    // How much of the triangle is left with the line taken off its free
    // sides: the same share along the bubble as from the tip.
    val left = if (half > 0f && deep > 0f) (1f - line * hypot(half, deep) / (half * deep)).coerceAtLeast(0f) else 0f
    return Path().apply {
        (middle + (start - middle) * left).let { moveTo(it.x, it.y) }
        (middle + (tip - middle) * left).let { lineTo(it.x, it.y) }
        (middle + (end - middle) * left).let { lineTo(it.x, it.y) }
        close()
    }
}
