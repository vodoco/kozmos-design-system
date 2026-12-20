package com.kozmos.components.mapview

import com.kozmos.tokens.KozmosDimensions

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.unit.dp
import com.kozmos.tokens.KozmosThemeTokens
import androidx.compose.foundation.layout.padding
import androidx.compose.ui.tooling.preview.Preview
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.kozmosNamedRegion

/** How a map view sits in its page, as React's MapView `variant` (GAP-187). */
enum class KozmosMapViewVariant {
    /**
     * A map in a page: rounded corners, a hairline edge, and at least 400dp
     * tall. The default.
     */
    Framed,

    /**
     * A map that fills its container edge to edge, as a full-screen shell
     * draws one: no edge, no corners, and no 400dp floor, so it is exactly as
     * tall as its container lets it be.
     */
    Fill
}

/**
 * The map's frame: its fill, under the map a product draws in it.
 *
 * [variant] is React's: [KozmosMapViewVariant.Framed], the default, a map in
 * a page, and [KozmosMapViewVariant.Fill], a map edge to edge in its
 * container (GAP-187). Either way what is drawn in it is clipped to it.
 */
@Composable
fun KozmosMapView(
    modifier: Modifier = Modifier,
    variant: KozmosMapViewVariant = KozmosMapViewVariant.Framed,
    // The map's name, as React's `mapLabel` names its region (decision 271).
    mapLabel: String = "Map",
    content: @Composable () -> Unit = {}
) {
    val frame = if (variant == KozmosMapViewVariant.Framed) {
        Modifier
            .defaultMinSize(minHeight = 400.dp)
            // Clipped, then filled: the fill keeps to the rounded corners, as
            // React's overflow-hidden box does. It was filled first, so the
            // fill kept square corners outside the rounded border.
            .clip(RoundedCornerShape(KozmosDimensions.semanticsRadiusControl))
            .background(KozmosThemeTokens.primitivesColorsBackground100)
            .border(1.dp, KozmosThemeTokens.primitivesColorsBackground300, RoundedCornerShape(KozmosDimensions.semanticsRadiusControl))
    } else {
        // Square, edgeless and floorless: clipped to its bounds, as React's
        // overflow-hidden box, and filled.
        Modifier
            .clipToBounds()
            .background(KozmosThemeTokens.primitivesColorsBackground100)
    }
    Box(modifier = modifier.then(frame).kozmosNamedRegion(mapLabel)) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(KozmosThemeTokens.primitivesColorsBackground300.copy(alpha = 0.1f))
        )
        content()
    }
}

/**
 * The signature before `mapLabel` (decision 271), kept for a call that passes
 * the content by position inside the parentheses. Every parameter is
 * required here, so only such a call comes here.
 */
@Composable
fun KozmosMapView(
    modifier: Modifier,
    variant: KozmosMapViewVariant,
    content: @Composable () -> Unit
) = KozmosMapView(modifier, variant, "Map", content)

@Preview(name = "Framed", widthDp = 360, heightDp = 480)
@Composable
private fun KozmosMapViewFramedPreview() = KozmosMaterialTheme {
    KozmosMapView(Modifier.padding(16.dp))
}

@Preview(name = "Fill", widthDp = 360, heightDp = 480)
@Composable
private fun KozmosMapViewFillPreview() = KozmosMaterialTheme {
    KozmosMapView(Modifier.fillMaxSize(), variant = KozmosMapViewVariant.Fill)
}
