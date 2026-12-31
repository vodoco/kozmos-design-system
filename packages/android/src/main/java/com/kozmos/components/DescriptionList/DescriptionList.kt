package com.kozmos.components.descriptionlist

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.widthIn
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.HorizontalAlignmentLine
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.semantics.collapse
import androidx.compose.ui.semantics.expand
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.kozmosDrawnHeight
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.kozmosTextStyle
import com.kozmos.tokens.onItsLine

/** How a [KozmosDescriptionList]'s items sit (GAP-221). */
enum class KozmosDescriptionListLayout {
    /** One under another, each as wide as the list. */
    Stack,

    /** Side by side, wrapping onto a new line when the next does not fit. */
    Row
}

/** In a row, each item at least this wide. */
private val ItemMinWidth = 160.dp

/** Whether the items are side by side, so each takes its minimum width. */
private val LocalDescriptionListRow = compositionLocalOf { false }

/**
 * A read-only record (GAP-221, decision 199): each value under its label,
 * with no field chrome, as a Read-Only view of a form shows it. Put
 * [KozmosDescriptionListItem]s in [content]. [layout] stacks them or sets them
 * side by side, wrapping. TalkBack hears each item as its label and its
 * value; an item's action is a control of its own. Not MetaStrip, which is a
 * strip of tiles about a place.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun KozmosDescriptionList(
    modifier: Modifier = Modifier,
    layout: KozmosDescriptionListLayout = KozmosDescriptionListLayout.Stack,
    content: @Composable () -> Unit
) {
    val gap = KozmosDimensions.primitivesLayoutSpacing200
    CompositionLocalProvider(LocalDescriptionListRow provides (layout == KozmosDescriptionListLayout.Row)) {
        when (layout) {
            KozmosDescriptionListLayout.Stack -> Column(
                modifier = modifier,
                verticalArrangement = Arrangement.spacedBy(gap)
            ) { content() }
            KozmosDescriptionListLayout.Row -> FlowRow(
                modifier = modifier,
                horizontalArrangement = Arrangement.spacedBy(gap),
                verticalArrangement = Arrangement.spacedBy(gap)
            ) { content() }
        }
    }
}

/** An item whose value is text. */
@Composable
fun KozmosDescriptionListItem(
    label: String,
    value: String,
    modifier: Modifier = Modifier,
    action: (@Composable () -> Unit)? = null
) = KozmosDescriptionListItem(label = label, modifier = modifier, action = action) { Text(value) }

/**
 * An item whose value is long, such as a record's notes (GAP-331): the first
 * [maxLines] lines of it, the last ending in an ellipsis, and a link under
 * them, [readMoreLabel], that shows the rest and then says [readLessLabel].
 * Where the words fit there is no link, and one comes and goes as the item's
 * width does. TalkBack hears the label and the whole value as one, and the
 * link after them as collapsed or expanded. [action] stands on the middle of
 * the value and its link. With no [maxLines] the value is whole, as in the
 * form without it.
 */
@Composable
fun KozmosDescriptionListItem(
    label: String,
    value: String,
    maxLines: Int?,
    modifier: Modifier = Modifier,
    readMoreLabel: String = "Read more",
    readLessLabel: String = "Read less",
    action: (@Composable () -> Unit)? = null
) {
    if (maxLines == null || maxLines < 1) {
        KozmosDescriptionListItem(label = label, value = value, modifier = modifier, action = action)
    } else {
        DescriptionListItem(label, modifier, action, actionInTheMiddle = true) {
            DescriptionListWords(value, maxLines, readMoreLabel, readLessLabel)
        }
    }
}

/** An item whose value is a yes or a no, said as [yesLabel] or [noLabel]. */
@Composable
fun KozmosDescriptionListItem(
    label: String,
    checked: Boolean,
    modifier: Modifier = Modifier,
    yesLabel: String = "Yes",
    noLabel: String = "No",
    action: (@Composable () -> Unit)? = null
) = KozmosDescriptionListItem(label = label, modifier = modifier, action = action) {
    Text(if (checked) yesLabel else noLabel)
}

/**
 * An item: [label], 12sp in foreground 400, over [value], any content (tags,
 * a link), drawn in 14sp in the default ink where it is text, 4dp apart. [action]
 * (a Copy IconButton) sits at the end of the value's line, a control of its
 * own; the label and the value are one node to TalkBack.
 */
