package com.kozmos.components.tree

import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.core.spring
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import com.kozmos.components.checkbox.KozmosCheckboxBox
import com.kozmos.components.icon.KozmosPartMarks
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.listbox.KozmosOptionPanelInset
import com.kozmos.components.listbox.KozmosOptionRowShape
import com.kozmos.components.listbox.kozmosKeepsRoom
import com.kozmos.components.motion.KozmosTransitions
import com.kozmos.components.motion.kozmosMoving
import com.kozmos.components.motion.rememberKozmosAnimationsOn
import com.kozmos.components.surface.KozmosCorner
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosDimensions

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.gestures.scrollBy
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.indication
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.MutableState
import androidx.compose.runtime.saveable.Saver
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusProperties
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEvent
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.isAltPressed
import androidx.compose.ui.input.key.isCtrlPressed
import androidx.compose.ui.input.key.isMetaPressed
import androidx.compose.ui.input.key.isShiftPressed
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.key.utf16CodePoint
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.PointerEventType
import androidx.compose.ui.input.pointer.changedToDown
import androidx.compose.ui.input.pointer.isCtrlPressed
import androidx.compose.ui.input.pointer.isMetaPressed
import androidx.compose.ui.input.pointer.isSecondaryPressed
import androidx.compose.ui.input.pointer.isShiftPressed
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.layout.layout
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.CollectionInfo
import androidx.compose.ui.semantics.CollectionItemInfo
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.collapse
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.collectionInfo
import androidx.compose.ui.semantics.collectionItemInfo
import androidx.compose.ui.semantics.disabled
import androidx.compose.ui.semantics.expand
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.onLongClick
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.toggleableState
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.offset
import androidx.compose.ui.unit.sp
import com.kozmos.components.contextmenu.KozmosContextMenuArea
import com.kozmos.components.contextmenu.KozmosContextMenuState
import com.kozmos.components.contextmenu.kozmosContextMenuTarget
import com.kozmos.components.counter.kozmosCountPill
import com.kozmos.components.menu.KozmosMenuContent
import com.kozmos.components.menu.KozmosMenuItem
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.kozmosTextStyle
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import java.text.NumberFormat
import java.util.Locale
import com.kozmos.components.kozmosNamedRegion

/**
 * One item of a tree, by a stable [id].
 *
 * @param meta Words about the item, drawn after its name, or under it with
 *   [KozmosTreeMetaPlacement.Below] (GAP-107).
 * @param count A number drawn in a pill after the name: a level's items, a
 *   section's.
 * @param section A section heading (GAP-151): [name] and [count] drawn as a
 *   heading, and [children] the section's items, drawn at the section's own
 *   depth. A section is always open, and never focused, selected or
 *   expanded; TalkBack reads it as a heading.
 * @param disabled The row takes no press and no selection, and focus,
 *   ranges, Ctrl+A and type-ahead pass over it; TalkBack reads it as
 *   disabled.
 * @param icon What kind of thing the item is, drawn 16 before its name, in
 *   grey; left out, a folder for an item with [children] and a file for one
 *   without, as React's, and null for none. Decoration to TalkBack, which
 *   reads the name. A section draws none.
 * @param checkDisabled In a checkable tree, a row whose check cannot be
 *   changed, but which opens and takes focus as any row does (GAP-533): a
 *   client that already has a role, whose sites can still be checked. Its box
 *   is drawn disabled, and TalkBack hears its check and that it is off. A
 *   press, Space and Enter open and close it instead, and neither a parent's
 *   mixed state nor the checking of its rows counts it. Say why in [meta].
 *   [disabled] closes the whole row.
 */
data class KozmosTreeNode(
    val id: String,
    val name: String,
    val children: List<KozmosTreeNode> = emptyList(),
    val meta: String? = null,
    val count: Int? = null,
    val section: Boolean = false,
    val disabled: Boolean = false,
    val icon: ImageVector? = if (children.isEmpty()) KozmosPointrIcons.File01 else KozmosPointrIcons.Folder,
    val checkDisabled: Boolean = false
)

/** Whether a checkable tree's reader can check this row. */
private val KozmosTreeNode.canCheck: Boolean get() = !section && !disabled && !checkDisabled

/**
 * How close a tree's section headings are. Its rows are 44 at either density,
 * a finger's target (GAP-313): React's are 32 and 40 under a mouse alone.
 */
enum class KozmosTreeDensity {
    Default,
    Compact
}

/** How many rows a tree's selection holds: one, or a set with ranges. */
enum class KozmosTreeSelectionMode {
    Single,
    Multiple
}

/** Where a row's meta is drawn: after its name, or on a line under it (GAP-107). */
enum class KozmosTreeMetaPlacement {
    Inline,
    Below
}

/**
 * How a checkable tree's checks on a row and the rows under it go together
 * (GAP-277).
 */
enum class KozmosTreeCheckRule {
    /** A row and the rows above or below it are never checked together: checking a client clears its sites, and checking a site its client. */
    Exclusive,
    /** Every row's check is its own. */
    Independent
}

/**
 * How a selected row's fill is drawn (GAP-217, decision 196), as React's
 * `rowFill`: [Inset], a pill on the control radius across the tree's own
 * width, for a navigation tree; [Band], a square fill across the row and its
 * bleed, for a list of records such as the Dashboard's Map Content tree.
 */
enum class KozmosTreeRowFill {
    Inset,
    Band
}

/** When a row's actions show (GAP-467), React's `actionsVisibility`. */
enum class KozmosTreeActionsVisibility {
    /**
     * On the row that is selected, has the keyboard's focus or is under a
     * pointer. Hidden, they keep their room and TalkBack still finds them,
     * and a press there is the row's.
     */
    Auto,

    /** Always: a phone has no pointer to show them under. */
    Always
}

/** Where a row's disclosure is drawn: before its name, or at its end (GAP-277). */
enum class KozmosTreeDisclosurePosition {
    Start,
    End
}

/**
 * The words TalkBack hears of a tree's rows (GAP-644), for an app in another
 * language, as SwiftUI's. Given, they are said on every row: a check, whether
 * a parent is open, and the names of the actions that open and close it.
 * Without them a parent says its own in English, "Not checked, Collapsed", and
 * any other row what Android says of a checkbox, in the phone's language.
 *
 * @param mixed A parent with only some of what is under it checked.
 * @param checkDisabled A row whose check is off ([KozmosTreeNode.checkDisabled]).
 * @param expand TalkBack's action on a closed parent, and [collapse] on an open one.
 * @param selected A selected row: "Selected, Expanded" on a parent. SwiftUI
 *   has none, as VoiceOver says it by itself.
 * @param showMenu TalkBack's long press on a row of a tree with a
 *   `contextMenu`: "Double-tap and hold to show menu". "Show menu" where a
 *   tree is given none of these words.
 */
data class KozmosTreeStateLabels(
    val checked: String = "Checked",
    val unchecked: String = "Unchecked",
    val mixed: String = "Mixed",
    val checkDisabled: String = "Cannot be changed",
    val expanded: String = "Expanded",
    val collapsed: String = "Collapsed",
    val expand: String = "Expand",
    val collapse: String = "Collapse",
    val selected: String = "Selected",
    val showMenu: String = "Show menu"
) {
    internal fun of(check: ToggleableState): String = when (check) {
        ToggleableState.On -> checked
        ToggleableState.Off -> unchecked
        ToggleableState.Indeterminate -> mixed
    }
}

/** What a tree given no words of its own says of a parent, as TalkBack says a checkbox's check in English. */
private val TreeStateWords = KozmosTreeStateLabels(unchecked = "Not checked", mixed = "Partially checked", checkDisabled = "Disabled")

/**
 * A tree of [data], one lazy list over its visible rows: only the rows on
 * screen are composed, so a tree of thousands of items (Pointr Cloud's Map
 * Content, 13,031) scrolls as a short one does. Give it a height. Which
 * nodes are open is the tree's, by id, so a row scrolled away and back
 * keeps it.
 *
 * [divided] draws a 1dp stroke in the border role under every row and sets an
 * open parent row on a surface of its own, background 50 (GAP-201): a tree of
 * records, as Pointr Cloud's Map Content tree draws its buildings and levels,
 * rather than a navigation tree. The stroke is under the row, outside its
 * height, so a divided row is a dp taller. [bleed] takes the stroke and the
 * open row's surface that far past the tree on each side, to the panel's
 * edges, while the rows stay where they are: the panel's own padding, 16 in a
 * panel. 0 by default, the tree's own edges. A selected row that is a
 * [KozmosTreeRowFill.Band] has a mark in the theme's colour at its start there
 * (GAP-329), 2 wide, as its fill alone hardly shows beside an open row's.
 *
 * Selection is the caller's: [selectedIds], and [onSelectedIdsChange] with
 * the set a press or a key asks for. Without [onSelectedIdsChange] nothing is
 * selected, as before 0.16.0. A tap or a click selects that row alone.
 * [KozmosTreeSelectionMode.Multiple] adds, from a pointer, Ctrl or Meta+click
 * to toggle a row and Shift+click for the range from the last row chosen
 * (Ctrl+Shift adds the range), and from a hardware keyboard Shift+Up/Down
 * and Shift+Home/End for the range to the focused row, Space to toggle,
 * Shift+Space for the range and Ctrl+A for every row. Ranges skip section
 * headings. Up and Down move focus, Right opens a row and Left closes it
 * (mirrored right to left), Enter does what a click does, and typing moves
 * focus to the next row whose name starts with what was typed.
 *
 * [contextMenu], set, gives each row a Kozmos context menu
 * (`KozmosContextMenuArea`): a right click, a long press, the Menu key or
 * Shift+F10, or TalkBack's long-press action on a row focuses it, selects it
 * if it is not selected, and opens the items [contextMenu] gives for it; a
 * picked item goes to [onContextMenuSelect] with the row's node. In a
 * [checkable] tree it leaves the checks as they are.
 *
 * [checkable] draws a checkbox on every row (GAP-277), its checks the
 * [selectedIds] set and [onSelectedIdsChange]: a tap, Space or Enter checks
 * or clears the row; its chevron, Right and Left open and close it. Shift
 * ranges and Ctrl+A do not apply, and closing a parent keeps its rows'
 * checks. [checkRule]
 * [KozmosTreeCheckRule.Exclusive], the default, clears a row's ancestors and
 * descendants as it is checked: a client and its sites are never checked
 * together. [disclosurePosition] [KozmosTreeDisclosurePosition.End] draws the
 * chevron at the row's end. TalkBack reads a checkable row as a checkbox,
 * checked or not.
 *
 * TalkBack reads each row's place as "n of m" among the visible rows, an
 * open or closed parent as "Expanded" or "Collapsed", and a selected row as
 * selected.
 *
 * Which rows are open is the tree's own, kept through a rotation, until
 * [expandedIds] is given (GAP-467): the rows open are then the app's, and a
 * press, a key or TalkBack only asks, with the whole new set in
 * [onExpandedChange]. A set that keeps a parent open keeps the rows under it
 * selected; one that closes it takes them out of a multiple selection.
 * Without [expandedIds], [onExpandedChange] is told what the tree did.
 *
 * [indent] is a level's step in from the one over it. [renderMeta] draws a
 * node's meta where [KozmosTreeNode.meta] has no words for it, a Tag say,
 * where [metaPlacement] puts it, in meta's own size and colour unless it has
 * its own.
 *
 * [renderActions] draws a row's buttons at its end, before a chevron there:
 * `KozmosIconButton`s of [KozmosIconButtonSize.Sm][com.kozmos.components.iconbutton.KozmosIconButtonSize.Sm]
 * stand 44 apart and make the row no taller. A press on one is its own, one
 * between them is no row's, and the tree's keys are not theirs; TalkBack
 * stops at each after its row. [actionsVisibility] says when they show.
 */
