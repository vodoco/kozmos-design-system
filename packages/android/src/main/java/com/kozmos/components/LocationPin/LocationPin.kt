package com.kozmos.components.locationpin

import android.os.Build
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.absoluteOffset
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Outline
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathOperation
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.layout.AlignmentLine
import androidx.compose.ui.layout.HorizontalAlignmentLine
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.VerticalAlignmentLine
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalViewConfiguration
import androidx.compose.ui.semantics.CustomAccessibilityAction
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.disabled
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.max
import androidx.compose.ui.unit.min
import androidx.compose.ui.unit.sp
import com.kozmos.components.KozmosEmotion
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.icon.LocalKozmosIconHostSize
import com.kozmos.components.poiresultcard.KozmosResultTapGate
import com.kozmos.components.poiresultcard.timesTaps
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.kozmosShadow
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosShadowRole
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.kozmosTextStyle
import kotlin.math.roundToInt
import kotlin.math.sqrt

/**
 * Where [KozmosLocationPin]'s `externalLabel` sits beside the marker. Left and
 * Right are the map's, in every language (Olcay, 16 Oct): a map doesn't mirror
 * in right to left, and MapLibre places a symbol's text physically.
 */
enum class KozmosLocationPinLabelPlacement {
    Top,
    Right,
    Bottom,
    Left
}

/**
 * What a [KozmosLocationPin] that isn't a search result says of its place
 * (GAP-240), drawn in the emotion of the same name with a glyph of its own.
 * The pin's label says it in words.
 */
enum class KozmosLocationPinStatus {
    /** It was passed over: a skip. */
    Neutral,

    /** It is done, and good: a check. */
    Success,

    /** It is done and not kept yet, such as installed but not saved: a cloud struck through. */
    Alert,

    /** Something is wrong with it: a struck circle. */
    Danger
}

/**
 * A point of a route (decision 350), which [KozmosLocationPin] marks as the
 * web's list of its points does. The pin's label says which it is in words.
 */
enum class KozmosLocationPinRoute {
    /** Where it starts: a ring in the theme's colour. */
    Start,

    /** A stop on its way: a smaller ring, grey. */
    Stop,

    /** Where it ends: a pin in the theme's colour. */
    End
}

/**
 * The x of a [KozmosLocationPin]'s anchor in the pin's own box: the Result's
 * pointer tip, the featured tile's or the place's dot centre, the centre of a
 * state's disc or of a route's ring, or the tip of a route's pin. The pin's layout provides it with [KozmosLocationPinAnchorY],
 * wherever its label sits; a map renderer's own `Layout` reads both off the
 * measured pin, as [kozmosLocationPinAt] does.
 */
val KozmosLocationPinAnchorX: VerticalAlignmentLine = VerticalAlignmentLine { a, b -> minOf(a, b) }

/** The y of a [KozmosLocationPin]'s anchor in the pin's own box: see [KozmosLocationPinAnchorX]. */
val KozmosLocationPinAnchorY: HorizontalAlignmentLine = HorizontalAlignmentLine { a, b -> minOf(a, b) }

/**
 * Puts a [KozmosLocationPin]'s anchor (its pointer's tip, its dot's centre, the
 * centre of a state's disc, or a route's mark's own point) on [position], in pixels from the top left of
 * the parent, as a map's screen point is given, whatever the layout direction.
 *
 * Give it to each pin in a `Box` that fills the map: the pin fills that box
 * and draws its marker with the anchor on the point, and only its target takes
 * touches, so the map keeps the rest. [position] is read when the pin is
 * placed, so a map that moves re-places its pins without composing them again:
 *
 * ```
 * Box(Modifier.fillMaxSize()) {
 *     results.forEach { result ->
 *         KozmosLocationPin(
 *             modifier = Modifier.kozmosLocationPinAt { map.screenPoint(result.coordinate) },
 *             label = result.name,
 *             number = result.number
 *         )
 *     }
 * }
 * ```
 *
 * Under a parent that does not bound it, the pin keeps its own size and is
 * placed so that its anchor lands on [position] relative to where the parent
 * puts it.
 */
fun Modifier.kozmosLocationPinAt(position: Density.() -> IntOffset): Modifier = layout { measurable, constraints ->
    val placeable = measurable.measure(constraints.copy(minWidth = 0, minHeight = 0))
    val anchorX = placeable[KozmosLocationPinAnchorX].takeUnless { it == AlignmentLine.Unspecified } ?: (placeable.width / 2)
    val anchorY = placeable[KozmosLocationPinAnchorY].takeUnless { it == AlignmentLine.Unspecified } ?: placeable.height
    val width = if (constraints.hasBoundedWidth) constraints.maxWidth else placeable.width
    val height = if (constraints.hasBoundedHeight) constraints.maxHeight else placeable.height
    layout(width, height) {
        val point = position()
        // Absolute, not relative: a map's point is from its top left in
        // either direction.
        placeable.place(point.x - anchorX, point.y - anchorY)
    }
}

