// POIResultCard.mdx's Compose snippet ("A place's live status"), word for
// word below the package line: compiled here, so a renamed or removed
// parameter fails the build.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import com.kozmos.components.poiresultcard.KozmosPOIResultCard
import com.kozmos.contracts.KozmosLiveStatusPresentation
import com.kozmos.contracts.KozmosPOIPresentation
import com.kozmos.contracts.KozmosPOIResultPresentation

// What the product's live feed says, in the visitor's words: null once it has
// expired, and then null on the place too, or the card draws the place's.
@Composable
fun ResultWithLiveStatus(
    poi: KozmosPOIPresentation,
    // The result's number, counted from 1: the one its map marker shows.
    number: Int,
    occupancy: KozmosLiveStatusPresentation?,
    onSelect: (String) -> Unit
) {
    KozmosPOIResultCard(
        poi = poi,
        result = KozmosPOIResultPresentation(
            poiId = poi.id,
            resultIndex = number,
            // Busy in red, or grey with its time once it is out of date.
            liveStatus = occupancy
        ),
        onSelect = onSelect
    )
}
