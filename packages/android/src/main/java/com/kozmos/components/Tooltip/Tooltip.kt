package com.kozmos.components.tooltip

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.waitForUpOrCancellation
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.absoluteOffset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.zIndex
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.PointerEventType
import androidx.compose.ui.input.pointer.PointerType
import androidx.compose.ui.input.pointer.changedToUpIgnoreConsumed
import androidx.compose.ui.input.pointer.isOutOfBounds
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntRect
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Popup
import androidx.compose.ui.window.PopupPositionProvider
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.kozmosShadow
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosShadowRole
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.kozmosTextStyle
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/**
 * Which side of its trigger a tooltip sits on. Top, Right, Bottom and Left
 * are physical, as React's Radix sides and Figma's are: the same in either
 * reading direction. Leading is the side reading starts on and Trailing the
 * side it ends on: Left and Right left to right, Right and Left right to
 * left (the owner's decision, 21 Oct).
 */
enum class KozmosTooltipSide {
    Top,
    Right,
    Bottom,
    Left,
    Leading,
    Trailing
}

/** The physical side [this] is in [direction]: Leading and Trailing resolved, the rest as they are. */
internal fun KozmosTooltipSide.physical(direction: LayoutDirection): KozmosTooltipSide = when (this) {
    KozmosTooltipSide.Leading -> if (direction == LayoutDirection.Rtl) KozmosTooltipSide.Right else KozmosTooltipSide.Left
    KozmosTooltipSide.Trailing -> if (direction == LayoutDirection.Rtl) KozmosTooltipSide.Left else KozmosTooltipSide.Right
    else -> this
}

/**
 * How a tooltip reads (decision 192, GAP-210). Mirrors React's
 * `TooltipContent` `tone`.
 *
 * [Default] is the page's surface, background/0, with a background/200 edge
 * and foreground/0 words. [Inverse] is Pointr Cloud's dark info and guidance
 * tooltip: the bubble and its tip the inverse surface (foreground/200) and
 * the words the inverse on-surface (background/0), with its edge in the
 * surface's own colour, so it is the same size. Both turn over in the dark.
 */
enum class KozmosTooltipTone {
    Default,
    Inverse
}

/** The bubble's colours for a tone: its surface and tip, its edge, its words. */
private data class TooltipColors(val surface: Color, val edge: Color, val words: Color)

@Composable
@ReadOnlyComposable
private fun KozmosTooltipTone.colors(): TooltipColors = when (this) {
    KozmosTooltipTone.Default -> TooltipColors(
        surface = KozmosThemeTokens.primitivesColorsBackground0,
        edge = KozmosThemeTokens.primitivesColorsBackground200,
        words = KozmosInk.Default
    )
    KozmosTooltipTone.Inverse -> TooltipColors(
        surface = KozmosThemeTokens.semanticsInverseSurface,
        edge = KozmosThemeTokens.semanticsInverseSurface,
        words = KozmosThemeTokens.semanticsInverseOnsurface
    )
}

/**
 * A short label over [content], shown while [visible], on [side] of it.
 *
 * @param tone [KozmosTooltipTone.Default], the page's surface, or
 * [KozmosTooltipTone.Inverse], the dark tooltip (decision 192). After
 * [visible], so a trailing [content] lambda still compiles.
 * @param onOpenChange React's `onOpenChange` (GAP-466): given, the tooltip
 * watches [content] and asks for [visible]. True as a pointer rests on it, as
 * the keyboard's focus reaches it and as a finger holds it, which is then no
 * click; false as they leave, a second and a half after the finger lifts, and
 * at a press or Escape, which close one the app opened itself too. Without it
 * nothing is watched.
 * @param contentDescription What TalkBack reads in place of [tooltip], for
 * words that read badly: React's `TooltipContent` `aria-label`.
 */
@Composable
fun KozmosTooltip(
    tooltip: String,
    modifier: Modifier = Modifier,
    side: KozmosTooltipSide = KozmosTooltipSide.Top,
    visible: Boolean = false,
    tone: KozmosTooltipTone = KozmosTooltipTone.Default,
    onOpenChange: ((Boolean) -> Unit)? = null,
    contentDescription: String? = null,
    content: @Composable () -> Unit
) {
    val watch = if (onOpenChange == null) null else rememberTooltipWatch(visible, onOpenChange)
    Box(modifier = if (watch == null) modifier else modifier.then(watch.modifier), contentAlignment = Alignment.Center) {
        content()
        if (visible) {
            val offsetPx = with(LocalDensity.current) {
                KozmosDimensions.primitivesLayoutSpacing50.roundToPx()
            }
            Popup(
                popupPositionProvider = TooltipPositionProvider(side, offsetPx),
                // A press anywhere else, while a held one's words linger.
                onDismissRequest = watch?.let { it::dismiss }
            ) {
                TooltipBubble(text = tooltip, side = side, tone = tone, contentDescription = contentDescription)
            }
        }
    }
}

