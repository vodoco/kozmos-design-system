package com.kozmos.components.surface

import android.graphics.Rect
import android.view.View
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
 * one outside it, which closes a [dismissible] popup, as Back does.
 */
@Composable
internal fun KozmosShadowPopup(
    role: KozmosShadowRole,
    position: PopupPositionProvider,
    onDismissRequest: () -> Unit,
    dismissible: Boolean = true,
    content: @Composable () -> Unit
) {
    val host = LocalView.current
    val room = remember { PopupRoom() }
    Popup(
        popupPositionProvider = remember(position, host) { PopupRoomPosition(position, room, host::visibleInWindow) },
        onDismissRequest = onDismissRequest,
        properties = shadowPopupProperties(dismissible)
    ) {
        Box(Modifier.popupRoom(role, room) { if (dismissible) onDismissRequest() }) { content() }
    }
}

internal fun shadowPopupProperties(dismissible: Boolean) = PopupProperties(
    focusable = true,
    dismissOnBackPress = dismissible,
    dismissOnClickOutside = dismissible,
    // The room may pass the screen's edge; the part may not (PopupRoomPosition).
    clippingEnabled = false
)

/** The room a popup's window has beside its part, and above and below it, in pixels. */
internal class PopupRoom {
    var x = 0
    var y = 0
}

/**
 * [role]'s room round what follows, as much of it as the window's size leaves:
 * the part is measured as it would be without. [onOutside] hears a press in it.
 */
internal fun Modifier.popupRoom(role: KozmosShadowRole, room: PopupRoom, onOutside: () -> Unit): Modifier = this
    .pointerInput(onOutside) {
        awaitEachGesture {
            val at = awaitFirstDown(requireUnconsumed = false).position.round()
            if (!IntRect(room.x, room.y, size.width - room.x, size.height - room.y).contains(at)) onOutside()
        }
    }
    .layout { measurable, constraints ->
        val part = measurable.measure(constraints)
        val reach = role.reach.roundToPx()
        room.x = if (constraints.hasBoundedWidth) reach.coerceAtMost((constraints.maxWidth - part.width) / 2) else reach
        room.y = if (constraints.hasBoundedHeight) reach.coerceAtMost((constraints.maxHeight - part.height) / 2) else reach
        layout(part.width + 2 * room.x, part.height + 2 * room.y) { part.place(room.x, room.y) }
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
        val part = IntSize(popupContentSize.width - 2 * room.x, popupContentSize.height - 2 * room.y)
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
