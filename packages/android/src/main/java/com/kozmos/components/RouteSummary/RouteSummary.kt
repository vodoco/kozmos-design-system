package com.kozmos.components.routesummary

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.material3.LocalContentColor
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.KozmosLiveStatusText
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.iconbutton.KozmosIconButton
import com.kozmos.components.iconbutton.KozmosIconButtonVariant
import com.kozmos.components.iconbutton.LocalKozmosIconButtonGlyphSize
import com.kozmos.components.surface.KozmosCorner
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.KozmosShadowedSurface
import com.kozmos.contracts.KozmosLiveStatusPresentation
import com.kozmos.components.surface.KozmosSurfaceDefaults
import com.kozmos.components.surface.KozmosSurfaceStyle
import com.kozmos.components.surface.kozmosCornerEnd
import com.kozmos.components.surface.kozmosCornerTitle
import com.kozmos.components.surface.kozmosDrawnHeight
import com.kozmos.components.surface.kozmosMutedForeground
import com.kozmos.components.button.KozmosButtonEmotion
import com.kozmos.components.button.KozmosButtonSize
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.tokens.KozmosShadowRole
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.components.adaptivemapshell.LocalKozmosPanelSurface
import com.kozmos.tokens.kozmosTextStyle
import com.kozmos.utils.KozmosRoutePanelSurface
import com.kozmos.utils.KozmosDestinationImage
import com.kozmos.components.icon.KozmosPointrIcons

enum class KozmosRoutePresentation { Standalone, Hosted }

enum class KozmosRouteSummaryState {
    Active,
    Preview
}

/**
 * The estimate layout: the time over the distance, End as an icon while the
 * route is active, Start while it is previewed. [endRouteLabel] names the End
 * icon button and [startNavigationLabel] is Start's label, as React's
 * `endRouteLabel` and `startNavigationLabel`; both come before
 * [transportModeIcon], so a trailing lambda is still the transport mode.
 */
@Composable
fun KozmosRouteSummary(
    etaText: String,
    distanceText: String,
    onEndRoute: () -> Unit,
    modifier: Modifier = Modifier,
    state: KozmosRouteSummaryState = KozmosRouteSummaryState.Active,
    onStartNavigation: (() -> Unit)? = null,
    surface: KozmosSurfaceStyle = KozmosSurfaceStyle.Solid,
    endRouteLabel: String = "End route",
    startNavigationLabel: String = "Start Navigation",
    transportModeIcon: (@Composable () -> Unit)? = null
) {
    KozmosShadowedSurface(
        style = surface,
        modifier = modifier,
        shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusPanel),
        tonalElevation = 6.dp,
        shadow = KozmosShadowRole.Overlay
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(KozmosDimensions.primitivesLayoutSpacing200),
            verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing200)
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.fillMaxWidth()
            ) {
                if (transportModeIcon != null) {
                    Surface(
                        modifier = Modifier.size(40.dp),
                        shape = CircleShape,
                        // A quiet tint, not a fill: theme/600's, as React's bg-primary/10 is (decision 59).
                        color = KozmosThemeTokens.primitivesColorsTheme600.copy(alpha = 0.12f)
                    ) {
                        androidx.compose.foundation.layout.Box(contentAlignment = Alignment.Center) {
                            transportModeIcon()
                        }
                    }
                    Spacer(modifier = Modifier.size(KozmosDimensions.primitivesLayoutSpacing150))
                }

                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = etaText,
                        style = MaterialTheme.typography.titleLarge,
                        fontWeight = FontWeight.Bold,
                        color = KozmosInk.Default
                    )
                    // Muted, and on glass the foreground colour (decision 48).
                    Text(
                        text = distanceText,
                        style = MaterialTheme.typography.labelLarge,
                        color = kozmosMutedForeground(surface)
                    )
                }

                if (state == KozmosRouteSummaryState.Active) {
                    // The filled destructive icon button React
                    // (`variant="destructive" size="icon"`) and SwiftUI
                    // (`KozmosIconButton(variant: .destructive)`) draw: the
                    // danger Button's fill, 44 across, under its foreground
                    // (the status-colour audit of 13 Dec, item 7). It was a
                    // bare X in danger 600. The row still reserves a 48dp
                    // target round it, Material's minimum interactive size,
                    // as every Kozmos Button's (D7). Its mark is Pointr's
                    // x-close at 20, as the web's `w-5 h-5` and SwiftUI's
                    // closeMarkSize (decision 253).
                    CompositionLocalProvider(LocalKozmosIconButtonGlyphSize provides 20.dp) {
                        KozmosIconButton(
                            icon = KozmosPointrIcons.XClose,
                            onClick = onEndRoute,
                            contentDescription = endRouteLabel,
                            modifier = Modifier.minimumInteractiveComponentSize(),
                            variant = KozmosIconButtonVariant.Destructive
                        )
                    }
                }
            }

            if (state == KozmosRouteSummaryState.Preview && onStartNavigation != null) {
                KozmosButton(
                    onClick = onStartNavigation,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Icon(KozmosPointrIcons.NavigationPointer01, contentDescription = null, modifier = Modifier.size(20.dp))
                    Text(startNavigationLabel, style = kozmosTextStyle(16.sp, weight = FontWeight.SemiBold))
                }
            }
        }
    }
}

