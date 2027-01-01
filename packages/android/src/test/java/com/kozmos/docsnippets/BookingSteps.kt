// List.mdx's Compose snippet ("Lists of words"), word for word below the
// package line: compiled here, so a renamed or removed parameter fails in
// this target rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import com.kozmos.components.list.KozmosList
import com.kozmos.components.list.KozmosListItem
import com.kozmos.components.list.KozmosListMarker

@Composable
fun BookingSteps() {
    KozmosList(marker = KozmosListMarker.Number) {
        KozmosListItem("Choose the second floor on the map.")
        // A list inside a list is its item's content.
        KozmosListItem("Press a desk that is free. You can ask for:", content = {
            KozmosList(marker = KozmosListMarker.Bullet) {
                KozmosListItem("a window seat;")
                KozmosListItem("two screens.")
            }
        })
        KozmosListItem("Press Book.")
    }
}