@Composable
fun KozmosTree(
    data: List<KozmosTreeNode>,
    modifier: Modifier = Modifier,
    density: KozmosTreeDensity = KozmosTreeDensity.Default,
    divided: Boolean = false,
    bleed: Dp = 0.dp,
    selectionMode: KozmosTreeSelectionMode = KozmosTreeSelectionMode.Single,
    selectedIds: Set<String> = emptySet(),
    onSelectedIdsChange: ((Set<String>) -> Unit)? = null,
    metaPlacement: KozmosTreeMetaPlacement = KozmosTreeMetaPlacement.Inline,
    contextMenu: ((KozmosTreeNode) -> KozmosMenuContent)? = null,
    onContextMenuSelect: (KozmosTreeNode, KozmosMenuItem) -> Unit = { _, _ -> },
    state: LazyListState = rememberLazyListState(),
    checkable: Boolean = false,
    checkRule: KozmosTreeCheckRule = KozmosTreeCheckRule.Exclusive,
    disclosurePosition: KozmosTreeDisclosurePosition = KozmosTreeDisclosurePosition.Start,
    rowFill: KozmosTreeRowFill = KozmosTreeRowFill.Inset,
    // The tree's name, as React's `ariaLabel` (decision 271): give the
    // product's own words, "Map content". Last, so a call by position still
    // compiles.
    label: String = "Tree",
    expandedIds: Set<String>? = null,
    onExpandedChange: ((Set<String>) -> Unit)? = null,
    indent: Dp = TreeIndent,
    renderMeta: (@Composable (KozmosTreeNode) -> Unit)? = null,
    renderActions: (@Composable (KozmosTreeNode) -> Unit)? = null,
    actionsVisibility: KozmosTreeActionsVisibility = KozmosTreeActionsVisibility.Always
) = KozmosTree(
    data, modifier, density, divided, bleed, selectionMode, selectedIds, onSelectedIdsChange,
    metaPlacement, contextMenu, onContextMenuSelect, state, initiallyExpandedIds = emptySet(),
    checkable = checkable, checkRule = checkRule, disclosurePosition = disclosurePosition,
    rowFill = rowFill, label = label, expandedIds = expandedIds, onExpandedChange = onExpandedChange,
    drawing = TreeDrawing(indent, renderMeta, renderActions, actionsVisibility)
)

/**
 * [KozmosTree] with [stateLabels] (GAP-644), what TalkBack says of its rows in
 * the app's own words. A form of its own, which a call takes by naming
 * [stateLabels], so an old call keeps the words it had.
 */
@Composable
fun KozmosTree(
    data: List<KozmosTreeNode>,
    modifier: Modifier = Modifier,
    density: KozmosTreeDensity = KozmosTreeDensity.Default,
    divided: Boolean = false,
    bleed: Dp = 0.dp,
    selectionMode: KozmosTreeSelectionMode = KozmosTreeSelectionMode.Single,
    selectedIds: Set<String> = emptySet(),
    onSelectedIdsChange: ((Set<String>) -> Unit)? = null,
    metaPlacement: KozmosTreeMetaPlacement = KozmosTreeMetaPlacement.Inline,
    contextMenu: ((KozmosTreeNode) -> KozmosMenuContent)? = null,
    onContextMenuSelect: (KozmosTreeNode, KozmosMenuItem) -> Unit = { _, _ -> },
    state: LazyListState = rememberLazyListState(),
    checkable: Boolean = false,
    checkRule: KozmosTreeCheckRule = KozmosTreeCheckRule.Exclusive,
    disclosurePosition: KozmosTreeDisclosurePosition = KozmosTreeDisclosurePosition.Start,
    rowFill: KozmosTreeRowFill = KozmosTreeRowFill.Inset,
    label: String = "Tree",
    expandedIds: Set<String>? = null,
    onExpandedChange: ((Set<String>) -> Unit)? = null,
    indent: Dp = TreeIndent,
    renderMeta: (@Composable (KozmosTreeNode) -> Unit)? = null,
    renderActions: (@Composable (KozmosTreeNode) -> Unit)? = null,
    actionsVisibility: KozmosTreeActionsVisibility = KozmosTreeActionsVisibility.Always,
    stateLabels: KozmosTreeStateLabels
) = KozmosTree(
    data, modifier, density, divided, bleed, selectionMode, selectedIds, onSelectedIdsChange,
    metaPlacement, contextMenu, onContextMenuSelect, state, initiallyExpandedIds = emptySet(),
    checkable = checkable, checkRule = checkRule, disclosurePosition = disclosurePosition,
    rowFill = rowFill, label = label, expandedIds = expandedIds, onExpandedChange = onExpandedChange,
    drawing = TreeDrawing(indent, renderMeta, renderActions, actionsVisibility, labels = stateLabels)
)

/** What a tree's rows are drawn with, beyond their nodes, and the app's words for what TalkBack says of them. */
internal class TreeDrawing(
    val indent: Dp = TreeIndent,
    val meta: (@Composable (KozmosTreeNode) -> Unit)? = null,
    val actions: (@Composable (KozmosTreeNode) -> Unit)? = null,
    val actionsVisibility: KozmosTreeActionsVisibility = KozmosTreeActionsVisibility.Always,
    val choice: TreeChoice? = null,
    val labels: KozmosTreeStateLabels? = null
)

/**
 * A tree that is a field's list (GAP-322): a press on a row is [choose]'s,
 * and a parent opens by its chevron, or, with [leavesOnly], by a press
 * anywhere on it. Its rows are a list's, 12 inside its panel on the marker's
 * corner, each with a check's place at its end; it starts with the selected
 * row in view.
 */
internal class TreeChoice(val leavesOnly: Boolean, val choose: (KozmosTreeNode) -> Unit)

