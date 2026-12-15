package com.kozmos.components.tourstep

import android.view.View
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.focusable
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusProperties
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.input.InputMode
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.pointer.AwaitPointerEventScope
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.layout.boundsInRoot
import androidx.compose.ui.layout.findRootCoordinates
import androidx.compose.ui.layout.layout
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.onPlaced
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalInputModeManager
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.backdrop.KozmosCutoutBands
import com.kozmos.components.backdrop.KozmosCutoutHole
import com.kozmos.components.backdrop.drawKozmosCutout
import com.kozmos.components.backdrop.kozmosCutoutColors
import com.kozmos.components.backdrop.kozmosCutoutHole
import com.kozmos.components.backdrop.placeKozmosCutoutBands
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.button.KozmosButtonSize
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.heading.KozmosHeading
import com.kozmos.components.heading.KozmosHeadingLevel
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.icon.resolveIconVector
import com.kozmos.components.iconbutton.KozmosIconButton
import com.kozmos.components.notice.KozmosNotice
import com.kozmos.components.notice.KozmosNoticeIcon
import com.kozmos.components.notice.KozmosNoticeIconAlign
import com.kozmos.components.notice.KozmosNoticeLive
import com.kozmos.components.notice.KozmosNoticeTone
import com.kozmos.components.text.KozmosText
import com.kozmos.components.text.KozmosTextStyle
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosShadows
import com.kozmos.tokens.KozmosThemeTokens
import kotlinx.coroutines.launch
import kotlin.math.roundToInt

/** Which side of its target the card prefers, React's `side`; it moves to the other where there is no room. */
enum class KozmosTourStepSide { Top, Right, Bottom, Left }

/** Where the card lines up along its target's side, React's `align`: start and end follow the reading direction. */
enum class KozmosTourStepAlign { Start, Center, End }

/** The instruction's tone, React's `instructionTone`: Info points (Pointr's cursor-02), Warning keeps its mark. */
enum class KozmosTourStepInstructionTone { Info, Warning }

/** The position's words by default, as React's "{step} of {count}". */
fun kozmosTourStepPosition(step: Int, count: Int): String = "$step of $count"

/**
 * How many steps a tour has and the one shown, as React's `tourStepCount`: no
 * `stepCount` is 0, no position and no progress; a step past the count reads
 * as the last, one before the first as the first.
 */
internal data class KozmosTourStepCount(val count: Int, val shown: Int) {
    companion object {
        fun of(stepCount: Int?, step: Int): KozmosTourStepCount {
            val count = (stepCount ?: 0).coerceAtLeast(0)
            return KozmosTourStepCount(count, step.coerceAtLeast(1).coerceAtMost(count))
        }
    }
}

/**
 * Where the card sits, worked out before anything is drawn: beside the anchor
 * on its side, or the other side where it runs out of room, lined up by its
 * align, slid to keep 16dp from the region's edges, as React's (Radix's)
 * placement does. With nothing to point at it sits in the middle, no arrow
 * (decision 139). In pixels, from the region's top left.
 */
