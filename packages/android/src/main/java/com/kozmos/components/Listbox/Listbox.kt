package com.kozmos.components.listbox

import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.relocation.BringIntoViewRequester
import androidx.compose.foundation.relocation.BringIntoViewResponder
import androidx.compose.foundation.relocation.bringIntoViewRequester
import androidx.compose.foundation.relocation.bringIntoViewResponder
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.PointerEventType
import androidx.compose.ui.input.pointer.PointerType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.AlignmentLine
import androidx.compose.ui.layout.HorizontalAlignmentLine
import androidx.compose.ui.layout.layout
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Dp
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.key
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.composed
import com.kozmos.components.aimessagelist.kozmosHairline
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.text
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.Constraints
import com.kozmos.components.avatar.KozmosAvatar
import com.kozmos.components.avatar.KozmosAvatarSize
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosShadowRole
import com.kozmos.components.surface.kozmosShadow
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import kotlinx.coroutines.flow.first
import java.text.BreakIterator

/**
 * An option's leading Avatar (decision 215, GAP-282), as React's
 * `ComboboxOption.media`: its image, or its initials when it has none or
 * until it loads (by default the label's first letters).
 */
data class KozmosOptionMedia(val imageUrl: String? = null, val initials: String? = null)

/** A label's initials: the first letter of its first two words, "PC" for "Pointr Cloud", as React's. */
internal fun optionInitials(label: String): String =
    label.trim().split(Regex("\\s+")).take(2)
        .mapNotNull { word -> word.codePoints().findFirst().takeIf { it.isPresent }?.let { String(Character.toChars(it.asInt)) } }
        .joinToString("").uppercase()

data class KozmosListboxOption(
    val value: String,
    val label: String,
    val description: String? = null,
    val disabled: Boolean = false,
    /** A leading Avatar, drawn before the label (decision 215). Decoration: the label stays the option's name. */
    val media: KozmosOptionMedia? = null,
    /** What the option shows at its end, before the check (GAP-260): a property's type. Muted, and said after the label. */
    val trailing: String? = null,
    /**
     * The group the option is listed under (GAP-192), as React's. Options with
     * no group come first, unlabelled; then the groups, in the order they
     * first appear, each under its name, a heading to TalkBack. The name is
     * trimmed, and a blank one is no group.
     */
    val group: String? = null
)

/** The group an option is in, or null: a blank one is none. */
internal val KozmosListboxOption.inGroup: String? get() = group?.trim()?.ifEmpty { null }

/**
 * Options as a list draws them: those with no group first, then each group's
 * together, in their own order. The groups come as they first appear in [all],
 * the whole list, so filtering never moves one past another.
 */
internal fun List<KozmosListboxOption>.orderedByGroup(all: List<KozmosListboxOption> = this): List<KozmosListboxOption> {
    val groups = all.mapNotNull { it.inGroup }.distinct()
    return if (groups.isEmpty()) this else sortedBy { groups.indexOf(it.inGroup) }
}

/** A row's fill: background/100 chosen, the hover fill active (GAP-260), none otherwise. */
@Composable
internal fun listboxRowFill(selected: Boolean, active: Boolean): Color = when {
    selected -> KozmosThemeTokens.primitivesColorsBackground100
    active -> KozmosThemeTokens.semanticsHoverFill
    else -> Color.Transparent
}

/**
 * A picker command, never a selectable option or query value. IDs must be
 * unique. [icon], before its label, is decoration: the label is its name.
 */
data class KozmosPickerAction(
    val id: String,
    val label: String,
    val disabled: Boolean = false,
    val icon: ImageVector? = null,
    val onAction: () -> Unit
) {
    /** As it was before it had an [icon], so a call by position still compiles. */
    constructor(id: String, label: String, disabled: Boolean, onAction: () -> Unit) : this(id, label, disabled, null, onAction)
}

/** An action's row, told from an option's, which goes by its value. */
internal val KozmosPickerAction.rowKey: String get() = "action:$id"

internal fun validPickerActions(actions: List<KozmosPickerAction>): List<KozmosPickerAction> {
    val counts = actions.groupingBy { it.id }.eachCount()
    return actions.filter { it.id.isNotBlank() && counts[it.id] == 1 }
}

