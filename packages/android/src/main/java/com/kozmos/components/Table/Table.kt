package com.kozmos.components.table

import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosDimensions

import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.indication
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Divider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.layout
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.constrainWidth
import androidx.compose.ui.unit.dp
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.KozmosMotion
import com.kozmos.components.motion.rememberKozmosAnimationsOn
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameMillis
import androidx.compose.ui.graphics.Color
import kotlinx.coroutines.delay
import androidx.compose.foundation.layout.Box
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.semantics.text
import androidx.compose.ui.state.ToggleableState
import com.kozmos.components.checkbox.KozmosCheckbox
import com.kozmos.components.icon.KozmosPointrIcons

/**
 * True inside a table's header: the table draws the line under its header, so
 * a [KozmosTableRow] there draws none of its own. With both, the header had
 * two lines, one on the other, twice as thick as a body row's.
 */
private val LocalKozmosTableHeader = staticCompositionLocalOf { false }

/** How roomy a table's rows are, as React's `Table density` (GAP-503). */
enum class KozmosTableDensity {
    /** 16 over a row's words and under them. */
    Default,

    /**
     * 8 over a row's words and under them, for a long table beside something
     * else. A row with a checkbox stays 44 tall, and so does the header.
     */
    Compact
}

/** The density of the table a row is in. */
private val LocalKozmosTableDensity = staticCompositionLocalOf { KozmosTableDensity.Default }

@Composable
fun KozmosTable(
    modifier: Modifier = Modifier,
    header: @Composable (() -> Unit)? = null,
    /** How roomy the header and the rows are (GAP-503). */
    density: KozmosTableDensity = KozmosTableDensity.Default,
    content: @Composable () -> Unit
) = CompositionLocalProvider(LocalKozmosTableDensity provides density) {
    Column(
        modifier = modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(KozmosDimensions.semanticsRadiusControl))
            .border(1.dp, KozmosThemeTokens.semanticsBorderSubtle, RoundedCornerShape(KozmosDimensions.semanticsRadiusControl))
    ) {
        if (header != null) {
            CompositionLocalProvider(LocalKozmosTableHeader provides true) { header() }
            Divider(color = KozmosThemeTokens.semanticsBorderSubtle)
        }
        content()
    }
}

/** The signature before `density` (GAP-503), kept for a call that passes everything by position. */
@Composable
fun KozmosTable(modifier: Modifier, header: @Composable (() -> Unit)?, content: @Composable () -> Unit) =
    KozmosTable(modifier, header, density = KozmosTableDensity.Default, content = content)

/** A table row's highlight (GAP-276): [New], a row just added. */
enum class KozmosTableRowHighlight {
    /** A short tint in the informative surface that fades, so the eye finds the row. */
    New
}

/**
 * How much of a [KozmosTableRowHighlight.New] tint shows [elapsed]
 * milliseconds after it was set (GAP-276): all of it for three deliberate
 * durations, then fading over a fourth on the standard curve, then none. With
 * animations off it shows in full and clears at the same mark, with no fade.
 */
internal fun tableRowHighlightAlpha(elapsed: Long, animationsOn: Boolean): Float {
    val deliberate = KozmosMotion.semanticsMotionDurationDeliberate.toLong()
    val hold = deliberate * 3
    if (elapsed >= hold + deliberate) return 0f
    if (!animationsOn || elapsed <= hold) return 1f
    val progress = (elapsed - hold).toFloat() / deliberate
    return 1f - KozmosMotion.semanticsMotionEasingStandard.transform(progress)
}

/**
 * A table row, with a line under it. [highlight] [KozmosTableRowHighlight.New]
 * marks a row just added (GAP-276): it is drawn on the informative surface,
 * held three deliberate durations and faded over a fourth; with the system's
 * animations off it shows and clears at the same mark with no fade. Setting
 * it again after it has cleared does not run it again: key the row to show a
 * new one.
 */
@Composable
fun KozmosTableRow(
    modifier: Modifier = Modifier,
    highlight: KozmosTableRowHighlight? = null,
    content: @Composable RowScope.() -> Unit
) {
    KozmosTableRow(modifier = modifier, highlight = highlight, selected = false, onSelectedChange = null, content = content)
}

