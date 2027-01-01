package com.kozmos.components.poiresultcard

import androidx.compose.runtime.Composable
import com.figma.code.connect.Figma
import com.figma.code.connect.FigmaConnect
import com.figma.code.connect.FigmaProperty
import com.figma.code.connect.FigmaType
import com.figma.code.connect.FigmaVariant
import com.kozmos.contracts.KozmosLiveStatusPresentation
import com.kozmos.contracts.KozmosLiveStatusState
import com.kozmos.contracts.KozmosPOIPresentation
import com.kozmos.contracts.KozmosPOIResultPresentation

// A card with no live status; each status has its own connection below.
@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=1351-8150")
@FigmaVariant("LiveStatus", "None")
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

    // Hours Open, Soon and Closed are the place's `availability` and its label,
    // and Travel Time and Nearby the result's `travelEstimate` (GAP-381). Host
    // Action is one of `hostActions` (GAP-028), which `onHostAction` runs.
    @Composable
    fun ComponentExample() {
        KozmosPOIResultCard(
            poi = KozmosPOIPresentation(
                id = "cafe", name = title, floorId = "l2", floorLabel = "Level 2", actions = emptyList()
            ),
            result = KozmosPOIResultPresentation(
                poiId = "cafe", resultIndex = 1, selected = selected,
                featured = featured, floorId = "l2", available = available
            ),
            onSelect = {},
            presentationStyle = KozmosPOIResultPresentationStyle.Sdk,
            onHostAction = { _, _ -> }
        )
    }
}

// Decision 241 (GAP-348): a live status, drawn on the Default card and row,
// is the result's `liveStatus`, or the place's. Its words are each status's
// own text property, so a designer's survive an Update: one connection per
// status, as a set's text property has one default and an enum maps to
// literals.

@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=1351-8150")
@FigmaVariant("LiveStatus", "Available")
class KozmosPOIResultCardLiveStatusAvailableConnect {
    @FigmaProperty(FigmaType.Text, "Title Text")
    val title: String = "Kozmos Cafe"

    @FigmaProperty(FigmaType.Text, "Available Text")
    val label: String = "Available"

    @Composable
    fun ComponentExample() {
        KozmosPOIResultCard(
            poi = KozmosPOIPresentation(
                id = "cafe", name = title, floorId = "l2", floorLabel = "Level 2", actions = emptyList()
            ),
            result = KozmosPOIResultPresentation(
                poiId = "cafe", resultIndex = 1, floorId = "l2",
                liveStatus = KozmosLiveStatusPresentation(KozmosLiveStatusState.Available, label)
            ),
            onSelect = {},
            presentationStyle = KozmosPOIResultPresentationStyle.Sdk
        )
    }
}

@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=1351-8150")
@FigmaVariant("LiveStatus", "Busy")
class KozmosPOIResultCardLiveStatusBusyConnect {
    @FigmaProperty(FigmaType.Text, "Title Text")
    val title: String = "Kozmos Cafe"

    @FigmaProperty(FigmaType.Text, "Busy Text")
    val label: String = "Busy"

    @Composable
    fun ComponentExample() {
        KozmosPOIResultCard(
            poi = KozmosPOIPresentation(
                id = "cafe", name = title, floorId = "l2", floorLabel = "Level 2", actions = emptyList()
            ),
            result = KozmosPOIResultPresentation(
                poiId = "cafe", resultIndex = 1, floorId = "l2",
                liveStatus = KozmosLiveStatusPresentation(KozmosLiveStatusState.Busy, label)
            ),
            onSelect = {},
            presentationStyle = KozmosPOIResultPresentationStyle.Sdk
        )
    }
}

@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=1351-8150")
@FigmaVariant("LiveStatus", "Unknown")
class KozmosPOIResultCardLiveStatusUnknownConnect {
    @FigmaProperty(FigmaType.Text, "Title Text")
    val title: String = "Kozmos Cafe"

    @FigmaProperty(FigmaType.Text, "Unknown Text")
    val label: String = "Status unknown"

    @Composable
    fun ComponentExample() {
        KozmosPOIResultCard(
            poi = KozmosPOIPresentation(
                id = "cafe", name = title, floorId = "l2", floorLabel = "Level 2", actions = emptyList()
            ),
            result = KozmosPOIResultPresentation(
                poiId = "cafe", resultIndex = 1, floorId = "l2",
                liveStatus = KozmosLiveStatusPresentation(KozmosLiveStatusState.Unknown, label)
            ),
            onSelect = {},
            presentationStyle = KozmosPOIResultPresentationStyle.Sdk
        )
    }
}

// Out of date: grey with its time, "Busy · As of 09:36", whatever its state.
@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=1351-8150")
@FigmaVariant("LiveStatus", "Stale")
class KozmosPOIResultCardLiveStatusStaleConnect {
    @FigmaProperty(FigmaType.Text, "Title Text")
    val title: String = "Kozmos Cafe"

    @FigmaProperty(FigmaType.Text, "Stale Status Text")
    val label: String = "Busy"

    @FigmaProperty(FigmaType.Text, "Stale Time Text")
    val staleLabel: String = "As of 09:36"

    @Composable
    fun ComponentExample() {
        KozmosPOIResultCard(
            poi = KozmosPOIPresentation(
                id = "cafe", name = title, floorId = "l2", floorLabel = "Level 2", actions = emptyList()
            ),
            result = KozmosPOIResultPresentation(
                poiId = "cafe", resultIndex = 1, floorId = "l2",
                liveStatus = KozmosLiveStatusPresentation(KozmosLiveStatusState.Busy, label, staleLabel)
            ),
            onSelect = {},
            presentationStyle = KozmosPOIResultPresentationStyle.Sdk
        )
    }
}