/**
 * The SDK's map result marker (decision 71, rulings 79–81), for prototypes
 * and boards. In production every one of these markers comes from the map
 * style's sprite sheet, and a featured tile with its logo from a featured
 * sprite Pointr's back end generates; Kozmos draws the same markers here.
 *
 * Three markers, one at a time, and two more with a form of this function each:
 * a thing with a state, which takes a `status`, and a point of a route, which
 * takes a `route`:
 * - **Result** (neither [place] nor [featured]): a pill 32dp tall, at least
 *   32 wide and 8 wider than [number] on each side, with a 2dp border, and a
 *   12 by 7 pointer whose tip, 6 below the pill, is the anchor. At rest the
 *   pill is background/0 with the border, pointer and number in theme 600;
 *   [selected] fills it with theme 600 and turns the number foreground/1000.
 *   It does not grow. Without a number, an 8dp dot stands in the middle.
 * - **Featured** ([featured]): a tile 44dp, 52 when [selected], radius 16,
 *   background/0 inside a 3dp foreground/0 rim, with the place's logo,
 *   [markerContent], fitted inside the rim; and a 6dp foreground/0 dot whose
 *   top is 4 below the tile. The dot's centre is the anchor. No number and no
 *   accent colour.
 * - **Place** ([place]): a place on its own, its details open: a teardrop on
 *   a circle of 40dp in emotional success 800, a 20dp background/0 disc in
 *   its centre, and a 6dp dot of the same green whose top is 6 below the
 *   circle; the dot's centre is the anchor. It wins over [featured] and
 *   [number], and [selected] changes nothing.
 *
 * The body (the pill and its pointer, the tile, the teardrop) casts the md
 * shadow, the Floating role; the dots cast none.
 * Colours follow the theme through `KozmosThemeTokens`.
 *
 * Place the marker with [kozmosLocationPinAt], or read
 * [KozmosLocationPinAnchorX] and [KozmosLocationPinAnchorY] off it. Only
 * results on the level in view get a marker: the level switcher counts the
 * rest (`showResultCounts`).
 *
 * It is a button when it can be pressed ([onClick] or [onOpen]), otherwise
 * an image, named by [label] alone (with [featuredLabel] on a featured
 * tile). Its target is at least 48dp each way, centred on the body; it never
 * moves the anchor.
 *
 * @param label The marker's whole accessible name, as the product composes
 *   it, a Result's number included ("Result 3, Burger King"). Kozmos adds
 *   nothing to it but [featuredLabel] on a featured tile.
 * @param number The result's number, as its card's number tab shows it.
 *   Drawn on a Result only, and not read: put it in [label].
 * @param selected Fills a Result and grows a featured tile; TalkBack hears
 *   the selection. A place always reads as selected.
 * @param featured A featured place: the logo tile.
 * @param place A place on its own, its details open: the green pin.
 * @param enabled False draws the marker in one grey, a featured tile's logo at
 *   half, and takes no taps (decision 301).
 * @param externalLabel Words drawn beside the marker, at [labelPlacement];
 *   not read by TalkBack, which hears [label].
 * @param onClick The marker's tap: select the result.
 * @param onOpen Open the place's details: a second tap within the double-tap
 *   time (decision 71). The first tap is [onClick], at once; the second calls
 *   this once and is not passed on as a second [onClick]; a quick third does
 *   nothing. TalkBack's double tap is one activation, so the marker offers
 *   opening as a custom action named [openLabel].
 * @param openLabel Names the open action TalkBack offers when [onOpen] is set.
 * @param featuredLabel Said after [label] on a featured tile: "Featured" until
 *   the product passes its own words.
 * @param markerContent The featured tile's logo, normally an image: fitted
 *   inside the rim (give an `Image` `Modifier.fillMaxSize()` and its default
 *   `ContentScale.Fit` to scale it up as well as down), clipped to the inner
 *   radius 13, never read by TalkBack. Ignored on the other markers. Without
 *   it the tile is empty.
 */
@Composable
fun KozmosLocationPin(
    modifier: Modifier = Modifier,
    label: String? = null,
    number: Int? = null,
    selected: Boolean = false,
    featured: Boolean = false,
    place: Boolean = false,
    enabled: Boolean = true,
    externalLabel: String? = null,
    labelPlacement: KozmosLocationPinLabelPlacement = KozmosLocationPinLabelPlacement.Bottom,
    onClick: (() -> Unit)? = null,
    onOpen: (() -> Unit)? = null,
    openLabel: String = "Open details",
    featuredLabel: String = "Featured",
    markerContent: (@Composable () -> Unit)? = null
) = Pin(
    modifier = modifier, label = label, number = number, selected = selected, featured = featured, place = place,
    status = null, icon = null, route = null, enabled = enabled, externalLabel = externalLabel, labelPlacement = labelPlacement,
    onClick = onClick, onOpen = onOpen, openLabel = openLabel, featuredLabel = featuredLabel, markerContent = markerContent
)