/**
 * A row of a selectable table (GAP-171), React's `TableRow` with a `rowId`
 * in a `selectable` Table. With [onSelectedChange], the row starts with a
 * checkbox that selects it, named [selectLabel] (pass the row's own words:
 * "Select Ada Lovelace"). [selected] draws it on the hover fill with no
 * divider under it (decision 207), its 1dp kept clear so no row moves. The
 * header's [KozmosTableSelectAllCell] selects every row. Without
 * [selectEnabled], React's `TableRowSelect disabled` (GAP-458), the box alone
 * is disabled: the row's words keep their ink.
 */
@Composable
fun KozmosTableRow(
    modifier: Modifier = Modifier,
    highlight: KozmosTableRowHighlight? = null,
    selected: Boolean,
    onSelectedChange: ((Boolean) -> Unit)?,
    selectLabel: String = "Select row",
    selectEnabled: Boolean = true,
    content: @Composable RowScope.() -> Unit
) {
    val inHeader = LocalKozmosTableHeader.current
    val compact = LocalKozmosTableDensity.current == KozmosTableDensity.Compact
    val tint = if (highlight == KozmosTableRowHighlight.New) {
        val animationsOn = rememberKozmosAnimationsOn()
        var alpha by remember(highlight) { mutableFloatStateOf(1f) }
        LaunchedEffect(highlight, animationsOn) {
            if (!animationsOn) {
                delay(KozmosMotion.semanticsMotionDurationDeliberate * 4L)
                alpha = 0f
                return@LaunchedEffect
            }
            val start = withFrameMillis { it }
            while (alpha > 0f) {
                alpha = tableRowHighlightAlpha(withFrameMillis { it } - start, animationsOn = true)
            }
        }
        KozmosThemeTokens.semanticsEmotionInformativeSurface.copy(
            alpha = KozmosThemeTokens.semanticsEmotionInformativeSurface.alpha * alpha
        )
    } else {
        Color.Transparent
    }
    Column {
        Row(
            modifier = modifier
                .fillMaxWidth()
                .then(if (selected) Modifier.background(tableRowFill(selected = true)) else Modifier)
                .then(if (highlight != null) Modifier.background(tint) else Modifier)
                // As tall as the web's on touch, where a header's control has its 44.
                .then(if (compact && inHeader) Modifier.heightIn(min = TableControlHeight) else Modifier)
                .padding(horizontal = KozmosDimensions.primitivesLayoutSpacing200, vertical = tableCellPadding(compact)),
            // Every cell in the row's middle, as React's `align-middle`.
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(TableColumnGap)
        ) {
            if (onSelectedChange != null) {
                KozmosCheckbox(
                    checked = selected,
                    onCheckedChange = onSelectedChange,
                    enabled = selectEnabled,
                    modifier = Modifier
                        .tableCheckboxCell(compact)
                        .semantics { contentDescription = selectLabel }
                )
            }
            content()
        }
        // One line under each row, as React's border-b; the table draws the
        // header's. None under a selected row (decision 207), whose fill is
        // the divider's own colour in dark: its 1dp stays, clear.
        if (!inHeader) Divider(color = tableRowDivider(selected))
    }
}

/** The signature before `selectEnabled` (GAP-458), kept for a call that passes everything by position. */
@Composable
fun KozmosTableRow(
    modifier: Modifier,
    highlight: KozmosTableRowHighlight?,
    selected: Boolean,
    onSelectedChange: ((Boolean) -> Unit)?,
    selectLabel: String,
    content: @Composable RowScope.() -> Unit
) = KozmosTableRow(modifier, highlight, selected, onSelectedChange, selectLabel, selectEnabled = true, content = content)

/** What a control in a row keeps to touch. */
private val TableControlHeight = 44.dp

/** Between two columns, so that long words do not touch the next one's: an `HStack`'s, as on the iPhone. */
private val TableColumnGap = KozmosDimensions.primitivesLayoutSpacing100