/** A tree with the nodes of [initiallyExpandedIds] open from the start: for tests. */
@Composable
internal fun KozmosTree(
    data: List<KozmosTreeNode>,
    modifier: Modifier = Modifier,
    density: KozmosTreeDensity = KozmosTreeDensity.Default,
    divided: Boolean = false,
    bleed: Dp = 0.dp,
    selectionMode: KozmosTreeSelectionMode = KozmosTreeSelectionMode.Single,
    selectedIds: Set<String> = emptySet(),
    onSelectedIdsChange: ((Set<String>) -> Unit)? = null,
    metaPlacement: KozmosTreeMetaPlacement = KozmosTreeMetaPlacement.Inline,
    contextMenu: ((KozmosTreeNode) -> KozmosMenuContent)? = null,
    onContextMenuSelect: (KozmosTreeNode, KozmosMenuItem) -> Unit = { _, _ -> },
    state: LazyListState = rememberLazyListState(),
    initiallyExpandedIds: Set<String>,
    menuState: KozmosContextMenuState = remember { KozmosContextMenuState() },
    checkable: Boolean = false,
    checkRule: KozmosTreeCheckRule = KozmosTreeCheckRule.Exclusive,
    disclosurePosition: KozmosTreeDisclosurePosition = KozmosTreeDisclosurePosition.Start,
    rowFill: KozmosTreeRowFill = KozmosTreeRowFill.Inset,
    label: String = "Tree",
    expandedIds: Set<String>? = null,
    onExpandedChange: ((Set<String>) -> Unit)? = null,
    drawing: TreeDrawing = TreeDrawing()
) {
    // The bleed reaches past the tree for a divided tree's strokes and
    // surfaces, and for a band's fill (GAP-217).
    val reach = if (divided || rowFill == KozmosTreeRowFill.Band) bleed.coerceAtLeast(0.dp) else 0.dp
    val open = rememberSaveable(stateSaver = KozmosTreeExpandedSaver) { mutableStateOf(initiallyExpandedIds) }
    val tree = remember(open) { KozmosTreeController(open) }
    tree.heldExpanded = expandedIds
    tree.onExpandedChange = onExpandedChange
    tree.scope = rememberCoroutineScope()
    tree.list = state
    // A checkable tree's checks are its selected set (GAP-277), with no
    // ranges and kept through a collapse, as a single tree keeps its row.
    tree.mode = if (checkable) KozmosTreeSelectionMode.Single else selectionMode
    tree.selectedIds = selectedIds
    tree.onSelectedIdsChange = onSelectedIdsChange
    tree.checkable = checkable
    tree.checkRule = checkRule
    tree.data = data
    tree.choice = drawing.choice
    tree.rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    tree.menuState = if (contextMenu != null) menuState else null
    tree.rowHeightPx = with(LocalDensity.current) { kozmosTreeRowHeight(divided).toPx() }
    val rows = remember(data, tree.expanded) { flattenTree(data, tree.expanded) }
    tree.rows = rows
    val itemRows = remember(rows) { rows.count { !it.section } }
    // What the app closed lets go of its rows once it is drawn closed.
    LaunchedEffect(expandedIds) { tree.letGoOfHidden(expandedIds) }
    // Decision 211 (GAP-279): the independent rule's mixed parents.
    val mixedIds = remember(data, selectedIds, checkable, checkRule) {
        if (checkable && checkRule == KozmosTreeCheckRule.Independent) mixedTreeIds(data, selectedIds) else emptySet()
    }

    // A menu opened from any path (a right click, a long press, a key, TalkBack)
    // is the row's it was asked on: focus it, and select it if it is not.
    if (contextMenu != null) {
        LaunchedEffect(menuState) {
            snapshotFlow { menuState.openAt != null }.collect { open ->
                if (!open) return@collect
                val id = tree.contextId
                val row = id?.let { tree.rows.firstOrNull { it.node.id == id } }
                // Asked where no enabled row is, a disabled row or none, the
                // menu closes before a frame draws it.
                if (row == null || row.node.disabled) menuState.openAt = null else tree.chooseForMenu(row.node.id)
            }
        }
    }

    // A field's list opens at its choice, before its panel has faded in.
    if (drawing.choice != null) LaunchedEffect(tree) {
        val chosen = rows.indexOfFirst { it.node.id in selectedIds }
        if (chosen < 0) return@LaunchedEffect
        state.showRow(chosen)
        tree.focus(rows[chosen].node.id)
    }
    val inset = if (drawing.choice == null) 0.dp else KozmosOptionPanelInset

    val list = @Composable { listModifier: Modifier ->
        // Wider than its slot by the bleed on each side, so the strokes and the
        // surface reach the panel's edges; each row takes the bleed back inside.
        LazyColumn(
            state = state,
            modifier = listModifier
                .kozmosTreeBleed(reach)
                .pointerInput(Unit) {
                    awaitPointerEventScope {
                        while (true) {
                            val event = awaitPointerEvent(PointerEventPass.Initial)
                            // Each press starts with no row; the row under it says which.
                            if (event.type == PointerEventType.Press) tree.contextId = null
                        }
                    }
                }
                .semantics { collectionInfo = CollectionInfo(rowCount = itemRows, columnCount = 1) }
                // Named as React's tree is (decision 271).
                .kozmosNamedRegion(label),
            contentPadding = PaddingValues(vertical = inset)
        ) {
            items(rows, key = { it.node.id }, contentType = { if (it.section) 1 else 0 }) { row ->
                if (row.section) {
                    KozmosTreeSectionRow(
                        name = row.node.name,
                        count = row.node.count,
                        depth = row.depth,
                        density = density,
                        modifier = Modifier.padding(horizontal = reach + inset),
                        indent = drawing.indent
                    )
                } else TreeChoiceRow(row, drawing, tree) {
                    TreeRow(
                        node = row.node,
                        depth = row.depth,
                        density = density,
                        divided = divided,
                        bleed = reach,
                        metaPlacement = metaPlacement,
                        expanded = row.node.id in tree.expanded,
                        selected = !checkable && row.node.id in selectedIds,
                        selectable = !checkable && onSelectedIdsChange != null,
                        tree = tree,
                        itemIndex = row.itemIndex,
                        checked = if (checkable) {
                            if (row.node.id in mixedIds) ToggleableState.Indeterminate
                            else ToggleableState(row.node.id in selectedIds)
                        } else null,
                        disclosurePosition = disclosurePosition,
                        rowFill = rowFill,
                        drawing = drawing
                    )
                }
            }
        }
    }

    if (contextMenu == null) {
        list(modifier)
    } else {
        val node = tree.contextId?.let { id -> rows.firstOrNull { it.node.id == id }?.node }
        KozmosContextMenuArea(
            menu = node?.let(contextMenu) ?: KozmosMenuContent(items = emptyList()),
            onItemClick = { item -> node?.let { onContextMenuSelect(it, item) } },
            modifier = modifier.onGloballyPositioned { tree.area = it },
            showMenuLabel = (drawing.labels ?: TreeStateWords).showMenu,
            state = menuState
        ) {
            list(Modifier)
        }
    }
}

/** Whether the row at [index] is whole and clear of the list's own room at each end. */
private fun LazyListState.shows(index: Int): Boolean = layoutInfo.visibleItemsInfo.any {
    it.index == index && it.offset >= 0 && it.offset + it.size <= layoutInfo.viewportEndOffset - layoutInfo.afterContentPadding
}

/** Brings the row at [index] into view, moved the least that shows it from the list's top. */
private suspend fun LazyListState.showRow(index: Int) {
    snapshotFlow { layoutInfo.visibleItemsInfo.isNotEmpty() }.first { it }
    if (shows(index)) return
    scrollToItem(index)
    val row = layoutInfo.visibleItemsInfo.firstOrNull { it.index == index } ?: return
    scrollBy((row.offset + row.size - layoutInfo.viewportEndOffset + layoutInfo.afterContentPadding).toFloat())
}

/**
 * A [row] of a field's list (GAP-322), 12 in from its panel at each side, and
 * the press of its chevron, over the row's own, which chooses it: 44 by 44, to
 * the panel's edge from the words, at each level. For a finger and a pointer
 * alone: Right and Left open and close the row, and TalkBack does on the row.
 * Any other tree's row is as it is.
 */
@Composable
private fun TreeChoiceRow(at: KozmosTreeRow, drawing: TreeDrawing, tree: KozmosTreeController, row: @Composable () -> Unit) {
    val choice = drawing.choice ?: return row()
    Box(Modifier.kozmosKeepsRoom()) {
        Box(Modifier.padding(horizontal = KozmosOptionPanelInset)) { row() }
        if (choice.leavesOnly || at.node.disabled || at.node.children.isEmpty()) return@Box
        val source = remember { MutableInteractionSource() }
        Box(
            Modifier
                .align(Alignment.CenterStart)
                .padding(start = drawing.indent.coerceAtLeast(0.dp) * at.depth)
                .size(TreeRowMinHeight)
                .clearAndSetSemantics { }
                .focusProperties { canFocus = false }
                .clickable(source, indication = null) { tree.toggleExpanded(at.node.id) }
                .padding(start = KozmosOptionPanelInset)
                .clip(KozmosOptionRowShape)
                .indication(source, LocalIndication.current)
                .fillMaxSize()
        )
    }
}

/**
 * The press of a checkable parent's chevron (GAP-647), 44 by 44 round a glyph
 * of 16. The check or the name is 8 from the glyph, and a finger's press is
 * widened to 48, so it stops 2 short of them and goes the rest of the way
 * past the row's edge, or over its indent. What it draws under a press keeps
 * to the row: 8 at each side of the glyph. For a finger and a pointer alone:
 * Right and Left open and close the row, and TalkBack does on the row.
 */
@Composable
private fun TreeChevronPress(atEnd: Boolean, onClick: () -> Unit) {
    val source = remember { MutableInteractionSource() }
    Box(
        Modifier
            .requiredSize(TreeMarkSize + KozmosDimensions.primitivesLayoutSpacing100 * 2, TreeRowMinHeight)
            .clip(RoundedCornerShape(KozmosDimensions.semanticsRadiusMarker))
            .indication(source, LocalIndication.current)
    )
    Box(
        Modifier
            .requiredSize(TreeRowMinHeight)
            .offset(x = if (atEnd) TreeChevronOutward else -TreeChevronOutward)
            .clearAndSetSemantics { }
            .focusProperties { canFocus = false }
            .clickable(source, indication = null, onClick = onClick)
    )
}

/** From the glyph's middle to its press's: 22, less the 8 of the glyph, less the 6 kept on the side of what is beside it. */
private val TreeChevronOutward = 8.dp

/** The check of a field's list, a select's: its place is kept on every row, so no words move as the choice does. */
@Composable
private fun TreeChoiceCheck(chosen: Boolean, enabled: Boolean) {
    Box(Modifier.padding(start = KozmosDimensions.primitivesLayoutSpacing100).size(TreeMarkSize)) {
        if (chosen) Icon(
            imageVector = KozmosPointrIcons.Check,
            contentDescription = null,
            tint = if (enabled) KozmosThemeTokens.primitivesColorsTheme600 else KozmosDisabled.Ink,
            modifier = Modifier.size(TreeMarkSize)
        )
    }
}

/**
 * A row's height, and the 1dp stroke under it when [divided]. A page of PageUp and PageDown is the
 * rows of this height that fit the list, less one.
 */
internal fun kozmosTreeRowHeight(divided: Boolean): Dp = TreeRowMinHeight + if (divided) 1.dp else 0.dp

/** 44 for a finger at either density, as React's row at touch and SwiftUI's (GAP-313). */
private val TreeRowMinHeight = 44.dp

/** A level's step in from the one over it, React's, SwiftUI's and Figma's. */
internal val TreeIndent = 20.dp

/** The room of a row's chevron and of its icon. */
private val TreeMarkSize = KozmosDimensions.primitivesLayoutSizing200

/**
 * The rows the independent rule draws mixed (decision 211, GAP-279): those
 * whose enabled rows below, open or not and past any section, are some but
 * not all checked. A row whose check is off is not counted (GAP-533). One
 * walk over the tree.
 */
internal fun mixedTreeIds(data: List<KozmosTreeNode>, checked: Set<String>): Set<String> {
    val mixed = HashSet<String>()
    // Returns the rows that can be checked at and under each node, and how many are.
    fun walk(node: KozmosTreeNode): Pair<Int, Int> {
        var total = 0
        var on = 0
        for (child in node.children) {
            val (t, c) = walk(child)
            total += t
            on += c
        }
        if (!node.section && on in 1 until total) mixed += node.id
        val self = if (node.canCheck) 1 else 0
        return (total + self) to (on + if (self == 1 && node.id in checked) 1 else 0)
    }
    data.forEach { walk(it) }
    return mixed
}

/** Saves a tree's open ids, so a rotation or a configuration change keeps them open. */
internal val KozmosTreeExpandedSaver: Saver<Set<String>, ArrayList<String>> = Saver(
    save = { ArrayList(it) },
    restore = { it.toSet() }
)

