package com.kozmos.components.hotspot

import android.graphics.Canvas
import android.graphics.ColorFilter
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PixelFormat
import android.graphics.drawable.Drawable
import android.view.View
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.tween
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.input.pointer.PointerEvent
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.PointerEventType
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.layout.findRootCoordinates
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.node.ModifierNodeElement
import androidx.compose.ui.node.PointerInputModifierNode
import androidx.compose.ui.platform.InspectorInfo
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.motion.rememberKozmosAnimatorScale
import com.kozmos.components.surface.KozmosCorner
import com.kozmos.tokens.KozmosMotion
import com.kozmos.tokens.KozmosThemeTokens
import kotlin.math.roundToInt

/** What a hotspot looks like and how it moves, the web's (owned-hotspot.css): all of it is here. */
internal object KozmosHotspotLook {
    val Dot = 8.dp

    /** The circle that stays round it. */
    val Still = 24.dp
    const val StillOpacity = 0.25f

    /** A ripple grows from [Dot]'s size to this. */
    val Ripple = 32.dp
    const val RippleOpacity = 0.35f

    /** In milliseconds: a ripple grows through all of one, and has faded by [Faded]. */
    const val Cycle = 1600f
    const val Faded = 1200f

    /** How many it draws as it arrives. */
    const val Arrival = 3
    val easing = KozmosMotion.semanticsMotionEasingInOut

    /** It leaves in this, on CSS's `ease`, as the web's animation runs. */
    const val Leaves = KozmosMotion.semanticsMotionDurationQuick
    val leaving = CubicBezierEasing(0.25f, 0.1f, 0.25f, 1f)

    val color: Color @Composable get() = KozmosThemeTokens.primitivesColorsTheme500

    /** How wide a ripple is, [millis] into them. */
    fun across(millis: Float): Dp = Dot + (Ripple - Dot) * easing.transform(millis % Cycle / Cycle)

    /** And how much of its colour it has. */
    fun opacity(millis: Float): Float = RippleOpacity * (1f - easing.transform((millis % Cycle / Faded).coerceAtMost(1f)))
}

/**
 * A dot on the corner of the control to press (GAP-324), React's `Hotspot`: a
 * tour's step that waits for a press, or a hint on a screen that has no tour.
 * Put it on the control, and it goes where the control goes and leaves when
 * the control does. Before `clickable` or `focusable` in a modifier of your
 * own, as `onFocusChanged` is, so that it hears the focus.
 *
 * It is 8 across, in theme 500, on the control's top corner at the end of the
 * line: the right, or the left in a right-to-left layout. As it arrives it
 * ripples three times, then a circle 24 across stays round it; the control
 * hovered or focused, it ripples once more. With the phone's animations off,
 * or a theme provider's motion reduced, it is the dot and its circle from the
 * start. [visible] false fades it out.
 *
 * It takes no touch, and TalkBack hears nothing of it: say what to press in
 * the step's instruction, or in words beside the control. Use one at a time.
 *
 * It is drawn over all that its window's Compose view holds: a card or a bar
 * that cuts what is in it does not cut the dot, a `KozmosTourStep`'s dim does
 * not dim it, and the step's card is over it. A dialog, a menu and a drawer
 * are windows of their own and cover it. Scrolled out of its list, it is not
 * drawn. Give [visible] false while something of your own is over the control.
 */
fun Modifier.kozmosHotspot(visible: Boolean = true): Modifier = composed(
    inspectorInfo = {
        name = "kozmosHotspot"
        properties["visible"] = visible
    }
) {
    val scale = rememberKozmosAnimatorScale()
    val moves = scale > 0f && scale.isFinite()
    val shown = remember { Animatable(if (visible) 1f else 0f) }
    val gone by remember { derivedStateOf { shown.value == 0f } }
    LaunchedEffect(visible) {
        when {
            visible -> shown.snapTo(1f)
            moves -> shown.animateTo(0f, tween(KozmosHotspotLook.Leaves, easing = KozmosHotspotLook.leaving))
            else -> shown.snapTo(0f)
        }
    }
    if (!visible && (gone || !moves)) return@composed Modifier

    val view = LocalView.current
    val dot = remember(view) { KozmosHotspotDot(view) { shown.value } }
    dot.density = LocalDensity.current
    dot.atLeft = LocalLayoutDirection.current == LayoutDirection.Rtl
    dot.moves = moves
    val color = KozmosHotspotLook.color.toArgb()
    SideEffect {
        dot.color = color
        dot.leaving = !visible
        view.invalidate()
    }
    DisposableEffect(dot) {
        view.overlay.add(dot)
        onDispose { view.overlay.remove(dot) }
    }
    LaunchedEffect(dot) { snapshotFlow { shown.value }.collect { view.invalidate() } }
    val ripples = dot.ripples
    LaunchedEffect(ripples, moves) {
        ripples ?: return@LaunchedEffect
        var start = -1L
        while (moves && ripples.millis < ripples.count * KozmosHotspotLook.Cycle) {
            withFrameNanos { now ->
                if (start < 0) start = now
                ripples.millis = (now - start) / 1_000_000f / scale
            }
            view.invalidate()
        }
        // Done, or the motion was turned off part way through.
        dot.ripples = null
        view.invalidate()
    }
    Modifier
        .onGloballyPositioned(dot::positioned)
        .then(HoverElement(dot))
        .onFocusChanged { dot.focused(it.hasFocus) }
}