/**
 * A list of options always in view, on a surface of its own with a 1dp edge.
 * [embedded], for a list inside a Dialog, Popover or Card (GAP-271), draws no
 * box of its own: the container's box is the list's.
 */
@Composable
fun KozmosListbox(
    options: List<KozmosListboxOption>,
    selectedValues: List<String> = emptyList(),
    onSelectionChange: (List<String>, KozmosListboxOption) -> Unit = { _, _ -> },
    modifier: Modifier = Modifier,
    multiple: Boolean = false,
    enabled: Boolean = true,
    maxHeight: androidx.compose.ui.unit.Dp = 256.dp,
    actions: List<KozmosPickerAction> = emptyList(),
    emptyText: String? = null,
    embedded: Boolean = false,
    /**
     * The active option's value (GAP-260), for a product that moves it, as a
     * search field driving the list with a hardware keyboard does: drawn
     * with the hover fill, as React's active row; a chosen row keeps its own.
     */
    activeValue: String? = null,
    /**
     * Told the option the list would make active, for a product that holds
     * [activeValue] (GAP-434): the one a hardware keyboard's focus comes to,
     * by the arrows, Home or End, the one a mouse comes over, and the one that
     * is chosen. Not told the one that is active already. A finger marks
     * nothing but what it chooses.
     */
    onActiveValueChange: ((String) -> Unit)? = null
) = KozmosListboxRows(
    options = options, selectedValues = selectedValues, onSelectionChange = onSelectionChange, modifier = modifier,
    multiple = multiple, enabled = enabled, maxHeight = maxHeight, actions = actions, emptyText = emptyText,
    embedded = embedded, activeValue = activeValue, onActiveValueChange = onActiveValueChange
)

/** [KozmosListbox]. With [followsActive] its active row is brought into view, for a field whose arrows move it. */
@OptIn(ExperimentalFoundationApi::class)
@Composable
internal fun KozmosListboxRows(
    options: List<KozmosListboxOption>,
    selectedValues: List<String> = emptyList(),
    onSelectionChange: (List<String>, KozmosListboxOption) -> Unit = { _, _ -> },
    modifier: Modifier = Modifier,
    multiple: Boolean = false,
    enabled: Boolean = true,
    maxHeight: Dp = 256.dp,
    actions: List<KozmosPickerAction> = emptyList(),
    emptyText: String? = null,
    embedded: Boolean = false,
    activeValue: String? = null,
    onActiveValueChange: ((String) -> Unit)? = null,
    followsActive: Boolean = false
) {
    val rows = remember { mutableMapOf<String, FocusRequester>() }
    // The active one, the product's or the last it was told: a product that
    // moves its own is told anew from there.
    val active = remember(activeValue) { arrayOf(activeValue) }
    val tell by rememberUpdatedState(onActiveValueChange)
    // The one a mouse came over, or the focus: it is seen already, and a list
    // that moved under the mouse would put it over the next.
    val reached = remember { arrayOfNulls<String>(1) }
    fun activate(value: String) {
        if (value == active[0]) return
        active[0] = value
        reached[0] = value
        tell?.invoke(value)
    }
    // One to each row from the start: a row given one later is not laid out again for it, and asks for nothing.
    val seen = remember { mutableMapOf<String, BringIntoViewRequester>() }
    if (followsActive && activeValue != null) LaunchedEffect(activeValue, options) {
        val own = reached[0]
        reached[0] = null
        if (own == activeValue) return@LaunchedEffect
        // A row that came with the option is laid out first.
        withFrameNanos { }
        seen[activeValue]?.bringIntoView()
    }
    val ordered = options.orderedByGroup()
    val listed = ordered.filter { enabled && !it.disabled }.map { it.value }
    KozmosOptionList(
        options = ordered, selectedValues = selectedValues,
        onSelectionChange = { values, option ->
            activate(option.value)
            onSelectionChange(values, option)
        },
        // The arrows are the platform's own; these two move to the ends.
        modifier = modifier.onKeyEvent { event ->
            val end = when (event.key) {
                Key.MoveHome -> listed.firstOrNull()
                Key.MoveEnd -> listed.lastOrNull()
                else -> null
            } ?: return@onKeyEvent false
            if (event.type == KeyEventType.KeyDown) rows[end]?.requestFocus()
            true
        },
        multiple = multiple, enabled = enabled, maxHeight = maxHeight, actions = actions, emptyText = emptyText,
        embedded = embedded, activeValue = activeValue, apart = KozmosDimensions.primitivesLayoutSpacing50,
        // Always in view, it does not open.
        startsAtChosen = false,
        rowModifier = { value ->
            if (value !in listed) Modifier
            else Modifier
                .focusRequester(rows.getOrPut(value) { FocusRequester() })
                .then(if (followsActive) Modifier.bringIntoViewRequester(seen.getOrPut(value) { BringIntoViewRequester() }) else Modifier)
                .onFocusChanged { if (it.isFocused) activate(value) }
                .pointerInput(value, active) {
                    awaitPointerEventScope {
                        while (true) {
                            val event = awaitPointerEvent(PointerEventPass.Initial)
                            if (event.type == PointerEventType.Enter && event.changes.none { it.type == PointerType.Touch }) activate(value)
                        }
                    }
                }
        }
    )
}

