// POIResultCard.mdx's SwiftUI snippet ("A place's live status"), word for
// word below this comment: compiled here, so a renamed or removed parameter
// fails the build.
import SwiftUI
import Kozmos

// What the product's live feed says, in the visitor's words: nil once it has
// expired, and then nil on the place too, or the card draws the place's.
struct ResultWithLiveStatus: View {
    let poi: KozmosPOIPresentation
    // The result's number, counted from 1: the one its map marker shows.
    let number: Int
    let occupancy: KozmosLiveStatusPresentation?
    let onSelect: (String) -> Void

    var body: some View {
        KozmosPOIResultCard(
            poi: poi,
            result: KozmosPOIResultPresentation(
                poiId: poi.id,
                resultIndex: number,
                // Busy in red, or grey with its time once it is out of date.
                liveStatus: occupancy
            ),
            onSelect: onSelect
        )
    }
}