internal data class KozmosTourStepPlacement(
    val origin: Offset,
    /** The anchor's side the card is on; null in the middle. */
    val side: KozmosTourStepSide?,
    /** The arrow's middle along the card's edge facing the anchor, from its left or top. */
    val arrow: Float,
    /** The card's size, as placed. */
    val size: Size = Size.Zero
) {
    companion object {
        /** From the region's edges, layout.spacing.200. */
        val Edge = 16.dp
        /**
         * The card's edge from its anchor: React's offset (the cut-out's 8 and
         * ring's 2, 3 to the arrow's tip, less the arrow's 1 over the card)
         * and the arrow's 12.
         */
        val Offset = 24.dp
        val ArrowWidth = 24.dp
        val ArrowDepth = 12.dp

        private val KozmosTourStepSide.vertical get() = this == KozmosTourStepSide.Top || this == KozmosTourStepSide.Bottom
        private val KozmosTourStepSide.opposite
            get() = when (this) {
                KozmosTourStepSide.Top -> KozmosTourStepSide.Bottom
                KozmosTourStepSide.Bottom -> KozmosTourStepSide.Top
                KozmosTourStepSide.Left -> KozmosTourStepSide.Right
                KozmosTourStepSide.Right -> KozmosTourStepSide.Left
            }

        /**
         * The side the card goes on: the preferred one, else the other where it
         * runs over less. Beside a target with no room either side, above or
         * below it instead: a native choice, where React narrows the card.
         */
        fun side(card: Size, anchor: Rect, bounds: Rect, preferred: KozmosTourStepSide, edge: Float, offset: Float): KozmosTourStepSide {
            fun overflow(on: KozmosTourStepSide): Float {
                val room = when (on) {
                    KozmosTourStepSide.Top -> anchor.top - (bounds.top + edge)
                    KozmosTourStepSide.Bottom -> bounds.bottom - edge - anchor.bottom
                    KozmosTourStepSide.Left -> anchor.left - (bounds.left + edge)
                    KozmosTourStepSide.Right -> bounds.right - edge - anchor.right
                }
                return ((if (on.vertical) card.height else card.width) + offset - room).coerceAtLeast(0f)
            }
            var placed = preferred
            if (overflow(preferred) > 0 && overflow(preferred.opposite) < overflow(preferred)) placed = preferred.opposite
            if (!placed.vertical && overflow(placed) > 0) {
                placed = if (overflow(KozmosTourStepSide.Bottom) <= overflow(KozmosTourStepSide.Top)) KozmosTourStepSide.Bottom else KozmosTourStepSide.Top
            }
            return placed
        }

        fun place(
            card: Size,
            anchor: Rect?,
            bounds: Rect,
            side: KozmosTourStepSide,
            align: KozmosTourStepAlign,
            layoutDirection: LayoutDirection,
            edge: Float,
            offset: Float,
            corner: Float,
            arrowWidth: Float
        ): KozmosTourStepPlacement {
            val inner = Rect(bounds.left + edge, bounds.top + edge, bounds.right - edge, bounds.bottom - edge)
            fun clamp(value: Float, low: Float, high: Float) = if (high < low) low else value.coerceIn(low, high)
            if (anchor == null) {
                return KozmosTourStepPlacement(
                    Offset(
                        clamp(bounds.center.x - card.width / 2, inner.left, inner.right - card.width),
                        clamp(bounds.center.y - card.height / 2, inner.top, inner.bottom - card.height)
                    ),
                    null,
                    0f,
                    card
                )
            }
            val placed = side(card, anchor, bounds, side, edge, offset)
            val rtl = layoutDirection == LayoutDirection.Rtl
            var x: Float
            var y: Float
            if (placed.vertical) {
                y = if (placed == KozmosTourStepSide.Top) anchor.top - offset - card.height else anchor.bottom + offset
                val start = if (rtl) anchor.right - card.width else anchor.left
                val end = if (rtl) anchor.left else anchor.right - card.width
                x = when (align) {
                    KozmosTourStepAlign.Start -> start
                    KozmosTourStepAlign.Center -> anchor.center.x - card.width / 2
                    KozmosTourStepAlign.End -> end
                }
            } else {
                x = if (placed == KozmosTourStepSide.Left) anchor.left - offset - card.width else anchor.right + offset
                y = when (align) {
                    KozmosTourStepAlign.Start -> anchor.top
                    KozmosTourStepAlign.Center -> anchor.center.y - card.height / 2
                    KozmosTourStepAlign.End -> anchor.bottom - card.height
                }
            }
            // Slid to stay inside, across and along: a card with no room covers
            // its anchor rather than leave the region.
            x = clamp(x, inner.left, inner.right - card.width)
            y = clamp(y, inner.top, inner.bottom - card.height)
            val inset = corner + arrowWidth / 2
            val arrow = if (placed.vertical) clamp(anchor.center.x - x, inset, card.width - inset)
            else clamp(anchor.center.y - y, inset, card.height - inset)
            return KozmosTourStepPlacement(Offset(x, y), placed, arrow, card)
        }
    }
}

/**
 * Something a tour step can light and point at: hand it to
 * [Modifier.kozmosTourTarget] on the control, and to [KozmosTourStep]'s
 * `target` or `anchor`. It holds where the control is and the focus that goes
 * back to it when a step closes.
 */
@Stable
class KozmosTourTarget internal constructor() {
    internal var coordinates: LayoutCoordinates? = null
    /** The view its composition is drawn in, which may be another window's: a popup's or a dialog's. */
    internal var view: View? = null
    internal var moved by mutableIntStateOf(0)
    private var lastBounds: Rect? = null
    internal val focusRequester = FocusRequester()
    /** While a step lights it: a press on it is outside the card, as React's. */
    internal var pressed: (() -> Unit)? = null
    /** Focus is being handed back: the control takes it in touch mode too. */
    internal var takesFocus = false
    internal var hasFocus = false

    internal fun positioned(coordinates: LayoutCoordinates) {
        this.coordinates = coordinates
        val bounds = coordinates.boundsInRoot()
        if (bounds != lastBounds) {
            lastBounds = bounds
            moved++
        }
    }

    internal fun gone() {
        coordinates = null
        view = null
        lastBounds = null
        moved++
    }

    /**
     * Focus back to the control, where it can take it: in touch mode too,
     * where a button takes none of its own, as TalkBack's users are.
     */
    internal fun focus() {
        takesFocus = true
        try {
            focusRequester.requestFocus()
        } catch (_: IllegalStateException) {
            // Not on screen any more: focus stays where the system puts it.
        }
        if (!hasFocus) takesFocus = false
    }
}

/** A tour target that lives as long as the screen does. */
@Composable
fun rememberKozmosTourTarget(): KozmosTourTarget = remember { KozmosTourTarget() }