/**
 * A panel of options, as every list of them is drawn (F8): the overlay's
 * shadow, the subtle edge, 12 round the rows inside it, and each row's corner
 * 4. The rows stand [apart]: 4 in a list of its own, 2 in the one a field
 * opens ([KozmosOptionRowsApart]), as the web's do.
 */
internal fun Modifier.kozmosOptionPanel(): Modifier = composed {
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
    kozmosShadow(KozmosShadowRole.Overlay, shape)
        .clip(shape)
        .background(KozmosThemeTokens.primitivesColorsBackground0)
        .border(1.dp, KozmosThemeTokens.semanticsBorderSubtle, shape)
}

/** Where a list's chosen row starts and ends, the first one's where there are more: a row says it, and [kozmosOptionScroll] asks. */
private val ChosenTop = HorizontalAlignmentLine { one, other -> minOf(one, other) }
private val ChosenFoot = HorizontalAlignmentLine { one, other -> minOf(one, other) }

private fun Modifier.saysItIsChosen(): Modifier = layout { measurable, constraints ->
    val row = measurable.measure(constraints)
    layout(row.width, row.height, mapOf(ChosenTop to 0, ChosenFoot to row.height)) { row.place(0, 0) }
}

/** Where [kozmosOptionScroll] found its list's chosen row, among the rows; nowhere where none is. */
private class ChosenRow(var top: Int = AlignmentLine.Unspecified, var foot: Int = AlignmentLine.Unspecified)

/**
 * A row that asks to be seen, as one a key gives the focus to does, asks with
 * [room] over and under it: it stops that far from the panel's edge, where it
 * stood on it (GAP-599). A group's first row asks with its group's name over
 * it, [over] tall. The scroller round it does the moving.
 */
@OptIn(ExperimentalFoundationApi::class)
private class KeepsRoom(private val room: Float, private val over: () -> Float = { room }) : BringIntoViewResponder {
    override fun calculateRectForParent(localRect: Rect) = Rect(localRect.left, localRect.top - over(), localRect.right, localRect.bottom + room)
    override suspend fun bringChildIntoView(localRect: () -> Rect?) = Unit
}

/** On a row, for a list that is no [kozmosOptionScroll]: a tree's. */
@OptIn(ExperimentalFoundationApi::class)
internal fun Modifier.kozmosKeepsRoom(room: Dp = KozmosOptionPanelInset): Modifier = composed {
    val px = with(LocalDensity.current) { room.toPx() }
    bringIntoViewResponder(remember(px) { KeepsRoom(px) })
}

/**
 * How a panel's rows scroll, [inset] inside it. A list that opens starts with
 * its chosen row in view, as the web's: moved the least that shows it, [inset]
 * over the foot. Where the row is seen already nothing moves, and nothing does
 * later: where the reader then is, is theirs.
 *
 * It moves once the list knows its height, which one open from the start does
 * not at first; until then the rows are not drawn, so they are never seen
 * anywhere else.
 */
