package com.kozmos.utils

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import com.kozmos.components.adaptivemapshell.KozmosPanelCornerClaim
import com.kozmos.components.adaptivemapshell.kozmosPanelCornerPlace
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.routesummary.KozmosRoutePresentation
import com.kozmos.components.surface.KozmosCorner
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.KozmosShadowedSurface
import com.kozmos.components.surface.KozmosSurfaceStyle
import com.kozmos.components.surface.LocalKozmosSurfaceStyle
import com.kozmos.components.surface.kozmosInsideEdge
import com.kozmos.tokens.KozmosShadowRole
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.KozmosDimensions

@Composable internal fun KozmosRoutePanelSurface(
    presentation: KozmosRoutePresentation, surface: KozmosSurfaceStyle, modifier: Modifier,
    /** The part's claim on the top corner of the shell's panel: while it has it, the 16 over the part is its own. */
    corner: KozmosPanelCornerClaim? = null,
    content: @Composable () -> Unit
) {
    if (presentation == KozmosRoutePresentation.Hosted) Box(
        modifier.kozmosPanelCornerPlace(corner)
            .then(if (corner?.held == true) Modifier.padding(top = KozmosCorner.Pad) else Modifier)
    ) { content() } else {
        KozmosShadowedSurface(surface, RoundedCornerShape(KozmosCorner.Radius), KozmosShadowRole.Overlay, modifier, tonalElevation = 6.dp) {
            CompositionLocalProvider(LocalKozmosSurfaceStyle provides surface) {
                Box(Modifier.kozmosInsideEdge().padding(KozmosCorner.Pad)) { content() }
            }
        }
    }
}

/** Decorative, fixed-size media: no duplicate destination announcement or error-layout shift. */
@Composable internal fun KozmosDestinationImage(source: String) {
    var loaded by remember(source) { mutableStateOf(false) }
    Box(Modifier.size(48.dp).clip(RoundedCornerShape(KozmosDimensions.semanticsRadiusControl))
        .background(KozmosThemeTokens.primitivesColorsBackground100), contentAlignment = Alignment.Center) {
        if (!loaded) Icon(KozmosPointrIcons.MarkerPin01, contentDescription = null, tint = KozmosInk.Default, modifier = Modifier.size(20.dp))
        AsyncImage(model = source, contentDescription = null, contentScale = ContentScale.Crop,
            modifier = Modifier.size(48.dp), onSuccess = { loaded = true }, onError = { loaded = false })
    }
}