/**
 * A pin that isn't a search result but a thing with a state (GAP-240, decision
 * 280), such as a beacon that is installed or not heard: a disc of 28dp in
 * [status]'s emotion with a ring of background/0, 2 wide, round it, and its
 * glyph at 16. Its centre is the point, and it casts no shadow.
 *
 * Chosen, with [selected], it is the numbered pin, with its [number] where it
 * has one and a dot where it has none; at rest the disc shows no number.
 * Disabled, it is in the greys and keeps its glyph. It presses, opens and is
 * placed as every pin is, and looks no different when it can be pressed.
 *
 * @param label The marker's whole accessible name, which must say the state in
 *   words ("Beacon 12, installed"): a colour and a glyph say it to nobody who
 *   can't see them.
 * @param status The state. [place] wins over it. Null is the pin as it is
 *   without one, for a thing that has no state yet.
 * @param icon Drawn in place of the status's glyph, in its colour and at 16
 *   whatever its own size, for a state the four don't tell apart. Never read
 *   by TalkBack.
 */
@Composable
fun KozmosLocationPin(
    label: String,
    status: KozmosLocationPinStatus?,
    modifier: Modifier = Modifier,
    number: Int? = null,
    selected: Boolean = false,
    place: Boolean = false,
    enabled: Boolean = true,
    externalLabel: String? = null,
    labelPlacement: KozmosLocationPinLabelPlacement = KozmosLocationPinLabelPlacement.Bottom,
    onClick: (() -> Unit)? = null,
    onOpen: (() -> Unit)? = null,
    openLabel: String = "Open details",
    icon: (@Composable () -> Unit)? = null
) = Pin(
    modifier = modifier, label = label, number = number, selected = selected, featured = false, place = place,
    status = status, icon = icon, route = null, enabled = enabled, externalLabel = externalLabel, labelPlacement = labelPlacement,
    onClick = onClick, onOpen = onOpen, openLabel = openLabel, featuredLabel = "", markerContent = null
)

/**
 * A point of a route on the map (decision 350), in the mark the list of its
 * points gives it, with no letter and no number: a ring of 20dp in theme 500
 * where it starts, a grey one of 16 at a stop, each with its centre on the
 * point, and a pin of 32 in theme 500 whose tip is on it where it ends. Each
 * stands in a rim of surface/0, 2 wide, that keeps it off the line and the map
 * under it, and casts the md shadow. Draw the route's line yourself.
 *
 * Chosen, with [selected], it is the numbered pin, with its [number] where it
 * has one and a dot where it has none. Disabled, it is in the greys. It
 * presses, opens and is placed as every pin is.
 *
 * @param label The marker's whole accessible name, which must say which point
 *   it is and where ("Start, Door 6"): a ring says it to nobody who can't see
 *   it.
 * @param route Where the route starts, a stop on its way, or its end. [place]
 *   wins over it.
 */
@Composable
fun KozmosLocationPin(
    label: String,
    route: KozmosLocationPinRoute,
    modifier: Modifier = Modifier,
    number: Int? = null,
    selected: Boolean = false,
    place: Boolean = false,
    enabled: Boolean = true,
    externalLabel: String? = null,
    labelPlacement: KozmosLocationPinLabelPlacement = KozmosLocationPinLabelPlacement.Bottom,
    onClick: (() -> Unit)? = null,
    onOpen: (() -> Unit)? = null,
    openLabel: String = "Open details"
) = Pin(
    modifier = modifier, label = label, number = number, selected = selected, featured = false, place = place,
    status = null, icon = null, route = route, enabled = enabled, externalLabel = externalLabel, labelPlacement = labelPlacement,
    onClick = onClick, onOpen = onOpen, openLabel = openLabel, featuredLabel = "", markerContent = null
)

