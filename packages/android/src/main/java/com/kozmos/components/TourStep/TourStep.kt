package com.kozmos.components.tourstep

import android.content.Context
import android.view.View
import android.view.accessibility.AccessibilityManager
import androidx.activity.compose.BackHandler
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.tween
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
import androidx.compose.runtime.CompositionLocalProvider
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
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusProperties
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.CompositingStrategy
import androidx.compose.ui.graphics.TransformOrigin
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
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.onPlaced
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalInputModeManager
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.node.RootForTest
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getAllSemanticsNodes
import androidx.compose.ui.semantics.getOrNull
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
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.tooltip.kozmosBubblePointer
import com.kozmos.components.backdrop.KozmosCutoutTaps
import com.kozmos.components.backdrop.KozmosCutoutGlide
import com.kozmos.components.backdrop.LocalKozmosCutoutDrawn
import com.kozmos.components.backdrop.KozmosCutoutHole
import com.kozmos.components.backdrop.drawKozmosCutout
import com.kozmos.components.backdrop.kozmosCutoutColors
import com.kozmos.components.backdrop.kozmosCutoutHole
import com.kozmos.components.backdrop.placeKozmosCutoutTaps
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.button.KozmosButtonSize
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.heading.KozmosHeading
import com.kozmos.components.heading.KozmosHeadingLevel
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.icon.kozmosIconVector
import com.kozmos.components.iconbutton.KozmosIconButton
import com.kozmos.components.hotspot.KozmosCoversHotspots
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.motion.rememberKozmosAnimatorScale
import com.kozmos.components.notice.KozmosNotice
import com.kozmos.components.notice.KozmosNoticeIcon
import com.kozmos.components.notice.KozmosNoticeIconAlign
import com.kozmos.components.notice.KozmosNoticeLive
import com.kozmos.components.notice.KozmosNoticeTone
import com.kozmos.components.surface.KozmosCorner
import com.kozmos.components.surface.kozmosCornerEnd
import com.kozmos.components.surface.kozmosCornerTitle
import com.kozmos.components.surface.kozmosDrawnHeight
import com.kozmos.components.surface.kozmosInsideEdge
import com.kozmos.components.surface.kozmosShadow
import com.kozmos.components.text.KozmosText
import com.kozmos.components.text.KozmosTextStyle
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosMotion
import com.kozmos.tokens.KozmosShadowRole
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

/** Where the card goes, [side], or the middle (null), and the most room it may take there. */
internal data class KozmosTourStepFit(val side: KozmosTourStepSide?, val size: Size)