/** The call as it was before `onOpenChange`: one that passes all of it by position still compiles. */
@Composable
fun KozmosTooltip(
    tooltip: String,
    modifier: Modifier,
    side: KozmosTooltipSide,
    visible: Boolean,
    tone: KozmosTooltipTone,
    content: @Composable () -> Unit
) = KozmosTooltip(tooltip, modifier, side, visible, tone, null, null, content)

/** How long a held tooltip stays once the finger lifts: Android's own (`ViewConfiguration.getLongPressTooltipHideTimeout`). */
private const val TooltipLingerMillis = 1500L

/** What a tooltip opens for, and what it asks of its app as they come and go. */
private class TooltipWatch(private val scope: CoroutineScope) {
    var ask: (Boolean) -> Unit = {}
    /** Whether the bubble is shown now, whoever asked for it. */
    var shown = false
    private var pointed = false
    private var focused = false
    private var held = false
    /** Closed by a press or Escape: it stays closed until all it opened for is gone. */
    private var dismissed = false
    private var asked = false
    private var pressed = false
    private var closing = false
    private var lingering: Job? = null

    private fun settle() {
        val wanted = pointed || focused || held
        if (!wanted) dismissed = false
        val next = wanted && !dismissed
        if (next == asked) return
        asked = next
        if (!next) {
            // Once: a press that ends a hover, or that reaches the bubble too,
            // comes again before the app has drawn its answer.
            closing = true
            scope.launch {
                withFrameNanos { }
                closing = false
            }
        }
        ask(next)
    }

    fun dismiss() {
        lingering?.cancel()
        held = false
        dismissed = true
        // One the app opened by itself is asked to close too, as Radix's is.
        if (shown && !closing) asked = true
        settle()
    }

    val modifier: Modifier = Modifier
        .onFocusChanged {
            // Focus a press brings, as a text field's, is not the keyboard's.
            focused = it.hasFocus && (focused || !pressed)
            settle()
        }
        .onPreviewKeyEvent { event ->
            val closes = (asked || shown) && event.type == KeyEventType.KeyDown && event.key == Key.Escape
            if (closes) dismiss()
            closes
        }
        .pointerInput(Unit) {
            awaitPointerEventScope {
                while (true) {
                    val event = awaitPointerEvent(PointerEventPass.Initial)
                    if (event.changes.any { it.type == PointerType.Touch }) continue
                    pointed = when (event.type) {
                        PointerEventType.Enter -> true
                        PointerEventType.Exit -> false
                        // Once the bubble has laid out, Compose 1.6 sends the
                        // first move outside as a move, and no exit after it.
                        else -> pointed && event.changes.none { it.isOutOfBounds(size, Size.Zero) }
                    }
                    settle()
                }
            }
        }
        .pointerInput(Unit) {
            // Seen before the content sees it, and taken from it only once held.
            awaitEachGesture {
                val down = awaitFirstDown(requireUnconsumed = false, pass = PointerEventPass.Initial)
                pressed = true
                dismiss()
                val ended = withTimeoutOrNull(viewConfiguration.longPressTimeoutMillis) {
                    waitForUpOrCancellation(PointerEventPass.Initial)
                    true
                }
                if (ended == null && down.type == PointerType.Touch) {
                    dismissed = false
                    held = true
                    settle()
                }
                while (currentEvent.changes.any { it.pressed }) {
                    val event = awaitPointerEvent(PointerEventPass.Initial)
                    if (held && event.changes.all { it.changedToUpIgnoreConsumed() }) event.changes.forEach { it.consume() }
                }
                // The content sees the lift after this does, and may take focus by it.
                awaitPointerEvent(PointerEventPass.Final)
                pressed = false
                if (held) lingering = scope.launch {
                    delay(TooltipLingerMillis)
                    held = false
                    settle()
                }
            }
        }
}

@Composable
private fun rememberTooltipWatch(shown: Boolean, onOpenChange: (Boolean) -> Unit): TooltipWatch {
    val scope = rememberCoroutineScope()
    val watch = remember { TooltipWatch(scope) }
    SideEffect {
        watch.ask = onOpenChange
        watch.shown = shown
    }
    return watch
}

@Composable
internal fun TooltipBubble(
    text: String,
    side: KozmosTooltipSide,
    modifier: Modifier = Modifier,
    tone: KozmosTooltipTone = KozmosTooltipTone.Default,
    contentDescription: String? = null
) {
    val physical = side.physical(LocalLayoutDirection.current)
    val colors = tone.colors()
    when (physical) {
        KozmosTooltipSide.Top -> {
            Column(modifier = modifier, horizontalAlignment = Alignment.CenterHorizontally) {
                TooltipSurface(text, colors, contentDescription)
                TooltipTip(physical, colors)
            }
        }
        KozmosTooltipSide.Bottom -> {
            Column(modifier = modifier, horizontalAlignment = Alignment.CenterHorizontally) {
                TooltipTip(physical, colors)
                TooltipSurface(text, colors, contentDescription)
            }
        }
        // A side tooltip sits on its trigger's physical side, and its tip,
        // drawn in physical coordinates, points at the trigger: laid out from
        // the physical left in either reading direction. Right to left, a
        // Row put the tip at its start, the right: on the far side, pointing
        // into the bubble. The text inside still reads right to left.
        KozmosTooltipSide.Right -> {
            Row(modifier = modifier, horizontalArrangement = Arrangement.Absolute.Left, verticalAlignment = Alignment.CenterVertically) {
                TooltipTip(physical, colors)
                TooltipSurface(text, colors, contentDescription)
            }
        }
        // Left; Leading and Trailing are resolved to Left or Right above.
        else -> {
            Row(modifier = modifier, horizontalArrangement = Arrangement.Absolute.Left, verticalAlignment = Alignment.CenterVertically) {
                TooltipSurface(text, colors, contentDescription)
                TooltipTip(physical, colors)
            }
        }
    }
}

