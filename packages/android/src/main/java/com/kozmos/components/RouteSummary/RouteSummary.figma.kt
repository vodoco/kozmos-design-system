package com.kozmos.components.routesummary

import androidx.compose.runtime.Composable
import com.figma.code.connect.Figma
import com.figma.code.connect.FigmaConnect
import com.figma.code.connect.FigmaProperty
import com.figma.code.connect.FigmaType
import com.figma.code.connect.FigmaVariant
import com.kozmos.contracts.KozmosPOIPresentation

@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=1351-8296")
@FigmaVariant("Layout", "Estimate")
class KozmosRouteSummaryConnect {
    @FigmaProperty(FigmaType.Text, "ETA Text")
    val etaText: String = "6 min"

    @FigmaProperty(FigmaType.Text, "Distance Text")
    val distanceText: String = "320 m"

    @FigmaProperty(FigmaType.Enum, "State")
    val state: KozmosRouteSummaryState = Figma.mapping(
        "Preview" to KozmosRouteSummaryState.Preview,
        "Active" to KozmosRouteSummaryState.Active
    )

    // Off by default: the estimate has no End until the handler is passed
    // (decision 314).
    @FigmaProperty(FigmaType.Boolean, "End Route")
    val endsRoute: Boolean = false

    @Composable
    fun ComponentExample() {
        KozmosRouteSummary(
            etaText = etaText,
            distanceText = distanceText,
            onEndRoute = if (endsRoute) ({}) else null,
            state = state,
            onStartNavigation = {}
        )
    }
}

// The way itself, given a destination (GAP-371). LiveStatus is the place's own
// `liveStatus`, passed as it is.
@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=1351-8296")
@FigmaVariant("Layout", "Navigation")
class KozmosRouteSummaryNavigationConnect {
    private val place = KozmosPOIPresentation(id = "cafe", name = "Kozmos Cafe")

    @FigmaProperty(FigmaType.Text, "Destination Text")
    val destination: String = "Kozmos Cafe"

    @FigmaProperty(FigmaType.Text, "Location Text")
    val locationText: String = "Level 2 · Main building"

    @FigmaProperty(FigmaType.Text, "Duration Text")
    val durationText: String = "6 min"

    @FigmaProperty(FigmaType.Text, "Route Distance Text")
    val distanceText: String = "320 m"

    @FigmaProperty(FigmaType.Text, "Arrival Text")
    val arrivalText: String = "Arrive 14:32"

    @FigmaProperty(FigmaType.Boolean, "End Route")
    val endsRoute: Boolean = false

    @Composable
    fun ComponentExample() {
        KozmosRouteSummary(
            destination = destination,
            durationText = durationText,
            distanceText = distanceText,
            onEndRoute = if (endsRoute) ({}) else null,
            arrivalText = arrivalText,
            locationText = locationText,
            destinationStatus = place.liveStatus
        )
    }
}