/**
 * Where the card sits, worked out before anything is drawn: beside the anchor
 * on its side, or the other side where it runs out of room, lined up by its
 * align, slid along its side to keep 16dp from the region's edges, as
 * React's (Radix's) placement does, and narrowed or shortened to the room it
 * has there, never below the floor ([fit]). With nothing to point at, or no
 * room to point at it, it sits in the middle, no arrow (decision 139,
 * GAP-382). In pixels, from the region's top left.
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
         * The side the card goes on, as React's (floating-ui's flip, with its
         * best fit): the preferred one where the card fits, else the other
         * where it fits there, else the one where it runs over less, the
         * preferred on a tie. It never leaves the axis: beside a target with
         * no room either side, the card stays beside it and is narrowed to
         * the room ([room]), as React's, down to the floor, below which [fit]
         * moves it to the other axis or the middle.
         */
        fun side(card: Size, anchor: Rect, bounds: Rect, preferred: KozmosTourStepSide, edge: Float, offset: Float): KozmosTourStepSide {
            fun overflow(on: KozmosTourStepSide): Float =
                ((if (on.vertical) card.height else card.width) - room(on, anchor, bounds, edge, offset)).coerceAtLeast(0f)
            return if (overflow(preferred) > 0 && overflow(preferred.opposite) < overflow(preferred)) preferred.opposite else preferred
        }

        /**
         * The room for the card on a side of its anchor, past the offset and
         * short of the edge: as wide as it may be beside it, as tall above or
         * below it. React's available width and height (floating-ui's size),
         * which its card's inline-size and max-block-size take. Less than
         * nothing where the anchor runs into the edge.
         */
        fun room(on: KozmosTourStepSide, anchor: Rect, bounds: Rect, edge: Float, offset: Float): Float = when (on) {
            KozmosTourStepSide.Top -> anchor.top - (bounds.top + edge) - offset
            KozmosTourStepSide.Bottom -> bounds.bottom - edge - anchor.bottom - offset
            KozmosTourStepSide.Left -> anchor.left - (bounds.left + edge) - offset
            KozmosTourStepSide.Right -> bounds.right - edge - anchor.right - offset
        }

        /**
         * The least room a side of what the card points at must give for
         * the card to go there (GAP-382): 240 across (or the card's own
         * width, where less), which the widest two-action footer (Back and
         * Next, or a secondary action and Next) fits at the default text
         * size, and 120 down. Where no side gives that, the card is drawn in
         * the middle, so it can always be seen and closed. It is room, not
         * the card's size.
         */
        val CardFloor = DpSize(240.dp, 120.dp)

        /** Whether [anchor] is wholly outside [bounds]: scrolled away, or off the screen. */
        fun outside(anchor: Rect, bounds: Rect): Boolean =
            anchor.right <= bounds.left || anchor.left >= bounds.right ||
                anchor.bottom <= bounds.top || anchor.top >= bounds.bottom

        /**
         * Where the card goes and the most room it may take, as React sizes
         * it, with a floor (GAP-382). On [preferred]'s axis first, as React's
         * flip: beside its anchor no wider than the room on the side it goes
         * to and as tall as the region inside its edges; above or below it
         * the region's inner width wide and as tall as the roomier side.
         * Where that axis cannot give [floor], the roomier side of the other
         * axis; where neither can, or the anchor is wholly outside the
         * region, in the middle, [centred] wide, as with nothing to point at.
         * [wants] is its width beside an anchor.
         */
        fun fit(
            wants: Float,
            centred: Float,
            anchor: Rect?,
            bounds: Rect,
            preferred: KozmosTourStepSide,
            edge: Float,
            offset: Float,
            floor: Size
        ): KozmosTourStepFit {
            val innerWidth = (bounds.width - 2 * edge).coerceAtLeast(0f)
            val innerHeight = (bounds.height - 2 * edge).coerceAtLeast(0f)
            val middle = KozmosTourStepFit(null, Size(minOf(centred, innerWidth), innerHeight))
            if (anchor == null || outside(anchor, bounds)) return middle
            val narrowest = minOf(floor.width, wants)
            fun room(on: KozmosTourStepSide) = room(on, anchor, bounds, edge, offset)
            fun beside(on: KozmosTourStepSide): KozmosTourStepFit? {
                val width = minOf(wants, room(on), innerWidth)
                return if (width >= narrowest && innerHeight >= floor.height) KozmosTourStepFit(on, Size(width, innerHeight)) else null
            }
            fun aboveOrBelow(on: KozmosTourStepSide, tall: Float): KozmosTourStepFit? {
                val width = minOf(wants, innerWidth)
                return if (width >= narrowest && tall >= floor.height) KozmosTourStepFit(on, Size(width, minOf(innerHeight, tall))) else null
            }
            fun roomier(one: KozmosTourStepSide, other: KozmosTourStepSide) = if (room(other) > room(one)) other else one
            val top = KozmosTourStepSide.Top
            val bottom = KozmosTourStepSide.Bottom
            val left = KozmosTourStepSide.Left
            val right = KozmosTourStepSide.Right
            return if (preferred.vertical) {
                // React's flip picks top or bottom by the card's height as it
                // is placed: it is no taller than the roomier side.
                aboveOrBelow(preferred, maxOf(room(top), room(bottom)))
                    ?: beside(roomier(right, left))
                    ?: middle
            } else {
                beside(side(Size(wants, 0f), anchor, bounds, preferred, edge, offset))
                    ?: roomier(bottom, top).let { aboveOrBelow(it, room(it)) }
                    ?: middle
            }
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
                // Slid along its side to stay inside, never off its anchor
                // (floating-ui's shift with its limiter, as Radix sets it).
                x = clamp(x, inner.left, inner.right - card.width).coerceIn(anchor.left - card.width, anchor.right)
            } else {
                x = if (placed == KozmosTourStepSide.Left) anchor.left - offset - card.width else anchor.right + offset
                y = when (align) {
                    KozmosTourStepAlign.Start -> anchor.top
                    KozmosTourStepAlign.Center -> anchor.center.y - card.height / 2
                    KozmosTourStepAlign.End -> anchor.bottom - card.height
                }
                y = clamp(y, inner.top, inner.bottom - card.height).coerceIn(anchor.top - card.height, anchor.bottom)
            }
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
 * back to it when a step closes. Marked on several views, it is lit as one
 * box round them all, as React lights an element drawn by several boxes.
 */
