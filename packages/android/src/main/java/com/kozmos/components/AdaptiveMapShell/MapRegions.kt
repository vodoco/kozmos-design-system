package com.kozmos.components.adaptivemapshell

import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.layout
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.DpRect
import androidx.compose.ui.unit.coerceAtLeast
import androidx.compose.ui.unit.coerceAtMost
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.height
import androidx.compose.ui.unit.width
import com.kozmos.components.mapoverlay.edges
import com.kozmos.contracts.KozmosMapCollisionInsets

/** Where the shell puts its panel, React's `panelPresentation`. */
enum class KozmosMapPanelPresentation {
    /**
     * A sheet, on a phone and on a tablet: across an upright phone, at the
     * side of one on its side, and in the middle of a tablet (decisions 336
     * and 337). Either side of a hinge the panel has a region of its own.
     */
    Auto,

    /** A sheet at the bottom, however wide the map is. */
    Bottom,

    /** Beside the map, 42 % of it and 416dp at most, however narrow the map is. */
    Side
}

/**
 * How the shell is laid out, React's `AdaptiveMapLayout`: told to
 * `onLayoutChange`, in dp from the shell's top left corner, physical in any
 * reading direction.
 */
data class KozmosAdaptiveMapLayout(
    /** What the map is drawn in. A sheet and a side panel stand over it. */
    val mapBounds: DpRect,
    /** The panel's box: null with no panel, or with no room for it. */
    val panelBounds: DpRect?,
    val presentation: Presentation,
    /**
     * The kind of screen the shell is on: read it to choose what the map
     * holds. Left out of a value an app makes itself, it is what the map's own
     * box would be.
     */
    val screen: KozmosMapScreen = kozmosMapScreen(mapBounds.width, mapBounds.height)
) {
    enum class Presentation {
        /** A sheet over the map's bottom, whatever its width. */
        Bottom,

        /** A panel over the map's side, or a tablet's map with no panel. */
        Side,

        /** The map and the panel in a usable region each. */
        Separated
    }
}

/** What the shell stands in: the map's region, the panel's own when they are apart, and what the panel is otherwise. */
internal data class KozmosMapRegions(val map: DpRect, val panel: DpRect?, val beside: Boolean) {
    /** No region can be used: nothing is drawn. */
    val none: Boolean get() = map.width <= 0.dp || map.height <= 0.dp
}

/** The least a map or a panel is apart from the other in. */
private val LeastWidth = 240.dp
private val LeastHeight = 120.dp

private fun DpRect.meets(other: DpRect): DpRect {
    val left = maxOf(left, other.left)
    val top = maxOf(top, other.top)
    return DpRect(left, top, minOf(right, other.right).coerceAtLeast(left), minOf(bottom, other.bottom).coerceAtLeast(top))
}

private val DpRect.isEmpty get() = width <= 0.dp || height <= 0.dp
/** Compose's own `Dp.isFinite` is true of `Dp.Unspecified`. */
private val DpRect.isFinite get() = listOf(left, top, right, bottom).all { it.value.isFinite() }
private val DpRect.isLarge get() = width >= LeastWidth && height >= LeastHeight

/**
 * React's `resolveAdaptiveMapLayout`, as far as which region each of the two
 * takes. [strip] is what the product keeps for itself round the whole shell.
 */
internal fun kozmosMapRegions(
    width: Dp,
    height: Dp,
    strip: DpRect,
    usable: List<DpRect>?,
    hasPanel: Boolean,
    presentation: KozmosMapPanelPresentation,
    panelRight: Boolean
): KozmosMapRegions {
    val left = strip.left.coerceAtMost(width)
    val top = strip.top.coerceAtMost(height)
    val whole = DpRect(left, top, (width - strip.right).coerceAtLeast(left), (height - strip.bottom).coerceAtLeast(top))
    val regions = (usable ?: listOf(whole))
        .filter { it.isFinite && !it.isEmpty }
        .map { it.meets(whole) }
        .filterNot { it.isEmpty }
        .sortedWith(compareBy<DpRect>({ -(it.width.value * it.height.value) }, { it.top }, { it.left }))
    val map = regions.firstOrNull() ?: DpRect(left, top, left, top)
    val other = regions.drop(1).firstOrNull { it.isLarge && it.meets(map).isEmpty }
    if (hasPanel && presentation == KozmosMapPanelPresentation.Auto && other != null && map.isLarge) {
        // One over the other, the map is the upper; side by side, the panel is where it is placed.
        val stacked = minOf(map.bottom, other.bottom) <= maxOf(map.top, other.top)
        val swap = when {
            stacked -> map.top > other.top
            panelRight -> map.left > other.left
            else -> map.left < other.left
        }
        return if (swap) KozmosMapRegions(other, map, beside = true) else KozmosMapRegions(map, other, beside = true)
    }
    return KozmosMapRegions(map, null, presentation.beside(kozmosMapScreen(width, height), map, hasPanel))
}

/**
 * Whether the panel stands beside [map], on such a [screen]. Only where it is
 * asked for: a tablet's map with no panel has no sheet over its foot, and says
 * so, which is where its written credits are.
 */
internal fun KozmosMapPanelPresentation.beside(screen: KozmosMapScreen, map: DpRect, hasPanel: Boolean): Boolean = when (this) {
    KozmosMapPanelPresentation.Auto -> screen == KozmosMapScreen.Tablet && !hasPanel && map.width >= 720.dp && map.height >= 160.dp
    KozmosMapPanelPresentation.Bottom -> false
    KozmosMapPanelPresentation.Side -> true
}

/** The strip a product names, or the keyboard's where that is taller. */
internal fun KozmosMapCollisionInsets.strip(keyboard: Dp = 0.dp): DpRect = edges().let { it.copy(bottom = maxOf(it.bottom, keyboard)) }

/** What of [device], the safe areas inside [strip] on a shell [width] by [height], reaches into [region]. */
internal fun Density.insetsIn(region: DpRect, width: Dp, height: Dp, strip: DpRect, device: DpRect): WindowInsets = WindowInsets(
    left = (strip.left + device.left - region.left).coerceAtLeast(0.dp).roundToPx(),
    top = (strip.top + device.top - region.top).coerceAtLeast(0.dp).roundToPx(),
    right = (strip.right + device.right - (width - region.right)).coerceAtLeast(0.dp).roundToPx(),
    bottom = (strip.bottom + device.bottom - (height - region.bottom)).coerceAtLeast(0.dp).roundToPx()
)

/**
 * In [region] of the shell, exactly; all of it where that is null. Not
 * [drawn], it keeps its size and its state, draws nothing, takes no press and
 * says nothing.
 */
internal fun Modifier.kozmosMapRegion(region: DpRect?, drawn: Boolean = true): Modifier =
    then(if (drawn) Modifier else Modifier.clearAndSetSemantics {}).layout { measurable, constraints ->
        if (region == null) {
            val all = measurable.measure(constraints)
            layout(all.width, all.height) { all.place(0, 0) }
        } else {
            val left = region.left.roundToPx()
            val top = region.top.roundToPx()
            val held = measurable.measure(Constraints.fixed((region.right.roundToPx() - left).coerceAtLeast(0), (region.bottom.roundToPx() - top).coerceAtLeast(0)))
            layout(constraints.maxWidth, constraints.maxHeight) { if (drawn) held.place(left, top) }
        }
    }
