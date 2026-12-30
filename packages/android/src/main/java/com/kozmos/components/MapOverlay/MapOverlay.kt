package com.kozmos.components.mapoverlay

import com.kozmos.tokens.KozmosDimensions

import androidx.compose.foundation.layout.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.DpRect
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.contracts.KozmosMapCollisionInsets

enum class KozmosOverlayPosition {
    TOP_LEFT, TOP_RIGHT, BOTTOM_LEFT, BOTTOM_RIGHT, TOP_CENTER, BOTTOM_CENTER,
    TOP_START, TOP_END, BOTTOM_START, BOTTOM_END
}

internal fun KozmosOverlayPosition.alignment(direction: LayoutDirection): Alignment {
    val rtl = direction == LayoutDirection.Rtl
    return when (this) {
        KozmosOverlayPosition.TOP_LEFT -> if (rtl) Alignment.TopEnd else Alignment.TopStart
        KozmosOverlayPosition.TOP_RIGHT -> if (rtl) Alignment.TopStart else Alignment.TopEnd
        KozmosOverlayPosition.BOTTOM_LEFT -> if (rtl) Alignment.BottomEnd else Alignment.BottomStart
        KozmosOverlayPosition.BOTTOM_RIGHT -> if (rtl) Alignment.BottomStart else Alignment.BottomEnd
        KozmosOverlayPosition.TOP_START -> Alignment.TopStart
        KozmosOverlayPosition.TOP_END -> Alignment.TopEnd
        KozmosOverlayPosition.BOTTOM_START -> Alignment.BottomStart
        KozmosOverlayPosition.BOTTOM_END -> Alignment.BottomEnd
        KozmosOverlayPosition.TOP_CENTER -> Alignment.TopCenter
        KozmosOverlayPosition.BOTTOM_CENTER -> Alignment.BottomCenter
    }
}

/** The insets as lengths from the physical edges: 0 for what is no length. */
internal fun KozmosMapCollisionInsets.edges(): DpRect {
    fun clean(value: Double) = if (value.isFinite()) value.coerceAtLeast(0.0).dp else 0.dp
    return DpRect(clean(left), clean(top), clean(right), clean(bottom))
}

/**
 * A control or a card over the map, at one of its corners or in the middle of
 * its top or bottom: 16 from the edges, inside the device's safe areas.
 */
@Composable
fun KozmosMapOverlay(
    modifier: Modifier = Modifier,
    position: KozmosOverlayPosition = KozmosOverlayPosition.TOP_LEFT,
    /**
     * What the map draws at its own edges, its attribution or a panel over
     * it, in dp from the physical edges: each is kept clear of on top of the
     * 16 and the safe areas. What is centred stays centred on the map, and
     * the two sides make it narrower.
     */
    collisionInsets: KozmosMapCollisionInsets = KozmosMapCollisionInsets.Zero,
    content: @Composable () -> Unit
) {
    val clear = collisionInsets.edges()
    val centred = position == KozmosOverlayPosition.TOP_CENTER || position == KozmosOverlayPosition.BOTTOM_CENTER
    Box(
        modifier = modifier
            .fillMaxSize()
            // Translates `pointer-events-none` into native transparent interaction bounds
            // Ensures Android System Navigation Bars do not collide with absolute components
            .windowInsetsPadding(WindowInsets.safeDrawing)
    ) {
        val alignment = position.alignment(LocalLayoutDirection.current)

        // Structural map geometry clearance (MapLibre telemetry / Compass bounds)
        val paddingModifier = when (position) {
            KozmosOverlayPosition.BOTTOM_LEFT, KozmosOverlayPosition.BOTTOM_RIGHT, KozmosOverlayPosition.BOTTOM_CENTER,
            KozmosOverlayPosition.BOTTOM_START, KozmosOverlayPosition.BOTTOM_END ->
                Modifier.padding(KozmosDimensions.primitivesLayoutSpacing200)
            else -> Modifier.padding(KozmosDimensions.primitivesLayoutSpacing200)
        }

        Box(
            modifier = Modifier
                .align(alignment)
                .then(
                    if (centred) Modifier.absolutePadding(top = clear.top, bottom = clear.bottom).narrower(clear.left + clear.right)
                    else Modifier.absolutePadding(clear.left, clear.top, clear.right, clear.bottom)
                )
                .then(paddingModifier)
                .widthIn(max = 384.dp) // `md:w-96` standard bounds translation natively
        ) {
            content()
        }
    }
}

/** [by] less wide at most, and on the middle line it was on. */
private fun Modifier.narrower(by: Dp): Modifier = layout { measurable, constraints ->
    val most = if (constraints.hasBoundedWidth) (constraints.maxWidth - by.roundToPx()).coerceAtLeast(constraints.minWidth) else constraints.maxWidth
    val held = measurable.measure(constraints.copy(maxWidth = most))
    layout(held.width, held.height) { held.place(0, 0) }
}

/** The overlay before its `collisionInsets`, kept for a call that passes every parameter by position. */
@Composable
fun KozmosMapOverlay(modifier: Modifier, position: KozmosOverlayPosition, content: @Composable () -> Unit) =
    KozmosMapOverlay(modifier, position, KozmosMapCollisionInsets.Zero, content)

// The names before decision 274 (the owner's ruling of 20 Dec 2026): every
// public type takes the Kozmos prefix. Kept for one minor release.

@Deprecated("Renamed KozmosOverlayPosition (decision 274)", ReplaceWith("KozmosOverlayPosition"))
typealias OverlayPosition = KozmosOverlayPosition