@Composable
private fun TooltipSurface(text: String, colors: TooltipColors, name: String?) {
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
    Text(
        text = text,
        style = kozmosTextStyle(14.sp),
        color = colors.words,
        modifier = Modifier
            .kozmosShadow(KozmosShadowRole.Overlay, shape)
            .background(colors.surface, shape)
            .border(1.dp, colors.edge, shape)
            .padding(
                horizontal = KozmosDimensions.primitivesLayoutSpacing150,
                vertical = KozmosDimensions.primitivesLayoutSpacing75
            )
            .then(if (name.isNullOrBlank()) Modifier else Modifier.clearAndSetSemantics { contentDescription = name })
    )
}

@Composable
private fun TooltipTip(side: KozmosTooltipSide, colors: TooltipColors) {
    // Above its bubble, as React's arrow is drawn above the content's shadow:
    // where the tip came before the bubble (Right, Bottom), the bubble's
    // shadow fell over it, greying it (#E0E0E0 on a #FFFFFF bubble). And 1
    // over the bubble's edge, as the web's tip and Figma's (site GAP-74), so
    // the edge does not run across where the two meet.
    val x = when (side) { KozmosTooltipSide.Right -> 1.dp; KozmosTooltipSide.Left -> (-1).dp; else -> 0.dp }
    val y = when (side) { KozmosTooltipSide.Bottom -> 1.dp; KozmosTooltipSide.Top -> (-1).dp; else -> 0.dp }
    Canvas(modifier = Modifier.zIndex(1f).absoluteOffset(x, y).size(width = tipWidth(side), height = tipHeight(side))) {
        drawPath(tooltipTipPath(side), color = colors.edge)
        drawPath(tooltipTipPath(side, 1.dp.toPx()), color = colors.surface)
    }
}

private fun DrawScope.tooltipTipPath(side: KozmosTooltipSide, line: Float = 0f): Path {
    val (width, height) = size
    return when (side) {
        KozmosTooltipSide.Top -> kozmosBubblePointer(Offset.Zero, Offset(width, 0f), Offset(width / 2f, height), line)
        KozmosTooltipSide.Bottom -> kozmosBubblePointer(Offset(0f, height), Offset(width, height), Offset(width / 2f, 0f), line)
        KozmosTooltipSide.Right -> kozmosBubblePointer(Offset(width, 0f), Offset(width, height), Offset(0f, height / 2f), line)
        // Left; the bubble passes a physical side.
        else -> kozmosBubblePointer(Offset.Zero, Offset(0f, height), Offset(width, height / 2f), line)
    }
}

internal class TooltipPositionProvider(
    private val side: KozmosTooltipSide,
    private val offsetPx: Int
) : PopupPositionProvider {
    override fun calculatePosition(
        anchorBounds: IntRect,
        windowSize: IntSize,
        layoutDirection: LayoutDirection,
        popupContentSize: IntSize
    ): IntOffset {
        // Physical, resolved against the direction the popup is laid out in.
        return when (side.physical(layoutDirection)) {
            KozmosTooltipSide.Top -> IntOffset(
                x = anchorBounds.left + (anchorBounds.width - popupContentSize.width) / 2,
                y = anchorBounds.top - popupContentSize.height - offsetPx
            )
            KozmosTooltipSide.Right -> IntOffset(
                x = anchorBounds.right + offsetPx,
                y = anchorBounds.top + (anchorBounds.height - popupContentSize.height) / 2
            )
            KozmosTooltipSide.Bottom -> IntOffset(
                x = anchorBounds.left + (anchorBounds.width - popupContentSize.width) / 2,
                y = anchorBounds.bottom + offsetPx
            )
            // Left; Leading and Trailing are resolved to Left or Right above.
            else -> IntOffset(
                x = anchorBounds.left - popupContentSize.width - offsetPx,
                y = anchorBounds.top + (anchorBounds.height - popupContentSize.height) / 2
            )
        }
    }
}

// The tip's size, for a physical side: across a side tooltip's tip is its height.
private fun tipWidth(side: KozmosTooltipSide) = when (side) {
    KozmosTooltipSide.Top,
    KozmosTooltipSide.Bottom -> 8.dp
    else -> 4.dp
}

private fun tipHeight(side: KozmosTooltipSide) = when (side) {
    KozmosTooltipSide.Top,
    KozmosTooltipSide.Bottom -> 4.dp
    else -> 8.dp
}
