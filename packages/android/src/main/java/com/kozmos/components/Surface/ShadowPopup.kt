package com.kozmos.components.surface

import com.kozmos.tokens.KozmosDimensions
import com.kozmos.components.popover.KozmosPickerPopoverPosition
import androidx.compose.ui.unit.isFinite
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.runtime.withFrameNanos
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.foundation.layout.ime
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.focusGroup
import android.content.Context
import android.view.MotionEvent
import android.graphics.Rect
import android.view.View
import android.view.WindowManager
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.layout.Box
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntRect
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.round
import androidx.compose.ui.window.Popup
import androidx.compose.ui.window.PopupPositionProvider
import androidx.compose.ui.window.PopupProperties
import com.kozmos.tokens.KozmosShadowRole

/**
 * Compose's [Popup], focusable, with room in its window for the shadow [role]
 * casts. A popup's window keeps 16 round its content for one: a wider shadow
 * ended there in a straight edge, a box round the map's level column.
 *
 * The part goes where [position] puts it, and a press in the room round it is
 * one outside it, which closes a [dismissible] popup, as Back does, unless
 * [onBack] says it was its own: a menu's inner list goes back to the first.
 */
@Composable
internal fun KozmosShadowPopup(
    role: KozmosShadowRole,
    position: PopupPositionProvider,
    onDismissRequest: () -> Unit,
    dismissible: Boolean = true,
    onBack: (() -> Boolean)? = null,
    content: @Composable () -> Unit
) {
    val host = LocalView.current
    val room = remember { PopupRoom() }
    Popup(
        popupPositionProvider = remember(position, host) { PopupRoomPosition(position, room, host::visibleInWindow) },
        onDismissRequest = { if (onBack?.invoke() != true) onDismissRequest() },
        properties = shadowPopupProperties(dismissible)
    ) {
        if (onBack != null && dismissible) PressOutsideWindow(onDismissRequest)
        Box(Modifier.popupRoom(role, room) { if (dismissible) onDismissRequest() }) { content() }
    }
}

/**
 * Hears a press outside this popup's window before [Popup] does, which asks
 * for it and for Back in one word, so that what is left to it is Back.
 */
@Composable
private fun PressOutsideWindow(onPress: () -> Unit) {
    val window = LocalView.current.parent as? View
    val pressed by rememberUpdatedState(onPress)
    DisposableEffect(window) {
        window?.setOnTouchListener { view, event ->
            val inside = event.x >= 0 && event.x < view.width && event.y >= 0 && event.y < view.height
            val outside = event.actionMasked == MotionEvent.ACTION_OUTSIDE || (event.actionMasked == MotionEvent.ACTION_DOWN && !inside)
            if (outside) pressed()
            outside
        }
        onDispose { window?.setOnTouchListener(null) }
    }
}

internal fun shadowPopupProperties(dismissible: Boolean) = PopupProperties(
    focusable = true,
    dismissOnBackPress = dismissible,
    dismissOnClickOutside = dismissible,
    // The room may pass the screen's edge; the part may not (PopupRoomPosition).
    clippingEnabled = false
)

/**
 * The window of a list a field that is typed in opens (Combobox's overlay,
 * GAP-417): 6 under the [field], which is what it is composed in, and as wide,
 * over the field where there is more room, 8 clear of the window, and no
 * taller than that leaves. The field keeps the focus and its keyboard, unless
 * [takesFocus]: then the focus goes to [firstRow], or to the first there is,
 * and Back and Escape are this window's.
 *
 * A press outside asks to close it, once, and is the page's too, but for one
 * on its shadow, which is its window's. One on the
 * field is the field's alone: it moves the caret, or closes the list by the
 * field's button, which would open it again.
 */