/**
 * The navigation layout: the destination's name with End beside it in the
 * danger outline; the time, distance and arrival on one row; the caller's
 * `progress` — a `KozmosRouteProgressRail`, in the products — below. The
 * layout above is unchanged.
 */
@Composable
fun KozmosRouteSummary(
    destination: String,
    durationText: String,
    distanceText: String,
    onEndRoute: () -> Unit,
    modifier: Modifier = Modifier,
    arrivalText: String? = null,
    endLabel: String = "End",
    surface: KozmosSurfaceStyle = KozmosSurfaceStyle.Solid,
    progress: (@Composable () -> Unit)? = null
) = KozmosRouteSummary(destination, durationText, distanceText, onEndRoute, null,
    modifier, arrivalText, endLabel, surface, null, progress = progress)

/**
 * The navigation layout with optional remaining estimates and decorative
 * destination media. [presentation] null follows where it is: hosted in the
 * map shell's panel, with no surface, radius, shadow or padding of its own
 * (decision 43), and standalone elsewhere.
 *
 * [actions] follow the [progress]: the journey's actions, Previous and Next
 * in static wayfinding, Go and Details in the route preview. They are laid
 * out in equal columns in reading order, each as tall as the tallest, and a
 * KozmosButton there fills its column, its label wrapping, its 48dp touch
 * target kept. The host owns what they do, when they are disabled, and
 * announcing the new step. [actions] comes before [progress], so a trailing
 * lambda is still the progress.
 *
 * Without [onEndRoute] there is no End: the route preview, where
 * [locationText] is the place's line under the destination, muted.
 *
 * [destinationStatus] is the destination's live status (decision 241,
 * GAP-349), on the line under its name, before [locationText]: its words in
 * its emotion, Available green, Busy red, Status unknown orange, and out of
 * date grey with its time, "Busy · As of 09:36". The place's `liveStatus`,
 * passed as it is; null, as once it has expired, draws nothing. React's prop
 * of the same name.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun KozmosRouteSummary(
    destination: String,
    durationText: String? = null,
    distanceText: String? = null,
    onEndRoute: (() -> Unit)? = null,
    presentation: KozmosRoutePresentation? = null,
    modifier: Modifier = Modifier,
    arrivalText: String? = null,
    endLabel: String = "End",
    surface: KozmosSurfaceStyle = KozmosSurfaceStyle.Solid,
    destinationImage: String? = null,
    locationText: String? = null,
    destinationStatus: KozmosLiveStatusPresentation? = null,
    actions: (@Composable () -> Unit)? = null,
    progress: (@Composable () -> Unit)? = null
) {
    val placed = presentation
        ?: if (LocalKozmosPanelSurface.current == null) KozmosRoutePresentation.Standalone else KozmosRoutePresentation.Hosted
    // On its own the summary is the card, and End is in its corner, level with
    // the name (decision 313). Hosted, the corner is the host's.
    val alone = placed == KozmosRoutePresentation.Standalone
    val corner = alone && onEndRoute != null
    KozmosRoutePanelSurface(placed, surface, modifier) {
        Column(
            modifier = Modifier
                .fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing150)
        ) {
            Row(verticalAlignment = if (corner) Alignment.Top else Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
                if (!destinationImage.isNullOrEmpty()) {
                    KozmosDestinationImage(destinationImage)
                    Spacer(Modifier.size(KozmosDimensions.primitivesLayoutSpacing150))
                }
                val status = destinationStatus?.takeIf { it.text != null }
                if (locationText.isNullOrEmpty() && status == null) {
                    RouteSummaryTitle(destination, corner, Modifier.weight(1f))
                } else {
                    Column(Modifier.weight(1f)) {
                        RouteSummaryTitle(destination, corner)
                        if (status != null) KozmosLiveStatusText(
                            status = status,
                            style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold)
                        )
                        // Muted, and on glass the foreground colour (decision 48).
                        if (!locationText.isNullOrEmpty()) {
                            Text(text = locationText, style = MaterialTheme.typography.bodyMedium, color = kozmosMutedForeground())
                        }
                    }
                }
                if (onEndRoute != null) {
                    Spacer(modifier = Modifier.size(KozmosCorner.Before))
                    KozmosButton(
                        onClick = onEndRoute,
                        modifier = if (corner) Modifier.kozmosCornerEnd() else Modifier,
                        variant = KozmosButtonVariant.Outline,
                        emotion = KozmosButtonEmotion.Danger,
                        size = KozmosButtonSize.Sm
                    ) {
                        Text(endLabel)
                    }
                }
            }
            if (!durationText.isNullOrEmpty() || !distanceText.isNullOrEmpty() || !arrivalText.isNullOrEmpty()) FlowRow(
                horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing150),
                verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing50),
                modifier = Modifier
                    .fillMaxWidth()
                    .semantics(mergeDescendants = true) {}
            ) {
                CompositionLocalProvider(LocalContentColor provides KozmosInk.Default) {
                    // 15 on React's 1.5, all three.
                    val estimates = kozmosTextStyle(15.sp, weight = FontWeight.Normal)
                    if (!durationText.isNullOrEmpty()) Text(
                        text = durationText,
                        style = estimates.copy(fontWeight = FontWeight.SemiBold)
                    )
                    if (!distanceText.isNullOrEmpty()) Text(text = distanceText, style = estimates)
                    if (!arrivalText.isNullOrEmpty()) {
                        Text(text = arrivalText, style = estimates,
                            modifier = Modifier.weight(1f), textAlign = TextAlign.End)
                    }
                }
            }
            progress?.invoke()
            if (actions != null) KozmosEqualColumns(
                KozmosDimensions.primitivesLayoutSpacing100,
                Modifier.fillMaxWidth().then(if (alone) Modifier.kozmosDrawnHeight() else Modifier),
                actions
            )
        }
    }
}

@Composable
private fun RouteSummaryTitle(destination: String, corner: Boolean, modifier: Modifier = Modifier) {
    // 20 on React's 25, closer than a title's 28.
    val style = kozmosTextStyle(20.sp, line = 25.sp, weight = FontWeight.SemiBold)
    Text(
        text = destination,
        style = style,
        color = KozmosInk.Default,
        modifier = modifier.then(if (corner) Modifier.kozmosCornerTitle(style) else Modifier).semantics { heading() }
    )
}

/**
 * One column per child, all the same width, [spacing] apart, in reading
 * order (placed relative, so they mirror in right-to-left): the route
 * summary's actions, as the web's `.kozmos-route-summary-actions` grid draws
 * them. Not a weighted Row: a weight that does not fill leaves space at the
 * row's end. The columns fill the row exactly: what an even split leaves
 * over, a pixel each, goes to the first columns.
 *
 * Each child is offered its whole cell, as the web's grid stretches its
 * items: it is measured to its column's width, and one shorter than the
 * tallest is stretched to the row's height. One as tall keeps its own
 * measure, so a KozmosButton still draws 44dp inside its 48dp touch target.
 * A child that keeps a smaller size of its own (a required size) sits at its
 * cell's top and inline start, where the web's grid and SwiftUI put one,
 * rather than centred. Children are measured by their intrinsic height, so
 * they are Buttons, not lazy lists.
 */