/**
 * Marks a control a tour step can light and point at. Put it before the
 * control's own click and focus, so focus can be handed back to it. It can
 * be in another composition than the step's: a popup's, a dialog's, or a
 * ComposeView's inside a View.
 */
fun Modifier.kozmosTourTarget(target: KozmosTourTarget): Modifier = composed {
    val view = LocalView.current
    DisposableEffect(target) { onDispose { target.gone() } }
    this
        .onPlaced {
            target.view = view
            target.coordinates = it
        }
        .onGloballyPositioned { target.positioned(it) }
        // Lit, a press on it is outside the card too, as React's: watched as
        // it passes, so the control still takes it.
        .pointerInput(target) {
            awaitEachGesture { if (awaitPress(viewConfiguration.touchSlop)) target.pressed?.invoke() }
        }
        // Outside the control's own focus rules, so they give way: handed
        // back, it takes focus in touch mode too.
        .focusProperties { if (target.takesFocus) canFocus = true }
        .focusRequester(target.focusRequester)
        .onFocusChanged {
            target.hasFocus = it.hasFocus
            if (!it.hasFocus) target.takesFocus = false
        }
}

/** A press, down and up within [slop], watched before the control under it, which still gets it. */
private suspend fun AwaitPointerEventScope.awaitPress(slop: Float): Boolean {
    val down = awaitFirstDown(requireUnconsumed = false, pass = PointerEventPass.Initial)
    while (true) {
        val change = awaitPointerEvent(PointerEventPass.Initial).changes.firstOrNull { it.id == down.id } ?: return false
        if (!change.pressed) return true
        if ((change.position - down.position).getDistance() > slop) return false
    }
}

/**
 * [of] in [own]'s space, wherever it is drawn: in [own]'s composition, or in
 * another's, a popup's or a dialog's, through the screen. Null when either
 * is not on screen.
 */
private fun boundsOf(of: KozmosTourTarget?, own: LayoutCoordinates?, ownView: View): Rect? {
    val theirs = of?.coordinates ?: return null
    if (own == null || !own.isAttached || !theirs.isAttached) return null
    if (own.findRootCoordinates() === theirs.findRootCoordinates()) return own.localBoundingBoxOf(theirs, clipBounds = false)
    val theirView = of.view ?: return null
    fun window(view: View): Offset {
        val at = IntArray(2)
        view.rootView.getLocationOnScreen(at)
        return Offset(at[0].toFloat(), at[1].toFloat())
    }
    val shift = window(theirView) - window(ownView)
    val far = Offset(theirs.size.width.toFloat(), theirs.size.height.toFloat())
    return Rect(
        own.windowToLocal(theirs.localToWindow(Offset.Zero) + shift),
        own.windowToLocal(theirs.localToWindow(far) + shift)
    )
}

/** What the card keeps between frames, outside composition. */
private class KozmosTourStepFocusMemory {
    var inCard = false
    var wasOpen = false
}

/** Whether Next had focus as it was turned off. */
private class KozmosTourStepNextFocus {
    var had = false
}

/** Its 120 at least, beside a target with less room: the card still reads, and scrolls. */
private val CardFloor = 120.dp