@OptIn(ExperimentalFoundationApi::class)
internal fun Modifier.kozmosOptionScroll(inset: Dp = KozmosOptionPanelInset, startsAtChosen: Boolean = true): Modifier = composed {
    val scroll = rememberScrollState()
    val chosen = remember { ChosenRow() }
    var started by remember { mutableStateOf(!startsAtChosen) }
    val room = with(LocalDensity.current) { inset.roundToPx() }
    LaunchedEffect(scroll) {
        if (started) return@LaunchedEffect
        val height = snapshotFlow { scroll.viewportSize }.first { it > 0 }
        // Not at its first row: put back where it was, as after a rotation.
        if (scroll.value == 0 && chosen.foot > height) scroll.scrollTo(minOf(chosen.foot + room - height, chosen.top - room))
        started = true
    }
    drawWithContent { if (started || chosen.foot <= size.height) drawContent() }
        .verticalScroll(scroll)
        // Asked inside the scroller: outside it, the room Android's stretch
        // takes round the rows moves the line by 30.
        .layout { measurable, constraints ->
            val rows = measurable.measure(constraints)
            if (!started) {
                chosen.top = rows[ChosenTop]
                chosen.foot = rows[ChosenFoot]
            }
            layout(rows.width, rows.height) { rows.place(0, 0) }
        }
        .bringIntoViewResponder(remember(room) { KeepsRoom(room.toFloat()) })
        .padding(inset)
}

internal val KozmosOptionPanelInset = KozmosDimensions.primitivesLayoutSpacing150
internal val KozmosOptionRowShape = RoundedCornerShape(KozmosDimensions.semanticsRadiusMarker)
internal val KozmosOptionRowsApart = KozmosDimensions.primitivesLayoutSpacing25

/**
 * One option of a panel, as every list of them draws it: at least 44 tall, as
 * React's rows are (decision 115), the density's control height in touch, on
 * the marker's corner, 12 in at the sides, its [content] 8 apart on its middle
 * line; its fill where it is chosen, and the check, 16 in theme/600, at its
 * end. [keepsCheck] keeps the check's place on a row that is not chosen, so
 * what stands before it is one column that a new choice never moves
 * (decision 1).
 *
 * [selected] null is a row that is not told whether it is chosen: it is drawn
 * as one that is not, and says neither to TalkBack; [role] is what it says it
 * is instead.
 */
@Composable
internal fun KozmosOptionRow(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    selected: Boolean? = null,
    enabled: Boolean = true,
    active: Boolean = false,
    keepsCheck: Boolean = false,
    role: Role? = null,
    content: @Composable RowScope.() -> Unit
) {
    val chosen = selected == true
    // Guarded too: in Compose 1.6 a disabled node's semantics click still
    // runs its handler.
    val press = { if (enabled) onClick() }
    Row(
        modifier = modifier
            .then(if (chosen) Modifier.saysItIsChosen() else Modifier)
            .fillMaxWidth()
            .heightIn(min = 44.dp)
            .clip(KozmosOptionRowShape)
            .background(if (!enabled && chosen) KozmosDisabled.Fill else listboxRowFill(chosen, active = active && enabled))
            .then(
                if (selected == null) Modifier.clickable(enabled = enabled, role = role, onClick = press)
                else Modifier.selectable(selected = selected, enabled = enabled, onClick = press)
            )
            .padding(
                horizontal = KozmosDimensions.primitivesLayoutSpacing150,
                vertical = KozmosDimensions.primitivesLayoutSpacing100
            ),
        horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100),
        // On the row's middle line, as React's `items-center`.
        verticalAlignment = Alignment.CenterVertically
    ) {
        content()
        if (chosen || keepsCheck) Box(Modifier.size(16.dp)) {
            if (chosen) {
                Icon(
                    imageVector = KozmosPointrIcons.Check,
                    contentDescription = null,
                    modifier = Modifier.size(16.dp),
                    // An icon on a surface: theme/600 (decision 59).
                    tint = if (enabled) KozmosThemeTokens.primitivesColorsTheme600 else KozmosDisabled.Ink
                )
            }
        }
    }
}