@Composable
private fun Pin(
    modifier: Modifier,
    label: String?,
    number: Int?,
    selected: Boolean,
    featured: Boolean,
    place: Boolean,
    status: KozmosLocationPinStatus?,
    icon: (@Composable () -> Unit)?,
    route: KozmosLocationPinRoute?,
    enabled: Boolean,
    externalLabel: String?,
    labelPlacement: KozmosLocationPinLabelPlacement,
    onClick: (() -> Unit)?,
    onOpen: (() -> Unit)?,
    openLabel: String,
    featuredLabel: String,
    markerContent: (@Composable () -> Unit)?
) {
    val kind = when {
        place -> MarkerKind.Place
        // A route's point and a state's pin, chosen, are the numbered one.
        route != null -> if (selected) MarkerKind.Result else MarkerKind.Route
        status != null -> if (selected) MarkerKind.Result else MarkerKind.Status
        featured -> MarkerKind.Featured
        else -> MarkerKind.Result
    }
    val density = LocalDensity.current

    // The number, measured here: the pill grows with it. 14 semibold, in
    // tabular figures where the font has them, at a fixed size, as the map
    // style's sprite draws it, so the pill keeps the SDK's geometry at any
    // font scale; TalkBack hears it in the label.
    val shownNumber = if (kind == MarkerKind.Result) number else null
    val measurer = rememberTextMeasurer()
    val numberLayout = shownNumber?.let {
        measurer.measure(
            text = it.toString(),
            style = pinNumberStyle(density),
            maxLines = 1,
            softWrap = false
        )
    }
    val geometry = when (kind) {
        MarkerKind.Result -> {
            val numberWidth = numberLayout?.let { with(density) { it.size.width.toDp() } }
            MarkerGeometry.result(pillWidth = numberWidth?.let { max(PILL_HEIGHT, it + PILL_PADDING * 2) } ?: PILL_HEIGHT)
        }
        MarkerKind.Featured -> MarkerGeometry.featured(if (selected) TILE_SELECTED else TILE)
        MarkerKind.Place -> MarkerGeometry.place()
        MarkerKind.Status -> MarkerGeometry.status()
        MarkerKind.Route -> MarkerGeometry.route(route ?: KozmosLocationPinRoute.Stop)
    }

    // What TalkBack hears: the label, the whole name as the product composes
    // it, its number included, since word order and translation are the
    // product's (Olcay, 15 Oct); Kozmos adds only its word for Featured on a
    // featured tile. An added number would be said twice ("3, Gate 12, 3").
    val description = listOfNotNull(
        label,
        if (kind == MarkerKind.Featured) featuredLabel else null
    ).joinToString(", ")
    val readsSelected = selected || kind == MarkerKind.Place
    val pressable = onClick != null || onOpen != null
    val tapGate = remember { KozmosResultTapGate() }
    // The product's analytics: the same events React's pin sends.
    val trackEvent = LocalKozmosAnalytics.current
    val kindName = kind.name.lowercase()
    fun pinEvent(eventName: String, extra: Map<String, String> = emptyMap()) = trackEvent(
        KozmosAnalyticsEvent(
            component = "LocationPin",
            eventName = eventName,
            properties = buildMap {
                put("kind", kindName)
                if (number != null) put("number", number.toString())
                putAll(extra)
            }
        )
    )
    val clicked: () -> Unit = {
        pinEvent(eventName = "location_pin_clicked", mapOf("selected" to selected.toString()))
        onClick?.invoke()
    }
    val opened: () -> Unit = {
        pinEvent(eventName = "location_pin_opened")
        onOpen?.invoke()
    }
    val doubleTapTimeout = LocalViewConfiguration.current.doubleTapTimeoutMillis
    val interaction = remember { MutableInteractionSource() }

    val target = Modifier
        .then(
            if (pressable && enabled) {
                (if (onOpen != null) Modifier.timesTaps(tapGate) else Modifier).clickable(
                    interactionSource = interaction,
                    // A marker on a map draws no ripple: the SDK's does not.
                    indication = null,
                    role = Role.Button,
                    onClick = {
                        // With onOpen, a second quick tap opens and a third
                        // does nothing; the first is the tap, at once.
                        if (onOpen != null) {
                            when (tapGate.tap(TAP_KEY, doubleTapTimeout)) {
                                KozmosResultTapGate.Tap.Open -> return@clickable opened()
                                KozmosResultTapGate.Tap.Ignore -> return@clickable
                                KozmosResultTapGate.Tap.Select -> Unit
                            }
                        }
                        clicked()
                    }
                )
            } else if (pressable) {
                // Disabled: still a button to TalkBack, but with no pointer
                // input, so a press goes through to the map, as on React and
                // SwiftUI. clickable(enabled = false) still takes the touch
                // down (Compose 1.6), which blocked a pan begun on the pin.
                Modifier.semantics {
                    role = Role.Button
                    disabled()
                }
            } else {
                Modifier
            }
        )
        .semantics {
            if (description.isNotEmpty()) contentDescription = description
            if (!pressable) role = Role.Image
            this.selected = readsSelected
            // TalkBack's double tap is the one activation, the tap: opening
            // is offered as an action of its own.
            if (onOpen != null && enabled) {
                customActions = listOf(CustomAccessibilityAction(openLabel) { opened(); true })
            }
        }

    val marker: @Composable () -> Unit = {
        // The drawing and the target are centred across the box, so the
        // marker is the same in either direction.
        Box(Modifier.size(geometry.boxWidth, geometry.boxHeight)) {
            Box(
                Modifier
                    .align(Alignment.TopCenter)
                    .absoluteOffset(y = geometry.drawTop)
                    .size(geometry.drawWidth, geometry.drawHeight)
            ) {
                when (kind) {
                    MarkerKind.Result -> ResultMarker(geometry.drawWidth, selected, enabled, numberLayout)
                    MarkerKind.Featured -> FeaturedMarker(geometry.drawWidth, enabled, markerContent)
                    MarkerKind.Place -> PlaceMarker(enabled)
                    MarkerKind.Status -> if (status != null) StatusMarker(status, enabled, icon)
                    MarkerKind.Route -> if (route != null) RouteMarker(route, enabled)
                }
            }
            // The target, over the drawing: at least 48 each way, centred on
            // the body, drawing nothing.
            Box(
                Modifier
                    .align(Alignment.TopCenter)
                    .absoluteOffset(y = geometry.targetTop)
                    .size(geometry.targetWidth, geometry.targetHeight)
                    .then(target)
            )
        }
    }

    Layout(
        content = {
            marker()
            if (externalLabel != null) {
                // Words with a thin line of the ground's round them, as the
                // map draws its own names (decision 305), so they are read
                // over anything on it. TalkBack hears the marker's label.
                val style = kozmosTextStyle(12.sp, weight = FontWeight.Medium)
                Box(Modifier.clearAndSetSemantics { }) {
                    Text(
                        text = externalLabel,
                        // The line is on the letters' edge: 1 of it outside them.
                        style = style.copy(drawStyle = Stroke(with(LocalDensity.current) { (NAME_OUTLINE * 2).toPx() }, join = StrokeJoin.Round)),
                        color = KozmosThemeTokens.primitivesColorsBackground0.copy(alpha = 0.8f),
                        maxLines = 1
                    )
                    Text(
                        text = externalLabel,
                        style = style,
                        color = if (enabled) KozmosInk.Default else KozmosDisabled.Ink,
                        maxLines = 1
                    )
                }
            }
        },
        modifier = modifier
    ) { measurables, constraints ->
        // A marker keeps its size wherever it is put, as the sprite does:
        // squeezed, it overflows rather than squashing its geometry.
        val box = measurables[0].measure(Constraints())
        val text = measurables.getOrNull(1)?.measure(Constraints())
        // The drawing in the marker's box, and its anchor, in pixels.
        val drawLeft = geometry.drawLeft.toPx()
        val drawTop = geometry.drawTop.toPx()
        val drawRight = drawLeft + geometry.drawWidth.toPx()
        val drawBottom = drawTop + geometry.drawHeight.toPx()
        val anchorX = (drawLeft + drawRight) / 2f
        val anchorY = drawTop + geometry.anchorY.toPx()
        val shapeMiddle = drawTop + geometry.shapeMiddle.toPx()
        val gap = KozmosDimensions.primitivesLayoutSpacing50.toPx()
        // The label beside the drawing: Left and Right are the map's, physical
        // in either direction.
        val labelAt = text?.let {
            when (labelPlacement) {
                KozmosLocationPinLabelPlacement.Top -> Offset(anchorX - it.width / 2f, drawTop - gap - it.height)
                KozmosLocationPinLabelPlacement.Bottom -> Offset(anchorX - it.width / 2f, drawBottom + gap)
                KozmosLocationPinLabelPlacement.Left -> Offset(drawLeft - gap - it.width, shapeMiddle - it.height / 2f)
                KozmosLocationPinLabelPlacement.Right -> Offset(drawRight + gap, shapeMiddle - it.height / 2f)
            }
        }
        val left = minOf(0f, labelAt?.x ?: 0f)
        val top = minOf(0f, labelAt?.y ?: 0f)
        val right = maxOf(box.width.toFloat(), (labelAt?.x ?: 0f) + (text?.width ?: 0))
        val bottom = maxOf(box.height.toFloat(), (labelAt?.y ?: 0f) + (text?.height ?: 0))
        val width = (right - left).roundToInt()
        val height = (bottom - top).roundToInt()
        // Placed absolutely (`place`, not `placeRelative`), so nothing here
        // mirrors in right to left, as a map's points don't.
        fun x(at: Float): Int = (at - left).roundToInt()
        val boxX = x(0f)
        val boxY = (-top).roundToInt()
        layout(
            width,
            height,
            mapOf(
                KozmosLocationPinAnchorX to boxX + anchorX.roundToInt(),
                KozmosLocationPinAnchorY to boxY + anchorY.roundToInt()
            )
        ) {
            box.place(boxX, boxY)
            if (text != null && labelAt != null) text.place(x(labelAt.x), (labelAt.y - top).roundToInt())
        }
    }
}

