package com.kozmos.components.mapview

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Rule
import org.junit.Test

/**
 * React's MapView `variant` (GAP-187), the cases SwiftUI's
 * KozmosMapViewVariantSnapshotTests draws: framed, in a page, with its
 * corners, its hairline and its 400dp floor, and filling the screen edge to
 * edge, light and dark.
 */
class KozmosMapViewVariantPaparazziTest {
    @get:Rule val paparazzi = Paparazzi(maxPercentDifference = 0.0)

    private fun snapshot(variant: KozmosMapViewVariant, dark: Boolean) {
        paparazzi.snapshot(name = "${variant.name.lowercase()}-${if (dark) "dark" else "light"}") {
            CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark) {
                KozmosMaterialTheme {
                    Box(Modifier.fillMaxSize().background(KozmosThemeTokens.semanticsSurface0)) {
                        KozmosMapView(
                            Modifier.then(if (variant == KozmosMapViewVariant.Framed) Modifier.padding(16.dp) else Modifier).fillMaxSize(),
                            variant = variant
                        )
                    }
                }
            }
        }
    }

    @Test fun framed() {
        snapshot(KozmosMapViewVariant.Framed, dark = false)
        snapshot(KozmosMapViewVariant.Framed, dark = true)
    }

    @Test fun fill() {
        snapshot(KozmosMapViewVariant.Fill, dark = false)
        snapshot(KozmosMapViewVariant.Fill, dark = true)
    }
}