/**
 * One step of a product tour (GAP-188), React's `TourStep`. Draw it last in
 * the `Box` it is drawn over, the screen or a sheet, filling it: Backdrop dims
 * the box and its cut-out lights [target], which still takes taps; the card
 * sits beside it on [side], lined up by [align], its arrow pointing at it. With
 * [anchor], the card sits beside that instead while [target] stays lit
 * (GAP-220). With no target, or one not on screen, the whole box is dimmed and
 * the card sits in its middle.
 *
 * The tour's name and position, Close, a title, a body, what to do now as an
 * info or warning Notice, any [content], the progress as a bar, and the
 * footer: a dismiss link at the start, then Back, a secondary action and Next.
 * With no [stepCount] it draws no position and no progress; with no Back and
 * no Next it is a coachmark (GAP-157), a single hint beside a control.
 *
 * It is one step and it is controlled: the sequence, pausing and resuming are
 * the product's. Keep one and change its values as the tour moves on. TalkBack
 * hears the card as a pane named by [title] as it opens and with each new
 * step; focus moves to Next, or to the card when Next is disabled or absent,
 * and back to the anchor, else the target, when the step closes with focus in
 * it. In touch mode, where TalkBack's users are and a button takes no focus,
 * it moves to the card, and is still handed back. Escape and Back call
 * [onClose]; a tap on the dim or on the lit target, and focus moving out of
 * the card from a keyboard, call [onInteractOutside] and leave the step
 * open, and the target still takes its tap. The card is no taller than the
 * room on its side of what it points at, 120 at least, and scrolls inside.
 *
 * @param positionLabel The position's words, "2 of 5" by default.
 * @param instruction What to do now. One that arrives or changes within a
 * step is read out; a new step's is read with the step, not as an update.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun KozmosTourStep(
    title: String,
    modifier: Modifier = Modifier,
    open: Boolean = true,
    target: KozmosTourTarget? = null,
    anchor: KozmosTourTarget? = null,
    tourLabel: String? = null,
    step: Int = 1,
    stepCount: Int? = null,
    body: String? = null,
    instruction: String? = null,
    instructionTone: KozmosTourStepInstructionTone = KozmosTourStepInstructionTone.Info,
    onBack: (() -> Unit)? = null,
    onNext: (() -> Unit)? = null,
    nextDisabled: Boolean = false,
    onSecondary: (() -> Unit)? = null,
    onDismiss: (() -> Unit)? = null,
    onClose: (() -> Unit)? = null,
    backLabel: String = "Back",
    nextLabel: String = "Next",
    secondaryLabel: String = "Not now",
    dismissLabel: String = "Don't show again",
    closeLabel: String = "Close",
    progressLabel: String = "Tour progress",
    positionLabel: (step: Int, count: Int) -> String = ::kozmosTourStepPosition,
    side: KozmosTourStepSide = KozmosTourStepSide.Bottom,
    align: KozmosTourStepAlign = KozmosTourStepAlign.Center,
    onInteractOutside: (() -> Unit)? = null,
    content: (@Composable ColumnScope.() -> Unit)? = null
) {
    val memory = remember { KozmosTourStepFocusMemory() }
    val scope = rememberCoroutineScope()
    val giveBack = anchor ?: target
    // Read as this composition starts, before the card goes: was focus in it?
    val handBack = memory.wasOpen && !open && memory.inCard
    SideEffect {
        memory.wasOpen = open
        if (handBack) {
            memory.inCard = false
            scope.launch {
                withFrameNanos { }
                giveBack?.focus()
            }
        }
    }
    if (!open) return

    val outside by rememberUpdatedState(onInteractOutside)
    val close by rememberUpdatedState(onClose)
    val density = LocalDensity.current
    val direction = LocalLayoutDirection.current
    val ownView = LocalView.current
    val inputMode = LocalInputModeManager.current
    // A press on the lit target is outside the card, as React's.
    DisposableEffect(target) {
        target?.pressed = { outside?.invoke() }
        onDispose { target?.pressed = null }
    }
    // Where the step's box is, from its last placing: the room beside what
    // the card points at is measured from it.
    var own by remember { mutableStateOf<LayoutCoordinates?>(null) }
    val fontScale = density.fontScale
    // The card's widths follow the reader's text size, as React's rem do: 372,
    // the design's step card; 420 with nothing to point at (decision 139); 432
    // with the dismiss link, wherever it sits.
    val stepWidth = 372.dp * fontScale
    val centredWidth = 420.dp * fontScale
    val wideWidth = 432.dp * fontScale
    // Worked out as the card is placed and read as the dim and the arrow are
    // drawn, in the same frame.
    var hole by remember { mutableStateOf<KozmosCutoutHole?>(null) }
    var placement by remember { mutableStateOf<KozmosTourStepPlacement?>(null) }
    val cutoutColors = kozmosCutoutColors()
    val arrowFill = KozmosThemeTokens.semanticsSurface0
    val arrowEdge = KozmosThemeTokens.primitivesBorderBevelBottom
    val counted = KozmosTourStepCount.of(stepCount, step)
    val position = if (counted.count > 0) positionLabel(counted.shown, counted.count) else null

    // Back, as Escape, closes the step.
    BackHandler(enabled = onClose != null) { close?.invoke() }

    Layout(
        content = {
            Spacer(Modifier.fillMaxSize().drawBehind { drawKozmosCutout(hole, cutoutColors) })
            KozmosCutoutBands { outside?.invoke() }
            KozmosTourStepCard(
                title = title,
                tourLabel = tourLabel?.takeIf { it.isNotEmpty() },
                step = step,
                position = position,
                counted = counted,
                body = body?.takeIf { it.isNotEmpty() },
                instruction = instruction?.takeIf { it.isNotEmpty() },
                instructionTone = instructionTone,
                onBack = onBack,
                onNext = onNext,
                nextDisabled = nextDisabled,
                onSecondary = onSecondary,
                onDismiss = onDismiss,
                onClose = onClose,
                backLabel = backLabel,
                nextLabel = nextLabel,
                secondaryLabel = secondaryLabel,
                dismissLabel = dismissLabel,
                closeLabel = closeLabel,
                progressLabel = progressLabel,
                inTouchMode = { inputMode.inputMode == InputMode.Touch },
                onFocusInCard = { inCard ->
                    val left = memory.inCard && !inCard
                    memory.inCard = inCard
                    // Focus moving out of the card from a keyboard is outside
                    // it, as React's; not as the step closes.
                    if (left && inputMode.inputMode == InputMode.Keyboard) {
                        scope.launch {
                            withFrameNanos { }
                            if (memory.wasOpen && !memory.inCard) outside?.invoke()
                        }
                    }
                },
                content = content
            )
            Spacer(Modifier.fillMaxSize().drawBehind { placement?.let { drawKozmosTourStepArrow(it, arrowFill, arrowEdge) } })
        },
        modifier = modifier.fillMaxSize().onPlaced { own = it }
    ) { measurables, constraints ->
        val width = constraints.maxWidth
        val height = constraints.maxHeight
        val fixed = Constraints.fixed(width, height)
        val edge = KozmosTourStepPlacement.Edge.toPx()
        val offset = KozmosTourStepPlacement.Offset.toPx()
        val dim = measurables[0].measure(fixed)
        val bands = measurables.subList(1, 5).map { it.measure(fixed) }
        // Measured again whenever a target moves, comes or goes.
        target?.moved
        anchor?.moved
        val from = own
        val by = boundsOf(anchor, from, ownView) ?: boundsOf(target, from, ownView)
        // With nothing on screen to point at, centred and 420, as React's.
        val wants = when {
            onDismiss != null -> wideWidth
            by == null -> centredWidth
            else -> stepWidth
        }.roundToPx()
        val cardWidth = wants.coerceAtMost((width - 2 * edge).roundToInt()).coerceAtLeast(0)
        // No taller than the room on its side of what it points at, as
        // React's max-block-size: beside it where its width fits there, else
        // above or below it, where the room is more; 120 at least.
        val inner = (height - 2 * edge).coerceAtLeast(0f)
        val horizontal = side == KozmosTourStepSide.Left || side == KozmosTourStepSide.Right
        val room = when {
            by == null -> inner
            horizontal && cardWidth + offset <= maxOf(by.left - edge, width - edge - by.right) -> inner
            else -> maxOf(by.top - edge - offset, height - edge - by.bottom - offset)
        }
        val tallest = minOf(inner, maxOf(room, CardFloor.toPx()))
        val card = measurables[5].measure(
            Constraints(minWidth = cardWidth, maxWidth = cardWidth, maxHeight = tallest.roundToInt().coerceAtLeast(0))
        )
        val arrow = measurables[6].measure(fixed)
        // Until the box has been placed once, what it points at is not known:
        // the card is drawn from the next frame, measured for its room.
        val unmeasured = (target != null || anchor != null) && from == null
        layout(width, height) {
            val placedAt = coordinates
            val lit = boundsOf(target, placedAt, ownView)
            val placedBy = boundsOf(anchor, placedAt, ownView) ?: lit
            val placed = KozmosTourStepPlacement.place(
                card = Size(card.width.toFloat(), card.height.toFloat()),
                anchor = placedBy,
                bounds = Rect(0f, 0f, width.toFloat(), height.toFloat()),
                side = side,
                align = align,
                layoutDirection = direction,
                edge = edge,
                offset = KozmosTourStepPlacement.Offset.toPx(),
                corner = KozmosDimensions.semanticsRadiusControl.toPx(),
                arrowWidth = KozmosTourStepPlacement.ArrowWidth.toPx()
            )
            val litHole = lit?.let {
                kozmosCutoutHole(it, KozmosDimensions.primitivesLayoutSpacing100.toPx(), KozmosDimensions.semanticsRadiusControl.toPx())
            }
            hole = litHole
            placement = placed
            dim.place(0, 0)
            placeKozmosCutoutBands(bands, litHole, width, height)
            if (unmeasured) {
                card.placeWithLayer(placed.origin.x.roundToInt(), placed.origin.y.roundToInt()) { alpha = 0f }
            } else {
                card.place(placed.origin.x.roundToInt(), placed.origin.y.roundToInt())
            }
            if (!unmeasured) arrow.place(0, 0)
        }
    }
}

/** The arrow, 24 across and 12 deep, from the card's edge to the anchor, 1 over the card's edge. */
private fun androidx.compose.ui.graphics.drawscope.DrawScope.drawKozmosTourStepArrow(
    placed: KozmosTourStepPlacement,
    fill: Color,
    edge: Color
) {
    val side = placed.side ?: return
    val width = KozmosTourStepPlacement.ArrowWidth.toPx()
    val depth = KozmosTourStepPlacement.ArrowDepth.toPx()
    val one = 1.dp.toPx()
    val o = placed.origin
    val path = Path()
    when (side) {
        KozmosTourStepSide.Bottom -> {
            val x = o.x + placed.arrow
            path.moveTo(x - width / 2, o.y + one); path.lineTo(x, o.y + one - depth); path.lineTo(x + width / 2, o.y + one)
        }
        KozmosTourStepSide.Top -> {
            val x = o.x + placed.arrow
            val y = o.y + placed.size.height - one
            path.moveTo(x - width / 2, y); path.lineTo(x, y + depth); path.lineTo(x + width / 2, y)
        }
        KozmosTourStepSide.Right -> {
            val y = o.y + placed.arrow
            path.moveTo(o.x + one, y - width / 2); path.lineTo(o.x + one - depth, y); path.lineTo(o.x + one, y + width / 2)
        }
        KozmosTourStepSide.Left -> {
            val y = o.y + placed.arrow
            val x = o.x + placed.size.width - one
            path.moveTo(x, y - width / 2); path.lineTo(x + depth, y); path.lineTo(x, y + width / 2)
        }
    }
    path.close()
    // A soft edge under it, as React's drop shadow in the bevel's colour.
    translate(top = one) { drawPath(path, edge) }
    drawPath(path, fill)
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun KozmosTourStepCard(
    title: String,
    tourLabel: String?,
    step: Int,
    position: String?,
    counted: KozmosTourStepCount,
    body: String?,
    instruction: String?,
    instructionTone: KozmosTourStepInstructionTone,
    onBack: (() -> Unit)?,
    onNext: (() -> Unit)?,
    nextDisabled: Boolean,
    onSecondary: (() -> Unit)?,
    onDismiss: (() -> Unit)?,
    onClose: (() -> Unit)?,
    backLabel: String,
    nextLabel: String,
    secondaryLabel: String,
    dismissLabel: String,
    closeLabel: String,
    progressLabel: String,
    inTouchMode: () -> Boolean,
    onFocusInCard: (Boolean) -> Unit,
    content: (@Composable ColumnScope.() -> Unit)?
) {
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
    val cardFocus = remember { FocusRequester() }
    val nextFocus = remember { FocusRequester() }
    val close by rememberUpdatedState(onClose)
    val nextTakesFocus = onNext != null && !nextDisabled
    // Focus into the step as it opens and with each new step: Next, else the
    // card, as React's card takes it. In touch mode, as focus moves, a button
    // takes none: the card does.
    LaunchedEffect(step) {
        withFrameNanos { }
        try {
            (if (nextTakesFocus && !inTouchMode()) nextFocus else cardFocus).requestFocus()
        } catch (_: IllegalStateException) {
            // Not laid out yet: the card stays where focus is.
        }
    }
    // Next turned off with focus drops it out of the step: the card keeps
    // it, so the reader stays in the step and it is not a move outside.
    val next = remember { KozmosTourStepNextFocus() }
    LaunchedEffect(nextDisabled) {
        if (nextDisabled && next.had) {
            next.had = false
            try {
                cardFocus.requestFocus()
            } catch (_: IllegalStateException) {
                // Not laid out: focus stays where the system puts it.
            }
        }
    }
    val gap = KozmosDimensions.primitivesLayoutSpacing150
    val hasActions = onBack != null || onSecondary != null || onNext != null
    Column(
        Modifier
            .shadow(KozmosShadows.semanticsElevationOverlay, shape)
            .clip(shape)
            .background(KozmosThemeTokens.semanticsSurface0)
            .border(1.dp, KozmosThemeTokens.semanticsBorderSubtle, shape)
            // A pane named by its title: TalkBack says it as the step opens
            // and with each new one, as a reader hears React's dialog.
            .semantics { paneTitle = title }
            .onFocusChanged { onFocusInCard(it.hasFocus) }
            .onKeyEvent { event ->
                val escape = event.key == Key.Escape && event.type == KeyEventType.KeyUp
                if (escape) close?.invoke()
                escape && close != null
            }
            .focusRequester(cardFocus)
            .focusable()
            // The sections scroll inside the card when the box is shorter.
            .verticalScroll(rememberScrollState())
            .padding(KozmosDimensions.primitivesLayoutSpacing200)
    ) {
        KozmosTourStepHeader(title, tourLabel, position, onClose, closeLabel)
        if (body != null) {
            Spacer(Modifier.height(gap))
            Text(
                body,
                style = MaterialTheme.typography.bodyMedium,
                color = KozmosThemeTokens.primitivesColorsForeground400
            )
        }
        // Mounted anew with each step, empty or not, as React keys its card
        // by step: a new step's instruction is read with the step, and one
        // that arrives or changes within the step is read out. Merged, so
        // the region itself says it. Empty, it takes no place, so no gap is
        // drawn for it.
        if (instruction != null) Spacer(Modifier.height(gap))
        key(step) {
            Box(Modifier.fillMaxWidth().semantics(mergeDescendants = true) { liveRegion = LiveRegionMode.Polite }) {
                if (instruction != null) {
                    KozmosNotice(
                        summary = instruction,
                        tone = if (instructionTone == KozmosTourStepInstructionTone.Info) KozmosNoticeTone.Info else KozmosNoticeTone.Warning,
                        // What to do points; a warning keeps its own mark.
                        icon = if (instructionTone == KozmosTourStepInstructionTone.Info) {
                            KozmosNoticeIcon.Custom {
                                Icon(KozmosPointrIcons.Cursor02, contentDescription = null, modifier = Modifier.size(16.dp))
                            }
                        } else {
                            KozmosNoticeIcon.Tone
                        },
                        iconAlign = KozmosNoticeIconAlign.Center,
                        collapsible = false,
                        live = KozmosNoticeLive.Off
                    )
                }
            }
        }
        if (content != null) {
            Spacer(Modifier.height(gap))
            Column(verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100), content = content)
        }
        if (position != null && counted.count > 0) {
            Spacer(Modifier.height(gap))
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(gap)) {
                Box(
                    Modifier
                        .weight(1f)
                        .height(8.dp)
                        .clip(RoundedCornerShape(50))
                        .background(KozmosThemeTokens.primitivesColorsBackground200)
                        // Read as the position, "2 of 5", not as a percentage.
                        .semantics {
                            contentDescription = progressLabel
                            progressBarRangeInfo = ProgressBarRangeInfo(counted.shown.toFloat(), 0f..counted.count.toFloat())
                            stateDescription = position
                        }
                ) {
                    Box(
                        Modifier
                            .fillMaxHeight()
                            .fillMaxWidth(counted.shown.toFloat() / counted.count)
                            .background(KozmosThemeTokens.primitivesColorsTheme600)
                    )
                }
                // The bar's own value and the eyebrow say it to a reader.
                Text(
                    position,
                    style = MaterialTheme.typography.bodySmall,
                    color = KozmosThemeTokens.primitivesColorsForeground400,
                    modifier = Modifier.clearAndSetSemantics { }
                )
            }
        }
        if (onDismiss != null || hasActions) {
            Spacer(Modifier.height(gap))
            KozmosTourStepFooter(
                dismiss = onDismiss?.let { dismiss ->
                    {
                        KozmosButton(onClick = dismiss, variant = KozmosButtonVariant.Link, size = KozmosButtonSize.Sm) {
                            Text(dismissLabel)
                        }
                    }
                },
                actions = if (!hasActions) null else {
                    {
                        FlowRow(
                            horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100, Alignment.End),
                            verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100)
                        ) {
                            if (onBack != null) {
                                KozmosButton(onClick = onBack, variant = KozmosButtonVariant.Ghost, size = KozmosButtonSize.Sm) {
                                    Text(backLabel)
                                }
                            }
                            if (onSecondary != null) {
                                KozmosButton(onClick = onSecondary, variant = KozmosButtonVariant.Outline, size = KozmosButtonSize.Sm) {
                                    Text(secondaryLabel)
                                }
                            }
                            if (onNext != null) {
                                KozmosButton(
                                    onClick = onNext,
                                    modifier = Modifier
                                        .focusRequester(nextFocus)
                                        .onFocusChanged { if (it.isFocused) next.had = true else if (!nextDisabled) next.had = false },
                                    size = KozmosButtonSize.Sm,
                                    enabled = !nextDisabled
                                ) {
                                    Text(nextLabel)
                                }
                            }
                        }
                    }
                }
            )
        }
    }
}

