package com.kozmos.components.backdrop

import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.animation.core.Easing
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.Outline
import androidx.compose.ui.graphics.PathFillType
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.Placeable
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens

/**
 * @param target What to light (GAP-189), as React's `target`: a rect in the
 * backdrop's own pixels, as `LayoutCoordinates.localBoundingBoxOf` reads it
 * there. The dim covers everything else, the cut-out is ringed 2dp in the
 * theme's 600, and a tap inside it reaches what it shows. Null, the one scrim
 * it always was.
 * @param targetPadding Room between the target and the cut-out's edge:
 * layout.spacing.100, 8dp.
 * @param targetRadius The cut-out's corner radius: radius.control, 16dp.
 * @param targets More to light, as React's list: everything given, [target]
 * with these, is lit as the one box round them all. A rect 0 by 0 is a point.
 * A rect is followed where it is, never glided to, as React follows one.
 */
@Composable
fun KozmosBackdrop(
    visible: Boolean = true,
    onTap: () -> Unit = {},
    modifier: Modifier = Modifier,
    target: Rect? = null,
    targetPadding: Dp = KozmosDimensions.primitivesLayoutSpacing100,
    targetRadius: Dp = KozmosDimensions.semanticsRadiusControl,
    targets: List<Rect> = emptyList()
) {
    if (visible) {
        val tap by rememberUpdatedState(onTap)
        val lit = kozmosCutoutUnion(listOfNotNull(target) + targets)
        if (lit != null) {
            val density = LocalDensity.current
            val hole = with(density) { kozmosCutoutHole(lit, targetPadding.toPx(), targetRadius.toPx()) }
            KozmosBackdropCutout(hole = { hole }, onTap = { tap() }, modifier = modifier)
            return
        }
        Box(
            modifier = modifier
                .fillMaxSize()
                // The scrim role, as React, Figma, the dialog and the drawer
                // draw it: black at half, in both themes. It was background/800
                // at 40 % until 2026-09-22, which turns light in dark mode.
                .background(KozmosThemeTokens.semanticsOverlayScrim)
                // A tap dismisses, but the scrim is no control: as React's
                // plain div and SwiftUI's tap gesture, it has no role, name
                // or focus, so TalkBack and a keyboard pass over it. The
                // overlay it dims has its own close and Back. It was a
                // `clickable` until 2026-10-20: an unnamed control TalkBack
                // focused, and a stop for a keyboard's Tab.
                .pointerInput(Unit) { detectTapGestures { tap() } }
        )
    }
}

/** The cut-out: its rect and corner radius, in pixels. */
internal data class KozmosCutoutHole(val rect: Rect, val radius: Float)

/** The one box round [rects], as React's cut-out unites a list; null for none. */
internal fun kozmosCutoutUnion(rects: List<Rect>): Rect? = rects.reduceOrNull { united, rect ->
    Rect(minOf(united.left, rect.left), minOf(united.top, rect.top), maxOf(united.right, rect.right), maxOf(united.bottom, rect.bottom))
}

/** Each cut-out as it is decided, in tests: where it is drawn, glide and all. */
internal val LocalKozmosCutoutDrawn = staticCompositionLocalOf<((KozmosCutoutHole?) -> Unit)?> { null }

/**
 * The cut-out's glide, React's (`recipes/backdrop.ts`): when what is lit
 * changes, by identity, and a cut-out has been drawn, it glides from where it
 * was drawn to where the new target is now, over the standard duration on
 * the standard curve. A target that moves is followed, never glided to; with
 * animations off, or with nothing drawn before, it is drawn where it belongs.
 */
internal class KozmosCutoutGlide {
    private var lit: Any? = Unset
    private var drawn: KozmosCutoutHole? = null
    private var from: KozmosCutoutHole? = null
    /** The frame the glide started on, in nanoseconds; below 0 until its first frame. */
    private var start = -1L
    private var now by mutableLongStateOf(0L)
    /** Whether a glide is under way: its frames are ticked while it is. */
    var running by mutableStateOf(false)
        private set

    fun tick(frameNanos: Long) {
        if (start < 0) start = frameNanos
        now = frameNanos
    }

    /** The cut-out to draw for [hole], lit by [lit], read where it is placed. */
    fun hole(lit: Any?, hole: KozmosCutoutHole?, animate: Boolean, durationNanos: Long, easing: Easing): KozmosCutoutHole? {
        // Read every time, so the placing that reads it runs again each frame.
        val at = now
        if (lit != this.lit) {
            val first = this.lit === Unset
            this.lit = lit
            from = if (!first && animate && durationNanos > 0 && drawn != null && hole != null) drawn else null
            start = -1L
            running = from != null
        }
        val was = from
        val shown = when {
            was == null || hole == null -> {
                from = null
                running = false
                hole
            }
            start < 0 -> was
            else -> {
                val progress = ((at - start).toFloat() / durationNanos).coerceIn(0f, 1f)
                if (progress >= 1f) {
                    from = null
                    running = false
                    hole
                } else {
                    mix(was, hole, easing.transform(progress))
                }
            }
        }
        drawn = shown
        return shown
    }

    private fun mix(a: KozmosCutoutHole, b: KozmosCutoutHole, t: Float): KozmosCutoutHole {
        fun lerp(x: Float, y: Float) = x + (y - x) * t
        val rect = Rect(lerp(a.rect.left, b.rect.left), lerp(a.rect.top, b.rect.top), lerp(a.rect.right, b.rect.right), lerp(a.rect.bottom, b.rect.bottom))
        return KozmosCutoutHole(rect, lerp(a.radius, b.radius).coerceAtMost(minOf(rect.width, rect.height) / 2).coerceAtLeast(0f))
    }