/** One visible row of a flattened tree. */
internal data class KozmosTreeRow(
    val node: KozmosTreeNode,
    val depth: Int,
    val section: Boolean,
    /** Its place among the visible rows that are not headings; -1 for a heading. */
    val itemIndex: Int,
    val parentId: String?
)

/**
 * The rows a tree draws, in order: each node, then, open, its children a
 * level deeper; a section's heading, then its items at the section's depth.
 */
internal fun flattenTree(data: List<KozmosTreeNode>, expanded: Set<String>): List<KozmosTreeRow> {
    val rows = ArrayList<KozmosTreeRow>()
    var items = 0
    fun add(nodes: List<KozmosTreeNode>, depth: Int, parentId: String?) {
        for (node in nodes) {
            if (node.section) {
                rows += KozmosTreeRow(node, depth, true, -1, parentId)
                add(node.children, depth, parentId)
            } else {
                rows += KozmosTreeRow(node, depth, false, items++, parentId)
                if (node.children.isNotEmpty() && node.id in expanded) add(node.children, depth + 1, node.id)
            }
        }
    }
    add(data, 0, null)
    return rows
}

/**
 * The ids from [from] to [to] in [order], both included, either way round;
 * just [to] if [from] is not there.
 */
internal fun treeRange(order: List<String>, from: String, to: String): Set<String> {
    val a = order.indexOf(from)
    val b = order.indexOf(to)
    if (b < 0) return emptySet()
    if (a < 0) return setOf(to)
    return order.subList(minOf(a, b), maxOf(a, b) + 1).toCollection(LinkedHashSet())
}

/**
 * [checked] with [id] checked or cleared (GAP-277). Checked under
 * [KozmosTreeCheckRule.Exclusive], the rows above it and below it are
 * cleared, open or not, past any section: a client and its sites are never
 * checked together. A check the reader cannot change stays as the app has it
 * (GAP-533).
 */
internal fun toggleTreeCheck(
    id: String,
    data: List<KozmosTreeNode>,
    checked: Set<String>,
    rule: KozmosTreeCheckRule
): Set<String> {
    if (rule == KozmosTreeCheckRule.Independent) {
        // Decision 211 (GAP-279): a mixed parent's check takes every enabled
        // row below it; a checked parent's uncheck clears them.
        val below = findTreeNode(data, id)?.let(::enabledTreeDescendantIds).orEmpty()
        return when (treeCheckState(id, data, checked, rule)) {
            ToggleableState.Indeterminate -> LinkedHashSet(checked).apply { add(id); addAll(below) }
            ToggleableState.On -> checked - id - below
            ToggleableState.Off -> checked + id
        }
    }
    if (id in checked) return checked - id
    val next = LinkedHashSet(checked)
    next += id
    fun path(nodes: List<KozmosTreeNode>): List<KozmosTreeNode>? {
        for (node in nodes) {
            if (node.id == id) return listOf(node)
            path(node.children)?.let { return listOf(node) + it }
        }
        return null
    }
    val found = path(data) ?: return next
    found.dropLast(1).filter { !it.section && !it.checkDisabled }.forEach { next -= it.id }
    clearBelow(found.last(), next)
    return next
}

/**
 * A checkable row's check as drawn and heard (decision 211, GAP-279): under
 * [KozmosTreeCheckRule.Independent], a row whose enabled rows below it (open
 * or not, past any section) are some but not all checked is
 * [ToggleableState.Indeterminate]; otherwise it is its own check. The
 * exclusive rule is never mixed.
 */
internal fun treeCheckState(
    id: String,
    data: List<KozmosTreeNode>,
    checked: Set<String>,
    rule: KozmosTreeCheckRule
): ToggleableState {
    if (rule == KozmosTreeCheckRule.Independent) {
        val below = findTreeNode(data, id)?.let(::enabledTreeDescendantIds).orEmpty()
        val count = below.count { it in checked }
        if (count in 1 until below.size) return ToggleableState.Indeterminate
    }
    return ToggleableState(id in checked)
}

private fun findTreeNode(nodes: List<KozmosTreeNode>, id: String): KozmosTreeNode? {
    for (node in nodes) {
        if (node.id == id) return node
        findTreeNode(node.children, id)?.let { return it }
    }
    return null
}

/** The rows under [node] that can be checked, open or not, walking through sections. */
private fun enabledTreeDescendantIds(node: KozmosTreeNode): Set<String> {
    val ids = LinkedHashSet<String>()
    fun walk(children: List<KozmosTreeNode>) {
        for (child in children) {
            if (child.canCheck) ids += child.id
            walk(child.children)
        }
    }
    walk(node.children)
    return ids
}

private fun clearBelow(node: KozmosTreeNode, from: MutableSet<String>) {
    node.children.forEach { if (!it.checkDisabled) from -= it.id; clearBelow(it, from) }
}

/** What a tree's rows share: which are open, the selection's anchor, focus, the menu's row. */
internal class KozmosTreeController(private val open: MutableState<Set<String>>) {
    constructor(initiallyExpanded: Set<String>) : this(mutableStateOf(initiallyExpanded))

    /** The open nodes, by id: the app's while it holds them (GAP-467), else the tree's, saved with the screen, so a rotation keeps them. */
    val expanded: Set<String> get() = heldExpanded ?: open.value
    var heldExpanded: Set<String>? = null
    var onExpandedChange: ((Set<String>) -> Unit)? = null
    private var drawnHeld: Set<String>? = null

    /** Opens and closes to [ids], or asks the app that holds them to. */
    private fun expand(ids: Set<String>) {
        if (ids == expanded) return
        if (heldExpanded == null) open.value = ids
        onExpandedChange?.invoke(ids)
    }

    /**
     * Takes the rows under what the app has closed out of a multiple
     * selection, as React does once the collapse has taken effect: a set that
     * kept the parent open kept its rows.
     */
    fun letGoOfHidden(held: Set<String>?) {
        val closed = drawnHeld?.let { it - held.orEmpty() }.orEmpty()
        drawnHeld = held
        if (held == null || closed.isEmpty() || mode != KozmosTreeSelectionMode.Multiple) return
        val hidden = HashSet<String>()
        closed.forEach { id -> findTreeNode(data, id)?.let { collectAll(it, hidden) } }
        rows.forEach { hidden -= it.node.id }
        val kept = selectedIds - hidden
        if (kept.size != selectedIds.size) select(kept)
        if (anchorId in hidden) anchorId = null
    }

    var rows: List<KozmosTreeRow> = emptyList()
    var mode = KozmosTreeSelectionMode.Single
    var selectedIds: Set<String> = emptySet()
    var onSelectedIdsChange: ((Set<String>) -> Unit)? = null
    /** A checkable tree (GAP-277): its rule, and the whole tree the rule reads. */
    var checkable = false
    var checkRule = KozmosTreeCheckRule.Exclusive
    var data: List<KozmosTreeNode> = emptyList()
    var choice: TreeChoice? = null
    var anchorId: String? = null
    var rtl = false
    var scope: kotlinx.coroutines.CoroutineScope? = null
    var list: LazyListState? = null
    /** The row focus is moving to; it takes focus once it is composed. */
    var pendingFocusId by mutableStateOf<String?>(null)
    var focusedId: String? = null
    /** The row the context menu was last asked on. */
    var contextId by mutableStateOf<String?>(null)
    var menuState: KozmosContextMenuState? = null
    var area: LayoutCoordinates? = null
    /** A row's height for the tree's density, with its stroke when divided: what a page counts. */
    var rowHeightPx = 0f
    private var typed = ""
    private var typedAt = 0L

    /** The rows focus, ranges, Ctrl+A and type-ahead reach: visible, not headings, not disabled. */
    private val enabledRows: List<KozmosTreeRow> get() = rows.filter { !it.section && !it.node.disabled }
    private val order: List<String> get() = enabledRows.map { it.node.id }

    fun toggleExpanded(id: String) = setExpanded(id, id !in expanded)

    /**
     * Opens or closes [id]. Closing it takes its descendants, now hidden, out
     * of the selection: [selection], or the current one, trimmed, is handed
     * on once. While the app holds what is open, it is asked, and they go once
     * it has closed the row ([letGoOfHidden]).
     */
    fun setExpanded(id: String, open: Boolean, selection: Set<String>? = null) {
        if (heldExpanded != null) {
            expand(if (open) expanded + id else expanded - id)
            selection?.let(::select)
        } else if (!open) {
            val hidden = HashSet<String>()
            fun collect(node: KozmosTreeNode) = node.children.forEach { hidden += it.id; collectAll(it, hidden) }
            rows.firstOrNull { it.node.id == id }?.node?.let(::collect)
            expand(expanded - id)
            val base = selection ?: selectedIds
            // Multiple, the hidden rows leave the selection; single, the one
            // selected row stays selected out of sight.
            val trimmed = if (mode == KozmosTreeSelectionMode.Multiple) base - hidden else base
            if (selection != null || trimmed.size != base.size) select(trimmed)
            if (anchorId in hidden) anchorId = id
        } else {
            expand(expanded + id)
            selection?.let(::select)
        }
    }

    private fun collectAll(node: KozmosTreeNode, into: MutableSet<String>) {
        node.children.forEach { into += it.id; collectAll(it, into) }
    }

    private fun select(ids: Set<String>) {
        val change = onSelectedIdsChange ?: return
        // Kept here too, so keys pressed before the caller recomposes build on it.
        selectedIds = ids
        change(ids)
    }

    /** Checks or clears [row] by the tree's rule (GAP-277), or opens one whose check is off. */
    fun toggleCheck(row: KozmosTreeNode) {
        if (!checkable || row.disabled || row.section) return
        // What would check a row opens one whose check is off (GAP-533).
        if (row.checkDisabled) {
            if (row.children.isNotEmpty()) toggleExpanded(row.id)
            return
        }
        anchorId = row.id
        select(toggleTreeCheck(row.id, data, selectedIds, checkRule))
    }

