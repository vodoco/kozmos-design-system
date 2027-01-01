package com.kozmos.components.list

import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.kozmosInsideEdge
import com.kozmos.tokens.KozmosDimensions

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Divider
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.AlignmentLine
import androidx.compose.ui.layout.HorizontalAlignmentLine
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.layout
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.constrainHeight
import androidx.compose.ui.unit.constrainWidth
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.offset
import androidx.compose.ui.unit.sp
import com.kozmos.components.spinner.KozmosSpinner
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.KozmosTypography
import com.kozmos.tokens.kozmosLineToPx
import com.kozmos.tokens.onItsLine
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * Rows in a frame, React's `List`: background/0 on the control's corner with a
 * subtle line round them. A [KozmosListItem] draws the line under itself; the
 * last one's is the frame's own. A list of words, numbered or bulleted, is the
 * KozmosList that takes a [KozmosListMarker].
 */
@Composable
fun KozmosList(
    modifier: Modifier = Modifier,
    content: @Composable () -> Unit
) {
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
    Layout(
        content = { CompositionLocalProvider(LocalKozmosWordList provides null) { Column { content() } } },
        modifier = modifier
            .clip(shape)
            .background(KozmosThemeTokens.primitivesColorsBackground0)
            .border(1.dp, KozmosThemeTokens.semanticsBorderSubtle, shape)
            .kozmosInsideEdge()
    ) { (rows), constraints ->
        val placed = rows.measure(constraints.copy(minHeight = 0))
        val divider = placed[RowDivider]
        // The last row's line would double the frame's: the frame's lies on it.
        val height = if (divider != AlignmentLine.Unspecified && divider + 1.dp.roundToPx() >= placed.height) divider else placed.height
        layout(placed.width, constraints.constrainHeight(height)) { placed.place(0, 0) }
    }
}

/** Where the lowest line under a row is, for the list the row is in. */
private val RowDivider = HorizontalAlignmentLine(::max)

/**
 * A row of a [KozmosList]: its text alone, or, with any of its slots
 * (GAP-195, decision 135), React's ListItem filled in. A mark at the start,
 * centred on the title's line; the title ([text]) with [titleAddon] beside
 * it, [description] and [meta] under it; one control at the end. The
 * checklist row and the settings row are this row.
 *
 * TalkBack reads the slots in their order, so a status at the start is heard
 * before the title. [selected] tints the row theme 0, as a ticked persona's
 * row is; it is drawn only: the row's control says it is checked.
 *
 * In a list of words, a KozmosList with a marker (GAP-502), the item is [text]
 * after its number or bullet and [content] under it. The other slots are a
 * row's, and are not drawn there.
 *
 * @param text The row's text, or its title once it has slots.
 * @param description Under the title, in the muted colour.
 * @param meta Under the description, smaller, in the muted colour.
 * @param selected Tinted, theme 0: a row whose box is ticked.
 * @param leading At the start: a [KozmosListItemStatus], an icon, a mark.
 * @param titleAddon Beside the title: a role tag, an info button.
 * @param metaContent Under the description, in place of [meta]'s words.
 * @param content Under the item's words: in a list of words, a list of its
 *   own, 4 under them.
 * @param trailing At the end, centred on the row: its one control.
 */
@Composable
fun KozmosListItem(
    text: String,
    modifier: Modifier = Modifier,
    showDivider: Boolean = true,
    description: String? = null,
    meta: String? = null,
    selected: Boolean = false,
    leading: (@Composable () -> Unit)? = null,
    titleAddon: (@Composable () -> Unit)? = null,
    metaContent: (@Composable () -> Unit)? = null,
    content: (@Composable () -> Unit)? = null,
    trailing: (@Composable () -> Unit)? = null
) {
    val words = LocalKozmosWordList.current
    if (words != null) {
        KozmosWordListItem(words, text, modifier, content)
        return
    }
    KozmosListItemRow(
        text, modifier, showDivider, description, meta, selected, leading, titleAddon, metaContent, trailing,
        ink = KozmosInk.Default, content = content
    )
}