private enum class MarkerKind { Result, Featured, Place, Status, Route }

private const val TAP_KEY = "location-pin"

/** How wide the line round a name is. */
private val NAME_OUTLINE = 1.dp

private val PILL_HEIGHT = 32.dp
private val PILL_PADDING = 8.dp
private val PILL_BORDER = 2.dp
private val POINTER_WIDTH = 12.dp

/** The pointer's top edge, 1 inside the pill's bottom border, and its tip, 6 below the pill. */
private val POINTER_TOP = 31.dp
private val POINTER_TIP = 38.dp
private val RESULT_DOT = 8.dp
private val TILE = 44.dp
private val TILE_SELECTED = 52.dp
private val TILE_RADIUS = 16.dp
private val TILE_RIM = 3.dp
private val ANCHOR_DOT = 6.dp

/** The featured dot's top is 4 below the tile. */
private val TILE_DOT_GAP = 4.dp
private val PLACE_CIRCLE = 40.dp
private val PLACE_DISC = 20.dp

/** The place dot's top is 6 below the circle. */
private val PLACE_DOT_GAP = 6.dp

/** A state's disc, in a ring as wide as the Result's border: 32 with it, as the pill is. */
private val STATUS_DISC = 28.dp
private val STATUS_GLYPH = 16.dp