    /** A press, with the keyboard modifiers held. */
    fun click(row: KozmosTreeNode, shift: Boolean, toggle: Boolean) {
        if (row.disabled) return
        // A checkable row's press checks or clears it; its chevron opens it.
        if (checkable) return toggleCheck(row)
        val id = row.id
        choice?.let { return if (it.leavesOnly && row.children.isNotEmpty()) toggleExpanded(id) else it.choose(row) }
        if (mode == KozmosTreeSelectionMode.Multiple && (shift || toggle)) {
            if (shift) {
                val range = treeRange(order, anchorId ?: id, id)
                select(if (toggle) selectedIds + range else range)
            } else {
                select(if (id in selectedIds) selectedIds - id else selectedIds + id)
                anchorId = id
            }
            return
        }
        anchorId = id
        if (row.children.isNotEmpty()) setExpanded(id, id !in expanded, setOf(id)) else select(setOf(id))
    }

    /** The row a menu was opened on: focused, and selected if it is not, but not checked. */
    fun chooseForMenu(id: String) {
        if (rows.firstOrNull { it.node.id == id }?.node?.disabled == true) return
        // A checkable tree's selection is its checks, which its menu leaves as they are.
        if (!checkable && id !in selectedIds) {
            select(setOf(id))
            anchorId = id
        }
        if (focusedId != id) focus(id)
    }

    /** Moves focus to [id], scrolling it into the list first if it is not composed. */
    fun focus(id: String) {
        val index = rows.indexOfFirst { it.node.id == id }
        if (index < 0) return
        val state = list
        if (state != null && state.layoutInfo.visibleItemsInfo.none { it.index == index }) {
            scope?.launch { state.scrollToItem(index) }
        }
        pendingFocusId = id
    }

    fun onKey(row: KozmosTreeNode, event: KeyEvent): Boolean {
        if (event.type != KeyEventType.KeyDown) return false
        val ids = order
        val at = ids.indexOf(row.id)
        if (at < 0) return false
        val multiple = mode == KozmosTreeSelectionMode.Multiple
        val command = event.isCtrlPressed || event.isMetaPressed
        fun moveTo(target: Int): Boolean {
            val id = ids.getOrNull(target.coerceIn(0, ids.lastIndex)) ?: return true
            if (event.isShiftPressed && multiple) {
                // The range runs from where it started, and grows or shrinks from there.
                val anchor = anchorId ?: row.id
                anchorId = anchor
                select(treeRange(ids, anchor, id))
            } else {
                anchorId = id
            }
            if (id != row.id) focus(id)
            return true
        }
        // A page, as on every platform: the rows of this density (and its
        // stroke, divided) that fit the list's height, less one.
        val viewport = list?.layoutInfo?.let { it.viewportEndOffset - it.viewportStartOffset } ?: 0
        val page = if (rowHeightPx > 0f) maxOf(1, (viewport / rowHeightPx).toInt() - 1) else 1
        val open = if (rtl) Key.DirectionLeft else Key.DirectionRight
        val close = if (rtl) Key.DirectionRight else Key.DirectionLeft
        if (event.typedChar() == '*' || event.key == Key.NumPadMultiply) {
            if (command || event.isAltPressed) return false
            // Every sibling of the focused row that has children opens (APG).
            val here = rows.firstOrNull { it.node.id == row.id } ?: return true
            val siblings = rows.filter { !it.section && it.parentId == here.parentId && it.depth == here.depth }
            expand(expanded + siblings.filter { it.node.children.isNotEmpty() && !it.node.disabled }.map { it.node.id })
            return true
        }
        return when (event.key) {
            Key.DirectionDown -> moveTo(at + 1)
            Key.DirectionUp -> moveTo(at - 1)
            Key.PageDown -> moveTo(at + page)
            Key.PageUp -> moveTo(at - page)
            Key.MoveHome -> moveTo(0)
            Key.MoveEnd -> moveTo(ids.lastIndex)
            open -> {
                if (row.children.isNotEmpty()) {
                    if (row.id !in expanded) setExpanded(row.id, true) else moveTo(at + 1)
                }
                true
            }
            close -> {
                if (row.children.isNotEmpty() && row.id in expanded) {
                    setExpanded(row.id, false)
                } else {
                    rows.firstOrNull { it.node.id == row.id }?.parentId?.let { parent ->
                        // The range starts again from the parent, as on React and SwiftUI.
                        anchorId = parent
                        focus(parent)
                    }
                }
                true
            }
            Key.Spacebar -> {
                when {
                    // A space inside a typed name is typed (APG).
                    typed.isNotEmpty() && System.currentTimeMillis() - typedAt <= 500 -> typeAhead(row, event)
                    checkable -> toggleCheck(row)
                    !multiple -> click(row, shift = false, toggle = false)
                    event.isShiftPressed -> select(treeRange(ids, anchorId ?: row.id, row.id))
                    else -> click(row, shift = false, toggle = true)
                }
                true
            }
            Key.Enter, Key.NumPadEnter -> {
                click(row, shift = false, toggle = false)
                true
            }
            Key.A -> if (command && multiple) {
                select(ids.toCollection(LinkedHashSet()))
                true
            } else typeAhead(row, event)
            Key.Menu, Key.F10 -> {
                // The menu is the area's to open; it is this row's.
                contextId = row.id
                false
            }
            else -> typeAhead(row, event)
        }
    }

    /**
     * Printable keys move focus to the next row whose name starts with what
     * was typed, as React's Tree does (APG): one letter, or the same letter
     * again, moves on from the focused row, so "p" then "p" reaches the
     * second row starting with p; more letters keep to the focused row while
     * it still matches. Never with Ctrl, Meta or Alt, and never `+`, `-` or
     * `*`.
     */
    private fun typeAhead(row: KozmosTreeNode, event: KeyEvent): Boolean {
        if (event.isCtrlPressed || event.isMetaPressed || event.isAltPressed) return false
        val char = event.typedChar() ?: return false
        if (char < ' ' || char in "+-*") return false
        if (char == ' ' && typed.isEmpty()) return false
        val now = System.currentTimeMillis()
        if (now - typedAt > 500) typed = ""
        typedAt = now
        typed += char.lowercaseChar()
        val visible = enabledRows
        if (visible.isEmpty()) return false
        val at = visible.indexOfFirst { it.node.id == row.id }
        val repeated = typed.all { it == typed[0] }
        val search = if (repeated) typed.substring(0, 1) else typed
        val start = if (repeated) at + 1 else at
        val found = visible.indices.map { visible[(start + it).mod(visible.size)] }
            .firstOrNull { it.node.name.lowercase().startsWith(search) }
        // Nothing matches: the key is not the tree's, and goes on to the host.
        found ?: return false
        anchorId = found.node.id
        if (found.node.id != row.id) focus(found.node.id)
        return true
    }

    /** Where a row starts in the menu's area, for TalkBack's long press on it. */
    fun startOf(coordinates: LayoutCoordinates): IntOffset {
        val area = area ?: return IntOffset.Zero
        if (!area.isAttached || !coordinates.isAttached) return IntOffset.Zero
        val at = area.localPositionOf(coordinates, Offset.Zero)
        return IntOffset((at.x + if (rtl) coordinates.size.width else 0).toInt(), at.y.toInt())
    }
}

/**
 * The character a key types, or null for none. Where the device has no key
 * character map (a host without one, as layoutlib), read from the key code.
 */
private fun KeyEvent.typedChar(): Char? {
    val code = try {
        utf16CodePoint
    } catch (unavailable: RuntimeException) {
        val key = nativeKeyEvent.keyCode
        when (key) {
            in android.view.KeyEvent.KEYCODE_A..android.view.KeyEvent.KEYCODE_Z ->
                'a'.code + key - android.view.KeyEvent.KEYCODE_A
            in android.view.KeyEvent.KEYCODE_0..android.view.KeyEvent.KEYCODE_9 ->
                '0'.code + key - android.view.KeyEvent.KEYCODE_0
            android.view.KeyEvent.KEYCODE_SPACE -> ' '.code
            android.view.KeyEvent.KEYCODE_STAR, android.view.KeyEvent.KEYCODE_NUMPAD_MULTIPLY -> '*'.code
            android.view.KeyEvent.KEYCODE_PLUS, android.view.KeyEvent.KEYCODE_NUMPAD_ADD -> '+'.code
            android.view.KeyEvent.KEYCODE_MINUS, android.view.KeyEvent.KEYCODE_NUMPAD_SUBTRACT -> '-'.code
            else -> 0
        }
    }
    return if (code == 0) null else code.toChar()
}

/** Lays the tree out [bleed] wider on each side than its slot, centred on it. */
private fun Modifier.kozmosTreeBleed(bleed: Dp): Modifier =
    if (bleed <= 0.dp) this else layout { measurable, constraints ->
        val extra = bleed.roundToPx() * 2
        val wide = constraints.copy(
            minWidth = (constraints.minWidth + extra).coerceAtMost(Constraints.Infinity),
            maxWidth = if (constraints.hasBoundedWidth) constraints.maxWidth + extra else Constraints.Infinity
        )
        val placeable = measurable.measure(wide)
        val width = (placeable.width - extra).coerceAtLeast(0)
        layout(width, placeable.height) { placeable.placeRelative(-extra / 2, 0) }
    }

/**
 * One node and, open, its children, drawn as rows in a column: for a tree a
 * screen composes itself. [KozmosTree] draws its rows lazily instead.
 *
 * [checked], set, draws the item's checkbox and makes its row a checkbox to
 * TalkBack (GAP-277): a tap calls [onCheckedChange] with the other state,
 * and its chevron opens it. [disclosurePosition] is its rows' and its
 * children's.
 *
 * [expandedIds], [onExpandedChange], [indent], [renderMeta], [renderActions]
 * and [actionsVisibility] are [KozmosTree]'s, for this item and the rows
 * under it (GAP-467).
 */
