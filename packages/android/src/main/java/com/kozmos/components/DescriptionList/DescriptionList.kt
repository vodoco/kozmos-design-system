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
import androidx.compose.material3.LocalContentColor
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
import androidx.compose.ui.layout.HorizontalAlignmentLine
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.collapse
import androidx.compose.ui.semantics.expand
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.offset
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
 * link after them as collapsed or expanded. With no [maxLines] the value is whole, as in the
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
        KozmosDescriptionListItem(label = label, modifier = modifier, action = action) {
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
 * a link), drawn in 14sp in the default ink where it is text, 4dp apart; a
 * button or a link in it keeps its own colour. [action] (a Copy IconButton)
 * sits at the item's end on the middle of the value, one line or many, and
 * makes the item no taller; it is a control of its own. The label and the
 * value are one node to TalkBack.
 */
@Composable
fun KozmosDescriptionListItem(
    label: String,
    modifier: Modifier = Modifier,
    action: (@Composable () -> Unit)? = null,
    value: @Composable () -> Unit
) {
    val inRow = LocalDescriptionListRow.current
    Row(
        modifier = modifier.then(if (inRow) Modifier.widthIn(min = ItemMinWidth) else Modifier),
        // In a row too the action is at the item's end, however short its value.
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Column(
            modifier = Modifier
                .weight(1f, fill = !inRow)
                .alignBy(ValueMiddle)
                .semantics(mergeDescendants = true) {}
        ) {
            Text(
                text = label,
                style = kozmosTextStyle(12.sp),
                color = KozmosThemeTokens.primitivesColorsForeground400
            )
            CompositionLocalProvider(
                LocalTextStyle provides TextStyle(fontSize = 14.sp, lineHeight = 20.sp).onItsLine(),
                // Not the style's: a button's words take their button's colour, and it would win over that.
                LocalContentColor provides KozmosInk.Default
            ) {
                Column(
                    modifier = Modifier.underItsLabel(),
                    verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing50)
                ) { value() }
            }
        }
        if (action != null) {
            // Laid out no taller than a line and drawn over it, so the item is
            // no taller for it.
            Box(
                modifier = Modifier
                    .alignBy { it.measuredHeight / 2 }
                    .padding(start = KozmosDimensions.primitivesLayoutSpacing100)
                    .height(with(LocalDensity.current) { minOf(ValueLine, 20.sp.toDp()) })
                    .wrapContentHeight(Alignment.CenterVertically, unbounded = true),
                contentAlignment = Alignment.Center
            ) { action() }
        }
    }
}

/** A value's line of text, 20 at the ordinary text size. */
private val ValueLine = 20.dp

/** The middle of an item's value, which its action is on. */
private val ValueMiddle = HorizontalAlignmentLine(::minOf)

/** An item's value, 4 under its label, and its middle; of one that draws nothing, the label's last line. */
private fun Modifier.underItsLabel(): Modifier = layout { measurable, constraints ->
    val gap = KozmosDimensions.primitivesLayoutSpacing50.roundToPx()
    val value = measurable.measure(constraints.offset(vertical = -gap))
    if (value.height == 0) layout(value.width, 0, mapOf(ValueMiddle to -ValueLine.roundToPx() / 2)) { value.placeRelative(0, 0) }
    else layout(value.width, gap + value.height, mapOf(ValueMiddle to gap + value.height / 2)) { value.placeRelative(0, gap) }
}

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
            if (runsPast) KozmosButton(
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
    ) { measurables, constraints ->
        val room = constraints.copy(minHeight = 0, maxHeight = Constraints.Infinity)
        val text = measurables[0].measure(room)
        val link = measurables.getOrNull(1)?.takeIf { runsPast }?.measure(room.copy(minWidth = 0))
        val under = link?.height ?: if (runsPast) maxOf(44.dp, 20.sp.toDp() + 16.dp).roundToPx() else 0
        val height = text.height + under
        layout(maxOf(text.width, link?.width ?: 0), height) {
            text.placeRelative(0, 0)
            link?.placeRelative(0, text.height)
        }
    }
}