/** The signature before `content`, kept for a call that passes everything by position. */
@Composable
fun KozmosListItem(
    text: String,
    modifier: Modifier,
    showDivider: Boolean,
    description: String?,
    meta: String?,
    selected: Boolean,
    leading: (@Composable () -> Unit)?,
    titleAddon: (@Composable () -> Unit)?,
    metaContent: (@Composable () -> Unit)?,
    trailing: (@Composable () -> Unit)?
) = KozmosListItem(
    text = text,
    modifier = modifier,
    showDivider = showDivider,
    description = description,
    meta = meta,
    selected = selected,
    leading = leading,
    titleAddon = titleAddon,
    metaContent = metaContent,
    content = null,
    trailing = trailing
)

/** [KozmosListItem]'s row with its title in [ink]: a disabled settings row's is muted, as React's. */
@Composable
internal fun KozmosListItemRow(
    text: String,
    modifier: Modifier,
    showDivider: Boolean,
    description: String?,
    meta: String?,
    selected: Boolean,
    leading: (@Composable () -> Unit)?,
    titleAddon: (@Composable () -> Unit)?,
    metaContent: (@Composable () -> Unit)?,
    trailing: (@Composable () -> Unit)?,
    ink: Color,
    content: (@Composable () -> Unit)? = null
) {
    // Selected with nothing beside its words, a row is the plain one, tinted, as React's.
    val slotted = description != null || meta != null || leading != null ||
        titleAddon != null || metaContent != null || content != null || trailing != null
    // 48 with the line under it, as React's.
    val leastHeight = if (showDivider) 47.dp else 48.dp
    Column(modifier = modifier.fillMaxWidth()) {
        if (slotted) {
            KozmosListItemSlots(
                text = text,
                ink = ink,
                description = description,
                meta = meta,
                selected = selected,
                leading = leading,
                titleAddon = titleAddon,
                metaContent = metaContent,
                content = content,
                trailing = trailing,
                leastHeight = leastHeight
            )
        } else {
            Text(
                text = text,
                style = descriptionStyle,
                color = ink,
                modifier = Modifier
                    .fillMaxWidth()
                    .background(listItemTint(selected))
                    .heightIn(min = leastHeight)
                    .padding(
                        horizontal = KozmosDimensions.primitivesLayoutSpacing200,
                        vertical = KozmosDimensions.primitivesLayoutSpacing150
                    )
                    .wrapContentHeight(Alignment.CenterVertically)
            )
        }
        if (showDivider) {
            Divider(
                color = KozmosThemeTokens.semanticsBorderSubtle,
                modifier = Modifier.layout { measurable, constraints ->
                    val line = measurable.measure(constraints)
                    layout(line.width, line.height, mapOf(RowDivider to 0)) { line.place(0, 0) }
                }
            )
        }
    }
}

/** A selected row's, React's: theme 0, CardHeader's subtle strip. */
@Composable
private fun listItemTint(selected: Boolean): Color =
    if (selected) KozmosThemeTokens.primitivesColorsTheme0 else Color.Transparent

// React's text-sm and text-xs, in the platform's font.
private val titleStyle: TextStyle
    get() = TextStyle(
        fontFamily = KozmosTypography.family,
        fontSize = 14.sp,
        lineHeight = 20.sp,
        fontWeight = FontWeight.Medium
    ).onItsLine()

/**
 * The title's weight: medium, and semibold while the row's leading status is
 * running (decision 244). The name stays in ink either way.
 */
internal fun listItemTitleWeight(running: Boolean): FontWeight =
    if (running) FontWeight.SemiBold else FontWeight.Medium

/**
 * What a row's leading [KozmosListItemStatus] tells the row: whether it is
 * running, so the row sets its title semibold. React reads the same with
 * `:has()`, SwiftUI with a preference.
 */
@Stable
internal class KozmosListItemStatusSink {
    var running by mutableStateOf(false)
}

internal val LocalKozmosListItemStatusSink =
    staticCompositionLocalOf<KozmosListItemStatusSink?> { null }
private val descriptionStyle: TextStyle
    get() = TextStyle(fontFamily = KozmosTypography.family, fontSize = 14.sp, lineHeight = 20.sp).onItsLine()
