package com.kozmos.components.routinginputgroup

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.offset
import com.kozmos.components.iconbutton.KozmosPartButton
import com.kozmos.components.surface.kozmosInsideEdge
import com.kozmos.components.input.KozmosWashedField
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.KozmosShadowedSurface
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosShadowRole
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.components.surface.KozmosSurfaceDefaults
import com.kozmos.components.surface.KozmosSurfaceStyle
import com.kozmos.components.icon.KozmosPointrIcons

data class KozmosRoutePoint(
    val id: String,
    val value: String,
    val placeholder: String? = null,
    val label: String? = null,
    /**
     * What is said of the place, where each point is a place in a field of its
     * own (decision 345): its floor, what a stop adds. Drawn after the point's
     * name, over the place.
     */
    val description: String? = null
)

/** Localized action names; field identities belong to each route point. */
data class KozmosRoutingInputLabels(
    val swap: String = "Swap route points",
    val addPoint: String = "Add route point",
    val removePoint: (KozmosRoutePoint) -> String = { "Remove ${it.label ?: it.placeholder ?: it.value.ifEmpty { "route point" }}" }
)

/** Preserves the original positional and trailing-removal-lambda calls. */
@Composable
fun KozmosRoutingInputGroup(
    points: List<KozmosRoutePoint>,
    onPointChange: (String, String) -> Unit,
    modifier: Modifier = Modifier,
    surface: KozmosSurfaceStyle = KozmosSurfaceStyle.Solid,
    onSwap: (() -> Unit)? = null,
    onAddPoint: (() -> Unit)? = null,
    onRemovePoint: ((String) -> Unit)? = null
) = KozmosRoutingInputGroup(points, onPointChange, KozmosRoutingInputLabels(), modifier, surface, onSwap, onAddPoint, onRemovePoint)

/**
 * [surface] is what the group is made of, as React's `surface` prop:
 * [KozmosSurfaceStyle.Solid] (the default) or [KozmosSurfaceStyle.Glass], for a
 * card over the map. Until 2026-09-22 Compose drew it solid only.
 */
@Composable
fun KozmosRoutingInputGroup(
    points: List<KozmosRoutePoint>,
    onPointChange: (String, String) -> Unit,
    labels: KozmosRoutingInputLabels,
    modifier: Modifier = Modifier,
    surface: KozmosSurfaceStyle = KozmosSurfaceStyle.Solid,
    onSwap: (() -> Unit)? = null,
    onAddPoint: (() -> Unit)? = null,
    onRemovePoint: ((String) -> Unit)? = null
) {
    val trackEvent = LocalKozmosAnalytics.current

    KozmosShadowedSurface(
        style = surface,
        modifier = modifier,
        shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusPanel),
        tonalElevation = 6.dp,
        shadow = KozmosShadowRole.Overlay
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .kozmosInsideEdge()
                .padding(KozmosDimensions.primitivesLayoutSpacing200),
            horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing150),
            verticalAlignment = Alignment.Top
        ) {
            RoutePoints(points.size, Modifier.weight(1f)) {
                points.forEachIndexed { index, point ->
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100)
                    ) {
                        KozmosWashedField(
                            value = point.value,
                            onValueChange = { onPointChange(point.id, it) },
                            placeholder = point.placeholder ?: defaultPlaceholder(index),
                            label = point.label ?: if (index == 0) "Origin" else if (index == points.lastIndex) "Destination" else "Stop $index",
                            modifier = Modifier.weight(1f)
                        )

                        if (points.size > 2 && index > 0 && index < points.lastIndex && onRemovePoint != null) {
                            // Pointr's x-close at 16, as the web's (decision 253).
                            RoutingAction(
                                icon = KozmosPointrIcons.XClose,
                                label = labels.removePoint(point),
                                filled = false
                            ) {
                                trackEvent(KozmosAnalyticsEvent(component = "RoutingInputGroup", eventName = "point_removed", properties = mapOf("pointId" to point.id)))
                                onRemovePoint(point.id)
                            }
                        }
                    }
                }
            }

            // React's action column: with two points the swap sits 24 down,
            // between the fields, in the secondary fill, and the add 20 below
            // it (8 apart and its own 20); with more, the add is at the top.
            // They were 48 Material icon buttons with no fill until 2026-09-22.
            Column {
                val swaps = points.size == 2 && onSwap != null
                if (swaps) {
                    RoutingAction(
                        icon = KozmosPointrIcons.SwitchVertical01,
                        label = labels.swap,
                        filled = true,
                        modifier = Modifier.padding(top = 24.dp)
                    ) {
                        trackEvent(KozmosAnalyticsEvent(component = "RoutingInputGroup", eventName = "points_swapped"))
                        onSwap?.invoke()
                    }
                }

                if (onAddPoint != null) {
                    RoutingAction(
                        icon = KozmosPointrIcons.Plus,
                        label = labels.addPoint,
                        filled = false,
                        modifier = Modifier.padding(top = if (points.size == 2) 20.dp + (if (swaps) 8.dp else 0.dp) else 0.dp)
                    ) {
                        trackEvent(KozmosAnalyticsEvent(component = "RoutingInputGroup", eventName = "point_added"))
                        onAddPoint()
                    }
                }
            }
        }
    }
}