@Composable
internal fun KozmosEqualColumns(spacing: Dp, modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    Layout(content, modifier) { measurables, constraints ->
        if (measurables.isEmpty()) return@Layout layout(constraints.minWidth, constraints.minHeight) {}
        val count = measurables.size
        val gap = spacing.roundToPx()
        val width = if (constraints.hasBoundedWidth) constraints.maxWidth
            else measurables.maxOf { it.maxIntrinsicWidth(Constraints.Infinity) } * count + gap * (count - 1)
        val shared = (width - gap * (count - 1)).coerceAtLeast(0)
        val columns = List(count) { shared / count + if (it < shared % count) 1 else 0 }
        val heights = measurables.mapIndexed { index, child -> child.maxIntrinsicHeight(columns[index]) }
        val row = heights.max().coerceIn(constraints.minHeight, constraints.maxHeight)
        val placeables = measurables.mapIndexed { index, child ->
            child.measure(Constraints(columns[index], columns[index], if (heights[index] < row) row else 0, row))
        }
        layout(width, row) {
            var x = 0
            placeables.forEachIndexed { index, placeable ->
                // Compose centres a child measured outside its constraints in
                // the box it was given; take that back, to the top and start.
                placeable.placeRelative(
                    x - (placeable.width - placeable.measuredWidth) / 2,
                    -(placeable.height - placeable.measuredHeight) / 2
                )
                x += columns[index] + gap
            }
        }
    }
}