/** From a number's end to the next column's words: the web's 16 at each side of a cell. */
private val TableNumberRoom = KozmosDimensions.primitivesLayoutSpacing400

/** Over a row's words, and under them. */
private fun tableCellPadding(compact: Boolean): Dp =
    if (compact) KozmosDimensions.primitivesLayoutSpacing100 else KozmosDimensions.primitivesLayoutSpacing200

/**
 * A selection checkbox's cell: the 20 box, and 16 to the next cell, as React's.
 * Its 44 touch target stands out of the cell above and below, into the row's
 * padding, so it makes no row taller; but a [compact] one, whose padding holds
 * less of it, is 44 tall, so no two rows' targets meet. In a [header], 48 with
 * its line of 16, the box itself stands 2 into it.
 */
private fun Modifier.tableCheckboxCell(compact: Boolean, header: Boolean = false): Modifier = this
    .padding(end = KozmosDimensions.primitivesLayoutSpacing200 - TableColumnGap)
    .layout { measurable, constraints ->
        val box = measurable.measure(constraints.copy(minHeight = 0, maxHeight = Constraints.Infinity))
        val height = maxOf(if (header) 16.dp else 20.dp, TableControlHeight - tableCellPadding(compact) * 2).roundToPx()
        layout(box.width, height) { box.place(0, (height - box.height) / 2) }
    }

/** A row's fill: the hover fill while selected, as React's `bg-hover-fill`. */
@Composable
internal fun tableRowFill(selected: Boolean): Color =
    if (selected) KozmosThemeTokens.semanticsHoverFill else Color.Transparent

/** The line under a row: none under a selected one (decision 207). */
@Composable
internal fun tableRowDivider(selected: Boolean): Color =
    if (selected) Color.Transparent else KozmosThemeTokens.semanticsBorderSubtle

/**
 * What a selectable table says when its selection changes, by default
 * (GAP-171): "No rows selected", "1 row selected", "3 rows selected".
 */
fun kozmosTableSelectionAnnouncement(count: Int, total: Int): String = when (count) {
    0 -> "No rows selected"
    1 -> "1 row selected"
    else -> "$count rows selected"
}

/**
 * The select-all box's state (GAP-171): off with no row selected, on with
 * every row, indeterminate (mixed) between.
 */
fun kozmosTableSelectAllState(selected: Int, total: Int): ToggleableState = when {
    selected <= 0 || total <= 0 -> ToggleableState.Off
    selected >= total -> ToggleableState.On
    else -> ToggleableState.Indeterminate
}

/**
 * The header's checkbox in a selectable table (GAP-171), React's
 * `TableSelectAll`: put it first in the header's [KozmosTableRow]. It is
 * checked when [selectedCount] is [rowCount], mixed when it is fewer, and a
 * click asks [onSelectAllChange] to select every row (true) or clear them
 * (false); a mixed box's click selects them all, as decision 188's does.
 * Named [label]; TalkBack is told [announcement] of the count and the rows,
 * politely, each time the count changes. It is disabled without [enabled]
 * (GAP-458), and in a table with no rows.
 */
@Composable
fun RowScope.KozmosTableSelectAllCell(
    selectedCount: Int,
    rowCount: Int,
    onSelectAllChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier,
    label: String = "Select all rows",
    enabled: Boolean = true,
    announcement: (count: Int, total: Int) -> String = ::kozmosTableSelectionAnnouncement
) {
    Box {
        KozmosCheckbox(
            state = kozmosTableSelectAllState(selectedCount, rowCount),
            onCheckedChange = onSelectAllChange,
            enabled = enabled && rowCount > 0,
            modifier = modifier
                .tableCheckboxCell(LocalKozmosTableDensity.current == KozmosTableDensity.Compact, header = true)
                .semantics { contentDescription = label }
        )
        // The count, in a polite live region there from the start, so each
        // change is read, as React's status. It is in the box's cell and takes
        // no room, or the header's words stood after the rows'.
        val said = announcement(selectedCount, rowCount)
        Box(Modifier.layout { measurable, _ ->
            val region = measurable.measure(Constraints.fixed(1.dp.roundToPx(), 1.dp.roundToPx()))
            layout(0, 0) { region.place(0, 0) }
        }.clearAndSetSemantics {
            liveRegion = LiveRegionMode.Polite
            contentDescription = said
        })
    }
}

