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
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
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
import com.kozmos.components.directionstep.KozmosDirectionSymbol
import com.kozmos.components.iconbutton.KozmosIconButton
import com.kozmos.components.iconbutton.KozmosIconButtonSize
import com.kozmos.components.iconbutton.KozmosIconButtonVariant
import com.kozmos.components.iconbutton.LocalKozmosIconButtonGlyphSize
import com.kozmos.components.surface.KozmosCorner
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.KozmosShadowedSurface
import com.kozmos.contracts.KozmosLiveStatusPresentation
import com.kozmos.components.surface.KozmosSurfaceDefaults
import com.kozmos.components.surface.KozmosSurfaceStyle
import com.kozmos.components.surface.kozmosCornerTitle
import com.kozmos.components.surface.kozmosDrawnHeight
import com.kozmos.components.surface.kozmosInsideEdge
import com.kozmos.components.surface.kozmosMutedForeground
import com.kozmos.components.button.KozmosButtonEmotion
import com.kozmos.components.button.KozmosButtonSize
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.tokens.KozmosShadowRole
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.components.adaptivemapshell.LocalKozmosPanelClearanceTop
import com.kozmos.components.adaptivemapshell.LocalKozmosPanelSurface
import com.kozmos.components.adaptivemapshell.kozmosClaimPanelCorner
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
 *
 * For a card with no End, or an [onEndRoute] that may be null, name
 * `etaText` and `distanceText`: the overload below takes both.
 *
 * [transportModeIcon] is drawn at 24, in the theme's colour, with nothing
 * behind it (decision 315). A `KozmosIcon` is 24 there whatever its size; give
 * an `Icon` of your own `Modifier.size(24.dp)`, and no tint. Content larger
 * than 32 is held to 32.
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
    startNavigationLabel: String = "Start navigation",
    transportModeIcon: (@Composable () -> Unit)? = null
) = KozmosRouteEstimate(etaText, distanceText, onEndRoute, modifier, state, onStartNavigation, surface, endRouteLabel, startNavigationLabel, transportModeIcon)

/**
 * The estimate layout with no End, or with one only when [onEndRoute] is
 * passed (decision 314), and then only while the route is active: in the
 * middle of the card's height, 8 from the top, the foot and the end.
 * [transportModeIcon] is drawn at 24, as in the layout above.
 *
 * Its words are given by name: `KozmosRouteSummary(etaText = "6 min",
 * distanceText = "320 m")`. Two words with no names are a destination and the
 * time to it, the navigation layout below, as they were before this overload.
 * That is why [modifier] is first: with the words first they would be the
 * closer match here, and those calls would change layout and still compile.
 */
@Composable
fun KozmosRouteSummary(
    modifier: Modifier = Modifier,
    etaText: String,
    distanceText: String,
    onEndRoute: (() -> Unit)? = null,
    state: KozmosRouteSummaryState = KozmosRouteSummaryState.Active,
    onStartNavigation: (() -> Unit)? = null,
    surface: KozmosSurfaceStyle = KozmosSurfaceStyle.Solid,
    endRouteLabel: String = "End route",
    startNavigationLabel: String = "Start navigation",
    transportModeIcon: (@Composable () -> Unit)? = null
) = KozmosRouteEstimate(
    etaText, distanceText, onEndRoute, modifier, state, onStartNavigation, surface, endRouteLabel, startNavigationLabel, transportModeIcon
)