@Composable
fun KozmosTreeItem(
    item: KozmosTreeNode,
    depth: Int,
    density: KozmosTreeDensity = KozmosTreeDensity.Default,
    divided: Boolean = false,
    bleed: Dp = 0.dp,
    metaPlacement: KozmosTreeMetaPlacement = KozmosTreeMetaPlacement.Inline,
    checked: Boolean? = null,
    onCheckedChange: ((Boolean) -> Unit)? = null,
    disclosurePosition: KozmosTreeDisclosurePosition = KozmosTreeDisclosurePosition.Start,
    mixed: Boolean = false,
    rowFill: KozmosTreeRowFill = KozmosTreeRowFill.Inset,
    expandedIds: Set<String>? = null,
    onExpandedChange: ((Set<String>) -> Unit)? = null,
    indent: Dp = TreeIndent,
    renderMeta: (@Composable (KozmosTreeNode) -> Unit)? = null,
    renderActions: (@Composable (KozmosTreeNode) -> Unit)? = null,
    actionsVisibility: KozmosTreeActionsVisibility = KozmosTreeActionsVisibility.Always
) = OwnTreeItem(
    item, depth, density, divided, bleed, metaPlacement, checked, onCheckedChange, disclosurePosition, mixed, rowFill,
    expandedIds, onExpandedChange, TreeDrawing(indent, renderMeta, renderActions, actionsVisibility)
)

/** [KozmosTreeItem] with [stateLabels] (GAP-644), as [KozmosTree] takes them. */
@Composable
fun KozmosTreeItem(
    item: KozmosTreeNode,
    depth: Int,
    density: KozmosTreeDensity = KozmosTreeDensity.Default,
    divided: Boolean = false,
    bleed: Dp = 0.dp,
    metaPlacement: KozmosTreeMetaPlacement = KozmosTreeMetaPlacement.Inline,
    checked: Boolean? = null,
    onCheckedChange: ((Boolean) -> Unit)? = null,
    disclosurePosition: KozmosTreeDisclosurePosition = KozmosTreeDisclosurePosition.Start,
    mixed: Boolean = false,
    rowFill: KozmosTreeRowFill = KozmosTreeRowFill.Inset,
    expandedIds: Set<String>? = null,
    onExpandedChange: ((Set<String>) -> Unit)? = null,
    indent: Dp = TreeIndent,
    renderMeta: (@Composable (KozmosTreeNode) -> Unit)? = null,
    renderActions: (@Composable (KozmosTreeNode) -> Unit)? = null,
    actionsVisibility: KozmosTreeActionsVisibility = KozmosTreeActionsVisibility.Always,
    stateLabels: KozmosTreeStateLabels
) = OwnTreeItem(
    item, depth, density, divided, bleed, metaPlacement, checked, onCheckedChange, disclosurePosition, mixed, rowFill,
    expandedIds, onExpandedChange, TreeDrawing(indent, renderMeta, renderActions, actionsVisibility, labels = stateLabels)
)

@Composable
private fun OwnTreeItem(
    item: KozmosTreeNode,
    depth: Int,
    density: KozmosTreeDensity,
    divided: Boolean,
    bleed: Dp,
    metaPlacement: KozmosTreeMetaPlacement,
    checked: Boolean?,
    onCheckedChange: ((Boolean) -> Unit)?,
    disclosurePosition: KozmosTreeDisclosurePosition,
    mixed: Boolean,
    rowFill: KozmosTreeRowFill,
    expandedIds: Set<String>?,
    onExpandedChange: ((Set<String>) -> Unit)?,
    drawing: TreeDrawing
) {
    // Told of what opens, and holding nothing, the app needs one set of all the rows here.
    var own by rememberSaveable(stateSaver = KozmosTreeExpandedSaver) { mutableStateOf(emptySet()) }
    val held = expandedIds ?: own.takeIf { onExpandedChange != null }
    KozmosTreeItem(
        item, depth, density, divided, bleed, initiallyExpandedIds = emptySet(), metaPlacement = metaPlacement,
        checked = checked, onCheckedChange = onCheckedChange, disclosurePosition = disclosurePosition,
        mixed = mixed, rowFill = rowFill, heldExpanded = held,
        onExpandedChange = { ids ->
            if (expandedIds == null) own = ids
            onExpandedChange?.invoke(ids)
        },
        drawing = drawing
    )
}

@Composable
internal fun KozmosTreeItem(
    item: KozmosTreeNode,
    depth: Int,
    density: KozmosTreeDensity,
    divided: Boolean,
    bleed: Dp,
    initiallyExpandedIds: Set<String>,
    metaPlacement: KozmosTreeMetaPlacement = KozmosTreeMetaPlacement.Inline,
    checked: Boolean? = null,
    onCheckedChange: ((Boolean) -> Unit)? = null,
    disclosurePosition: KozmosTreeDisclosurePosition = KozmosTreeDisclosurePosition.Start,
    mixed: Boolean = false,
    rowFill: KozmosTreeRowFill = KozmosTreeRowFill.Inset,
    heldExpanded: Set<String>? = null,
    onExpandedChange: (Set<String>) -> Unit = {},
    drawing: TreeDrawing = TreeDrawing()
) {
    if (item.section) {
        Column {
            KozmosTreeSectionRow(item.name, Modifier.padding(horizontal = bleed), item.count, depth, density, drawing.indent)
            item.children.forEach { child ->
                KozmosTreeItem(child, depth, density, divided, bleed, initiallyExpandedIds, metaPlacement,
                    disclosurePosition = disclosurePosition, rowFill = rowFill, heldExpanded = heldExpanded,
                    onExpandedChange = onExpandedChange, drawing = drawing)
            }
        }
        return
    }
    var ownExpanded by remember { mutableStateOf(item.id in initiallyExpandedIds) }
    val isExpanded = heldExpanded?.contains(item.id) ?: ownExpanded
    Column {
        TreeRow(
            node = item,
            depth = depth,
            density = density,
            divided = divided,
            bleed = bleed,
            metaPlacement = metaPlacement,
            expanded = isExpanded,
            selected = false,
            selectable = false,
            tree = null,
            itemIndex = -1,
            onToggle = {
                if (heldExpanded == null) ownExpanded = !ownExpanded
                else onExpandedChange(if (isExpanded) heldExpanded - item.id else heldExpanded + item.id)
            },
            checked = checked?.let { if (mixed) ToggleableState.Indeterminate else ToggleableState(it) },
            disclosurePosition = disclosurePosition,
            // A mixed row, as an unchecked one, checks.
            onCheck = checked?.let { now -> { onCheckedChange?.invoke(mixed || !now) } },
            rowFill = rowFill,
            drawing = drawing
        )
        val animationsOn = rememberKozmosAnimationsOn()
        AnimatedVisibility(
            visible = isExpanded,
            enter = if (animationsOn) fadeIn() + expandVertically() else EnterTransition.None,
            exit = if (animationsOn) shrinkVertically() + fadeOut() else ExitTransition.None
        ) {
            Column {
                item.children.forEach { child ->
                    KozmosTreeItem(child, depth + 1, density, divided, bleed, initiallyExpandedIds, metaPlacement,
                        disclosurePosition = disclosurePosition, rowFill = rowFill, heldExpanded = heldExpanded,
                        onExpandedChange = onExpandedChange, drawing = drawing)
                }
            }
        }
    }
}

/**
 * A section heading (GAP-151): [name] in the theme's colour, 11sp medium,
 * with [count] in a pill after it. It takes no indent of its own beyond
 * [depth]'s steps of [indent], draws no stroke and no surface, and TalkBack
 * reads it as a heading.
 */
@Composable
fun KozmosTreeSectionRow(
    name: String,
    modifier: Modifier = Modifier,
    count: Int? = null,
    depth: Int = 0,
    density: KozmosTreeDensity = KozmosTreeDensity.Default,
    indent: Dp = TreeIndent
) {
    val format = rememberTreeCountFormat()
    // TalkBack reads the name and the count as the locale writes it: "POI, 3,257".
    val label = if (count == null) name else "$name, ${format.format(count)}"
    Row(
        verticalAlignment = Alignment.CenterVertically,
        modifier = modifier
            .fillMaxWidth()
            .heightIn(min = if (density == KozmosTreeDensity.Compact) 24.dp else 32.dp)
            .clearAndSetSemantics {
                heading()
                contentDescription = label
            }
            .padding(horizontal = KozmosDimensions.primitivesLayoutSpacing100)
    ) {
        Spacer(modifier = Modifier.width(indent.coerceAtLeast(0.dp) * depth))
        Text(
            text = name,
            style = kozmosTextStyle(11.sp),
            fontWeight = FontWeight.Medium,
            color = KozmosThemeTokens.primitivesColorsTheme600,
            modifier = Modifier.weight(1f, fill = false)
        )
        if (count != null) {
            TreeCount(count, Modifier.padding(start = KozmosDimensions.primitivesLayoutSpacing75))
        }
    }
}

/** Counts as the app's language writes them: 13,031 in English, 13.031 in German. */
@Composable
private fun rememberTreeCountFormat(): NumberFormat {
    val locale = LocalConfiguration.current.locales[0] ?: Locale.getDefault()
    return remember(locale) { NumberFormat.getIntegerInstance(locale) }
}

/**
 * A count, in a pill, grouped as the app's language writes it: a row's and a
 * section heading's. Internal for the tests, which read what it draws (a
 * heading's words are cleared for TalkBack, which reads its name).
 */
@Composable
internal fun TreeCount(count: Int, modifier: Modifier = Modifier, enabled: Boolean = true) {
    val format = rememberTreeCountFormat()
    val shape = RoundedCornerShape(percent = 50)
    Box(
        contentAlignment = Alignment.Center,
        modifier = modifier
            .kozmosCountPill(20.dp)
            .background(KozmosThemeTokens.primitivesColorsBackground100, shape)
            .border(1.dp, KozmosThemeTokens.semanticsBorderSubtle, shape)
            .padding(horizontal = KozmosDimensions.primitivesLayoutSpacing75)
    ) {
        Text(
            text = format.format(count),
            style = kozmosTextStyle(12.sp),
            fontWeight = FontWeight.Medium,
            color = if (enabled) KozmosInk.Default else KozmosDisabled.Ink,
            maxLines = 1
        )
    }
}

/** What a press held, Shift, and Ctrl or Meta, and whether the row itself has the keyboard. */
private class TreePress {
    var shift = false
    var toggle = false
    var focused = false
    var coordinates: LayoutCoordinates? = null
}