@Composable
fun KozmosDescriptionListItem(
    label: String,
    modifier: Modifier = Modifier,
    action: (@Composable () -> Unit)? = null,
    value: @Composable () -> Unit
) = DescriptionListItem(label, modifier, action, actionInTheMiddle = false, value)

/** An item, its [action] on its value's last line, or on the middle of its value as a [DescriptionListWords] says it is. */
@Composable
private fun DescriptionListItem(
    label: String,
    modifier: Modifier,
    action: (@Composable () -> Unit)?,
    actionInTheMiddle: Boolean,
    value: @Composable () -> Unit
) {
    val inRow = LocalDescriptionListRow.current
    Row(
        modifier = modifier.then(if (inRow) Modifier.widthIn(min = ItemMinWidth) else Modifier),
        // In a row too the action is at the item's end, however short its value.
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.Bottom
    ) {
        Column(
            modifier = Modifier
                .weight(1f, fill = !inRow)
                .then(if (actionInTheMiddle) Modifier.alignBy(ValueMiddle) else Modifier)
                .semantics(mergeDescendants = true) {},
            verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing50)
        ) {
            Text(
                text = label,
                style = kozmosTextStyle(12.sp),
                color = KozmosThemeTokens.primitivesColorsForeground400
            )
            CompositionLocalProvider(
                LocalTextStyle provides TextStyle(
                    fontSize = 14.sp,
                    lineHeight = 20.sp,
                    color = KozmosInk.Default
                ).onItsLine()
            ) {
                value()
            }
        }
        if (action != null) {
            // Centred on the value's line, at the item's foot: laid out as
            // tall as a line, the action drawn over it, so the item is no
            // taller for it.
            Box(
                modifier = Modifier
                    .then(if (actionInTheMiddle) Modifier.alignBy { it.measuredHeight / 2 } else Modifier)
                    .padding(start = KozmosDimensions.primitivesLayoutSpacing100)
                    .height(20.dp)
                    .wrapContentHeight(Alignment.CenterVertically, unbounded = true),
                contentAlignment = Alignment.Center
            ) { action() }
        }
    }
}

/** The middle of an item's value, its link with it. */
private val ValueMiddle = HorizontalAlignmentLine(::minOf)

/** A value held to its first lines, and the link under it that shows the rest (GAP-331). */
@Composable
private fun DescriptionListWords(words: String, maxLines: Int, readMoreLabel: String, readLessLabel: String) {
    var open by rememberSaveable { mutableStateOf(false) }
    // Known as the words are laid out, and the link is drawn a frame after:
    // its room is there at once, so nothing under the item moves.
    var runsPast by remember { mutableStateOf(false) }
    Layout(
        content = {
            Text(
                text = words,
                maxLines = if (open) Int.MAX_VALUE else maxLines,
                overflow = TextOverflow.Ellipsis,
                onTextLayout = { runsPast = if (open) it.lineCount > maxLines else it.hasVisualOverflow }
            )
            // The value's ink is not the link's.
            if (runsPast) CompositionLocalProvider(LocalTextStyle provides LocalTextStyle.current.copy(color = Color.Unspecified)) {
                KozmosButton(
                    onClick = { open = !open },
                    modifier = Modifier.kozmosDrawnHeight().semantics {
                        if (open) collapse { open = false; true } else expand { open = true; true }
                    },
                    variant = KozmosButtonVariant.Link,
                    outlineEdge = null,
                    startsWithText = true
                ) {
                    Text(if (open) readLessLabel else readMoreLabel)
                }
            }
        }
    ) { measurables, constraints ->
        val room = constraints.copy(minHeight = 0, maxHeight = Constraints.Infinity)
        val text = measurables[0].measure(room)
        val link = measurables.getOrNull(1)?.takeIf { runsPast }?.measure(room.copy(minWidth = 0))
        val under = link?.height ?: if (runsPast) maxOf(44.dp, 20.sp.toDp() + 16.dp).roundToPx() else 0
        val height = text.height + under
        layout(maxOf(text.width, link?.width ?: 0), height, mapOf(ValueMiddle to height / 2)) {
            text.placeRelative(0, 0)
            link?.placeRelative(0, text.height)
        }
    }
}
