package com.kozmos.components.popover

import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosShadows
import com.kozmos.tokens.KozmosDimensions

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntRect
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Popup
import androidx.compose.ui.window.PopupPositionProvider
import androidx.compose.ui.window.PopupProperties
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.kozmosTextStyle

enum class KozmosPopoverSide {
    Top,
    Right,
    Bottom,
    Left
}

data class KozmosPopoverContent(
    val title: String,
    val description: String? = null,
    val side: KozmosPopoverSide = KozmosPopoverSide.Top,
    /**
     * False refuses every dismissal but the caller's own (decision 273): back,
     * which TalkBack's back gesture sends, and a tap
     * outside leave it open; the caller's state still closes it.
     */
    val dismissible: Boolean = true
)

/**
 * A popover of your own content. It takes no side: it opens on the default
 * one, above what it shares a parent with, as the titled popover does.
 */
@Composable
fun KozmosPopover(
    isExpanded: Boolean,
    onDismissRequest: () -> Unit,
    modifier: Modifier = Modifier,
    // False: back and a tap outside leave the popover open (decision 273).
    dismissible: Boolean = true,
    content: @Composable () -> Unit
) {
    KozmosPopoverPopup(isExpanded, onDismissRequest, KozmosPopoverSide.Top, modifier, dismissible, content)
}

/**
 * The signature before `dismissible` (decision 273), kept for a call that
 * passes the content by position after `modifier`.
 */
@Composable
fun KozmosPopover(
    isExpanded: Boolean,
    onDismissRequest: () -> Unit,
    modifier: Modifier,
    content: @Composable () -> Unit
) = KozmosPopover(isExpanded, onDismissRequest, modifier, dismissible = true, content = content)

/**
 * The popover on [side] of its parent, as React's Radix popover opens on its
 * side of the trigger: 4dp from it (`sideOffset`), centred on it, flipped to
 * the other side when there is no room, and slid along to stay on the
 * screen. It opened over its parent's top-start corner, whatever its side,
 * until 2026-10-20.
 */
@Composable
private fun KozmosPopoverPopup(
    isExpanded: Boolean,
    onDismissRequest: () -> Unit,
    side: KozmosPopoverSide,
    modifier: Modifier,
    dismissible: Boolean = true,
    content: @Composable () -> Unit
) {
    if (isExpanded) {
        val gap = with(LocalDensity.current) { KozmosDimensions.primitivesLayoutSpacing50.roundToPx() }
        Popup(
            popupPositionProvider = KozmosPopoverPosition(side, gap),
            onDismissRequest = onDismissRequest,
            properties = PopupProperties(
                focusable = true,
                dismissOnBackPress = dismissible,
                dismissOnClickOutside = dismissible
            )
        ) {
            Surface(
                shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl),
                shadowElevation = KozmosShadows.semanticsElevationOverlay,
                color = KozmosThemeTokens.semanticsSurface0,
                border = BorderStroke(1.dp, KozmosThemeTokens.semanticsBorderSubtle),
                modifier = modifier
            ) {
                Box(modifier = Modifier.padding(KozmosDimensions.primitivesLayoutSpacing200)) {
                    content()
                }
            }
        }
    }
}

@Composable
fun KozmosPopover(
    isExpanded: Boolean,
    onDismissRequest: () -> Unit,
    title: String,
    modifier: Modifier = Modifier,
    description: String? = null,
    side: KozmosPopoverSide = KozmosPopoverSide.Top,
    // False: back and a tap outside leave the popover open (decision 273).
    dismissible: Boolean = true
) {
    KozmosPopover(
        isExpanded = isExpanded,
        onDismissRequest = onDismissRequest,
        content = KozmosPopoverContent(
            title = title,
            description = description,
            side = side,
            dismissible = dismissible
        ),
        modifier = modifier
    )
}