@Composable
private fun TreeRow(
    node: KozmosTreeNode,
    depth: Int,
    density: KozmosTreeDensity,
    divided: Boolean,
    bleed: Dp,
    metaPlacement: KozmosTreeMetaPlacement,
    expanded: Boolean,
    selected: Boolean,
    selectable: Boolean,
    tree: KozmosTreeController?,
    itemIndex: Int,
    onToggle: () -> Unit = {},
    checked: ToggleableState? = null,
    disclosurePosition: KozmosTreeDisclosurePosition = KozmosTreeDisclosurePosition.Start,
    /** A composed checkable row's press; a lazy tree's goes to [tree]. */
    onCheck: (() -> Unit)? = null,
    rowFill: KozmosTreeRowFill = KozmosTreeRowFill.Inset,
    drawing: TreeDrawing = TreeDrawing()
) {
    val hasChildren = node.children.isNotEmpty()
    // Its check is off, and the row is not (GAP-533): a press opens it.
    val checkOff = checked != null && node.checkDisabled && !node.disabled
    // A disabled node's actions are none to TalkBack, its opening and its menu
    // among them: a row that has one says in its state that its check is off.
    val saysOff = checkOff && (hasChildren || tree?.menuState != null)
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    val rotation by animateFloatAsState(
        targetValue = if (expanded) (if (rtl) -90f else 90f) else 0f,
        animationSpec = kozmosMoving(spring()),
        label = "rotation"
    )
    val verticalPadding = if (density == KozmosTreeDensity.Compact) {
        KozmosDimensions.primitivesLayoutSpacing50
    } else {
        KozmosDimensions.primitivesLayoutSpacing75
    }
    val press = remember { TreePress() }
    val focus = remember { FocusRequester() }
    val focusSource = remember { MutableInteractionSource() }
    val currentNode by rememberUpdatedState(node)

    if (tree != null) {
        val wanted = tree.pendingFocusId == node.id
        LaunchedEffect(wanted) {
            if (wanted) {
                focus.requestFocus()
                tree.pendingFocusId = null
            }
        }
    }

    // Actions that come and go (GAP-467) show on the row that is chosen, has the
    // keyboard, on it or in them, or is under a pointer, as React's `auto`.
    val auto = drawing.actions != null && drawing.actionsVisibility == KozmosTreeActionsVisibility.Auto
    var focusWithin by remember { mutableStateOf(false) }
    val hoverSource = remember { MutableInteractionSource() }
    val hovered by hoverSource.collectIsHoveredAsState()

    // GAP-217: a band's selected fill is the row's box, across the bleed;
    // inset, React's `rounded-control`, a pill on the tree's own width,
    // inside the bleed, over the open row's surface.
    val band = rowFill == KozmosTreeRowFill.Band
    val surface = if (divided && hasChildren && expanded) {
        KozmosThemeTokens.primitivesColorsBackground50
    } else Color.Transparent
    val fill = if (selected && band) KozmosThemeTokens.semanticsHoverFill else surface
    // In a field's list a row's corner is every option's, and its press keeps to it.
    val corner = if (drawing.choice == null) RoundedCornerShape(KozmosDimensions.semanticsRadiusControl) else KozmosOptionRowShape
    val pill = (if (drawing.choice == null) Modifier else Modifier.clip(corner))
        .then(if (selected && !band) Modifier.background(KozmosThemeTokens.semanticsHoverFill, corner) else Modifier)

    Row(
        verticalAlignment = Alignment.CenterVertically,
        modifier = Modifier
            .fillMaxWidth()
            // Divided, an open parent sits on a surface of its own and a
            // stroke runs under the row, outside its height (GAP-201). A
            // selected row's stroke is drawn in no colour (decision 207,
            // GAP-250): its fill is the stroke's own colour in dark, and the
            // dp stays, so no row moves when the selection does.
            .then(
                if (divided) Modifier
                    .background(fill)
                    .kozmosTreeRowStroke(
                        if (selected) Color.Transparent else KozmosThemeTokens.semanticsBorderSubtle
                    )
                    .then(if (selected && band) Modifier.kozmosTreeBandMark(KozmosThemeTokens.primitivesColorsTheme600) else Modifier)
                    .padding(horizontal = bleed)
                else if (band) Modifier.background(fill).padding(horizontal = bleed)
                else Modifier.background(fill)
            )
            .then(pill)
            .then(if (auto) Modifier.hoverable(hoverSource).onFocusChanged { focusWithin = it.hasFocus } else Modifier)
            .then(if (tree != null) treeRowInput(node, tree, press, focus, itemIndex, (drawing.labels ?: TreeStateWords).showMenu) else Modifier)
            .semantics {
                if (selectable) this.selected = selected
                // A checkable row is a checkbox to TalkBack (GAP-277).
                if (checked != null) {
                    role = Role.Checkbox
                    toggleableState = checked
                }
                // The app's words are on every row; without them a row says in
                // English only what Android has no state of its own for.
                val own = drawing.labels
                val words = own ?: TreeStateWords
                val parent = hasChildren && !node.disabled
                val states = listOfNotNull(
                    if (checked != null) words.of(checked) else words.selected.takeIf { selectable && selected },
                    words.checkDisabled.takeIf { saysOff },
                    if (!parent) null else if (expanded) words.expanded else words.collapsed
                )
                if (states.isNotEmpty() && (own != null || saysOff || parent)) stateDescription = states.joinToString()
                if (checkOff && !saysOff) disabled()
                if (parent) {
                    if (expanded) collapse(own?.collapse) { tree?.toggleExpanded(node.id) ?: onToggle(); true }
                    else expand(own?.expand) { tree?.toggleExpanded(node.id) ?: onToggle(); true }
                }
            }
            // Disabled, it takes no press, no focus and no selection, and
            // TalkBack reads it as disabled. A long press is the menu area's,
            // which opens the row's menu over its click.
            .then(
                // Nothing to press on a leaf whose check is off, which takes
                // focus, and is read as one, as any row does.
                if (checkOff && !hasChildren) Modifier
                    .semantics(mergeDescendants = true) { }
                    .indication(focusSource, LocalIndication.current)
                    .focusable(interactionSource = focusSource)
                else Modifier.clickable(enabled = !node.disabled) {
                    if (tree != null) {
                        tree.click(currentNode, press.shift, press.toggle)
                        press.shift = false
                        press.toggle = false
                    } else if (checked != null && !checkOff) {
                        onCheck?.invoke()
                    } else if (hasChildren) {
                        onToggle()
                    }
                }
            )
            .heightIn(min = TreeRowMinHeight)
            .padding(vertical = verticalPadding, horizontal = KozmosDimensions.primitivesLayoutSpacing100)
    ) {
        // A disabled row's name and marks are grey; what it sits on is not.
        val ink = if (node.disabled) KozmosDisabled.Ink else KozmosInk.Default
        val muted = if (node.disabled) KozmosDisabled.Ink else KozmosThemeTokens.primitivesColorsForeground400
        Spacer(modifier = Modifier.width(drawing.indent.coerceAtLeast(0.dp) * depth))
        val disclosure = @Composable {
            Box(Modifier.size(TreeMarkSize), contentAlignment = Alignment.Center) {
                if (hasChildren) {
                    // A checkable parent's chevron takes its own press, over
                    // the row's, which checks it (GAP-277).
                    if (checked != null && !node.disabled) TreeChevronPress(atEnd = disclosurePosition == KozmosTreeDisclosurePosition.End) {
                        tree?.toggleExpanded(node.id) ?: onToggle()
                    }
                    Icon(
                        imageVector = KozmosPartMarks.ChevronForward,
                        // The row says Expanded or Collapsed: the chevron is drawing.
                        contentDescription = null,
                        tint = muted,
                        modifier = Modifier.size(TreeMarkSize).rotate(rotation)
                    )
                }
            }
        }
        if (disclosurePosition == KozmosTreeDisclosurePosition.Start) disclosure()
        if (checked != null) {
            TreeCheckBox(
                checked,
                Modifier.padding(
                    start = if (disclosurePosition == KozmosTreeDisclosurePosition.Start) {
                        KozmosDimensions.primitivesLayoutSpacing100
                    } else 0.dp
                ),
                enabled = !node.disabled && !checkOff
            )
        }
        // What is first in the row starts at its padding.
        val gap = KozmosDimensions.primitivesLayoutSpacing100
        val first = disclosurePosition == KozmosTreeDisclosurePosition.End && checked == null
        node.icon?.let { icon ->
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = muted,
                modifier = Modifier.padding(start = if (first) 0.dp else gap).size(TreeMarkSize)
            )
        }
        val meta = node.meta
        Column(
            modifier = Modifier
                .weight(1f)
                .padding(start = if (first && node.icon == null) 0.dp else gap),
            // Words under the name stand clear of it (GAP-505).
            verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing50)
        ) {
            // The count is beside the name, which gives way to it.
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    text = node.name,
                    style = MaterialTheme.typography.bodyMedium,
                    color = ink,
                    modifier = Modifier.weight(1f, fill = false)
                )
                node.count?.let {
                    TreeCount(it, Modifier.padding(start = KozmosDimensions.primitivesLayoutSpacing75), enabled = !node.disabled)
                }
            }
            // Under the name, so the name is never cut for it (GAP-107).
            if (metaPlacement == KozmosTreeMetaPlacement.Below) {
                if (meta != null) TreeMeta(meta, Modifier, enabled = !node.disabled)
                else drawing.meta?.let { TreeOwnMeta(node, it) }
            }
        }
        if (meta != null && metaPlacement == KozmosTreeMetaPlacement.Inline) {
            TreeMeta(meta, Modifier.padding(start = KozmosDimensions.primitivesLayoutSpacing100), enabled = !node.disabled)
        } else if (metaPlacement == KozmosTreeMetaPlacement.Inline) {
            drawing.meta?.let { own -> Box(Modifier.clearIfDrawn(start = KozmosDimensions.primitivesLayoutSpacing100)) { TreeOwnMeta(node, own) } }
        }
        val chevronAtEnd = disclosurePosition == KozmosTreeDisclosurePosition.End
        drawing.actions?.let { actions ->
            TreeActions(
                shown = !auto || selected || focusWithin || hovered,
                beforeChevron = chevronAtEnd,
                room = TreeRowMinHeight - verticalPadding * 2
            ) { actions(node) }
        }
        if (chevronAtEnd) {
            // Actions keep the 8 before it themselves.
            if (drawing.actions == null) Spacer(modifier = Modifier.width(KozmosDimensions.primitivesLayoutSpacing100))
            disclosure()
        }
        if (drawing.choice != null) TreeChoiceCheck(selected, enabled = !node.disabled)
    }
}

