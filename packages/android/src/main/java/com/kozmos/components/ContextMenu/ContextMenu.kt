package com.kozmos.components.contextmenu

import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.absoluteOffset
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.snapshotFlow
import androidx.compose.runtime.setValue
import androidx.compose.ui.AbsoluteAlignment
import androidx.compose.ui.Modifier
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.composed
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.isShiftPressed
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.PointerInputChange
import androidx.compose.ui.input.pointer.changedToDownIgnoreConsumed
import androidx.compose.ui.input.pointer.isSecondaryPressed
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.onLongClick
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.menu.KozmosMenuContent
import com.kozmos.components.menu.KozmosMenuItem
import com.kozmos.components.menu.KozmosMenuItems
import com.kozmos.components.menu.KozmosMenuLevel
import com.kozmos.components.menu.KozmosMenuPanel
import com.kozmos.components.menu.KozmosPanelPopup
import com.kozmos.components.menu.rememberKozmosMenuLevel
import kotlinx.coroutines.flow.first

/**
 * A context menu on [content] (GAP-155): the same items `KozmosMenu` draws,
 * from the same [KozmosMenuContent], opened where it is asked for.
 *
 * - A long press (touch) or a secondary (right) click opens it at the press,
 *   over a button or a row inside too, whose own tap still clicks it.
 * - From a keyboard, the Menu key or Shift+F10, while focus is inside, opens
 *   it at the focused [kozmosContextMenuTarget], or else at the area's start.
 * - TalkBack: the content keeps its own focus stops; nothing is merged, so
 *   buttons and rows inside stay separate. Each element marked with
 *   [Modifier.kozmosContextMenuTarget] offers the menu as its long-press
 *   action, labelled [showMenuLabel], and opens it at that element. Mark
 *   what TalkBack stops on: each control, or the text of an area of words.
 *   While any element is marked, the area offers no action of its own, so
 *   it is never a stop of its own. With none marked, the area is one stop
 *   named [label] that offers the menu, so the menu is never out of reach
 *   and never on a nameless stop.
 *
 * @param showMenuLabel The long-press action's label, which TalkBack reads
 *   as "Double-tap and hold to show menu": "Show menu" by default.
 * @param label The area's name when no element in it is marked: "More
 *   options" by default, the words SplitButton's menu half and React's
 *   `aria-label` for an overflow menu use. Pass the product's own words.
 * @param header What the menu acts on, over its rows (GAP-499): a Combobox or
 *   a Select of the things under the finger, where a press can mean one of
 *   several. Choosing in it leaves the menu open, and the rows act on the one
 *   chosen. The panel is then 256 wide at least, on a panel's corner. Opened
 *   from a keyboard, the menu gives it the focus; Down goes on to the rows.
 * @param menuLabel The menu's own name, which TalkBack says as it opens, and
 *   again when it changes: with a [header], name it for the one chosen,
 *   "Actions for Gate A12".
 * @param enabled Whether the area has its menu (GAP-419). Off, no press, click
 *   or key opens it and TalkBack is offered none; what is in the area is not
 *   disabled, and draws and is pressed as ever. An area round this one opens
 *   its own menu here.
 * @param expanded Whether it is open, held by the app. Null, the default, the
 *   area holds it. Held, a press, a click or a key asks in [onOpenChange], and
 *   the menu opens where it was asked for once this is true; opened with
 *   nothing asked, it stands where a key opens it.
 * @param onOpenChange Told true as the menu opens and false as it closes, or
 *   asked to, where [expanded] holds it.
 *
 * It closes when dismissed and after an item is picked, which calls
 * [onItemClick]. A row with [KozmosMenuItem.submenuItems] shows them in the
 * menu's own place, as `KozmosMenu`'s does (decision 342), under the [header].
 */
@Composable
fun KozmosContextMenuArea(
    menu: KozmosMenuContent,
    onItemClick: (KozmosMenuItem) -> Unit,
    modifier: Modifier = Modifier,
    showMenuLabel: String = "Show menu",
    label: String = "More options",
    header: (@Composable () -> Unit)? = null,
    menuLabel: String? = null,
    enabled: Boolean = true,
    expanded: Boolean? = null,
    onOpenChange: ((Boolean) -> Unit)? = null,
    content: @Composable () -> Unit
) {
    val state = remember { KozmosContextMenuState() }
    KozmosContextMenuArea(menu, onItemClick, modifier, showMenuLabel, state, label, header, menuLabel, enabled, expanded, onOpenChange, content)
}

/** The signature before `enabled`, `expanded` and `onOpenChange` (GAP-419), kept for a call that passes everything by position. */
@Composable
fun KozmosContextMenuArea(
    menu: KozmosMenuContent,
    onItemClick: (KozmosMenuItem) -> Unit,
    modifier: Modifier,
    showMenuLabel: String,
    label: String,
    header: (@Composable () -> Unit)?,
    menuLabel: String?,
    content: @Composable () -> Unit
) = KozmosContextMenuArea(menu, onItemClick, modifier, showMenuLabel, label, header, menuLabel, enabled = true, content = content)