@Stable
class KozmosTourTarget internal constructor() {
    /** One view marked with this target: where it is, the window it is drawn in, and its focus. */
    internal class Mark {
        var coordinates: LayoutCoordinates? = null
        /** The view its composition is drawn in, which may be another window's: a popup's or a dialog's. */
        var view: View? = null
        var lastBounds: Rect? = null
        val focusRequester = FocusRequester()
        var hasFocus = false
    }

    /** The views marked with it, in the order they were marked. */
    internal val marks = mutableListOf<Mark>()
    /** Bumped as a marked view moves, comes or goes: the step measures again. */
    internal var moved by mutableIntStateOf(0)
    /** Bumped as a view is marked or leaves: what is lit has changed, and the cut-out glides. */
    internal var members by mutableIntStateOf(0)
    /**
     * While a step lights it: a press on it, at a point on the screen, is
     * outside the card, as React's. Null, it takes no presses at all.
     */
    internal var pressed by mutableStateOf<((Offset) -> Unit)?>(null)
    /** Focus is being handed back: the control takes it in touch mode too. */
    internal var takesFocus = false
    /** Whether a view marked with it has focus. */
    internal val hasFocus: Boolean get() = marks.any { it.hasFocus }

    internal fun marked(mark: Mark) {
        if (mark in marks) return
        marks += mark
        members++
        moved++
    }

    internal fun positioned(mark: Mark, coordinates: LayoutCoordinates) {
        mark.coordinates = coordinates
        val bounds = coordinates.boundsInRoot()
        if (bounds != mark.lastBounds) {
            mark.lastBounds = bounds
            moved++
        }
    }

    /** A marked view has gone, or is marked with another target: it is lit no more, and its focus goes with it. */
    internal fun gone(mark: Mark) {
        marks -= mark
        mark.coordinates = null
        mark.view = null
        mark.lastBounds = null
        mark.hasFocus = false
        if (!hasFocus) takesFocus = false
        members++
        moved++
    }