/**
 * Checkbox's box (GAP-277), in any of its three states (decision 211,
 * GAP-279): the row is the checkbox TalkBack reads. Internal for the tests.
 */
@Composable
internal fun TreeCheckBox(checked: Boolean, modifier: Modifier = Modifier) =
    TreeCheckBox(ToggleableState(checked), modifier)

@Composable
internal fun TreeCheckBox(state: ToggleableState, modifier: Modifier = Modifier, enabled: Boolean = true) =
    KozmosCheckboxBox(state, modifier, enabled = enabled)

@Composable
private fun TreeMeta(meta: String, modifier: Modifier, enabled: Boolean = true) {
    Text(
        text = meta,
        style = kozmosTextStyle(12.sp),
        color = if (enabled) KozmosThemeTokens.primitivesColorsForeground400 else KozmosDisabled.Ink,
        maxLines = 1,
        overflow = TextOverflow.Ellipsis,
        modifier = modifier
    )
}

/** A node's meta as the app draws it (GAP-467), in meta's own size and colour where it says none. */
@Composable
private fun TreeOwnMeta(node: KozmosTreeNode, meta: @Composable (KozmosTreeNode) -> Unit) = CompositionLocalProvider(
    LocalTextStyle provides kozmosTextStyle(12.sp),
    LocalContentColor provides if (node.disabled) KozmosDisabled.Ink else KozmosThemeTokens.primitivesColorsForeground400
) { meta(node) }

/** [start] clear before what is drawn, and nothing where nothing is. */
private fun Modifier.clearIfDrawn(start: Dp): Modifier = layout { measurable, constraints ->
    val drawn = measurable.measure(constraints.copy(minWidth = 0))
    val before = if (drawn.width == 0) 0 else start.roundToPx()
    layout(drawn.width + before, drawn.height) { drawn.placeRelative(before, 0) }
}

/**
 * A row's actions (GAP-467), at its end. An icon's button has 44 of the
 * row's width, its target, and the next one's follows, as the web's 28 stand
 * 16 apart on touch; anything wider has 8 at each side of it. So the last
 * target ends on the row's edge, past its padding, or at a chevron, 8 from
 * the web's 28. [room] is what the row holds without growing: the targets
 * reach over its padding instead.
 */
@Composable
private fun TreeActions(shown: Boolean, beforeChevron: Boolean, room: Dp, actions: @Composable () -> Unit) {
    val moves = rememberKozmosAnimationsOn()
    val strength by animateFloatAsState(
        targetValue = if (shown) 1f else 0f,
        animationSpec = if (moves) KozmosTransitions.quick() else snap(),
        label = "actions"
    )
    Box(
        Modifier
            .layout { measurable, _ ->
                val drawn = measurable.measure(Constraints())
                val past = if (beforeChevron) 0 else KozmosDimensions.primitivesLayoutSpacing100.roundToPx()
                val height = if (drawn.height <= KozmosCorner.Target.roundToPx()) minOf(drawn.height, room.roundToPx()) else drawn.height
                layout((drawn.width - past).coerceAtLeast(0), height) { drawn.placeRelative(0, (height - drawn.height) / 2) }
            }
            // Never a clear layer, which TalkBack would take for nothing there.
            .graphicsLayer { if (strength > 0f) alpha = strength }
            .drawWithContent { if (strength > 0f) drawContent() }
            // A press between two actions, or on a disabled one, is not the row's.
            .then(
                if (shown) Modifier.pointerInput(Unit) {
                    awaitPointerEventScope {
                        while (true) awaitPointerEvent().changes.forEach { if (it.changedToDown()) it.consume() }
                    }
                } else Modifier
            )
    ) {
        Layout(content = actions) { measurables, constraints ->
            val drawn = measurables.map { it.measure(constraints) }.filter { it.width > 0 }
            val target = KozmosCorner.Button.roundToPx()
            val beside = KozmosDimensions.primitivesLayoutSpacing100.roundToPx() * 2
            val cells = drawn.map { if (it.width <= KozmosCorner.Target.roundToPx()) target else it.width + beside }
            val height = if (drawn.isEmpty()) 0 else maxOf(target, drawn.maxOf { it.height })
            layout(cells.sum(), height) {
                var x = 0
                drawn.forEachIndexed { index, action ->
                    action.placeRelative(x + (cells[index] - action.width) / 2, (height - action.height) / 2)
                    x += cells[index]
                }
            }
        }
        // Hidden, they are not there to a finger: the row under them is.
        if (!shown) Box(Modifier.matchParentSize().pointerInput(Unit) { })
    }
}

/**
 * A lazy tree's row: its keys, the keyboard modifiers of a press, its place
 * in the list for TalkBack, focus, and its context menu.
 */
@Composable
private fun treeRowInput(
    node: KozmosTreeNode,
    tree: KozmosTreeController,
    press: TreePress,
    focus: FocusRequester,
    itemIndex: Int,
    showMenu: String
): Modifier {
    val currentNode by rememberUpdatedState(node)
    val menu = tree.menuState
    return Modifier
        .onGloballyPositioned { press.coordinates = it }
        // Outside the target's own, so it is the one TalkBack is given: its
        // long press opens this row's menu, not the area's.
        .semantics {
            collectionItemInfo = CollectionItemInfo(itemIndex, 1, 0, 1)
            if (menu != null && !currentNode.disabled) {
                onLongClick(label = showMenu) {
                    tree.contextId = currentNode.id
                    menu.openAt = press.coordinates?.let(tree::startOf) ?: IntOffset.Zero
                    true
                }
            }
        }
        // A disabled row is no target: TalkBack offers no menu on it.
        .then(if (menu != null && !node.disabled) Modifier.kozmosContextMenuTarget() else Modifier)
        .pointerInput(Unit) {
            awaitPointerEventScope {
                while (true) {
                    val event = awaitPointerEvent(PointerEventPass.Initial)
                    if (event.type == PointerEventType.Press) {
                        press.shift = event.keyboardModifiers.isShiftPressed
                        press.toggle = event.keyboardModifiers.isCtrlPressed || event.keyboardModifiers.isMetaPressed
                        // Any press may become a menu's: a right click, a long press.
                        tree.contextId = currentNode.id.takeUnless { currentNode.disabled }
                        // The area opened its menu on this same event, before
                        // this row saw it: a disabled row closes it at once.
                        if (currentNode.disabled && event.buttons.isSecondaryPressed) menu?.openAt = null
                    }
                }
            }
        }
        .focusRequester(focus)
        .onFocusChanged {
            press.focused = it.isFocused
            if (it.isFocused) tree.focusedId = currentNode.id
        }
        // A key pressed in one of its actions is the action's.
        .onKeyEvent { press.focused && tree.onKey(currentNode, it) }
}

/** A 1dp stroke under the row, below its height: the row grows by it. */
private fun Modifier.kozmosTreeRowStroke(color: Color): Modifier =
    layout { measurable, constraints ->
        val stroke = 1.dp.roundToPx()
        val placeable = measurable.measure(constraints.offset(vertical = -stroke))
        layout(placeable.width, placeable.height + stroke) { placeable.placeRelative(0, 0) }
    }.drawBehind {
        val stroke = 1.dp.toPx()
        drawRect(color, topLeft = Offset(0f, size.height - stroke), size = Size(size.width, stroke))
    }

/**
 * The mark of a divided tree's selected band (GAP-329): 2 wide at the row's
 * start, at the bleed's edge, and the row's height, not its line's. There the
 * fill alone is only 1.13:1 against the open row over it in light.
 */
private fun Modifier.kozmosTreeBandMark(color: Color): Modifier = drawBehind {
    val wide = 2.dp.toPx()
    drawRect(color, topLeft = Offset(if (layoutDirection == LayoutDirection.Rtl) size.width - wide else 0f, 0f), size = Size(wide, size.height))
}

// The names before decision 274 (the owner's ruling of 20 Dec 2026): every
// public type takes the Kozmos prefix. Kept for one minor release.

@Deprecated("Renamed KozmosTreeNode (decision 274)", ReplaceWith("KozmosTreeNode"))
typealias TreeNode = KozmosTreeNode

@Deprecated(
    "Renamed KozmosTreeItem (decision 274)",
    ReplaceWith(
        "KozmosTreeItem(item, depth, density, divided, bleed, metaPlacement, checked, onCheckedChange, " +
            "disclosurePosition, mixed, rowFill)"
    )
)
@Composable
fun TreeItem(
    item: KozmosTreeNode,
    depth: Int,
    density: KozmosTreeDensity = KozmosTreeDensity.Default,
    divided: Boolean = false,
    bleed: Dp = 0.dp,
    metaPlacement: KozmosTreeMetaPlacement = KozmosTreeMetaPlacement.Inline,
    checked: Boolean? = null,
    onCheckedChange: ((Boolean) -> Unit)? = null,
    disclosurePosition: KozmosTreeDisclosurePosition = KozmosTreeDisclosurePosition.Start,
    mixed: Boolean = false,
    rowFill: KozmosTreeRowFill = KozmosTreeRowFill.Inset
) = KozmosTreeItem(
    item = item, depth = depth, density = density, divided = divided, bleed = bleed,
    metaPlacement = metaPlacement, checked = checked, onCheckedChange = onCheckedChange,
    disclosurePosition = disclosurePosition, mixed = mixed, rowFill = rowFill
)

@Deprecated(
    "Renamed KozmosTreeSectionRow (decision 274)",
    ReplaceWith("KozmosTreeSectionRow(name, modifier, count, depth, density)")
)
@Composable
fun TreeSectionRow(
    name: String,
    modifier: Modifier = Modifier,
    count: Int? = null,
    depth: Int = 0,
    density: KozmosTreeDensity = KozmosTreeDensity.Default
) = KozmosTreeSectionRow(name, modifier, count, depth, density, TreeIndent)