/**
 * The tour's name and position, 8 over the title, and Close in the top end
 * corner, out of the flow: the words wrap 8 before it, its icon ends 16 in, on
 * the words' first line.
 */
@Composable
private fun KozmosTourStepHeader(
    title: String,
    tourLabel: String?,
    position: String?,
    onClose: (() -> Unit)?,
    closeLabel: String
) {
    val eyebrow = listOfNotNull(tourLabel, position)
    Box(Modifier.fillMaxWidth()) {
        Column(
            Modifier
                .fillMaxWidth()
                .padding(end = if (onClose != null) CloseRoom else 0.dp),
            verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100)
        ) {
            if (eyebrow.isNotEmpty()) {
                Text(
                    eyebrow.joinToString(" · "),
                    style = MaterialTheme.typography.bodySmall.copy(fontSize = 12.sp, lineHeight = 16.sp),
                    fontWeight = FontWeight.SemiBold,
                    color = KozmosThemeTokens.primitivesColorsTheme600,
                    // The dot is not read: "Map tour, 2 of 5".
                    modifier = Modifier.semantics { contentDescription = eyebrow.joinToString(", ") }
                )
            }
            KozmosHeading(text = title, level = KozmosHeadingLevel.H4)
        }
        if (onClose != null) {
            // Centred on the first line, the title's 28 or the eyebrow's 16,
            // and taking no height: the sections' 12 follows the words.
            val line = if (eyebrow.isEmpty()) 28.dp else 16.dp
            KozmosIconButton(
                icon = resolveIconVector("x-close"),
                onClick = onClose,
                contentDescription = closeLabel,
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .layout { measurable, constraints ->
                        val close = measurable.measure(constraints.copy(minHeight = 0))
                        layout(close.width, 0) {
                            close.placeRelative(CloseOutset.roundToPx(), (line.roundToPx() - close.height) / 2)
                        }
                    }
            )
        }
    }
}