    private object Unset
}

/**
 * A target's cut-out: the target grown by the padding, its corners no rounder
 * than half its shorter side, as React's recipe draws it.
 */
internal fun kozmosCutoutHole(target: Rect, padding: Float, radius: Float): KozmosCutoutHole {
    val rect = target.inflate(padding)
    return KozmosCutoutHole(rect, radius.coerceAtMost(minOf(rect.width, rect.height) / 2).coerceAtLeast(0f))
}

/** The ring round the cut-out, outside it, as React's 2px border. */
internal val KozmosCutoutRing = 2.dp

/** The colours a cut-out is drawn in, read where the theme is. */
internal data class KozmosCutoutColors(val scrim: Color, val ring: Color)

@Composable
internal fun kozmosCutoutColors() = KozmosCutoutColors(
    scrim = KozmosThemeTokens.semanticsOverlayScrim,
    ring = KozmosThemeTokens.primitivesColorsTheme600
)

/** The dim with its hole, and the ring round the hole. */
internal fun DrawScope.drawKozmosCutout(hole: KozmosCutoutHole?, colors: KozmosCutoutColors) {
    val scrim = colors.scrim
    if (hole == null) {
        drawRect(scrim)
        return
    }
    val dim = Path().apply {
        fillType = PathFillType.EvenOdd
        addRect(Rect(Offset.Zero, size))
        addRoundRect(RoundRect(hole.rect, CornerRadius(hole.radius)))
    }
    drawPath(dim, scrim)
    val ring = KozmosCutoutRing.toPx()
    drawRoundRect(
        color = colors.ring,
        topLeft = Offset(hole.rect.left - ring / 2, hole.rect.top - ring / 2),
        size = Size(hole.rect.width + ring, hole.rect.height + ring),
        cornerRadius = CornerRadius(hole.radius + ring / 2),
        style = Stroke(width = ring)
    )
}

/**
 * The four bands round the hole that take the dim's taps, each the box's
 * size, placed by [placeKozmosCutoutBands]: a tap inside the hole meets none
 * of them and reaches what is under it.
 */
@Composable
internal fun KozmosCutoutBands(onTap: () -> Unit) {
    repeat(4) {
        Spacer(Modifier.pointerInput(Unit) { detectTapGestures { onTap() } })
    }
}

/**
 * Where the dim takes a tap round [hole], in a box [width] by [height], in
 * pixels from the left (a cut-out is where it is on the screen, whichever way
 * the words run): above it, below it, and to its left and right, the full
 * height, each kept inside the box. A hole partly or wholly off the box (a
 * target scrolled away) leaves none of the box outside the hole uncovered, and
 * no band past the box.
 * With no hole, the box. A tap in the hole's box reaches what it lights, its
 * rounded corners included (GAP-383).
 */
internal fun kozmosCutoutBandRects(hole: Rect?, width: Float, height: Float): List<Rect> {
    if (hole == null) return List(4) { Rect(0f, 0f, width, height) }
    val top = hole.top.coerceIn(0f, height)
    val bottom = hole.bottom.coerceIn(0f, height)
    val left = hole.left.coerceIn(0f, width)
    val right = hole.right.coerceIn(0f, width)
    return listOf(
        Rect(0f, 0f, width, top),
        Rect(0f, bottom, width, height),
        Rect(0f, 0f, left, height),
        Rect(right, 0f, width, height)
    )
}

/** A band's part of the box: a clipped layer takes a tap only inside its outline. */
private data class KozmosCutoutBandShape(val area: Rect) : Shape {
    override fun createOutline(size: Size, layoutDirection: LayoutDirection, density: Density): Outline =
        Outline.Rectangle(area)
}

/**
 * Places [bands], each the box's size, over the box, each clipped to its own
 * part round [hole] ([kozmosCutoutBandRects]), set as it is placed, so it
 * follows the hole frame by frame.
 */
internal fun Placeable.PlacementScope.placeKozmosCutoutBands(
    bands: List<Placeable>,
    hole: KozmosCutoutHole?,
    width: Int,
    height: Int
) {
    val areas = kozmosCutoutBandRects(hole?.rect, width.toFloat(), height.toFloat())
    bands.forEachIndexed { index, band ->
        val area = areas.getOrNull(index) ?: return@forEachIndexed
        band.placeWithLayer(0, 0) {
            clip = true
            shape = KozmosCutoutBandShape(area)
        }
    }
}

@Composable
private fun KozmosBackdropCutout(hole: () -> KozmosCutoutHole?, onTap: () -> Unit, modifier: Modifier) {
    val colors = kozmosCutoutColors()
    Layout(
        content = {
            // The dim is no control and no node: TalkBack and a keyboard pass
            // over it, to the page and to what it lights.
            // The dim and its ring cover their box and no more, as React's:
            // a hole off the box is otherwise filled even-odd where it lies.
            Spacer(Modifier.fillMaxSize().clipToBounds().drawBehind { drawKozmosCutout(hole(), colors) })
            KozmosCutoutBands(onTap)
        },
        modifier = modifier.fillMaxSize()
    ) { measurables, constraints ->
        val width = constraints.maxWidth
        val height = constraints.maxHeight
        val fixed = Constraints.fixed(width, height)
        val placeables = measurables.map { it.measure(fixed) }
        layout(width, height) {
            placeables.first().place(0, 0)
            placeKozmosCutoutBands(placeables.drop(1), hole(), width, height)
        }
    }
}