    /**
     * Focus back to the first view marked, where it can take it: in touch
     * mode too, where a button takes none of its own, as TalkBack's users are.
     */
    internal fun focus() {
        val to = marks.firstOrNull() ?: return
        takesFocus = true
        try {
            to.focusRequester.requestFocus()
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
 * ComposeView's inside a View. Several views marked with one target are lit
 * as one box round them all. A target no step lights changes nothing: it
 * takes no touches from what is under it.
 */
fun Modifier.kozmosTourTarget(target: KozmosTourTarget): Modifier = composed {
    val view = LocalView.current
    val mark = remember(target) { KozmosTourTarget.Mark() }
    DisposableEffect(target, mark) {
        target.marked(mark)
        onDispose { target.gone(mark) }
    }
    val pressed = target.pressed
    this
        .onPlaced {
            mark.view = view
            mark.coordinates = it
        }
        .onGloballyPositioned { target.positioned(mark, it) }
        // Lit, a press on it is outside the card too, as React's: watched as
        // it passes, so the control still takes it.
        .then(
            if (pressed == null) Modifier else Modifier.pointerInput(target, pressed) {
                awaitEachGesture {
                    val at = awaitPress(viewConfiguration.touchSlop) ?: return@awaitEachGesture
                    val placed = mark.coordinates ?: return@awaitEachGesture
                    if (placed.isAttached) pressed(screenOf(placed, view, at))
                }
            }
        )
        // Outside the control's own focus rules, so they give way: handed
        // back, it takes focus in touch mode too.
        .focusProperties { if (target.takesFocus) canFocus = true }
        .focusRequester(mark.focusRequester)
        .onFocusChanged {
            mark.hasFocus = it.hasFocus
            if (!target.hasFocus) target.takesFocus = false
        }
}

/** A press, down and up within [slop], watched before the control under it, which still gets it: where it went down. */
private suspend fun AwaitPointerEventScope.awaitPress(slop: Float): Offset? {
    val down = awaitFirstDown(requireUnconsumed = false, pass = PointerEventPass.Initial)
    while (true) {
        val change = awaitPointerEvent(PointerEventPass.Initial).changes.firstOrNull { it.id == down.id } ?: return null
        if (!change.pressed) return down.position
        if ((change.position - down.position).getDistance() > slop) return null
    }
}

/** Where a view's window is on the screen. */
private fun windowOf(view: View): Offset {
    val at = IntArray(2)
    view.rootView.getLocationOnScreen(at)
    return Offset(at[0].toFloat(), at[1].toFloat())
}

/** [local], a point in [coordinates], on the screen: through its window, which [view] is drawn in. */
private fun screenOf(coordinates: LayoutCoordinates, view: View, local: Offset): Offset =
    coordinates.localToWindow(local) + windowOf(view)

/**
 * [mark] in [own]'s space, wherever it is drawn: in [own]'s composition, or
 * in another's, a popup's or a dialog's, through the screen. Null when either
 * is not on screen.
 */
private fun boundsOf(mark: KozmosTourTarget.Mark, own: LayoutCoordinates?, ownView: View): Rect? {
    val theirs = mark.coordinates ?: return null
    if (own == null || !own.isAttached || !theirs.isAttached) return null
    if (own.findRootCoordinates() === theirs.findRootCoordinates()) return own.localBoundingBoxOf(theirs, clipBounds = false)
    val theirView = mark.view ?: return null
    val shift = windowOf(theirView) - windowOf(ownView)
    val far = Offset(theirs.size.width.toFloat(), theirs.size.height.toFloat())
    return Rect(
        own.windowToLocal(theirs.localToWindow(Offset.Zero) + shift),
        own.windowToLocal(theirs.localToWindow(far) + shift)
    )
}

/**
 * [of] in [own]'s space: the box round every view marked with it that has a
 * size, as React unites the boxes an element is drawn by. Null when none is
 * on screen.
 */
private fun boundsOf(of: KozmosTourTarget?, own: LayoutCoordinates?, ownView: View): Rect? {
    var united: Rect? = null
    for (mark in of?.marks.orEmpty()) {
        val box = boundsOf(mark, own, ownView) ?: continue
        if (box.width <= 0f && box.height <= 0f) continue
        united = united?.let {
            Rect(minOf(it.left, box.left), minOf(it.top, box.top), maxOf(it.right, box.right), maxOf(it.bottom, box.bottom))
        } ?: box
    }
    return united
}

/**
 * Whether TalkBack, or another service that explores by touch, is on, as a
 * test says it: Paparazzi's AccessibilityManager says no.
 */
internal val LocalKozmosTouchExploration = staticCompositionLocalOf<Boolean?> { null }

/** Whether a service that explores by touch is on, read when asked. */
@Composable
internal fun rememberTouchExploration(): () -> Boolean {
    val said = LocalKozmosTouchExploration.current
    val context = LocalContext.current
    return remember(said, context) {
        {
            said ?: ((context.getSystemService(Context.ACCESSIBILITY_SERVICE) as? AccessibilityManager)?.isTouchExplorationEnabled == true)
        }
    }
}

/** What the card keeps between frames, outside composition. */
private class KozmosTourStepFocusMemory {
    var inCard = false
    var wasOpen = false
}

/**
 * Whether something now holds input focus in [view]'s window: another view, or
 * a node of [view]'s composition that says it is focused. When the focused
 * node leaves the composition, a control or the product's content going with
 * its step, Compose clears focus and nothing holds it: focus has not moved.
 * A node that takes focus without saying so in its semantics (a bare
 * `focusTarget`) is not seen.
 */
internal fun kozmosFocusHeld(view: View): Boolean {
    val focused = view.rootView.findFocus()
    if (focused != null && focused !== view) return true
    val root = view as? RootForTest ?: return false
    return root.semanticsOwner.getAllSemanticsNodes(mergingEnabled = false).any {
        it.config.getOrNull(SemanticsProperties.Focused) == true
    }
}

/**
 * Where input focus goes as a step opens, and with each new step. From a
 * keyboard, as React's: Next, else the card. In touch mode with TalkBack, or
 * another service that explores by touch, the card, where a button takes no
 * focus. In touch mode without one, nowhere: a finger's user keeps focus where
 * it is, and a field its soft keyboard.
 */
internal enum class KozmosTourStepFocusIn {
    None, Card, Next;

    companion object {
        fun of(touch: Boolean, exploring: Boolean, nextTakesFocus: Boolean): KozmosTourStepFocusIn = when {
            !touch -> if (nextTakesFocus) Next else Card
            exploring -> Card
            else -> None
        }
    }
}

/** Whether Next had focus as it was turned off. */
private class KozmosTourStepNextFocus {
    var had = false
}

/**
 * How the card arrives, as React's popover zooms in: from 95 % and clear, 8
 * from its target's side, over the quick duration on CSS's `ease`, the curve
 * its animation runs on.
 */
private val ArrivalEasing = CubicBezierEasing(0.25f, 0.1f, 0.25f, 1f)
private val ArrivalSlide = 8.dp

/**
 * One step of a product tour (GAP-188), React's `TourStep`. Draw it last in
 * the `Box` it is drawn over, the screen or a sheet, filling it: Backdrop dims
 * the box and its cut-out lights [target], which still takes taps; the card
 * sits beside it on [side], lined up by [align], its arrow pointing at it. With
 * [anchor], the card sits beside that instead while [target] stays lit
 * (GAP-220). With no target, or one not on screen, the whole box is dimmed and
 * the card sits in its middle; so it does where no side of its target has
 * room for it 240 across (or its own width, where less) and 120 down
 * (GAP-382), after the other axis's roomier side: it can always be seen and
 * closed.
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
 * step. From a keyboard, focus moves to Next, or to the card when Next is
 * disabled or absent, and back to the anchor, else the target, when the step
 * closes with focus in it. In touch mode it moves only while TalkBack (a
 * service that explores by touch) is on: into the card, where a button takes
 * no focus, and back as the step closes. A finger's user keeps focus where it
 * is, and a field its soft keyboard. Escape and Back call [onClose]; a tap
 * on the dim or on the lit target, and focus moving from a keyboard to
 * something outside the card, call [onInteractOutside] and leave the step
 * open, and the target still takes its tap. A press in the card is never
 * outside it, nor is focus cleared as the node that held it goes with its
 * step, the card's control or [content]'s. Beside its target the card is no
 * wider than the room on its side; above or below, no taller; it scrolls
 * inside.
 *
 * It moves as React's does, on the motion tokens: each step's card arrives
 * as a popover does, and the cut-out glides from one target to the next over
 * the standard duration, while a target that moves is followed. Both follow
 * the system's animator duration scale, and neither moves with the system's
 * animations off.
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
    val inputMode = LocalInputModeManager.current
    val exploring = rememberTouchExploration()
    // Read as this composition starts, before the card goes: was focus in it?
    val handBack = memory.wasOpen && !open && memory.inCard
    SideEffect {
        memory.wasOpen = open
        if (handBack) {
            memory.inCard = false
            // From a keyboard, as React's; in touch mode only for TalkBack's
            // users, whose focus it is.
            if (inputMode.inputMode != InputMode.Touch || exploring()) {
                scope.launch {
                    withFrameNanos { }
                    giveBack?.focus()
                }
            }
        }
    }
    if (!open) return

    val outside by rememberUpdatedState(onInteractOutside)
    val close by rememberUpdatedState(onClose)
    val density = LocalDensity.current
    val direction = LocalLayoutDirection.current
    val ownView = LocalView.current
    // The system's animator duration scale: 0 with animations off. Compose
    // scales the arrival's tween by it; the glide's frames are scaled here.
    val animatorScale = rememberKozmosAnimatorScale()
    val animationsOn = animatorScale > 0f && animatorScale.isFinite()
    val probe = LocalKozmosCutoutDrawn.current
    // Where the card is: a press in it is never outside it, even on a lit
    // target that holds the step.
    val cardAt = remember { arrayOfNulls<LayoutCoordinates>(1) }
    KozmosCoversHotspots(ownView, KozmosCorner.Radius) { cardAt[0] }
    // A press on the lit target is outside the card, as React's.
    DisposableEffect(target) {
        target?.pressed = { at ->
            val card = cardAt[0]
            val inCard = card != null && card.isAttached &&
                Rect(screenOf(card, ownView, Offset.Zero), screenOf(card, ownView, Offset(card.size.width.toFloat(), card.size.height.toFloat()))).contains(at)
            if (!inCard) outside?.invoke()
        }
        onDispose { target?.pressed = null }
    }
    // Each step's card arrives as React's keyed popover does; at once with
    // the system's animations off.
    val arrival = remember(step) { Animatable(if (animationsOn) 0f else 1f) }
    LaunchedEffect(arrival) {
        arrival.animateTo(1f, tween(KozmosMotion.semanticsMotionDurationQuick, easing = ArrivalEasing))
    }
    // The cut-out glides from one target to the next; drawn as it goes.
    val glide = remember { KozmosCutoutGlide() }
    LaunchedEffect(glide.running) {
        while (glide.running) withFrameNanos { glide.tick(it) }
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
    val arrowEdge = KozmosThemeTokens.semanticsBorderSubtle
    val arrowShade = KozmosThemeTokens.primitivesBorderBevelBottom
    val counted = KozmosTourStepCount.of(stepCount, step)
    val position = if (counted.count > 0) positionLabel(counted.shown, counted.count) else null

    // Back, as Escape, closes the step.
    BackHandler(enabled = onClose != null) { close?.invoke() }

    Layout(
        content = {
            // The dim and its ring cover their box and no more (Backdrop's).
            Spacer(Modifier.fillMaxSize().clipToBounds().drawBehind { drawKozmosCutout(hole, cutoutColors) })
            KozmosCutoutTaps { outside?.invoke() }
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
                exploring = exploring,
                onFocusInCard = { inCard ->
                    val left = memory.inCard && !inCard
                    memory.inCard = inCard
                    // Focus moving out of the card from a keyboard is outside
                    // it, as React's: once it is somewhere else. Not as the
                    // step closes, and not as the focused node goes with its
                    // step, the card's control or the product's content,
                    // which leaves focus nowhere.
                    if (left && inputMode.inputMode == InputMode.Keyboard) {
                        scope.launch {
                            withFrameNanos { }
                            if (memory.wasOpen && !memory.inCard && kozmosFocusHeld(ownView)) outside?.invoke()
                        }
                    }
                },
                modifier = Modifier.onPlaced { cardAt[0] = it },
                content = content
            )
            Spacer(Modifier.fillMaxSize().drawBehind { placement?.let { drawKozmosTourStepArrow(it, arrowFill, arrowEdge, arrowShade) } })
        },
        modifier = modifier.fillMaxSize().onPlaced { own = it }
    ) { measurables, constraints ->
        val width = constraints.maxWidth
        val height = constraints.maxHeight
        val fixed = Constraints.fixed(width, height)
        val edge = KozmosTourStepPlacement.Edge.toPx()
        val offset = KozmosTourStepPlacement.Offset.toPx()
        val dim = measurables[0].measure(fixed)
        val taps = measurables[1].measure(fixed)
        // Measured again whenever a target moves, comes or goes.
        target?.moved
        anchor?.moved
        val from = own
        val by = boundsOf(anchor, from, ownView) ?: boundsOf(target, from, ownView)
        // Beside what it points at 372, with the dismiss link 432; with
        // nothing to point at, or no room to point at it, centred and 420,
        // as React's.
        val wants = (if (onDismiss != null) wideWidth else stepWidth).toPx()
        val centred = (if (onDismiss != null) wideWidth else centredWidth).toPx()
        // React's sizes: beside its target no wider than the room on the
        // side it goes to, above or below it no taller (floating-ui's size),
        // and on a side only where its room gives the floor: else in the
        // middle (GAP-382).
        val fits = KozmosTourStepPlacement.fit(
            wants, centred, by, Rect(0f, 0f, width.toFloat(), height.toFloat()), side, edge, offset,
            Size(KozmosTourStepPlacement.CardFloor.width.toPx(), KozmosTourStepPlacement.CardFloor.height.toPx())
        )
        val cardWidth = fits.size.width.toInt()
        val card = measurables[2].measure(
            Constraints(minWidth = cardWidth, maxWidth = cardWidth, maxHeight = fits.size.height.toInt().coerceAtLeast(0))
        )
        val arrow = measurables[3].measure(fixed)
        // Until the box has been placed once, what it points at is not known:
        // the card is drawn from the next frame, measured for its room.
        val unmeasured = (target != null || anchor != null) && from == null
        layout(width, height) {
            val placedAt = coordinates
            val lit = boundsOf(target, placedAt, ownView)
            val placedBy = boundsOf(anchor, placedAt, ownView) ?: lit
            val placed = KozmosTourStepPlacement.place(
                card = Size(card.width.toFloat(), card.height.toFloat()),
                // No room by it, or it is out of the region: in the middle.
                anchor = placedBy?.takeIf { fits.side != null },
                bounds = Rect(0f, 0f, width.toFloat(), height.toFloat()),
                side = fits.side ?: side,
                align = align,
                layoutDirection = direction,
                edge = edge,
                offset = KozmosTourStepPlacement.Offset.toPx(),
                corner = KozmosCorner.Radius.toPx(),
                arrowWidth = KozmosTourStepPlacement.ArrowWidth.toPx()
            )
            val litHole = lit?.let {
                kozmosCutoutHole(it, KozmosDimensions.primitivesLayoutSpacing100.toPx(), KozmosDimensions.semanticsRadiusControl.toPx())
            }
            // What is lit, by identity: a new target, or a view marked with
            // it or gone, glides; a target that moves is followed.
            val drawnHole = glide.hole(
                lit = target?.let { it to it.members },
                hole = litHole,
                animate = animationsOn,
                durationNanos = (KozmosMotion.semanticsMotionDurationStandard * 1_000_000L * animatorScale.coerceAtLeast(0f)).toLong(),
                easing = KozmosMotion.semanticsMotionEasingStandard
            )
            probe?.invoke(drawnHole)
            hole = drawnHole
            placement = placed
            dim.place(0, 0)
            placeKozmosCutoutTaps(taps, drawnHole)
            val x = placed.origin.x.roundToInt()
            val y = placed.origin.y.roundToInt()
            val arrived = arrival.value
            when {
                unmeasured -> card.placeWithLayer(x, y) { alpha = 0f }
                arrived >= 1f -> {
                    card.place(x, y)
                    arrow.place(0, 0)
                }
                else -> {
                    // From its target's side: down from above it, and so on.
                    val slide = (1f - arrived) * ArrivalSlide.toPx()
                    val toward = placed.side ?: KozmosTourStepSide.Bottom
                    val dx = when (toward) {
                        KozmosTourStepSide.Right -> -slide
                        KozmosTourStepSide.Left -> slide
                        else -> 0f
                    }
                    val dy = when (toward) {
                        KozmosTourStepSide.Bottom -> -slide
                        KozmosTourStepSide.Top -> slide
                        else -> 0f
                    }
                    val scale = 0.95f + 0.05f * arrived
                    // The alpha on each thing drawn, not on a layer, which
                    // would cut the card's shadow off at its edge.
                    card.placeWithLayer(x, y) {
                        alpha = arrived
                        compositingStrategy = CompositingStrategy.ModulateAlpha
                        scaleX = scale
                        scaleY = scale
                        translationX = dx
                        translationY = dy
                    }
                    // The arrow moves with the card, about the card's middle.
                    val middle = Offset(placed.origin.x + card.width / 2f, placed.origin.y + card.height / 2f)
                    arrow.placeWithLayer(0, 0) {
                        alpha = arrived
                        compositingStrategy = CompositingStrategy.ModulateAlpha
                        scaleX = scale
                        scaleY = scale
                        translationX = dx
                        translationY = dy
                        transformOrigin = TransformOrigin(middle.x / width.coerceAtLeast(1), middle.y / height.coerceAtLeast(1))
                    }
                }
            }
        }
    }
}

/** The arrow, 24 across and 12 deep, from the card's edge to the anchor, 1 over the card's edge. */
private fun androidx.compose.ui.graphics.drawscope.DrawScope.drawKozmosTourStepArrow(
    placed: KozmosTourStepPlacement,
    fill: Color,
    edge: Color,
    shade: Color
) {
    val side = placed.side ?: return
    val half = KozmosTourStepPlacement.ArrowWidth.toPx() / 2
    val depth = KozmosTourStepPlacement.ArrowDepth.toPx()
    val one = 1.dp.toPx()
    val o = placed.origin
    val middle = when (side) {
        KozmosTourStepSide.Bottom -> Offset(o.x + placed.arrow, o.y + one)
        KozmosTourStepSide.Top -> Offset(o.x + placed.arrow, o.y + placed.size.height - one)
        KozmosTourStepSide.Right -> Offset(o.x + one, o.y + placed.arrow)
        KozmosTourStepSide.Left -> Offset(o.x + placed.size.width - one, o.y + placed.arrow)
    }
    val along = when (side) {
        KozmosTourStepSide.Bottom, KozmosTourStepSide.Top -> Offset(half, 0f)
        KozmosTourStepSide.Right, KozmosTourStepSide.Left -> Offset(0f, half)
    }
    val out = when (side) {
        KozmosTourStepSide.Bottom -> Offset(0f, -depth)
        KozmosTourStepSide.Top -> Offset(0f, depth)
        KozmosTourStepSide.Right -> Offset(-depth, 0f)
        KozmosTourStepSide.Left -> Offset(depth, 0f)
    }
    val whole = kozmosBubblePointer(middle - along, middle + along, middle + out)
    // A soft shade toward its tip, as React's drop shadow in the bevel's
    // colour. None of it falls on the card: a faint line ran across the root.
    // Two steps, each half the one before, stand in for its blur of 1.
    val toTip = out / depth * one
    for ((step, strength) in listOf(2 to 0.25f, 1 to 0.5f)) {
        translate(toTip.x * step, toTip.y * step) { drawPath(whole, shade, alpha = strength) }
    }
    drawPath(whole, edge)
    drawPath(kozmosBubblePointer(middle - along, middle + along, middle + out, one), fill)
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
    exploring: () -> Boolean,
    onFocusInCard: (Boolean) -> Unit,
    modifier: Modifier,
    content: (@Composable ColumnScope.() -> Unit)?
) {
    // The panel's corner, 24, as React's: Close stands in it (decision 313).
    val shape = RoundedCornerShape(KozmosCorner.Radius)
    val cardFocus = remember { FocusRequester() }
    val nextFocus = remember { FocusRequester() }
    val close by rememberUpdatedState(onClose)
    val nextTakesFocus = onNext != null && !nextDisabled
    // Focus into the step as it opens and with each new step
    // (KozmosTourStepFocusIn): from a keyboard Next, else the card, as
    // React's; with TalkBack the card; with a finger alone, nowhere.
    LaunchedEffect(step) {
        withFrameNanos { }
        val into = when (KozmosTourStepFocusIn.of(inTouchMode(), exploring(), nextTakesFocus)) {
            KozmosTourStepFocusIn.Next -> nextFocus
            KozmosTourStepFocusIn.Card -> cardFocus
            KozmosTourStepFocusIn.None -> null
        }
        try {
            into?.requestFocus()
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
        modifier
            .kozmosShadow(KozmosShadowRole.Overlay, shape)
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
            .kozmosInsideEdge()
            // The sections scroll inside the card when the box is shorter.
            .verticalScroll(rememberScrollState())
            .padding(KozmosCorner.Pad)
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
                        KozmosButton(
                            onClick = dismiss,
                            variant = KozmosButtonVariant.Link,
                            size = KozmosButtonSize.Sm,
                            outlineEdge = null,
                            startsWithText = true
                        ) {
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
 * The tour's name and position, 8 over the title, and Close in the card's
 * corner (decision 313), out of the flow: the words wrap 12 before it, and
 * their first line is level with it.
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
    Row(
        Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(KozmosCorner.Before),
        verticalAlignment = Alignment.Top
    ) {
        Column(
            Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100)
        ) {
            if (eyebrow.isNotEmpty()) {
                val eyebrowStyle = MaterialTheme.typography.bodySmall.copy(fontSize = 12.sp, lineHeight = 16.sp)
                Text(
                    eyebrow.joinToString(" · "),
                    style = eyebrowStyle,
                    fontWeight = FontWeight.SemiBold,
                    color = KozmosThemeTokens.primitivesColorsTheme600,
                    modifier = Modifier
                        .then(if (onClose != null) Modifier.kozmosCornerTitle(eyebrowStyle) else Modifier)
                        // The dot is not read: "Map tour, 2 of 5".
                        .semantics { contentDescription = eyebrow.joinToString(", ") }
                )
            }
            // With no name over it the title's 28 is level with Close as it is.
            KozmosHeading(text = title, level = KozmosHeadingLevel.H4)
        }
        if (onClose != null) {
            // Taking no height: the sections' 12 follows the words.
            KozmosIconButton(
                icon = kozmosIconVector("x-close"),
                onClick = onClose,
                contentDescription = closeLabel,
                modifier = Modifier.kozmosCornerEnd(takesHeight = false)
            )
        }
    }
}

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
        modifier = Modifier.fillMaxWidth().kozmosDrawnHeight()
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
    // Drawn arrived: a preview draws one frame.
    CompositionLocalProvider(LocalKozmosAnimatorScale provides 0f) { KozmosMaterialTheme {
        val layers = rememberKozmosTourTarget()
        val search = rememberKozmosTourTarget()
        Box(Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground0)) {
            Column(Modifier.padding(24.dp), verticalArrangement = Arrangement.spacedBy(24.dp)) {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    KozmosIconButton(
                        icon = kozmosIconVector("layers-three-01"),
                        onClick = {},
                        contentDescription = "Layers",
                        modifier = Modifier.kozmosTourTarget(layers)
                    )
                    KozmosIconButton(
                        icon = kozmosIconVector("search-md"),
                        onClick = {},
                        contentDescription = "Search",
                        modifier = Modifier.kozmosTourTarget(search)
                    )
                }
                KozmosText("Floor plan", style = KozmosTextStyle.Headline)
            }
            step(layers, search)
        }
    } }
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