private val metaStyle: TextStyle
    get() = TextStyle(fontFamily = KozmosTypography.family, fontSize = 12.sp, lineHeight = 16.sp).onItsLine()

@Composable
private fun KozmosListItemSlots(
    text: String,
    ink: Color,
    description: String?,
    meta: String?,
    selected: Boolean,
    leading: (@Composable () -> Unit)?,
    titleAddon: (@Composable () -> Unit)?,
    metaContent: (@Composable () -> Unit)?,
    content: (@Composable () -> Unit)?,
    trailing: (@Composable () -> Unit)?,
    leastHeight: Dp
) {
    val statusSink = remember { KozmosListItemStatusSink() }
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(listItemTint(selected))
            .heightIn(min = leastHeight)
            .padding(
                horizontal = KozmosDimensions.primitivesLayoutSpacing200,
                vertical = KozmosDimensions.primitivesLayoutSpacing150
            ),
        horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing150),
        verticalAlignment = Alignment.CenterVertically
    ) {
        // The words and the mark on their title's line, together: shorter than
        // the row, or than the control at its end, they stand in its middle.
        MarkAndWords(
            modifier = Modifier.weight(1f),
            mark = leading?.let {
                { CompositionLocalProvider(LocalKozmosListItemStatusSink provides statusSink) { it() } }
            }
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing25)) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = text,
                        style = titleStyle.copy(fontWeight = listItemTitleWeight(statusSink.running)),
                        color = ink,
                        modifier = Modifier.weight(1f, fill = false).firstLineMiddle(titleStyle)
                    )
                    if (titleAddon != null) titleAddon()
                }
                if (description != null) {
                    Text(
                        text = description,
                        style = descriptionStyle,
                        color = KozmosThemeTokens.primitivesColorsForeground400
                    )
                }
                // 4 under what is over it, twice what is between the others.
                if (metaContent != null || meta != null) Box(Modifier.padding(top = KozmosDimensions.primitivesLayoutSpacing25)) {
                    if (metaContent != null) {
                        metaContent()
                    } else if (meta != null) {
                        Text(
                            text = meta,
                            style = metaStyle,
                            color = KozmosThemeTokens.primitivesColorsForeground400
                        )
                    }
                }
                if (content != null) Box { content() }
            }
        }
        if (trailing != null) {
            Box { trailing() }
        }
    }
}

/** The middle of a title's first line, which what stands beside the title moves down. */
private val FirstLineMiddle = HorizontalAlignmentLine(::min)

private fun Modifier.firstLineMiddle(style: TextStyle): Modifier = layout { measurable, constraints ->
    val title = measurable.measure(constraints)
    val middle = (kozmosLineToPx(style.fontSize, style.lineHeight) / 2).roundToInt()
    layout(title.width, title.height, mapOf(FirstLineMiddle to middle)) { title.place(0, 0) }
}

/**
 * A row's [mark], centred on its title's first line, and its [words], 12
 * after it. A tag or a button beside the title is taller than the line and
 * moves it down, and the mark with it. A mark taller than the line starts no
 * higher than the row's contents, and fewer words than it stand in its middle.
 */
@Composable
private fun MarkAndWords(modifier: Modifier, mark: (@Composable () -> Unit)?, words: @Composable () -> Unit) {
    Layout(listOf({ if (mark != null) Box { mark() } }, words), modifier) { (marks, texts), constraints ->
        val loose = constraints.copy(minWidth = 0, minHeight = 0)
        val drawn = marks.firstOrNull()?.measure(loose)
        val before = if (drawn == null) 0 else drawn.width + KozmosDimensions.primitivesLayoutSpacing150.roundToPx()
        val room = loose.offset(horizontal = -before)
        val text = texts.first().measure(if (room.hasBoundedWidth) room.copy(minWidth = room.maxWidth) else room)
        val height = constraints.constrainHeight(maxOf(text.height, drawn?.height ?: 0))
        layout(constraints.constrainWidth(before + text.width), height) {
            val top = (height - text.height) / 2
            // The mark first: TalkBack reads in the order these are placed.
            if (drawn != null) {
                val middle = text[FirstLineMiddle].takeIf { it != AlignmentLine.Unspecified } ?: (text.height / 2)
                drawn.placeRelative(0, (top + middle - drawn.height / 2).coerceAtLeast(0))
            }
            text.placeRelative(before, top)
        }
    }
}