/** A route's mark, across: the ring where it starts, the smaller one at a stop, and the pin where it ends. */
private val KozmosLocationPinRoute.across: Dp
    get() = when (this) {
        KozmosLocationPinRoute.Start -> 20.dp
        KozmosLocationPinRoute.Stop -> 16.dp
        KozmosLocationPinRoute.End -> 32.dp
    }

/** The hole in it: half of a ring, and two fifths of the pin. */
private val KozmosLocationPinRoute.hole: Dp get() = across * if (this == KozmosLocationPinRoute.End) 0.4f else 0.5f
private val ROUTE_RIM = 2.dp
private val MIN_TARGET = 48.dp

/**
 * A marker's drawing (body and dot), its body, its anchor, and its target,
 * all in the marker's box: the drawing and the target, each centred on the
 * body across, with the box round both.
 */
private class MarkerGeometry(
    val drawWidth: Dp,
    val drawHeight: Dp,
    /** The body's height from the drawing's top: the pill and pointer, the tile, the teardrop, the route's mark in its rim. */
    val bodyHeight: Dp,
    /** The anchor's height from the drawing's top; across, it is the middle. */
    val anchorY: Dp,
    /**
     * The shape's middle from the drawing's top, where a label at the start or
     * end centres, as on React and SwiftUI: the pill's, the tile's, the
     * place's circle's.
     */
    val shapeMiddle: Dp
) {
    val targetWidth = max(MIN_TARGET, drawWidth)
    val targetHeight = max(MIN_TARGET, bodyHeight)
    private val targetTopInDrawing = (bodyHeight - targetHeight) / 2
    private val boxTop = min(0.dp, targetTopInDrawing)
    val boxWidth = max(drawWidth, targetWidth)
    val boxHeight = max(drawHeight, targetTopInDrawing + targetHeight) - boxTop
    val drawLeft = (boxWidth - drawWidth) / 2
    val drawTop = -boxTop
    val targetTop = targetTopInDrawing - boxTop

    companion object {
        fun result(pillWidth: Dp) = MarkerGeometry(pillWidth, POINTER_TIP, POINTER_TIP, POINTER_TIP, PILL_HEIGHT / 2)

        fun featured(tile: Dp) = MarkerGeometry(
            drawWidth = tile,
            drawHeight = tile + TILE_DOT_GAP + ANCHOR_DOT,
            bodyHeight = tile,
            anchorY = tile + TILE_DOT_GAP + ANCHOR_DOT / 2,
            shapeMiddle = tile / 2
        )

        fun place() = MarkerGeometry(
            drawWidth = PLACE_CIRCLE,
            drawHeight = PLACE_CIRCLE + PLACE_DOT_GAP + ANCHOR_DOT,
            bodyHeight = PLACE_CIRCLE / 2 * (1f + sqrt(2f)),
            anchorY = PLACE_CIRCLE + PLACE_DOT_GAP + ANCHOR_DOT / 2,
            shapeMiddle = PLACE_CIRCLE / 2
        )

        fun status(): MarkerGeometry {
            val across = STATUS_DISC + PILL_BORDER * 2
            return MarkerGeometry(across, across, bodyHeight = across, anchorY = across / 2, shapeMiddle = across / 2)
        }

        fun route(route: KozmosLocationPinRoute): MarkerGeometry {
            val middle = ROUTE_RIM + route.across / 2
            val isPin = route == KozmosLocationPinRoute.End
            // The pin's tip is its point; a ring's centre is.
            val anchor = if (isPin) ROUTE_RIM + route.across / 2 * (1f + sqrt(2f)) else middle
            val height = if (isPin) anchor + ROUTE_RIM else middle * 2
            return MarkerGeometry(middle * 2, height, bodyHeight = height, anchorY = anchor, shapeMiddle = middle)
        }
    }
}

/** The Result's body, the pill and its pointer, for its shadow. */
private object ResultBodyShape : Shape {
    override fun createOutline(size: Size, layoutDirection: LayoutDirection, density: Density): Outline = with(density) {
        val pill = RoundRect(0f, 0f, size.width, PILL_HEIGHT.toPx(), CornerRadius(PILL_HEIGHT.toPx() / 2))
        // Below Android 9 the shadow is an elevation, and there an outline that
        // is not convex casts none, as the pill with its pointer is not: the
        // pill casts it alone.
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) return Outline.Rounded(pill)
        Outline.Generic(Path.combine(PathOperation.Union, Path().apply { addRoundRect(pill) }, pointerPath(size.width / 2)))
    }
}

