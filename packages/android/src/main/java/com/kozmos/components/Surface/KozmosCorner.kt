package com.kozmos.components.surface

import androidx.compose.foundation.layout.padding
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.layout
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.isUnspecified
import androidx.compose.ui.unit.offset
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.kozmosLineHeight
import com.kozmos.tokens.kozmosLineToPx

/**
 * A button in a card's corner follows the card's curve (decision 313): the
 * same gap over it and beside it, and that gap is the card's corner less the
 * button's, so the two curves run parallel. A card with such a button takes
 * the panel's corner, its contents stand 16 in, and its title's first line is
 * level with the button.
 *
 * This is the one place that says it, as React's `owned-corner.css` is: a
 * dialog, a drawer, a tour's step, a place, a route's setup, its summary, a
 * wayfinding card and a saved place read it. All of it is measured from
 * inside the card's line ([kozmosInsideEdge]) and to the button as it is
 * drawn: Android's 48 target stays, and reaches further than the drawing.
 */
internal object KozmosCorner {
    /** The card's corner, 24. */
    val Radius: Dp = KozmosDimensions.semanticsRadiusPanel

    /** The button's, 16. */
    val ButtonRadius: Dp = KozmosDimensions.semanticsRadiusControl

    /** Over the button and beside it, 8. */
    val Gap: Dp = Radius - ButtonRadius

    /** How thick the card's line is, inside its shape. */
    val Edge: Dp = 1.dp

    /** How far in the contents stand, at the sides and the bottom. */
    val Pad: Dp = KozmosDimensions.primitivesLayoutSpacing200

    /** A button as it is drawn, and the target Android gives it. */
    val Button: Dp = 44.dp
    val Target: Dp = 48.dp

    /** The words end this far before the button. */
    val Before: Dp = KozmosDimensions.primitivesLayoutSpacing150

    /** What words give up at their end, 16 in, for a button laid over the corner. */
    val Room: Dp = Gap + Button + Before - Pad

    /** The button's middle under the card's top, and so the title's first line's: 30. */
    val Middle: Dp = Gap + Button / 2

    /**
     * A button in the middle of a card that is one row (decision 314): 48, as
     * tall as the row's two lines, so the card is that and the two gaps.
     */
    val RowButton: Dp = 48.dp

    /** Before that row's symbol, whose box keeps 4 round it: the symbol is 16 in, as the words are (decision 315). */
    val RowMark: Dp = KozmosDimensions.primitivesLayoutSpacing150

    /** What [side] of a laid out button keeps round the drawing: 2 of a 48 target's, else nothing. */
    fun Density.beyondDrawing(side: Int): Int =
        if (side == Target.roundToPx()) (Target - Button).roundToPx() / 2 else 0
}

/** Inside a card's own line, where its contents' 16 and its corner's gap are measured from. */
internal fun Modifier.kozmosInsideEdge(): Modifier = padding(KozmosCorner.Edge)

/**
 * A title in [style], 16 under its card's top, with what brings its first line
 * level with the button in the corner; the same with no button there. A line
 * so tall that its middle is lower already keeps its place. [middle] is the
 * button's under the title's own top, for one that is not in the corner.
 */
internal fun Modifier.kozmosCornerTitle(style: TextStyle, middle: Dp = KozmosCorner.Middle - KozmosCorner.Pad): Modifier = layout { measurable, constraints ->
    val line = kozmosLineToPx(style.fontSize, if (style.lineHeight.isUnspecified) kozmosLineHeight(style.fontSize) else style.lineHeight)
    val lead = (middle.toPx() - line / 2).coerceAtLeast(0f).toInt()
    val title = measurable.measure(constraints.offset(vertical = -lead))
    layout(title.width, title.height + lead) { title.place(0, lead) }
}

/**
 * A button, or a row of them, at the end of a card's first row, 16 in: it
 * reaches out of that 16 into the corner, and takes the room it still covers
 * there. With [takesHeight] false it takes none of the row's height, as a
 * close laid over the corner.
 */
internal fun Modifier.kozmosCornerEnd(takesHeight: Boolean = true): Modifier = layout { measurable, constraints ->
    val out = (KozmosCorner.Pad - KozmosCorner.Gap).roundToPx()
    val button = measurable.measure(
        constraints.offset(horizontal = out).copy(
            minWidth = 0,
            minHeight = 0,
            maxHeight = if (takesHeight) constraints.maxHeight else Constraints.Infinity
        )
    )
    val beside = with(KozmosCorner) { beyondDrawing(button.width) }
    val over = with(KozmosCorner) { beyondDrawing(button.height) }
    layout(
        (button.width - 2 * beside - out).coerceAtLeast(0),
        if (takesHeight) (button.height - 2 * over - out).coerceAtLeast(0) else 0
    ) { button.placeRelative(-beside, -out - over) }
}

/** A close laid over a card, at the top end of a box as large as the card's inside. */
internal fun Modifier.kozmosCornerClose(): Modifier = layout { measurable, constraints ->
    val gap = KozmosCorner.Gap.roundToPx()
    val button = measurable.measure(constraints.copy(minWidth = 0, minHeight = 0))
    val beside = with(KozmosCorner) { beyondDrawing(button.width) }
    val over = with(KozmosCorner) { beyondDrawing(button.height) }
    layout(button.width - 2 * beside + gap, button.height - 2 * over + gap) { button.placeRelative(-beside, gap - over) }
}

/** At most half of the row it is in, [gap] between the halves: long words of a button wrap instead of squeezing what is beside them. */
internal fun Modifier.kozmosHalfAtMost(gap: Dp): Modifier = layout { measurable, constraints ->
    val half = if (constraints.hasBoundedWidth) ((constraints.maxWidth - gap.roundToPx()) / 2).coerceAtLeast(0) else constraints.maxWidth
    val placeable = measurable.measure(constraints.copy(minWidth = 0, maxWidth = half))
    layout(placeable.width, placeable.height) { placeable.place(0, 0) }
}

/** An icon's button as large as it is drawn, both ways: its 48 target reaches 2 past the 44 on every side. */
internal fun Modifier.kozmosDrawnSize(): Modifier = layout { measurable, constraints ->
    val button = measurable.measure(constraints.copy(minWidth = 0, minHeight = 0))
    val beside = with(KozmosCorner) { beyondDrawing(button.width) }
    val over = with(KozmosCorner) { beyondDrawing(button.height) }
    layout(button.width - 2 * beside, button.height - 2 * over) { button.placeRelative(-beside, -over) }
}

/**
 * A button as tall as it is drawn: its 48 target reaches 2 past the 44 into
 * the space over it and under it, so that space is measured to the drawing,
 * and a card's last button is 16 from its bottom.
 */
internal fun Modifier.kozmosDrawnHeight(): Modifier = layout { measurable, constraints ->
    val button = measurable.measure(constraints)
    val over = with(KozmosCorner) { beyondDrawing(button.height) }
    layout(button.width, button.height - 2 * over) { button.place(0, -over) }
}