/**
 * A step's status (GAP-195; decision 244 added running, failed and skipped):
 * not started, in progress (a step someone has started), running (work the
 * system is doing), done, failed or skipped.
 */
enum class KozmosListItemStatusValue(val defaultLabel: String) {
    Todo("Not started"),
    InProgress("In progress"),
    Running("Running"),
    Done("Done"),
    Failed("Failed"),
    Skipped("Skipped")
}

/**
 * A step's status mark, for [KozmosListItem]'s `leading`: Stepper's step
 * marks at 20, as React's ListItemStatus draws them. Done is the theme fill
 * with a check; in progress a 2dp theme ring round an 8dp dot; running the
 * theme's turning arc, at rest when the system's animations are off, its
 * row's title semibold; failed the danger alert circle; skipped a 1dp ring
 * in foreground 500 with an 8 by 2 dash; not started that ring alone. Only
 * the mark is coloured. One node, read by its words, "Done" by default:
 * first in the row, so the status is heard with the title.
 *
 * @param label What TalkBack reads instead of the English default.
 */
@Composable
fun KozmosListItemStatus(
    status: KozmosListItemStatusValue,
    modifier: Modifier = Modifier,
    label: String? = null
) {
    val spoken = label ?: status.defaultLabel
    // Tell the row whether it is running, so its title is semibold.
    val sink = LocalKozmosListItemStatusSink.current
    if (sink != null) {
        DisposableEffect(sink, status) {
            sink.running = status == KozmosListItemStatusValue.Running
            onDispose { sink.running = false }
        }
    }
    val base = modifier
        .size(20.dp)
        .clearAndSetSemantics { contentDescription = spoken }
    when (status) {
        KozmosListItemStatusValue.Done -> Box(
            modifier = base.background(
                KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle,
                CircleShape
            ),
            contentAlignment = Alignment.Center
        ) {
            Icon(
                imageVector = KozmosPointrIcons.Check,
                contentDescription = null,
                tint = KozmosThemeTokens.componentsPrimaryButtonsThemedButtonForegroundContentIdle,
                modifier = Modifier.size(12.dp)
            )
        }
        KozmosListItemStatusValue.InProgress -> Box(
            modifier = base.border(2.dp, KozmosThemeTokens.primitivesColorsTheme600, CircleShape),
            contentAlignment = Alignment.Center
        ) {
            Box(
                modifier = Modifier
                    .size(8.dp)
                    .background(KozmosThemeTokens.primitivesColorsTheme600, CircleShape)
            )
        }
        // Spinner's own arc: it turns as every Kozmos spinner does and rests
        // when the system's animations are off. Its words are the mark's.
        KozmosListItemStatusValue.Running -> Box(modifier = base, contentAlignment = Alignment.Center) {
            KozmosSpinner(
                dimension = 20.dp,
                label = spoken,
                color = KozmosThemeTokens.primitivesColorsTheme600
            )
        }
        // Toast's critical mark, the danger emotion's.
        KozmosListItemStatusValue.Failed -> Box(modifier = base, contentAlignment = Alignment.Center) {
            Icon(
                imageVector = KozmosPointrIcons.AlertCircle,
                contentDescription = null,
                tint = KozmosThemeTokens.semanticsEmotionDangerText,
                modifier = Modifier.size(20.dp)
            )
        }
        KozmosListItemStatusValue.Skipped -> Box(
            modifier = base.border(1.dp, KozmosThemeTokens.primitivesColorsForeground500, CircleShape),
            contentAlignment = Alignment.Center
        ) {
            Box(
                modifier = Modifier
                    .width(8.dp)
                    .height(2.dp)
                    .background(KozmosThemeTokens.primitivesColorsForeground500, CircleShape)
            )
        }
        KozmosListItemStatusValue.Todo -> Box(
            modifier = base.border(1.dp, KozmosThemeTokens.primitivesColorsForeground500, CircleShape)
        )
    }
}