/** Close's 44 ends 2 inside the card's edge, its icon on the sections' 16. */
private val CloseOutset = 14.dp
/** The words end 8 before Close's 44: 2 + 44 + 8, less the sections' 16. */
private val CloseRoom = 38.dp

/**
 * The dismiss link at the start and the actions at the end, on one line where
 * they fit; else the link, then the actions under it, still at the end.
 */
@Composable
private fun KozmosTourStepFooter(dismiss: (@Composable () -> Unit)?, actions: (@Composable () -> Unit)?) {
    Layout(
        content = {
            Box { dismiss?.invoke() }
            Box { actions?.invoke() }
        },
        modifier = Modifier.fillMaxWidth()
    ) { measurables, constraints ->
        val width = constraints.maxWidth
        val loose = constraints.copy(minWidth = 0, minHeight = 0)
        val link = measurables[0].measure(loose)
        val buttons = measurables[1].measure(loose)
        val gap = KozmosDimensions.primitivesLayoutSpacing100.roundToPx()
        val oneLine = link.width == 0 || buttons.width == 0 || link.width + gap + buttons.width <= width
        val height = if (oneLine) maxOf(link.height, buttons.height) else link.height + gap + buttons.height
        layout(width, height) {
            if (oneLine) {
                link.placeRelative(0, (height - link.height) / 2)
                buttons.placeRelative(width - buttons.width, (height - buttons.height) / 2)
            } else {
                link.placeRelative(0, 0)
                buttons.placeRelative(width - buttons.width, link.height + gap)
            }
        }
    }
}

