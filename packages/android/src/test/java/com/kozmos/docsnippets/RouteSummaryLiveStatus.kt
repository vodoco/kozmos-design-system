// RouteSummary.mdx's Compose snippet ("The destination's live status"), word
// for word below the package line: compiled here so a renamed or removed
// parameter fails the build.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import com.kozmos.components.directionstep.DirectionType
import com.kozmos.components.routeprogressrail.KozmosRouteProgressRail
import com.kozmos.components.routesummary.KozmosRouteSummary
import com.kozmos.contracts.KozmosLiveStatusPresentation

// The place's liveStatus, as the product has it: null once it has expired.
@Composable
fun NavigationWithStatus(status: KozmosLiveStatusPresentation?) {
    KozmosRouteSummary(
        destination = "Meeting Room 3B",
        durationText = "2 min",
        distanceText = "120 m",
        arrivalText = "Arrive 12:58",
        onEndRoute = {},
        destinationStatus = status,
        progress = { KozmosRouteProgressRail(progress = 0.4f, type = DirectionType.Straight, label = "Step 2 of 4") }
    )
}
