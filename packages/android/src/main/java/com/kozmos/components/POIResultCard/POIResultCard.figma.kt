package com.kozmos.components.poiresultcard

import androidx.compose.runtime.Composable
import com.figma.code.connect.Figma
import com.figma.code.connect.FigmaConnect
import com.figma.code.connect.FigmaProperty
import com.figma.code.connect.FigmaType
import com.kozmos.contracts.KozmosLiveStatusPresentation
import com.kozmos.contracts.KozmosLiveStatusState
import com.kozmos.contracts.KozmosPOIPresentation
import com.kozmos.contracts.KozmosPOIResultPresentation

@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=1351-8150")
class KozmosPOIResultCardConnect {
    @FigmaProperty(FigmaType.Text, "Title Text")
    val title: String = "Kozmos Cafe"

    @FigmaProperty(FigmaType.Enum, "State")
    val selected: Boolean = Figma.mapping(
        "Default" to false, "Selected" to true, "Featured" to false, "Unavailable" to false
    )

    @FigmaProperty(FigmaType.Enum, "State")
    val featured: Boolean = Figma.mapping(
        "Default" to false, "Selected" to false, "Featured" to true, "Unavailable" to false
    )

    @FigmaProperty(FigmaType.Enum, "State")
    val available: Boolean = Figma.mapping(
        "Default" to true, "Selected" to true, "Featured" to true, "Unavailable" to false
    )

    // Decision 241 (GAP-348): the place's live status, under the meta in its
    // emotion. None is no status.
    @FigmaProperty(FigmaType.Enum, "LiveStatus")
    val liveStatus: KozmosLiveStatusPresentation? = Figma.mapping(
        "None" to null,
        "Available" to KozmosLiveStatusPresentation(KozmosLiveStatusState.Available, "Available"),
        "Busy" to KozmosLiveStatusPresentation(KozmosLiveStatusState.Busy, "Busy"),
        "Unknown" to KozmosLiveStatusPresentation(KozmosLiveStatusState.Unknown, "Status unknown"),
        "Stale" to KozmosLiveStatusPresentation(KozmosLiveStatusState.Busy, "Busy", "As of 09:36")
    )

    // Host Action is one of `hostActions` (GAP-028), which `onHostAction` runs.
    @Composable
    fun ComponentExample() {
        KozmosPOIResultCard(
            poi = KozmosPOIPresentation(
                id = "cafe", name = title, floorId = "l2", floorLabel = "Level 2", actions = emptyList()
            ),
            result = KozmosPOIResultPresentation(
                poiId = "cafe", resultIndex = 1, selected = selected,
                featured = featured, floorId = "l2", available = available,
                liveStatus = liveStatus
            ),
            onSelect = {},
            presentationStyle = KozmosPOIResultPresentationStyle.Sdk,
            onHostAction = { _, _ -> }
        )
    }
}