/** An option's own words, 14 on 20 in the ink, or the disabled grey. */
@Composable
internal fun KozmosOptionWords(
    text: AnnotatedString,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    maxLines: Int = Int.MAX_VALUE
) = Text(
    text = text,
    modifier = modifier,
    style = MaterialTheme.typography.bodyMedium,
    color = if (enabled) KozmosInk.Default else KozmosDisabled.Ink,
    maxLines = maxLines,
    overflow = TextOverflow.Ellipsis
)

/**
 * An option's name: up to three lines, then "…", beside what stands at the row's end (decision 352). A word wider than
 * its line ends in "…" on that line, as on the web, and the words after it follow: Compose would break it at any
 * letter. TalkBack reads the whole name.
 */
@Composable
private fun KozmosOptionName(name: String, enabled: Boolean) {
    // The room the name has, once one of its words is found wider than it.
    var tight by remember(name) { mutableStateOf<Int?>(null) }
    val room = tight
    val drawn = if (room == null) name else optionNameIn(room, name)
    KozmosOptionWords(
        text = AnnotatedString(drawn),
        modifier = Modifier
            .then(if (drawn == name) Modifier else Modifier.clearAndSetSemantics { text = AnnotatedString(name) })
            .layout { words, constraints ->
                // Whole, a text is never narrower than its widest word.
                if (room != null || words.minIntrinsicWidth(Constraints.Infinity) > constraints.maxWidth) tight = constraints.maxWidth
                val placed = words.measure(constraints)
                layout(placed.width, placed.height) { placed.place(0, 0) }
            },
        enabled = enabled,
        maxLines = 3
    )
}

/** [name] with each word wider than [width] ended in "…" where that fits. */
@Composable
private fun optionNameIn(width: Int, name: String): String {
    val measurer = rememberTextMeasurer()
    val style = MaterialTheme.typography.bodyMedium
    return remember(measurer, style, width, name) {
        val breaks = BreakIterator.getLineInstance().apply { setText(name) }
        buildString {
            var from = breaks.first()
            while (true) {
                val to = breaks.next().takeIf { it != BreakIterator.DONE } ?: break
                val word = name.substring(from, to).trimEnd()
                val line = measurer.measure(
                    word, style, TextOverflow.Ellipsis, softWrap = false, maxLines = 1, constraints = Constraints(maxWidth = width)
                )
                append(if (line.isLineEllipsized(0)) word.take(line.getLineEnd(0, visibleEnd = true)) + "…" else word)
                append(name, from + word.length, to)
                from = to
            }
        }
    }
}

/**
 * A group's name over its options (GAP-192): 14 on 20 semibold, 12 in and 6
 * over and under it, as the web's. A heading to TalkBack, and never chosen.
 */
@Composable
private fun KozmosOptionGroupName(name: String, modifier: Modifier) = Text(
    text = name,
    modifier = modifier
        .semantics { heading() }
        .padding(horizontal = KozmosDimensions.primitivesLayoutSpacing150, vertical = KozmosDimensions.primitivesLayoutSpacing75),
    style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold),
    color = KozmosInk.Default
)

/**
 * [KozmosListbox], and the list Combobox and MultiSelect open: the same rows,
 * [apart], the [options] in the order [orderedByGroup] gives them.
 */