@Composable
fun KozmosPopover(
    isExpanded: Boolean,
    onDismissRequest: () -> Unit,
    content: KozmosPopoverContent,
    modifier: Modifier = Modifier
) {
    KozmosPopoverPopup(
        isExpanded = isExpanded,
        onDismissRequest = onDismissRequest,
        side = content.side,
        modifier = modifier.widthIn(min = 288.dp, max = 288.dp),
        dismissible = content.dismissible
    ) {
        Column {
            Text(
                text = content.title,
                style = kozmosTextStyle(14.sp),
                fontWeight = FontWeight.Medium,
                color = KozmosInk.Default
            )

            content.description?.let { description ->
                Box(modifier = Modifier.padding(top = KozmosDimensions.primitivesLayoutSpacing100)) {
                    Text(
                        text = description,
                        style = kozmosTextStyle(14.sp),
                        color = KozmosThemeTokens.primitivesColorsForeground400
                    )
                }
            }
        }
    }
}

/**
 * Where the popover goes: on [side] of the anchor, [gap] from it and centred
 * on it. Sides are physical, as Radix's are. Where the popover does not fit
 * between the anchor and the window's edge on that side, it goes to the other
 * side if it fits better there, as Radix's `avoidCollisions` flips it; then
 * it is slid along the anchor's edge to stay inside the window.
 */
internal class KozmosPopoverPosition(
    private val side: KozmosPopoverSide,
    private val gap: Int
) : PopupPositionProvider {
    override fun calculatePosition(
        anchorBounds: IntRect,
        windowSize: IntSize,
        layoutDirection: LayoutDirection,
        popupContentSize: IntSize
    ): IntOffset {
        val width = popupContentSize.width
        val height = popupContentSize.height
        // How far the popover would run past the window on each side.
        fun overflow(on: KozmosPopoverSide): Int = when (on) {
            KozmosPopoverSide.Top -> height + gap - anchorBounds.top
            KozmosPopoverSide.Bottom -> anchorBounds.bottom + gap + height - windowSize.height
            KozmosPopoverSide.Left -> width + gap - anchorBounds.left
            KozmosPopoverSide.Right -> anchorBounds.right + gap + width - windowSize.width
        }.coerceAtLeast(0)
        val opposite = when (side) {
            KozmosPopoverSide.Top -> KozmosPopoverSide.Bottom
            KozmosPopoverSide.Bottom -> KozmosPopoverSide.Top
            KozmosPopoverSide.Left -> KozmosPopoverSide.Right
            KozmosPopoverSide.Right -> KozmosPopoverSide.Left
        }
        val placed = if (overflow(side) > 0 && overflow(opposite) < overflow(side)) opposite else side
        fun slide(start: Int, size: Int, room: Int): Int =
            if (size >= room) 0 else start.coerceIn(0, room - size)
        val centredX = anchorBounds.left + (anchorBounds.width - width) / 2
        val centredY = anchorBounds.top + (anchorBounds.height - height) / 2
        return when (placed) {
            KozmosPopoverSide.Top -> IntOffset(slide(centredX, width, windowSize.width), anchorBounds.top - gap - height)
            KozmosPopoverSide.Bottom -> IntOffset(slide(centredX, width, windowSize.width), anchorBounds.bottom + gap)
            KozmosPopoverSide.Left -> IntOffset(anchorBounds.left - gap - width, slide(centredY, height, windowSize.height))
            KozmosPopoverSide.Right -> IntOffset(anchorBounds.right + gap, slide(centredY, height, windowSize.height))
        }
    }
}

/**
 * A picker's panel (decision 258): Kozmos's Popover, anchored to the field
 * it is called beside, as React's DatePicker and TimePicker open theirs:
 * under the field, at its start (`align="start"`), 6 below it
 * (`sideOffset={6}`), above it where there is no room below, and slid to
 * keep 8 inside the window (`collisionPadding={8}`). [surface] draws the
 * Popover's surface, edge and shadow round the content, 12 inside
 * ([padding]), as React's `kozmos-date-picker-panel`; without it, the
 * content draws its own (TimePicker's list is a Listbox). Taller than the
 * window, it scrolls. Escape, Back and a press outside close it, as React's.
 * TalkBack hears it as a pane named [paneTitle].
 */