@Composable
internal fun KozmosFieldPopup(
    field: () -> IntRect?,
    takesFocus: Boolean,
    onDismissRequest: () -> Unit,
    firstRow: FocusRequester? = null,
    content: @Composable (Modifier) -> Unit
) {
    val host = LocalView.current
    val density = LocalDensity.current
    val direction = LocalLayoutDirection.current
    val room = remember { PopupRoom() }
    // Read as the window is laid out, after its list is.
    val side = remember { arrayOf(FieldSide.Above) }
    // Placed again as the keyboard comes and goes.
    val keyboard = WindowInsets.ime.getBottom(density)
    val position = remember(host, density, keyboard) {
        with(density) {
            PopupRoomPosition(KozmosPickerPopoverPosition(FieldPopupGap.roundToPx(), FieldPopupMargin.roundToPx()), room, host::visibleInWindow)
        }
    }
    Popup(
        popupPositionProvider = position,
        onDismissRequest = onDismissRequest,
        // The room may pass the screen's edge; the part may not (PopupRoomPosition).
        properties = PopupProperties(focusable = takesFocus, clippingEnabled = false)
    ) {
        val window = LocalView.current.parent as? View
        val from by rememberUpdatedState(field)
        DisposableEffect(window) {
            window?.setOnTouchListener { _, event -> event.actionMasked == MotionEvent.ACTION_OUTSIDE && from()?.contains(host.inWindow(window, event)) == true }
            onDispose { window?.setOnTouchListener(null) }
        }
        val rows = remember { FocusRequester() }
        val first by rememberUpdatedState(firstRow)
        LaunchedEffect(takesFocus) { if (takesFocus) { withFrameNanos { }; (first ?: rows).requestFocus() } }
        // The window has a direction and a density of its own: the page's here.
        CompositionLocalProvider(LocalLayoutDirection provides direction, LocalDensity provides density) {
            Box(
                Modifier
                    // Never over the field, whose presses it would take: the
                    // shadow's last few points there are in the 16 a window
                    // keeps round it.
                    .popupRoom(KozmosShadowRole.Overlay, room, most = FieldPopupGap, short = { side[0] }) { onDismissRequest() }
                    .layout { measurable, constraints ->
                        val at = field()
                        val seen = host.visibleInWindow()
                        val beside = (FieldPopupGap + FieldPopupMargin).roundToPx()
                        val height = if (at == null) constraints.maxHeight else maxOf(seen.bottom - at.bottom, at.top - seen.top) - beside
                        val width = at?.width ?: constraints.maxWidth
                        val list = measurable.measure(Constraints(minWidth = width, maxWidth = width, maxHeight = height.coerceIn(0, constraints.maxHeight)))
                        // As KozmosPickerPopoverPosition places it.
                        val under = if (at == null) list.height else seen.bottom - at.bottom - beside
                        side[0] = if (at != null && list.height > under && at.top - seen.top - beside > under) FieldSide.Below else FieldSide.Above
                        layout(list.width, list.height) { list.place(0, 0) }
                    }
                    .onPreviewKeyEvent { event ->
                        (event.key == Key.Escape && event.type == KeyEventType.KeyDown).also { if (it) onDismissRequest() }
                    }
            ) { content(Modifier.focusRequester(rows).focusGroup()) }
        }
    }
}

/**
 * A tip's window: what is read of the part it is composed in, a chart's step.
 * It takes no focus and no press, so a pointer over it is still over what is
 * under it, as the web's tooltip lets one through. A press outside the part,
 * [within] of the app's window, asks to close it, and is the page's too; one
 * on the part is the part's own.
 */
@Composable
internal fun KozmosTipPopup(
    role: KozmosShadowRole,
    position: PopupPositionProvider,
    within: () -> IntRect?,
    onPressOutside: () -> Unit,
    content: @Composable () -> Unit
) {
    val host = LocalView.current
    val density = LocalDensity.current
    val direction = LocalLayoutDirection.current
    val room = remember { PopupRoom() }
    Popup(
        popupPositionProvider = remember(position, host) { PopupRoomPosition(position, room, host::visibleInWindow) },
        onDismissRequest = onPressOutside,
        properties = PopupProperties(focusable = false, clippingEnabled = false)
    ) {
        val window = LocalView.current.parent as? View
        val from by rememberUpdatedState(within)
        DisposableEffect(window) {
            window?.letPressesThrough()
            window?.setOnTouchListener { _, event -> event.actionMasked == MotionEvent.ACTION_OUTSIDE && from()?.contains(host.inWindow(window, event)) == true }
            onDispose { window?.setOnTouchListener(null) }
        }
        // The window has a direction and a density of its own: the page's here.
        CompositionLocalProvider(LocalLayoutDirection provides direction, LocalDensity provides density) {
            Box(Modifier.popupRoom(role, room) { }) { content() }
        }
    }
}