@OptIn(ExperimentalFoundationApi::class)
@Composable
internal fun KozmosOptionList(
    options: List<KozmosListboxOption>,
    selectedValues: List<String>,
    onSelectionChange: (List<String>, KozmosListboxOption) -> Unit,
    modifier: Modifier = Modifier,
    multiple: Boolean = false,
    enabled: Boolean = true,
    maxHeight: androidx.compose.ui.unit.Dp = 256.dp,
    actions: List<KozmosPickerAction> = emptyList(),
    emptyText: String? = null,
    embedded: Boolean = false,
    activeValue: String? = null,
    apart: androidx.compose.ui.unit.Dp = KozmosOptionRowsApart,
    startsAtChosen: Boolean = true,
    /** On each row, given its option's value or its action's [rowKey]. */
    rowModifier: (String) -> Modifier = { Modifier }
) {
    val between = with(LocalDensity.current) { apart.toPx() }
    Column(
        modifier = modifier
            .fillMaxWidth()
            .heightIn(max = maxHeight)
            // Embedded (GAP-271), inside a Dialog, Popover or Card, the list
            // draws no box of its own: no surface, no edge, no inset; its rows
            // are as they are.
            .then(if (embedded) Modifier else Modifier.kozmosOptionPanel())
            .kozmosOptionScroll(if (embedded) 0.dp else KozmosOptionPanelInset, startsAtChosen),
        verticalArrangement = Arrangement.spacedBy(apart)
    ) {
        if (options.isEmpty() && emptyText != null) {
            Text(emptyText, style = MaterialTheme.typography.bodyMedium,
                color = KozmosThemeTokens.primitivesColorsForeground400,
                modifier = Modifier.padding(KozmosDimensions.primitivesLayoutSpacing150))
        }
        options.forEachIndexed { index, option ->
            val group = option.inGroup?.takeIf { index == 0 || options[index - 1].inGroup != it }
            // A group's first row, asked for, is seen with its group's name.
            val named = if (group == null) Modifier else {
                val tall = remember { floatArrayOf(0f) }
                KozmosOptionGroupName(group, Modifier.onSizeChanged { tall[0] = it.height.toFloat() })
                Modifier.bringIntoViewResponder(remember(between) { KeepsRoom(0f) { tall[0] + between } })
            }
            val selected = selectedValues.contains(option.value)
            // The list's own flag draws every row as a disabled option's.
            val inert = !enabled || option.disabled
            KozmosOptionRow(
                onClick = {
                    val nextValues = if (multiple) {
                        if (selected) {
                            selectedValues.filterNot { it == option.value }
                        } else {
                            selectedValues + option.value
                        }
                    } else {
                        listOf(option.value)
                    }
                    onSelectionChange(nextValues, option)
                },
                modifier = named.then(rowModifier(option.value)),
                selected = selected,
                enabled = !inert,
                active = option.value == activeValue
            ) {
                option.media?.let { media ->
                    KozmosAvatar(
                        imageUrl = media.imageUrl,
                        fallbackText = media.initials ?: optionInitials(option.label),
                        // The sm one, 24 (decision 221): the row keeps its height.
                        size = KozmosAvatarSize.Sm,
                        // Decoration: the label names the option.
                        modifier = Modifier.clearAndSetSemantics { }
                    )
                }
                Column(modifier = Modifier.weight(1f)) {
                    KozmosOptionName(option.label, enabled = !inert)
                    if (!option.description.isNullOrBlank()) {
                        // Muted; on a disabled option, the disabled label's
                        // colour, never darker than it.
                        Text(
                            text = option.description,
                            style = MaterialTheme.typography.bodySmall,
                            color = if (inert) {
                                KozmosDisabled.Ink
                            } else {
                                KozmosThemeTokens.primitivesColorsForeground400
                            },
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }

                if (!option.trailing.isNullOrBlank()) {
                    Text(
                        text = option.trailing,
                        style = MaterialTheme.typography.bodySmall,
                        color = if (inert) {
                            KozmosDisabled.Ink
                        } else {
                            KozmosThemeTokens.primitivesColorsForeground400
                        },
                        maxLines = 1
                    )
                }
            }
        }
        // Rows as the options are, the first under a line, as the web's: they
        // were buttons of the brand's colour, their words in the middle.
        validPickerActions(actions).forEachIndexed { index, action -> key(action.id) {
            val active = enabled && !action.disabled
            KozmosOptionRow(
                onClick = action.onAction,
                modifier = rowModifier(action.rowKey)
                    .then(if (index == 0) Modifier.kozmosHairline(KozmosThemeTokens.semanticsBorderSubtle, top = true) else Modifier),
                enabled = active,
                role = Role.Button
            ) {
                if (action.icon != null) {
                    Icon(action.icon, contentDescription = null, tint = if (active) KozmosInk.Default else KozmosDisabled.Ink, modifier = Modifier.size(16.dp))
                }
                Text(
                    text = action.label,
                    style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.Medium),
                    color = if (active) KozmosInk.Default else KozmosDisabled.Ink,
                    modifier = Modifier.weight(1f)
                )
            }
        } }
    }
}