@Composable
private fun KozmosRouteEstimate(
    etaText: String,
    distanceText: String,
    onEndRoute: (() -> Unit)?,
    modifier: Modifier,
    state: KozmosRouteSummaryState,
    onStartNavigation: (() -> Unit)?,
    surface: KozmosSurfaceStyle,
    endRouteLabel: String,
    startNavigationLabel: String,
    transportModeIcon: (@Composable () -> Unit)?
) {
    val ends = state == KozmosRouteSummaryState.Active && onEndRoute != null
    KozmosShadowedSurface(
        style = surface,
        modifier = modifier,
        shape = RoundedCornerShape(KozmosCorner.Radius),
        tonalElevation = 6.dp,
        shadow = KozmosShadowRole.Overlay
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .kozmosInsideEdge()
                .then(
                    // One row as tall as End: its corner runs along the card's,
                    // and the symbol starts where the words would.
                    if (ends) Modifier.padding(
                        start = if (transportModeIcon != null) KozmosCorner.RowMark else KozmosCorner.Pad,
                        top = KozmosCorner.Gap, end = KozmosCorner.Gap, bottom = KozmosCorner.Gap
                    ) else Modifier.padding(KozmosCorner.Pad)
                ),
            verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing200)
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.fillMaxWidth()
            ) {
                if (transportModeIcon != null) {
                    KozmosDirectionSymbol(transportModeIcon)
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

                if (ends && onEndRoute != null) {
                    Spacer(modifier = Modifier.size(KozmosCorner.Before))
                    // The filled destructive icon button React and SwiftUI
                    // draw: the danger Button's fill under its foreground
                    // (the status-colour audit of 13 Dec, item 7). It is as
                    // tall as the two lines beside it, 48, so its target is
                    // what is drawn, and its corner is a button's, which runs
                    // along the card's (decision 314). Its mark is Pointr's
                    // x-close at 20, as the web's (decision 253).
                    CompositionLocalProvider(LocalKozmosIconButtonGlyphSize provides 20.dp) {
                        KozmosIconButton(
                            icon = KozmosPointrIcons.XClose,
                            onClick = onEndRoute,
                            contentDescription = endRouteLabel,
                            variant = KozmosIconButtonVariant.Destructive,
                            size = KozmosIconButtonSize.Lg
                        )
                    }
                }
            }

            if (state == KozmosRouteSummaryState.Preview && onStartNavigation != null) {
                KozmosButton(
                    onClick = onStartNavigation,
                    modifier = Modifier.fillMaxWidth().kozmosDrawnHeight()
                ) {
                    Icon(KozmosPointrIcons.NavigationPointer01, contentDescription = null, modifier = Modifier.size(20.dp))
                    Text(startNavigationLabel)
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
    // the name (decision 313). Hosted, the corner is the host's: the map
    // shell's, where the summary is at the very top of it (decision 316).
    val alone = placed == KozmosRoutePresentation.Standalone
    val claim = if (alone) null else kozmosClaimPanelCorner()
    val corner = (alone || claim?.held == true) && onEndRoute != null
    KozmosRoutePanelSurface(placed, surface, modifier, claim) {
        Column(
            modifier = Modifier
                .fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing150)
        ) {
            RouteSummaryHead(
                corner = corner,
                besideHandle = claim?.held == true && (claim.besideHandle || LocalKozmosPanelClearanceTop.current > 0.dp),
                image = { if (!destinationImage.isNullOrEmpty()) KozmosDestinationImage(destinationImage) },
                words = {
                    val status = destinationStatus?.takeIf { it.text != null }
                    if (locationText.isNullOrEmpty() && status == null) {
                        RouteSummaryTitle(destination, corner)
                    } else {
                        Column {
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
                }
            ) {
                if (onEndRoute != null) KozmosButton(
                    onClick = onEndRoute,
                    variant = KozmosButtonVariant.Outline,
                    emotion = KozmosButtonEmotion.Danger,
                    size = KozmosButtonSize.Sm,
                    // As wide as its target, so it is laid out as it is drawn.
                    modifier = Modifier.widthIn(min = KozmosCorner.Target)
                ) {
                    Text(endLabel)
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
            if (actions != null) KozmosEqualColumns(KozmosDimensions.primitivesLayoutSpacing100,
                Modifier.fillMaxWidth().then(if (alone) Modifier.kozmosDrawnHeight() else Modifier),
                actions
            )
        }
    }
}

/** The room the name keeps beside End, the web's 10rem; with less, End is under it. */
private val NameBesideEnd = 160.dp

/**
 * The summary's first row: a picture, the [words], and End in the [corner] or
 * in the middle of the row's height. End is whole on its line, as the web's: a
 * longer one that would leave the name less than [NameBesideEnd], or that
 * would reach a sheet's handle ([besideHandle], whose target is 24 to each
 * side of the sheet's middle, the row being 16 in), goes under the words, and
 * wraps only where it is wider than the row.
 */
@Composable
private fun RouteSummaryHead(
    corner: Boolean,
    besideHandle: Boolean,
    image: @Composable () -> Unit,
    words: @Composable () -> Unit,
    end: @Composable () -> Unit
) = Layout(listOf(image, words, end), Modifier.fillMaxWidth()) { (images, texts, ends), constraints ->
    val loose = constraints.copy(minWidth = 0, minHeight = 0)
    val gap = KozmosDimensions.primitivesLayoutSpacing150.roundToPx()
    val picture = images.firstOrNull()?.measure(loose)
    val start = picture?.let { it.width + gap } ?: 0
    val button = ends.firstOrNull()?.measure(loose)
    val over = button?.let { with(KozmosCorner) { beyondDrawing(it.height) } } ?: 0
    // In the corner it reaches out of the row's 16 to 8 from the card's edges.
    val out = if (corner) (KozmosCorner.Pad - KozmosCorner.Gap).roundToPx() else 0
    val taken = button?.let { it.width - out + KozmosCorner.Before.roundToPx() } ?: 0
    val row = constraints.maxWidth
    val under = button != null && constraints.hasBoundedWidth && (
        row - start - taken < NameBesideEnd.roundToPx() ||
            besideHandle && button.width > row / 2 + (KozmosCorner.Pad - KozmosCorner.Gap - KozmosCorner.Target / 2).roundToPx()
        )
    val room = if (!constraints.hasBoundedWidth) loose
        else (row - start - if (under) 0 else taken).coerceAtLeast(0).let { loose.copy(minWidth = it, maxWidth = it) }
    val text = texts.first().measure(room)
    val width = if (constraints.hasBoundedWidth) row else start + text.width + taken
    val first = maxOf(picture?.height ?: 0, text.height)
    val drawn = button?.let { it.height - 2 * over } ?: 0
    val height = when {
        button == null -> first
        under -> first + gap + drawn
        else -> maxOf(first, drawn - out)
    }
    layout(width, height) {
        val line = if (under) first else height
        fun top(of: Int) = if (corner) 0 else (line - of) / 2
        picture?.placeRelative(0, top(picture.height))
        text.placeRelative(start, top(text.height))
        when {
            button == null -> Unit
            under -> button.placeRelative(0, first + gap - over)
            corner -> button.placeRelative(width + out - button.width, -out - over)
            else -> button.placeRelative(width - button.width, top(drawn) - over)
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
