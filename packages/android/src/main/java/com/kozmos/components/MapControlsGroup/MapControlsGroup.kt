package com.kozmos.components.mapcontrolsgroup

import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import com.kozmos.components.button.kozmosButtonClick
import com.kozmos.components.surface.kozmosEdgeLine
import com.kozmos.components.surface.KozmosEdge
import com.kozmos.components.icon.KozmosIconSize
import com.kozmos.components.icon.KozmosLayeredGlyph
import com.kozmos.components.icon.KozmosLayeredMark
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.kozmosShadow
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import com.kozmos.components.mapcontrolbutton.KozmosMapControlButton
import com.kozmos.components.mapcontrolbutton.KozmosMapControlButtonLabelPlacement
import com.kozmos.components.mapcontrolbutton.KozmosMapControlButtonPresentation
import com.kozmos.contracts.KozmosUserLocationState
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosShadowRole
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.components.kozmosNamedRegion

/**
 * The stacked zoom, compass and locate controls that sit over a map.
 *
 * [zoomInLabel], [zoomOutLabel] and [compassResetLabel] are what each control
 * is called, for a visitor who cannot see it. Hard-coded English until row 67:
 * a German or Japanese device announced "Zoom in" whatever else the product
 * had translated. The defaults stay English because a design system has no
 * locale of its own — the product has one, and now has somewhere to put it.
 *
 * [locationState] is the mode the location control shows (row 77): a mark for
 * each, selected only while the map follows the visitor, and the system's arc
 * while it is locating. Pair it with a localized [locationStateLabel] — the
 * mark alone tells TalkBack nothing. [locationIcons] replaces the mark for any
 * mode it names; the others keep the group's own.
 *
 * Every control wears the SDK's surface (decision 40): the map controls' 48
 * square, no edge, the Control corner. The SDK reads heading "On", as it reads
 * following; its mark tells them apart on screen, and TalkBack hears
 * [locationHeadingDescription] after the words, for the product to translate.
 * With no position ([KozmosUserLocationState.Unavailable],
 * [KozmosUserLocationState.PermissionDenied]) the control draws
 * [locationStateLabel] alone, on one line — the SDK's "No Location" — and its
 * name still starts what TalkBack hears.
 *
 * Heading is remembered while the map is moved away (decision 45):
 * [KozmosUserLocationState.HeadingPaused] draws the upright pointer in outline
 * and reads "Off", as off does, and TalkBack hears
 * [locationHeadingPausedDescription] after the words — the next press brings
 * the turning map back, which is the product's to do.
 *
 * [locationRevealOnChange] lets the location control widen to say its new mode
 * for a moment, then collapse — [KozmosMapControlButton]'s `revealOnChange`,
 * which widens when the control's pressed state or its state words change. It
 * widens from off to following and from heading to off, but not from following
 * to heading: the words stay "On" and the control stays pressed, so only its
 * mark changes (decision 135, GAP-117); a product that wants that change said
 * shows a toast. With [locationLabelPlacement] stacked this is how the SDK's
 * control reads: icon-only over the map, "Focus / On" for a moment. Both are
 * off by default, so a product that relies on a fixed presentation sees
 * nothing move.
 *
 * While a route is shown, a step-free toggle takes the location control's
 * place: passing [onStepFreeChange] draws it, and the location control is not
 * drawn. It is called with the setting the visitor asked for (Olcay,
 * 2026-09-27). It follows the location control's presentation, reveal and
 * label placement, so the corner reads the same either way. Set [stepFree]
 * once the route it describes is the one on the map — a control that says
 * "On" over a route with stairs is worse than one that is a moment late.
 *
 * Every control is drawn only when the product passes what it does: a product
 * without zoom passes neither [onZoomIn] nor [onZoomOut] and gets no pair.
 */
