package com.kozmos.components.multiselect

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.Placeable
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.kozmos.components.combobox.SelectionFieldColors
import com.kozmos.tokens.KozmosDimensions

/**
 * The field MultiSelect and ChipInput type into: its [chips], then [typing]
 * after the last of them, wrapping together as the web's do, so a field with
 * one row of chips is as tall as an empty one, 44: a chip's 28 and 8 all round
 * it, whatever else is on its row. [actions], the clear and the chevron, stand at the field's
 * end, half way down.
 */
@Composable
internal fun KozmosChipField(
    colors: SelectionFieldColors,
    /** Disabled or read-only, the typing line needs no room to type in. */
    takesTyping: Boolean,
    chips: @Composable () -> Unit,
    typing: @Composable () -> Unit,
    actions: (@Composable RowScope.() -> Unit)? = null,
    /** A press on the box that nothing in it takes: beside the chips, and on their words. TalkBack has no stop for it. */
    onPress: (() -> Unit)? = null
) {
    val pressed by rememberUpdatedState(onPress)
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = ChipFieldHeight)
            .background(colors.background, shape)
            .border(1.dp, colors.border, shape)
            .then(if (onPress == null) Modifier else Modifier.pointerInput(Unit) { detectTapGestures { pressed?.invoke() } }),
        verticalAlignment = Alignment.CenterVertically
    ) {
        ChipFieldLines(
            Modifier
                .weight(1f)
                .padding(
                    start = ChipFieldPad,
                    end = if (actions == null) ChipFieldPad else KozmosDimensions.primitivesLayoutSpacing50,
                    top = ChipFieldPad,
                    bottom = ChipFieldPad
                ),
            if (takesTyping) TypingWidth else 0.dp,
            chips,
            typing
        )
        actions?.invoke(this)
    }
}

/** Chips side by side, 6 apart, and in rows 6 apart; the typing line takes what is left of the last, or a row where that is too little to type in. */
@Composable
private fun ChipFieldLines(modifier: Modifier, typingWidth: Dp, chips: @Composable () -> Unit, typing: @Composable () -> Unit) {
    Layout(contents = listOf(chips, typing), modifier = modifier) { (chipLines, typingLines), constraints ->
        val gap = KozmosDimensions.primitivesLayoutSpacing75.roundToPx()
        val loose = constraints.copy(minWidth = 0, minHeight = 0)
        val bounded = constraints.hasBoundedWidth
        val rows = mutableListOf(mutableListOf<Placeable>())
        var taken = 0
        fun place(item: Placeable) {
            rows.last() += item
            taken += item.width + gap
        }
        for (chip in chipLines) {
            val item = chip.measure(loose)
            if (taken > 0 && bounded && taken + item.width > constraints.maxWidth) {
                rows += mutableListOf<Placeable>()
                taken = 0
            }
            place(item)
        }
        for (line in typingLines) {
            val least = if (bounded) typingWidth.roundToPx().coerceAtMost(constraints.maxWidth) else typingWidth.roundToPx()
            // Where nothing is typed the line needs no room, so no row of its own.
            if (least > 0 && taken > 0 && bounded && taken + least > constraints.maxWidth) {
                rows += mutableListOf<Placeable>()
                taken = 0
            }
            val width = if (bounded) (constraints.maxWidth - taken).coerceAtLeast(0) else least
            place(line.measure(loose.copy(minWidth = width, maxWidth = width)))
        }
        val heights = rows.map { row -> row.maxOfOrNull { it.height } ?: 0 }
        val width = if (bounded) constraints.maxWidth else rows.maxOf { row -> row.sumOf { it.width } + gap * (row.size - 1).coerceAtLeast(0) }
        val height = (heights.sum() + gap * (rows.size - 1)).coerceIn(constraints.minHeight, constraints.maxHeight)
        layout(width.coerceIn(constraints.minWidth, constraints.maxWidth), height) {
            var y = 0
            rows.forEachIndexed { index, row ->
                var x = 0
                for (item in row) {
                    item.placeRelative(x, y + (heights[index] - item.height) / 2)
                    x += item.width + gap
                }
                y += heights[index] + gap
            }
        }
    }
}

/** A field's height, and what each button at its end is across. */
internal val ChipFieldHeight = 44.dp

/** The typing line: a chip's 28, so it makes no row taller, and room for a short word. A finger still has 48 of it. */
internal val TypingHeight = 28.dp
private val TypingWidth = 48.dp

/** From the field's outer edge to a chip, on every side. */
private val ChipFieldPad = KozmosDimensions.primitivesLayoutSpacing100