/** The signature before `enabled` (GAP-458), kept for a call that passes everything by position. */
@Composable
fun RowScope.KozmosTableSelectAllCell(
    selectedCount: Int,
    rowCount: Int,
    onSelectAllChange: (Boolean) -> Unit,
    modifier: Modifier,
    label: String,
    announcement: (count: Int, total: Int) -> String
) = KozmosTableSelectAllCell(selectedCount, rowCount, onSelectAllChange, modifier, label, enabled = true, announcement = announcement)

/**
 * A cell's words. [numeric], React's `TableCell numeric` (GAP-037), puts them
 * at the cell's end in tabular figures, so that counts line up; give the
 * column's [KozmosTableHeaderCell] it too.
 */
@Composable
fun RowScope.KozmosTableCell(
    text: String,
    modifier: Modifier = Modifier,
    weight: Float = 1f,
    numeric: Boolean = false
) {
    TableWords(text, MaterialTheme.typography.bodyMedium, KozmosInk.Default, numeric, modifier.weight(weight))
}

/** How a sortable header's column is sorted (GAP-037), React's `TableSortDirection`. */
enum class KozmosTableSortDirection {
    /** The lowest first: an arrow up. */
    Ascending,

    /** The highest first: an arrow down. */
    Descending,

    /** It can be sorted, and is not: an arrow both ways, dimmed. */
    None
}

/**
 * What TalkBack says of a sortable header, by default: "Sorted ascending",
 * "Sorted descending", "Not sorted". Android has no word of its own for it.
 */
fun kozmosTableSortLabel(direction: KozmosTableSortDirection): String = when (direction) {
    KozmosTableSortDirection.Ascending -> "Sorted ascending"
    KozmosTableSortDirection.Descending -> "Sorted descending"
    KozmosTableSortDirection.None -> "Not sorted"
}

/**
 * A column's name. [numeric] puts it at the column's end, over the numbers.
 *
 * With [onSort] it sorts its column (GAP-037), React's `TableHead onSort`:
 * the words are a button with an arrow for [sortDirection], and TalkBack
 * hears [sortLabel] of it as the button's state. A press only asks: give the
 * new direction, and the rows in their new order. In a numeric column the
 * arrow is before the words. [sortDirection] is not read without [onSort].
 */
@Composable
fun RowScope.KozmosTableHeaderCell(
    text: String,
    modifier: Modifier = Modifier,
    weight: Float = 1f,
    numeric: Boolean = false,
    sortDirection: KozmosTableSortDirection = KozmosTableSortDirection.None,
    sortLabel: (KozmosTableSortDirection) -> String = ::kozmosTableSortLabel,
    onSort: (() -> Unit)? = null
) {
    val style = MaterialTheme.typography.labelMedium
    if (onSort == null) {
        TableWords(text, style, KozmosThemeTokens.primitivesColorsForeground400, numeric, modifier.weight(weight))
    } else {
        TableSortButton(
            text = text,
            style = if (numeric) style.copy(fontFeatureSettings = TabularFigures) else style,
            numeric = numeric,
            direction = sortDirection,
            state = sortLabel(sortDirection),
            onSort = onSort,
            modifier = modifier.weight(weight).then(if (numeric) Modifier.tableNumericCell() else Modifier.tableWordsCell())
        )
    }
}

@Composable
private fun TableWords(text: String, style: TextStyle, color: Color, numeric: Boolean, modifier: Modifier) {
    Text(
        text = text,
        style = if (numeric) style.copy(fontFeatureSettings = TabularFigures) else style,
        color = color,
        textAlign = if (numeric) TextAlign.End else null,
        modifier = if (numeric) modifier.tableNumericCell() else modifier
    )
}

/** Figures of one width, React's `tabular-nums`. */
private const val TabularFigures = "tnum"

/**
 * Puts what is in a cell at the cell's end. A number with another column after
 * it stops [TableNumberRoom] short of that column's words; the last column's
 * ends where the row's words do. A number that needs the room takes it before
 * it takes a second line.
 */