@Composable
internal fun KozmosPickerPopover(
    expanded: Boolean,
    onDismissRequest: () -> Unit,
    paneTitle: String,
    modifier: Modifier = Modifier,
    surface: Boolean = true,
    content: @Composable () -> Unit
) {
    if (!expanded) return
    val density = LocalDensity.current
    val direction = LocalLayoutDirection.current
    val gap = with(density) { 6.dp.roundToPx() }
    val margin = with(density) { KozmosDimensions.primitivesLayoutSpacing100.roundToPx() }
    Popup(
        popupPositionProvider = KozmosPickerPopoverPosition(gap, margin),
        onDismissRequest = onDismissRequest,
        properties = PopupProperties(focusable = true)
    ) {
        // The popup's window provides its own direction and density, from
        // its configuration: the field's, where a page set its own, are
        // the panel's too.
        CompositionLocalProvider(LocalLayoutDirection provides direction, LocalDensity provides density) {
            KozmosPickerPopoverContent(paneTitle, onDismissRequest, modifier, surface, content)
        }
    }
}

@Composable
private fun KozmosPickerPopoverContent(
    paneTitle: String,
    onDismissRequest: () -> Unit,
    modifier: Modifier,
    surface: Boolean,
    content: @Composable () -> Unit
) {
    val panel = modifier
        .semantics { this.paneTitle = paneTitle }
        .onPreviewKeyEvent { event ->
            if (event.type == KeyEventType.KeyDown && event.key == Key.Escape) {
                onDismissRequest()
                true
            } else {
                false
            }
        }
    KozmosPickerPanel(panel, surface, content)
}

/**
 * What a picker's Popover draws: with [surface], the Popover's surface,
 * edge and shadow, 12 inside, scrolling where it is taller than its room;
 * without, the content alone, which draws its own.
 */
@Composable
internal fun KozmosPickerPanel(modifier: Modifier = Modifier, surface: Boolean = true, content: @Composable () -> Unit) {
    if (surface) {
        Surface(
            shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl),
            shadowElevation = KozmosShadows.semanticsElevationOverlay,
            color = KozmosThemeTokens.semanticsSurface0,
            border = BorderStroke(1.dp, KozmosThemeTokens.semanticsBorderSubtle),
            modifier = modifier
        ) {
            Box(
                Modifier
                    .verticalScroll(rememberScrollState())
                    .padding(KozmosDimensions.primitivesLayoutSpacing150)
            ) { content() }
        }
    } else {
        Box(modifier) { content() }
    }
}

/**
 * Where a picker's panel goes: under its anchor, [gap] below, its start on
 * the anchor's start (its right edge right to left); above where it fits
 * better there; then slid to keep [margin] inside the window.
 */
internal class KozmosPickerPopoverPosition(
    private val gap: Int,
    private val margin: Int
) : PopupPositionProvider {
    override fun calculatePosition(
        anchorBounds: IntRect,
        windowSize: IntSize,
        layoutDirection: LayoutDirection,
        popupContentSize: IntSize
    ): IntOffset {
        val width = popupContentSize.width
        val height = popupContentSize.height
        val below = anchorBounds.bottom + gap
        val roomBelow = windowSize.height - margin - below
        val roomAbove = anchorBounds.top - gap - margin
        val y = if (height > roomBelow && roomAbove > roomBelow) anchorBounds.top - gap - height else below
        val start = if (layoutDirection == LayoutDirection.Rtl) anchorBounds.right - width else anchorBounds.left
        val x = if (width + 2 * margin >= windowSize.width) {
            (windowSize.width - width) / 2
        } else {
            start.coerceIn(margin, windowSize.width - margin - width)
        }
        return IntOffset(x, y.coerceAtLeast(0))
    }
}