/** What covers a hotspot though it is drawn in the same view: a tour step's card. */
private class HotspotCover(val view: View, val card: () -> LayoutCoordinates?, val corner: Dp)

private val covers = mutableListOf<HotspotCover>()

/** [card], drawn in [view] with corners of [corner], is over any hotspot there. */
@Composable
internal fun KozmosCoversHotspots(view: View, corner: Dp, card: () -> LayoutCoordinates?) = DisposableEffect(view) {
    val cover = HotspotCover(view, card, corner)
    covers += cover
    onDispose { covers -= cover }
}

/** Ripples being drawn: how many, and how far into them it is. */
private class Ripples(val count: Int) {
    var millis = 0f
}

/**
 * One hotspot, drawn in its view's overlay: over everything the composition
 * draws, and no part of its layout, its touches or what TalkBack walks. It
 * reads where its control is each time it is drawn, after the composition has
 * been laid out for that frame.
 */
private class KozmosHotspotDot(private val view: View, private val shown: () -> Float) : Drawable() {
    var density = Density(1f)
    var atLeft = false
    var moves = false
    var color = 0
    var leaving = false
    var ripples by mutableStateOf<Ripples?>(null)
    private var control: LayoutCoordinates? = null
    private var arrived = false
    private var focused = false
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)

    fun positioned(coordinates: LayoutCoordinates) {
        control = coordinates
        if (coordinates.size == IntSize.Zero) arrived = false
        else if (!arrived && corner() != null) {
            arrived = true
            if (moves) ripples = Ripples(KozmosHotspotLook.Arrival)
        }
        view.invalidate()
    }

    /** The control is hovered or focused: one more, once those it draws are done. */
    fun again() {
        if (moves && ripples == null && corner() != null) ripples = Ripples(1)
    }

    fun focused(now: Boolean) {
        if (now && !focused) again()
        focused = now
    }

    /** The control's top corner at the line's end, in the view; null where it has none, or has scrolled out of what clips it. */
    private fun corner(): Offset? {
        val control = control?.takeIf { it.isAttached && it.size != IntSize.Zero } ?: return null
        val root = control.findRootCoordinates()
        // A button of 44 stands in a target of 48: its own corner, not the target's.
        val (beside, over) = with(KozmosCorner) { density.beyondDrawing(control.size.width) to density.beyondDrawing(control.size.height) }
        val at = root.localPositionOf(control, Offset(if (atLeft) beside.toFloat() else (control.size.width - beside).toFloat(), over.toFloat()))
        val seen: Rect = root.localBoundingBoxOf(control, clipBounds = true)
        val radius = with(density) { KozmosHotspotLook.Dot.toPx() / 2 }
        return at.takeIf { !seen.isEmpty && seen.inflate(radius).contains(it) }
    }

    override fun draw(canvas: Canvas) {
        val at = corner() ?: return
        val drawing = canvas.save()
        for (cover in covers) if (cover.view === view) cover.card()?.takeIf { it.isAttached }?.let { card ->
            val box = card.findRootCoordinates().localBoundingBoxOf(card)
            val corner = with(density) { cover.corner.toPx() }
            canvas.clipOutPath(Path().apply { addRoundRect(box.left, box.top, box.right, box.bottom, corner, corner, Path.Direction.CW) })
        }
        fun circle(across: Dp, opacity: Float) {
            paint.color = color
            paint.alpha = (paint.alpha * opacity).roundToInt()
            canvas.drawCircle(at.x, at.y, with(density) { across.toPx() / 2 }, paint)
        }
        // Leaving, it fades as one thing.
        val shown = if (leaving) shown() else 1f
        if (shown < 1f) {
            val room = with(density) { KozmosHotspotLook.Ripple.toPx() }
            canvas.saveLayerAlpha(at.x - room, at.y - room, at.x + room, at.y + room, (255 * shown).roundToInt())
        }
        val drawn = ripples
        if (drawn?.count != KozmosHotspotLook.Arrival) circle(KozmosHotspotLook.Still, KozmosHotspotLook.StillOpacity)
        if (drawn != null) circle(KozmosHotspotLook.across(drawn.millis), KozmosHotspotLook.opacity(drawn.millis))
        circle(KozmosHotspotLook.Dot, 1f)
        canvas.restoreToCount(drawing)
    }

    override fun setAlpha(alpha: Int) = Unit
    override fun setColorFilter(colorFilter: ColorFilter?) = Unit
    @Deprecated("Deprecated in Java")
    override fun getOpacity(): Int = PixelFormat.TRANSLUCENT
}

/** Hears a pointer come over the control, as `hoverable` does, and takes nothing of it. */
private data class HoverElement(val dot: KozmosHotspotDot) : ModifierNodeElement<HoverNode>() {
    override fun create() = HoverNode(dot)
    override fun update(node: HoverNode) { node.dot = dot }
    override fun InspectorInfo.inspectableProperties() = Unit
}

private class HoverNode(var dot: KozmosHotspotDot) : Modifier.Node(), PointerInputModifierNode {
    override fun onPointerEvent(pointerEvent: PointerEvent, pass: PointerEventPass, bounds: IntSize) {
        if (pass == PointerEventPass.Initial && pointerEvent.type == PointerEventType.Enter) dot.again()
    }
    override fun onCancelPointerInput() = Unit
}