@Composable
fun KozmosMapControlsGroup(
    modifier: Modifier = Modifier,
    compassBearing: Float = 0f,
    onZoomIn: (() -> Unit)? = null,
    onZoomOut: (() -> Unit)? = null,
    onCompassReset: (() -> Unit)? = null,
    onMyLocation: (() -> Unit)? = null,
    locationPresentation: KozmosMapControlButtonPresentation =
        KozmosMapControlButtonPresentation.IconOnly,
    locationLabel: String = "Locate me",
    locationStateLabel: String? = null,
    zoomInLabel: String = "Zoom in",
    zoomOutLabel: String = "Zoom out",
    compassResetLabel: String = "Reset bearing",
    locationState: KozmosUserLocationState = KozmosUserLocationState.Off,
    locationIcons: Map<KozmosUserLocationState, ImageVector> = emptyMap(),
    locationRevealOnChange: Boolean = false,
    locationLabelPlacement: KozmosMapControlButtonLabelPlacement =
        KozmosMapControlButtonLabelPlacement.Inline,
    onStepFreeChange: ((Boolean) -> Unit)? = null,
    stepFree: Boolean = false,
    stepFreeLabel: String = "Step-free",
    stepFreeOnLabel: String = "On",
    stepFreeOffLabel: String = "Off",
    stepFreeIcon: ImageVector? = null,
    // After every parameter 0.5.0 had: in the middle, a 0.5.0 call that
    // passed the zoom-in label by position sent it here.
    locationHeadingDescription: String = "map turns with you",
    locationHeadingPausedDescription: String = "press to turn the map with you again",
    // The group's name, as React's `label` names its `role="group"`
    // (decision 271). Last, so a call by position still compiles.
    label: String = "Map controls"
) {
    val trackEvent = LocalKozmosAnalytics.current
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)

    Column(
        modifier = modifier.kozmosNamedRegion(label),
        // One edge down the map's side: a control with words is wider than the
        // rest, which stood away from it.
        horizontalAlignment = Alignment.End,
        verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100)
    ) {
        // Zoom: one surface, its two controls its segments — the map controls'
        // surface, corner and elevation (decision 40), and no edge round it.
        // Each drawn only with something to do, as React's: a product that has
        // no zoom drew two buttons that did nothing.
        if (onZoomIn != null || onZoomOut != null) {
            Surface(
                modifier = Modifier.kozmosShadow(KozmosShadowRole.MapControl, shape),
                shape = shape,
                color = KozmosThemeTokens.primitivesColorsBackground0
            ) {
                Column {
                    if (onZoomIn != null) {
                        MapControlIconButton(
                            icon = KozmosPointrIcons.Plus,
                            contentDescription = zoomInLabel,
                            onClick = {
                                trackEvent(KozmosAnalyticsEvent(component = "MapControlsGroup", eventName = "zoom_in"))
                                onZoomIn()
                            }
                        )
                    }
                    if (onZoomOut != null) {
                        MapControlIconButton(
                            icon = KozmosPointrIcons.Minus,
                            contentDescription = zoomOutLabel,
                            onClick = {
                                trackEvent(KozmosAnalyticsEvent(component = "MapControlsGroup", eventName = "zoom_out"))
                                onZoomOut()
                            },
                            // The line between them is on this one's top, as
                            // the web's, so the pair is 96 tall.
                            modifier = if (onZoomIn == null) Modifier
                            else Modifier.kozmosEdgeLine(KozmosEdge.Top, RectangleShape, KozmosThemeTokens.semanticsBorderSubtle)
                        )
                    }
                }
            }
        }

        onCompassReset?.let { reset ->
            Surface(
                modifier = Modifier
                    .size(KozmosDimensions.primitivesLayoutSizing600)
                    .kozmosShadow(KozmosShadowRole.MapControl, shape),
                shape = shape,
                color = KozmosThemeTokens.primitivesColorsBackground0
            ) {
                MapControlIconButton(
                    modifier = Modifier.rotate(compassBearing),
                    icon = KozmosPointrIcons.Compass01,
                    contentDescription = compassResetLabel,
                    onClick = {
                        trackEvent(KozmosAnalyticsEvent(component = "MapControlsGroup", eventName = "compass_reset"))
                        reset()
                    }
                )
            }
        }

        // Both compose the shared MapControlButton so the labelled
        // presentation and its accessible name stay consistent with standalone
        // map controls.
        if (onStepFreeChange != null) {
            KozmosMapControlButton(
                label = stepFreeLabel,
                onClick = {
                    trackEvent(
                        KozmosAnalyticsEvent(
                            component = "MapControlsGroup",
                            eventName = "step_free_toggled",
                            properties = mapOf("stepFree" to (!stepFree).toString())
                        )
                    )
                    onStepFreeChange(!stepFree)
                },
                icon = { MapControlMark(stepFreeMark(stepFreeIcon)) },
                stateLabel = if (stepFree) stepFreeOnLabel else stepFreeOffLabel,
                presentation = locationPresentation,
                labelPlacement = locationLabelPlacement,
                pressed = stepFree,
                revealOnChange = locationRevealOnChange
            )
        } else {
            onMyLocation?.let { locate ->
                KozmosMapControlButton(
                    label = locationLabel,
                    onClick = {
                        trackEvent(
                            KozmosAnalyticsEvent(
                                component = "MapControlsGroup",
                                eventName = "my_location_triggered"
                            )
                        )
                        locate()
                    },
                    icon = {
                        MapControlMark(locationMark(locationState, locationIcons))
                    },
                    stateLabel = locationStateLabel,
                    // Heading reads "On", as following does and as the SDK's
                    // control does (decision 40); its mark tells them apart on
                    // screen, and this after the words tells TalkBack.
                    // A paused heading reads "Off", as off does, and says the
                    // next press brings it back (decision 45).
                    stateDescription = when (locationState) {
                        KozmosUserLocationState.Heading -> locationHeadingDescription
                        KozmosUserLocationState.HeadingPaused -> locationHeadingPausedDescription
                        else -> null
                    },
                    // With no position the SDK reads "No Location" alone.
                    showLabel = locationState != KozmosUserLocationState.Unavailable &&
                        locationState != KozmosUserLocationState.PermissionDenied,
                    presentation = locationPresentation,
                    labelPlacement = locationLabelPlacement,
                    // Selected whatever the state until row 77, so a map that
                    // was not following at all drew a control that said it was.
                    pressed = locationState == KozmosUserLocationState.Following ||
                        locationState == KozmosUserLocationState.Heading,
                    revealOnChange = locationRevealOnChange,
                    isLoading = locationState == KozmosUserLocationState.Locating
                )
            }
        }
    }
}