/** The signature before `header` and `menuLabel` (GAP-499), kept for a call that passes everything by position. */
@Composable
fun KozmosContextMenuArea(
    menu: KozmosMenuContent,
    onItemClick: (KozmosMenuItem) -> Unit,
    modifier: Modifier,
    showMenuLabel: String,
    label: String,
    content: @Composable () -> Unit
) = KozmosContextMenuArea(menu, onItemClick, modifier, showMenuLabel, label, header = null, menuLabel = null, content = content)

/** Where the menu is open, in the area's pixels from its top left; null while closed. */
internal class KozmosContextMenuState {
    private var at by mutableStateOf<IntOffset?>(null)

    var openAt: IntOffset?
        get() = at
        set(value) {
            at = value
            if (value != null) place = value
        }

    /** Where it was last opened: it fades away there. */
    var place by mutableStateOf(IntOffset.Zero)
        private set

    /** Where the visitor last asked for it, while the app has not answered. */
    var askedAt: IntOffset? = null
}

@Composable
internal fun KozmosContextMenuArea(
    menu: KozmosMenuContent,
    onItemClick: (KozmosMenuItem) -> Unit,
    modifier: Modifier,
    showMenuLabel: String,
    state: KozmosContextMenuState,
    label: String = "More options",
    header: (@Composable () -> Unit)? = null,
    menuLabel: String? = null,
    enabled: Boolean = true,
    expanded: Boolean? = null,
    onOpenChange: ((Boolean) -> Unit)? = null,
    content: @Composable () -> Unit
) {
    var size by remember { mutableStateOf(IntSize.Zero) }
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    val target = remember { KozmosContextMenuTargets() }
    target.label = showMenuLabel
    val held by rememberUpdatedState(expanded)
    val tell by rememberUpdatedState(onOpenChange)
    val open = remember(state) {
        { at: IntOffset ->
            val shown = state.openAt != null
            if (held == null) state.openAt = at else state.askedAt = at
            if (!shown) tell?.invoke(true)
        }
    }
    val close: () -> Unit = {
        if (held == null) state.openAt = null
        tell?.invoke(false)
    }
    target.open = open
    // The focused target's start, or the area's: its left, or right to left its right.
    val start = { target.focused?.invoke() ?: IntOffset(if (rtl) size.width else 0, 0) }
    val openAtStart = { open(start()) }
    if (expanded != null) {
        LaunchedEffect(expanded) {
            if (expanded) {
                // Open from the first, it waits until the area has its place.
                if (state.askedAt == null) snapshotFlow { size }.first { it != IntSize.Zero }
                state.openAt = state.askedAt ?: start()
            } else {
                state.openAt = null
            }
            state.askedAt = null
        }
    }
    Box(
        modifier = modifier
            .onSizeChanged { size = it }
            .onGloballyPositioned { target.area = it }
            .pointerInput(enabled) {
                if (!enabled) return@pointerInput
                awaitEachGesture {
                    val down = awaitFirstDown(requireUnconsumed = false, pass = PointerEventPass.Initial)
                    val opened = if (currentEvent.buttons.isSecondaryPressed) {
                        down.consume()
                        true
                    } else {
                        // Held still past the long-press timeout, as a touch's
                        // long press is. Lifted, moved past the touch slop (a
                        // scroll or a drag), or its movement taken by another
                        // handler, it is not one: the block ends before the
                        // timeout. The down itself may be taken: every press
                        // detector inside (a row's or a button's click) takes
                        // it, and a long press over one still opens the menu.
                        withTimeoutOrNull(viewConfiguration.longPressTimeoutMillis) {
                            while (true) {
                                val event = awaitPointerEvent(PointerEventPass.Main)
                                val change = event.changes.firstOrNull { it.id == down.id } ?: break
                                if (!change.pressed || change.takenAfterDown()) break
                                if ((change.position - down.position).getDistance() > viewConfiguration.touchSlop) break
                                // What a handler after this one did with it.
                                val after = awaitPointerEvent(PointerEventPass.Final)
                                if (after.changes.any { it.id == down.id && it.takenAfterDown() }) break
                            }
                        } == null
                    }
                    if (opened) {
                        open(IntOffset(down.position.x.toInt(), down.position.y.toInt()))
                        // The rest of the press is the menu's: what is under it
                        // takes no click from the release.
                        do {
                            val event = awaitPointerEvent(PointerEventPass.Initial)
                            event.changes.forEach { it.consume() }
                        } while (event.changes.any { it.pressed })
                    }
                }
            }
            .onKeyEvent { event ->
                val asks = enabled && event.type == KeyEventType.KeyDown &&
                    (event.key == Key.Menu || (event.key == Key.F10 && event.isShiftPressed))
                if (asks) openAtStart()
                asks
            }
            // Not merged: the content's controls stay focus stops of their own.
            // While one is marked, the action is theirs; with none, the area
            // is a stop of its own, named, that offers the menu.
            .then(
                if (enabled && target.marked == 0) {
                    Modifier.semantics {
                        contentDescription = label
                        onLongClick(label = showMenuLabel) {
                            openAtStart()
                            true
                        }
                    }
                } else {
                    Modifier
                }
            )
    ) {
        // Off, what is marked inside is the area's round this one, or nobody's.
        val around = LocalKozmosContextMenuTargets.current
        CompositionLocalProvider(LocalKozmosContextMenuTargets provides if (enabled) target else around) { content() }
        // The menu's anchor: an empty box where it was asked for, which is
        // counted from the area's left in both directions.
        Box(Modifier.align(AbsoluteAlignment.TopLeft).absoluteOffset { state.place }.size(0.dp)) {
            val level = rememberKozmosMenuLevel(expanded = state.openAt != null)
            KozmosPanelPopup(
                expanded = state.openAt != null,
                onDismissRequest = close,
                // At the press, not under it.
                gap = 0.dp,
                level = level
            ) { surface ->
                KozmosContextMenuPanel(menu, onItemClick, close, header, menuLabel, surface, level)
            }
        }
    }
}

