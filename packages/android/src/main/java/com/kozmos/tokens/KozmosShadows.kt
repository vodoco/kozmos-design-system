// Do not edit directly, this file was auto-generated.
package com.kozmos.tokens

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * The elevation roles, mirroring `Semantics.Elevation` in `packages/tokens` —
 * which aliases `shadow.sm` / `shadow.md` / `shadow.lg` / `shadow.xl` — and
 * which `pnpm tokens:elevation:check` holds to these values.
 *
 * Each is the blur of its role's shadow, 4 / 8 / 16 / 8, for a Material
 * elevation, which is one number. The Kozmos parts cast the role itself, every
 * layer in each theme's colour: `KozmosShadowRole`, below.
 *
 * A role of several layers carries its key light's, the first: Map Control is
 * 8 / 24 / 32 and carries 8.
 */
object KozmosShadows {
    /** A surface lifted just off the page: cards, list rows. Barely there on
     * purpose — the surface and its border do the work. */
    val semanticsElevationRaised = 4.dp

    /** A control floating over content it does not belong to: map chrome, a
     * search bar over a map, a content card presented on top of the map, a
     * status message. */
    val semanticsElevationFloating = 8.dp

    /** Above everything, with what is behind it dimmed or ignored: dialogs,
     * drawers, tooltips, popovers, detail panels, and the map panels that take
     * focus. */
    val semanticsElevationOverlay = 16.dp

    /** A control over a map: zoom, compass, the location and step-free control,
     * the floor tile. The SDK's own map controls cast it (decision 40): three
     * layers, the key light first. */
    val semanticsElevationMapControl = 8.dp
}

/**
 * One layer of a role's shadow, as the token writes it: its colour in each
 * theme, its offset, and its blur in CSS's sense, a gaussian of half that.
 */
internal class KozmosShadowLayer(val light: Color, val dark: Color, val x: Dp, val y: Dp, val blur: Dp)

/**
 * An elevation role as the parts cast it, with `Modifier.kozmosShadow`: its
 * layers, the first on top, and the Material [elevation] nearest to it.
 */
internal enum class KozmosShadowRole(val elevation: Dp, vararg val layers: KozmosShadowLayer) {
    Raised(
        KozmosShadows.semanticsElevationRaised,
        KozmosShadowLayer(light = Color(0f, 0f, 0f, 0.05f), dark = Color(0f, 0f, 0f, 0.3f), x = 0.dp, y = 2.dp, blur = 4.dp)
    ),
    Floating(
        KozmosShadows.semanticsElevationFloating,
        KozmosShadowLayer(light = Color(0f, 0f, 0f, 0.1f), dark = Color(0f, 0f, 0f, 0.4f), x = 0.dp, y = 4.dp, blur = 8.dp)
    ),
    Overlay(
        KozmosShadows.semanticsElevationOverlay,
        KozmosShadowLayer(light = Color(0f, 0f, 0f, 0.1f), dark = Color(0f, 0f, 0f, 0.5f), x = 0.dp, y = 8.dp, blur = 16.dp)
    ),
    MapControl(
        KozmosShadows.semanticsElevationMapControl,
        KozmosShadowLayer(light = Color(0f, 0f, 0f, 0.16f), dark = Color(0f, 0f, 0f, 0.4f), x = 0.dp, y = 8.dp, blur = 8.dp),
        KozmosShadowLayer(light = Color(0f, 0f, 0f, 0.08f), dark = Color(0f, 0f, 0f, 0.2f), x = 0.dp, y = 24.dp, blur = 24.dp),
        KozmosShadowLayer(light = Color(0f, 0f, 0f, 0.12f), dark = Color(0f, 0f, 0f, 0.3f), x = 0.dp, y = 0.dp, blur = 32.dp)
    )
}