/**
 * A map control's mark, drawn at the web's 24: a glyph, one of its own or one
 * the product passed, or a mark with tones of its own.
 */
internal sealed interface KozmosMapControlMark {
    data class Glyph(val vector: ImageVector) : KozmosMapControlMark
    data class Layered(val glyph: KozmosLayeredGlyph) : KozmosMapControlMark
}

@Composable
private fun MapControlMark(mark: KozmosMapControlMark) = when (mark) {
    is KozmosMapControlMark.Glyph -> Icon(imageVector = mark.vector, contentDescription = null)
    is KozmosMapControlMark.Layered -> KozmosLayeredMark(mark.glyph, size = KozmosIconSize.Lg.dp)
}

/**
 * The location control's mark for each mode, the Location Tracking Buttons
 * revamp's (Figma `ce7phRJR1sCkH6zT8EMH8I`, `1:237`), as the web draws them
 * (decision 299):
 *
 * | Mode                          | Mark                     |
 * | ----------------------------- | ------------------------ |
 * | Off, Stale, Locating          | `NavigationPointer01`    |
 * | Following                     | `LocationFollowing`      |
 * | Heading                       | `LocationHeading`        |
 * | HeadingPaused                 | `NavigationPointer02`    |
 * | PermissionDenied, Unavailable | `NavigationPointerOff01` |
 *
 * Stale keeps the outline because a last-known fix is not following anything;
 * Locating keeps it under the button's spinner. HeadingPaused is heading
 * remembered while the map has been moved away, the revamp's rotational Off
 * (decision 45). [icons] replaces any mode's mark.
 */
internal fun locationMark(
    state: KozmosUserLocationState,
    icons: Map<KozmosUserLocationState, ImageVector>
): KozmosMapControlMark = icons[state]?.let(KozmosMapControlMark::Glyph) ?: when (state) {
    KozmosUserLocationState.Following -> KozmosMapControlMark.Layered(KozmosPointrIcons.LocationFollowing)
    KozmosUserLocationState.Heading -> KozmosMapControlMark.Layered(KozmosPointrIcons.LocationHeading)
    KozmosUserLocationState.HeadingPaused -> KozmosMapControlMark.Glyph(KozmosPointrIcons.NavigationPointer02)
    KozmosUserLocationState.PermissionDenied,
    KozmosUserLocationState.Unavailable -> KozmosMapControlMark.Glyph(KozmosPointrIcons.NavigationPointerOff01)
    KozmosUserLocationState.Off,
    KozmosUserLocationState.Locating,
    KozmosUserLocationState.Stale -> KozmosMapControlMark.Glyph(KozmosPointrIcons.NavigationPointer01)
}

/** The wheelchair KozmosRouteOptionCard draws for a step-free route, unless [icon] replaces it. */
internal fun stepFreeMark(icon: ImageVector?): KozmosMapControlMark =
    KozmosMapControlMark.Glyph(icon ?: KozmosPointrIcons.Accessibility)

@Composable
private fun MapControlIconButton(
    icon: ImageVector,
    contentDescription: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    IconButton(
        onClick = kozmosButtonClick("ghost", onClick = onClick),
        modifier = modifier
            .size(KozmosDimensions.primitivesLayoutSizing600)
            .semantics { this.contentDescription = contentDescription }
    ) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = KozmosInk.Default
        )
    }
}