private fun Density.pointerPath(middle: Float): Path = Path().apply {
    val half = POINTER_WIDTH.toPx() / 2
    moveTo(middle - half, POINTER_TOP.toPx())
    lineTo(middle + half, POINTER_TOP.toPx())
    lineTo(middle, POINTER_TIP.toPx())
    close()
}

/**
 * The place's teardrop, and a route's end: a circle of the box's width whose bottom comes to a
 * point, as the SVG's three quarter-arcs and square corner turned −45°; the
 * tip is the radius × √2 below the centre.
 */
private object TeardropShape : Shape {
    override fun createOutline(size: Size, layoutDirection: LayoutDirection, density: Density): Outline =
        Outline.Generic(teardropPath(size.width / 2))
}

private fun teardropPath(radius: Float): Path = Path().apply {
    val side = radius * sqrt(2f) / 2
    moveTo(radius, radius + radius * sqrt(2f))
    lineTo(radius - side, radius + side)
    arcTo(
        rect = androidx.compose.ui.geometry.Rect(0f, 0f, radius * 2, radius * 2),
        startAngleDegrees = 135f,
        sweepAngleDegrees = 270f,
        forceMoveTo = false
    )
    close()
}

@Composable
private fun ResultMarker(pillWidth: Dp, selected: Boolean, enabled: Boolean, number: TextLayoutResult?) {
    val line = if (enabled) KozmosThemeTokens.primitivesColorsTheme600 else KozmosDisabled.Edge
    val fill = when {
        !selected -> KozmosThemeTokens.primitivesColorsBackground0
        enabled -> line
        else -> KozmosDisabled.Fill
    }
    val mark = when {
        !enabled -> KozmosDisabled.Ink
        selected -> KozmosThemeTokens.primitivesColorsForeground1000
        else -> line
    }
    Canvas(
        Modifier
            .size(pillWidth, POINTER_TIP)
            .kozmosShadow(KozmosShadowRole.Floating, ResultBodyShape)
    ) {
        val pillHeight = PILL_HEIGHT.toPx()
        val border = PILL_BORDER.toPx()
        val middle = size.width / 2
        drawRoundRect(fill, size = Size(size.width, pillHeight), cornerRadius = CornerRadius(pillHeight / 2))
        // The border, 2 inside the pill's edge.
        drawRoundRect(
            line,
            topLeft = Offset(border / 2, border / 2),
            size = Size(size.width - border, pillHeight - border),
            cornerRadius = CornerRadius((pillHeight - border) / 2),
            style = Stroke(border)
        )
        drawPath(pointerPath(middle), line)
        if (number != null) {
            // Centred on the pill, its line box as SVG's central baseline.
            drawText(number, color = mark, topLeft = Offset(middle - number.size.width / 2f, pillHeight / 2 - number.size.height / 2f))
        } else {
            drawCircle(mark, radius = RESULT_DOT.toPx() / 2, center = Offset(middle, pillHeight / 2))
        }
    }
}

@Composable
private fun FeaturedMarker(tile: Dp, enabled: Boolean, logo: (@Composable () -> Unit)?) {
    val rim = if (enabled) KozmosThemeTokens.primitivesColorsForeground0 else KozmosDisabled.Edge
    val shape = RoundedCornerShape(TILE_RADIUS)
    Box(Modifier.fillMaxSize()) {
        Box(
            Modifier
                .size(tile)
                .kozmosShadow(KozmosShadowRole.Floating, shape)
                .background(KozmosThemeTokens.primitivesColorsBackground0, shape)
        ) {
            if (logo != null) {
                Box(
                    Modifier
                        .padding(TILE_RIM)
                        .fillMaxSize()
                        .clip(RoundedCornerShape(TILE_RADIUS - TILE_RIM))
                        // A logo has no grey of ours: it is dimmed.
                        .alpha(KozmosDisabled.pictureAlpha(enabled))
                        // The label names the marker; a logo is not read twice.
                        .clearAndSetSemantics { },
                    contentAlignment = Alignment.Center
                ) {
                    CompositionLocalProvider(LocalContentColor provides KozmosInk.Default) { logo() }
                }
            }
            // The rim over the logo's edge.
            Canvas(Modifier.fillMaxSize()) {
                val width = TILE_RIM.toPx()
                drawRoundRect(
                    rim,
                    topLeft = Offset(width / 2, width / 2),
                    size = Size(size.width - width, size.height - width),
                    cornerRadius = CornerRadius(TILE_RADIUS.toPx() - width / 2),
                    style = Stroke(width)
                )
            }
        }
        AnchorDot(rim, top = tile + TILE_DOT_GAP)
    }
}