/**
 * The points' [rows], 12 apart, and the rail before them: a ring of 14 for each
 * point but the last — the start's in the accent over a fifth of it, a stop's
 * in the muted foreground — and a pin of 16 for the end. Each mark stands in
 * the middle of its own row, which is its field's, and a line of 2 fills what
 * is left between two marks, 8 clear of both, so all of them follow a row of
 * any height (decision 320). The rail takes none of the card's height: it was a
 * column of its own, its lines 36, and a card with stops was as tall as that.
 */
@Composable
private fun RoutePoints(count: Int, modifier: Modifier, rows: @Composable () -> Unit) = Layout(
    contents = listOf(
        rows,
        { repeat(count) { RouteMark(isStart = it == 0, isEnd = it == count - 1) } },
        { repeat(count - 1) { Box(Modifier.width(2.dp).background(KozmosThemeTokens.semanticsBorderSubtle, CircleShape)) } }
    ),
    modifier = modifier
) { (points, marks, lines), constraints ->
    val gap = KozmosDimensions.primitivesLayoutSpacing150.roundToPx()
    val clear = KozmosDimensions.primitivesLayoutSpacing100.roundToPx()
    val rail = PinSize.roundToPx()
    val placed = points.map { it.measure(constraints.copy(minHeight = 0).offset(horizontal = -(rail + gap))) }
    val tops = placed.runningFold(0) { top, row -> top + row.height + gap }
    val drawn = marks.map { it.measure(Constraints()) }
    val marksTops = drawn.mapIndexed { index, mark -> tops[index] + (placed[index].height - mark.height) / 2 }
    val joined = lines.mapIndexed { index, line ->
        val from = marksTops[index] + drawn[index].height + clear
        from to line.measure(Constraints.fixedHeight((marksTops[index + 1] - clear - from).coerceAtLeast(0)))
    }
    val width = if (constraints.hasBoundedWidth) constraints.maxWidth else rail + gap + (placed.maxOfOrNull { it.width } ?: 0)
    layout(width, (tops.last() - gap).coerceAtLeast(0)) {
        placed.forEachIndexed { index, row -> row.placeRelative(rail + gap, tops[index]) }
        drawn.forEachIndexed { index, mark -> mark.placeRelative((rail - mark.width) / 2, marksTops[index]) }
        joined.forEach { (top, line) -> line.placeRelative((rail - line.width) / 2, top) }
    }
}

private val PinSize = 16.dp

@Composable
private fun RouteMark(isStart: Boolean, isEnd: Boolean) {
    val accent = KozmosThemeTokens.primitivesColorsTheme600
    if (isEnd) {
        Icon(KozmosPointrIcons.MarkerPin01, contentDescription = null, tint = accent, modifier = Modifier.size(PinSize))
    } else {
        Box(
            Modifier
                .size(14.dp)
                .background(if (isStart) accent.copy(alpha = 0.2f) else Color.Transparent, CircleShape)
                .border(2.dp, if (isStart) accent else KozmosThemeTokens.primitivesColorsForeground400, CircleShape)
        )
    }
}

/**
 * One of the group's icon buttons. [filled] is the swap's secondary fill with
 * the page ink; the others are ghost in the muted foreground, as React's are.
 */
@Composable
private fun RoutingAction(
    icon: ImageVector,
    label: String,
    filled: Boolean,
    modifier: Modifier = Modifier,
    onClick: () -> Unit
) = KozmosPartButton(
    icon = icon,
    label = label,
    onClick = onClick,
    ink = if (filled) KozmosInk.Default else KozmosThemeTokens.primitivesColorsForeground400,
    modifier = modifier,
    fill = if (filled) KozmosThemeTokens.primitivesColorsBackground200 else Color.Transparent
)

private fun defaultPlaceholder(index: Int): String {
    return if (index == 0) "Choose Starting Point" else "Choose Destination"
}
