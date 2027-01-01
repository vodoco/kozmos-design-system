// MapHeaderScrim.mdx's Compose snippet, word for word below the package line:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import com.kozmos.components.adaptivemapshell.KozmosAdaptiveMapShell
import com.kozmos.components.heading.KozmosHeading
import com.kozmos.components.heading.KozmosHeadingLevel
import com.kozmos.components.mapheaderscrim.KozmosMapHeaderScrim
import com.kozmos.components.mapview.KozmosMapView
import com.kozmos.components.mapview.KozmosMapViewVariant
import com.kozmos.components.text.KozmosText
import com.kozmos.components.text.KozmosTextStyle

// Compose blurs only what it is given, so the map goes inside the scrim, with
// its pins. Without one, KozmosMapHeaderScrim() over the map is the plain fade.
// A renderer that draws in a SurfaceView can't be blurred: give it a TextureView.
@Composable
fun InstallationMap(renderer: @Composable () -> Unit) {
    KozmosAdaptiveMapShell(
        map = {
            KozmosMapHeaderScrim {
                KozmosMapView(variant = KozmosMapViewVariant.Fill, mapLabel = "North building, Level 1") {
                    renderer()
                }
            }
        },
        topBar = {
            Column {
                KozmosText("North building · Level 1", style = KozmosTextStyle.Subheadline)
                KozmosHeading("Installation", level = KozmosHeadingLevel.H3)
            }
        }
    )
}