// Previews: React's TourStep stories, over a screen.

@Composable
private fun KozmosTourStepPreviewScreen(
    step: @Composable (layers: KozmosTourTarget, search: KozmosTourTarget) -> Unit
) {
    KozmosMaterialTheme {
        val layers = rememberKozmosTourTarget()
        val search = rememberKozmosTourTarget()
        Box(Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground0)) {
            Column(Modifier.padding(24.dp), verticalArrangement = Arrangement.spacedBy(24.dp)) {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    KozmosIconButton(
                        icon = resolveIconVector("layers-three-01"),
                        onClick = {},
                        contentDescription = "Layers",
                        modifier = Modifier.kozmosTourTarget(layers)
                    )
                    KozmosIconButton(
                        icon = resolveIconVector("search-md"),
                        onClick = {},
                        contentDescription = "Search",
                        modifier = Modifier.kozmosTourTarget(search)
                    )
                }
                KozmosText("Floor plan", style = KozmosTextStyle.Headline)
            }
            step(layers, search)
        }
    }
}

@Preview(name = "Step", widthDp = 390, heightDp = 760)
@Composable
private fun KozmosTourStepPreview() = KozmosTourStepPreviewScreen { layers, _ ->
    KozmosTourStep(
        title = "Change what the map shows", target = layers, align = KozmosTourStepAlign.Start,
        tourLabel = "Map tour", step = 2, stepCount = 5,
        body = "Layers turns the map's labels, routes and heat on and off.",
        instruction = "Tap Layers to open it.", onBack = {}, onNext = {}, onClose = {}
    )
}