/**
 * What a context menu's window holds: Menu's panel, or the one with a
 * [header], which stays over a list a row opens (decision 342), as the web's
 * does: the rows in it act on the one chosen there too.
 */
@Composable
internal fun KozmosContextMenuPanel(
    menu: KozmosMenuContent,
    onItemClick: (KozmosMenuItem) -> Unit,
    onDismissRequest: () -> Unit,
    header: (@Composable () -> Unit)? = null,
    menuLabel: String? = null,
    surface: Modifier = Modifier,
    level: KozmosMenuLevel = remember { KozmosMenuLevel() }
) {
    val rows: @Composable ColumnScope.() -> Unit = { KozmosMenuItems(menu, onItemClick, onDismissRequest, component = "ContextMenu", level = level) }
    if (header == null) KozmosMenuPanel(surface = surface.kozmosMenuNamed(menuLabel), scroll = level.scroll, content = rows)
    else KozmosHeadedMenuPanel(header, menuLabel, surface, level.scroll, rows)
}

/**
 * Taken by another handler after it went down: the press's movement, which a
 * scroller or a drag takes. A down taken as it lands is a press detector's (a
 * click's), which still lets a long press be the menu's: until 13 Nov a long
 * press over a pressable row or button never opened it (#517).
 */
private fun PointerInputChange.takenAfterDown(): Boolean = isConsumed && !changedToDownIgnoreConsumed()

/** What an area tells the targets inside it. */
internal class KozmosContextMenuTargets {
    var label: String = "Show menu"
    var open: (IntOffset) -> Unit = {}
    var area: LayoutCoordinates? = null
    /** How many targets are marked inside: while any is, the area offers no action itself. */
    var marked by mutableIntStateOf(0)
    /** The focused target's start, in the area's pixels; null when none is focused. */
    var focused: (() -> IntOffset)? = null
}

internal val LocalKozmosContextMenuTargets = staticCompositionLocalOf<KozmosContextMenuTargets?> { null }

/**
 * Marks an element inside a [KozmosContextMenuArea] that TalkBack stops on —
 * a button, a row, or the text of an area of words — as one the area's menu
 * opens from: TalkBack offers the menu as its long-press action, labelled
 * with the area's `showMenuLabel`, and the menu opens at the element's start.
 * Focused from a keyboard, the Menu key or Shift+F10 opens it there too.
 * Outside an area it does nothing.
 *
 * Put it on the element's own modifier, so it is the same node as what
 * TalkBack stops on: `KozmosButton(onClick, Modifier.kozmosContextMenuTarget())`.
 */
fun Modifier.kozmosContextMenuTarget(): Modifier = composed {
    val targets = LocalKozmosContextMenuTargets.current ?: return@composed this
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    val place = remember { KozmosContextMenuTargetPlace() }
    val start: () -> IntOffset = remember(place) { { place.start } }
    DisposableEffect(targets) {
        targets.marked++
        onDispose { targets.marked-- }
    }
    this
        .onGloballyPositioned { coordinates ->
            val area = targets.area ?: return@onGloballyPositioned
            if (!area.isAttached) return@onGloballyPositioned
            val at = area.localPositionOf(coordinates, Offset.Zero)
            place.start = IntOffset((at.x + if (rtl) coordinates.size.width else 0).toInt(), at.y.toInt())
        }
        .onFocusChanged { focus ->
            if (focus.hasFocus) targets.focused = start else if (targets.focused == start) targets.focused = null
        }
        .semantics {
            onLongClick(label = targets.label) {
                targets.open(place.start)
                true
            }
        }
}

/** Where a target starts in its area, kept as it is laid out. */
private class KozmosContextMenuTargetPlace {
    var start: IntOffset = IntOffset.Zero
}
