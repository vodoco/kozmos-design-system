// MapOverlay.mdx's Compose snippet ("Implementation"), word for word below the package line:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import com.kozmos.components.icon.KozmosIcon
import com.kozmos.components.icon.KozmosIconSize
import com.kozmos.components.mapcontrolbutton.KozmosMapControlButton
import com.kozmos.components.mapoverlay.KozmosMapOverlay
import com.kozmos.components.mapoverlay.KozmosOverlayPosition

// The map's information at its top end. A search does not float over the map:
// it is the first thing in the panel, or in a phone's sheet.
@Composable
fun MapInformationOverlay(onInformation: () -> Unit) {
    KozmosMapOverlay(position = KozmosOverlayPosition.TOP_END) {
        KozmosMapControlButton(
            label = "Map information",
            onClick = onInformation,
            icon = { KozmosIcon("info-circle", size = KozmosIconSize.Lg) }
        )
    }
}
