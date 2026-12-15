package com.kozmos.components.backdrop

import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathFillType
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.Placeable
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import kotlin.math.roundToInt

/**
 * @param target What to light (GAP-189), as React's `target`: a rect in the
 * backdrop's own pixels, as `LayoutCoordinates.localBoundingBoxOf` reads it
 * there. The dim covers everything else, the cut-out is ringed 2dp in the
 * theme's 600, and a tap inside it reaches what it shows. Null, the one scrim
 * it always was.
 * @param targetPadding Room between the target and the cut-out's edge:
 * layout.spacing.100, 8dp.
 * @param targetRadius The cut-out's corner radius: radius.control, 16dp.
 */
@Composable
fun KozmosBackdrop(
    visible: Boolean = true,
    onTap: () -> Unit = {},
    modifier: Modifier = Modifier,
    target: Rect? = null,
    targetPadding: Dp = KozmosDimensions.primitivesLayoutSpacing100,
    targetRadius: Dp = KozmosDimensions.semanticsRadiusControl
) {
    if (visible) {
        val tap by rememberUpdatedState(onTap)
        if (target != null) {
            val density = LocalDensity.current
            val hole = with(density) { kozmosCutoutHole(target, targetPadding.toPx(), targetRadius.toPx()) }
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
 * The dim and four bands round the hole that take its taps. The bands are
 * the box's size, placed so each covers one side of the hole: a tap inside
 * the hole meets none of them and reaches what is under it.
 */
@Composable
internal fun KozmosCutoutBands(onTap: () -> Unit) {
    repeat(4) {
        Spacer(Modifier.pointerInput(Unit) { detectTapGestures { onTap() } })
    }
}

/** Places [bands], each the box's size, round [hole], or all over the box with none. */
internal fun Placeable.PlacementScope.placeKozmosCutoutBands(
    bands: List<Placeable>,
    hole: KozmosCutoutHole?,
    width: Int,
    height: Int
) {
    if (hole == null) {
        bands.forEach { it.place(0, 0) }
        return
    }
    // Above, below, left of and right of the hole, in pixels from the left:
    // a cut-out is where it is on the screen, whichever way the words run.
    bands.getOrNull(0)?.place(0, hole.rect.top.roundToInt() - height)
    bands.getOrNull(1)?.place(0, hole.rect.bottom.roundToInt())
    bands.getOrNull(2)?.place(hole.rect.left.roundToInt() - width, 0)
    bands.getOrNull(3)?.place(hole.rect.right.roundToInt(), 0)
}

@Composable
private fun KozmosBackdropCutout(hole: () -> KozmosCutoutHole?, onTap: () -> Unit, modifier: Modifier) {
    val colors = kozmosCutoutColors()
    Layout(
        content = {
            // The dim is no control and no node: TalkBack and a keyboard pass
            // over it, to the page and to what it lights.
            Spacer(Modifier.fillMaxSize().drawBehind { drawKozmosCutout(hole(), colors) })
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