@Composable
private fun PlaceMarker(enabled: Boolean) {
    val body = if (enabled) KozmosThemeTokens.primitivesColorsEmotionalSuccess800 else KozmosDisabled.Edge
    val disc = KozmosThemeTokens.primitivesColorsBackground0
    Box(Modifier.fillMaxSize()) {
        Canvas(
            Modifier
                .size(PLACE_CIRCLE, PLACE_CIRCLE / 2 * (1f + sqrt(2f)))
                .kozmosShadow(KozmosShadowRole.Floating, TeardropShape)
        ) {
            val radius = size.width / 2
            drawPath(teardropPath(radius), body)
            drawCircle(disc, radius = PLACE_DISC.toPx() / 2, center = Offset(radius, radius))
        }
        AnchorDot(body, top = PLACE_CIRCLE + PLACE_DOT_GAP)
    }
}

/**
 * A state's disc on its ring. The glyph is the emotion's text colour, or the
 * surface's ink where the text is too pale on it, as the web's is.
 */
@Composable
private fun StatusMarker(status: KozmosLocationPinStatus, enabled: Boolean, icon: (@Composable () -> Unit)?) {
    val emotion = when (status) {
        KozmosLocationPinStatus.Neutral -> KozmosEmotion.Neutral
        KozmosLocationPinStatus.Success -> KozmosEmotion.Success
        KozmosLocationPinStatus.Alert -> KozmosEmotion.Alert
        KozmosLocationPinStatus.Danger -> KozmosEmotion.Danger
    }
    val ground = KozmosThemeTokens.semanticsSurface0
    val ring = if (enabled) ground else KozmosDisabled.Edge
    val disc = if (enabled) emotion.surface else ground
    val ink = when {
        !enabled -> KozmosDisabled.Ink
        status == KozmosLocationPinStatus.Success || status == KozmosLocationPinStatus.Danger -> emotion.text
        else -> emotion.onSurface
    }
    Box(
        Modifier
            .fillMaxSize()
            .drawBehind {
                drawCircle(ring)
                drawCircle(disc, radius = STATUS_DISC.toPx() / 2)
            }
            // The label says the state; a glyph is not read.
            .clearAndSetSemantics { },
        contentAlignment = Alignment.Center
    ) {
        CompositionLocalProvider(LocalContentColor provides ink, LocalKozmosIconHostSize provides STATUS_GLYPH) {
            Box(Modifier.size(STATUS_GLYPH), propagateMinConstraints = true) {
                if (icon != null) {
                    icon()
                } else {
                    Icon(
                        when (status) {
                            KozmosLocationPinStatus.Neutral -> KozmosPointrIcons.SkipForward
                            KozmosLocationPinStatus.Success -> KozmosPointrIcons.Check
                            KozmosLocationPinStatus.Alert -> KozmosPointrIcons.CloudOff
                            KozmosLocationPinStatus.Danger -> KozmosPointrIcons.SlashCircle01
                        },
                        contentDescription = null
                    )
                }
            }
        }
    }
}

/**
 * A route's mark: one shape with a hole in it, in its rim. The shadow is the
 * rim's.
 */
@Composable
private fun RouteMarker(route: KozmosLocationPinRoute, enabled: Boolean) {
    val ground = KozmosThemeTokens.semanticsSurface0
    val colour = when {
        !enabled -> KozmosDisabled.Edge
        route == KozmosLocationPinRoute.Stop -> KozmosThemeTokens.primitivesColorsForeground400
        else -> KozmosThemeTokens.primitivesColorsTheme500
    }
    val isPin = route == KozmosLocationPinRoute.End
    Canvas(Modifier.fillMaxSize().kozmosShadow(KozmosShadowRole.Floating, if (isPin) TeardropShape else CircleShape)) {
        val rim = ROUTE_RIM.toPx()
        val radius = route.across.toPx() / 2
        val middle = Offset(rim + radius, rim + radius)
        if (isPin) {
            translate(rim, rim) {
                val pin = teardropPath(radius)
                // The rim is the outer half of a stroke under the fill.
                drawPath(pin, ground, style = Stroke(rim * 2, join = StrokeJoin.Round))
                drawPath(pin, colour)
            }
        } else {
            drawCircle(ground, radius = radius + rim, center = middle)
            drawCircle(colour, radius = radius, center = middle)
        }
        drawCircle(ground, radius = route.hole.toPx() / 2, center = middle)
    }
}

/** The dot under a tile or a place, centred across: the anchor. It casts no shadow. */
@Composable
private fun AnchorDot(color: Color, top: Dp) {
    Box(Modifier.fillMaxSize()) {
        Canvas(
            Modifier
                .align(Alignment.TopCenter)
                .absoluteOffset(y = top)
                .size(ANCHOR_DOT)
        ) { drawCircle(color) }
    }
}

/** A numbered pin's number: 14 semibold in tabular figures, the same 14 at any font scale. */
internal fun pinNumberStyle(density: Density): TextStyle = TextStyle(
    fontSize = with(density) { 14.dp.toSp() },
    fontWeight = FontWeight.SemiBold,
    fontFeatureSettings = "tnum"
)