@Preview(name = "Next waits, warning", widthDp = 390, heightDp = 760)
@Composable
private fun KozmosTourStepWarningPreview() = KozmosTourStepPreviewScreen { _, search ->
    KozmosTourStep(
        title = "Find a place", target = search, align = KozmosTourStepAlign.End,
        tourLabel = "Map tour", step = 3, stepCount = 5,
        instruction = "Search needs a connection.", instructionTone = KozmosTourStepInstructionTone.Warning,
        nextDisabled = true, onBack = {}, onNext = {}, onClose = {}
    )
}

@Preview(name = "Welcome, centred", widthDp = 390, heightDp = 760)
@Composable
private fun KozmosTourStepWelcomePreview() = KozmosTourStepPreviewScreen { _, _ ->
    KozmosTourStep(
        title = "Welcome to the map", tourLabel = "Map tour", step = 1, stepCount = 5,
        body = "A short tour of what the map can do.", onNext = {}, onSecondary = {}, onDismiss = {}, onClose = {}
    )
}

@Preview(name = "Coachmark", widthDp = 390, heightDp = 760)
@Composable
private fun KozmosTourStepCoachmarkPreview() = KozmosTourStepPreviewScreen { layers, _ ->
    KozmosTourStep(
        title = "New: map layers", target = layers, align = KozmosTourStepAlign.Start,
        body = "Turn the heat map on here.", onClose = {}
    )
}

@Preview(
    name = "Right to left, dark, twice the text", widthDp = 390, heightDp = 760, fontScale = 2f, locale = "ar",
    uiMode = android.content.res.Configuration.UI_MODE_NIGHT_YES
)
@Composable
private fun KozmosTourStepRtlDarkPreview() = KozmosTourStepPreviewScreen { layers, _ ->
    KozmosTourStep(
        title = "Change what the map shows", target = layers, align = KozmosTourStepAlign.Start,
        tourLabel = "Map tour", step = 2, stepCount = 5,
        body = "Layers turns the map's labels, routes and heat on and off.",
        onBack = {}, onNext = {}, onClose = {}
    )
}