/** Compose's popup has no property for this: it is its window's. */
internal fun View.letPressesThrough() {
    val window = layoutParams as? WindowManager.LayoutParams ?: return
    window.flags = window.flags or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
    (context.getSystemService(Context.WINDOW_SERVICE) as WindowManager).updateViewLayout(this, window)
}

private val FieldPopupGap = KozmosDimensions.primitivesLayoutSpacing75
private val FieldPopupMargin = KozmosDimensions.primitivesLayoutSpacing100

/** Where in this view's window a press told to another [window] is. */
private fun View.inWindow(window: View, event: MotionEvent): IntOffset {
    val (there, here) = IntArray(2).also(window::getLocationOnScreen) to IntArray(2).also(rootView::getLocationOnScreen)
    return IntOffset(there[0] + event.x.toInt() - here[0], there[1] + event.y.toInt() - here[1])
}

/** Where a list's field is of it. */
internal enum class FieldSide { Above, Below }

/** The room a popup's window has beside its part, and above and below it, in pixels. */
internal class PopupRoom {
    var x = 0

    /** Above it, and below it unless [below] is another. */
    var y = 0
        set(value) {
            field = value
            below = value
        }
    var below = 0
}

/**
 * [role]'s room round what follows, as much of it as the window's size leaves:
 * the part is measured as it would be without. [onOutside] hears a press in it.
 * On the side of the part [short] names, it is at most [most].
 */
internal fun Modifier.popupRoom(role: KozmosShadowRole, room: PopupRoom, most: Dp = Dp.Infinity, short: () -> FieldSide = { FieldSide.Above }, onOutside: () -> Unit): Modifier = this
    .pointerInput(onOutside) {
        awaitEachGesture {
            val at = awaitFirstDown(requireUnconsumed = false).position.round()
            if (!IntRect(room.x, room.y, size.width - room.x, size.height - room.below).contains(at)) onOutside()
        }
    }
    .layout { measurable, constraints ->
        val part = measurable.measure(constraints)
        val reach = role.reach.roundToPx()
        room.x = if (constraints.hasBoundedWidth) reach.coerceAtMost((constraints.maxWidth - part.width) / 2) else reach
        room.y = if (constraints.hasBoundedHeight) reach.coerceAtMost((constraints.maxHeight - part.height) / 2) else reach
        if (most.isFinite) {
            val least = room.y.coerceAtMost(most.roundToPx())
            if (short() == FieldSide.Above) room.apply { val all = y; y = least; below = all } else room.below = least
        }
        layout(part.width + 2 * room.x, part.height + room.y + room.below) { part.place(room.x, room.y) }
    }

/**
 * Where [position] puts the part, less the [room] round it. A window with room
 * is not kept on the screen by the system, so the part is kept in what is
 * [visible] of the app's window here.
 */
internal class PopupRoomPosition(
    private val position: PopupPositionProvider,
    private val room: PopupRoom,
    private val visible: () -> IntRect
) : PopupPositionProvider {
    override fun calculatePosition(
        anchorBounds: IntRect,
        windowSize: IntSize,
        layoutDirection: LayoutDirection,
        popupContentSize: IntSize
    ): IntOffset {
        val part = IntSize(popupContentSize.width - 2 * room.x, popupContentSize.height - room.y - room.below)
        val at = position.calculatePosition(anchorBounds, windowSize, layoutDirection, part)
        val seen = visible()
        return IntOffset(
            at.x.coerceIn(seen.left, maxOf(seen.left, seen.right - part.width)) - room.x,
            at.y.coerceIn(seen.top, maxOf(seen.top, seen.bottom - part.height)) - room.y
        )
    }
}

/** What the system's bars leave of this view's window, from the window's corner. */
private fun View.visibleInWindow(): IntRect {
    val frame = Rect().also(::getWindowVisibleDisplayFrame)
    val corner = IntArray(2).also(rootView::getLocationOnScreen)
    return IntRect(frame.left - corner[0], frame.top - corner[1], frame.right - corner[0], frame.bottom - corner[1])
}