private fun Modifier.tableNumericCell(): Modifier = layout { measurable, constraints ->
    val number = measurable.measure(constraints.copy(minWidth = 0))
    val width = constraints.constrainWidth(number.width)
    layout(width, number.height) {
        val row = coordinates?.parentLayoutCoordinates
        val start = row?.localPositionOf(checkNotNull(coordinates), Offset.Zero)?.x ?: 0f
        val after = when {
            row == null -> 0f
            layoutDirection == LayoutDirection.Ltr -> row.size.width - (start + width)
            else -> start
        }
        val clear = if (after < 1f) 0 else minOf((TableNumberRoom - TableColumnGap).roundToPx(), width - number.width)
        number.placeRelative(width - number.width - clear, 0)
    }
}

/** Leaves what is in a cell its own width, at the cell's start. */
private fun Modifier.tableWordsCell(): Modifier = layout { measurable, constraints ->
    val words = measurable.measure(constraints.copy(minWidth = 0))
    layout(constraints.constrainWidth(words.width), words.height) { words.placeRelative(0, 0) }
}

/**
 * A sortable header's words and arrow (GAP-037), laid out at their own size.
 * What takes the press is behind them and reaches past them: 44 tall and at
 * least 44 wide, so it makes the header no taller. The press is drawn 32
 * tall, 8 past the words at each side, as React's `min-h-8` and `-mx-2 px-2`.
 */
@Composable
private fun TableSortButton(
    text: String,
    style: TextStyle,
    numeric: Boolean,
    direction: KozmosTableSortDirection,
    state: String,
    onSort: () -> Unit,
    modifier: Modifier
) {
    val sorted = direction != KozmosTableSortDirection.None
    val ink = if (sorted) KozmosInk.Default else KozmosThemeTokens.primitivesColorsForeground400
    val source = remember { MutableInteractionSource() }
    Layout(
        modifier = modifier,
        content = {
            Box(
                Modifier
                    .clickable(source, indication = null, role = Role.Button, onClick = onSort)
                    .semantics {
                        this.text = AnnotatedString(text)
                        stateDescription = state
                    }
            )
            Box(Modifier.clip(RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)).indication(source, LocalIndication.current))
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing50),
                // The button says them.
                modifier = Modifier.clearAndSetSemantics { }
            ) {
                val arrow = @Composable {
                    Icon(
                        imageVector = when (direction) {
                            KozmosTableSortDirection.Ascending -> KozmosPointrIcons.ArrowUp
                            KozmosTableSortDirection.Descending -> KozmosPointrIcons.ArrowDown
                            KozmosTableSortDirection.None -> KozmosPointrIcons.SwitchVertical01
                        },
                        contentDescription = null,
                        tint = if (sorted) ink else ink.copy(alpha = ink.alpha * TableSortUnsortedAlpha),
                        modifier = Modifier.size(16.dp)
                    )
                }
                if (numeric) arrow()
                Text(text, style = style, color = ink, textAlign = if (numeric) TextAlign.End else null, modifier = Modifier.weight(1f, fill = false))
                if (!numeric) arrow()
            }
        }
    ) { (target, press, words), constraints ->
        val drawn = words.measure(constraints.copy(minHeight = 0))
        val reach = TableControlHeight.roundToPx()
        val width = drawn.width + KozmosDimensions.primitivesLayoutSpacing100.roundToPx() * 2
        val behind = listOf(
            target.measure(Constraints.fixed(maxOf(reach, width), maxOf(reach, drawn.height))),
            press.measure(Constraints.fixed(width, maxOf(TableSortPress.roundToPx(), drawn.height)))
        )
        layout(drawn.width, drawn.height) {
            behind.forEach { it.place((drawn.width - it.width) / 2, (drawn.height - it.height) / 2) }
            drawn.place(0, 0)
        }
    }
}

/** How tall a sortable header's press is drawn. */
private val TableSortPress = 32.dp

/** How much of the both-ways arrow is drawn, React's `opacity-60`. */
private const val TableSortUnsortedAlpha = 0.6f
