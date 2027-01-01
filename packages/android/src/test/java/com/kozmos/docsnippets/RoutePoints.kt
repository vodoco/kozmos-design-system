// LocationPin.mdx's Compose snippet ("A route's points"), word for word below
// the package line: compiled here, so a renamed or removed parameter fails in
// this target rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.IntOffset
import com.kozmos.components.locationpin.KozmosLocationPin
import com.kozmos.components.locationpin.KozmosLocationPinRoute
import com.kozmos.components.locationpin.kozmosLocationPinAt

// A route's points over your map, which draws the line itself. Your map
// projects each point, and each label says which point it is, and where.
@Composable
fun RoutePoints(start: IntOffset, florist: IntOffset, gate: IntOffset) {
    Box(Modifier.fillMaxSize()) {
        KozmosLocationPin(
            label = "Start, Door 6",
            route = KozmosLocationPinRoute.Start,
            modifier = Modifier.kozmosLocationPinAt { start }
        )
        KozmosLocationPin(
            label = "Stop 1, Florist",
            route = KozmosLocationPinRoute.Stop,
            modifier = Modifier.kozmosLocationPinAt { florist }
        )
        KozmosLocationPin(
            label = "End, Gate B12",
            route = KozmosLocationPinRoute.End,
            externalLabel = "Gate B12",
            modifier = Modifier.kozmosLocationPinAt { gate }
        )
    }
}
