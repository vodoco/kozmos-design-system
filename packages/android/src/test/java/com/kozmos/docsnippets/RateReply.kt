// Rating.mdx's Compose snippet ("Small, and thumbs up first"), word for word below the package
// line: compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import com.kozmos.components.rating.KozmosRating
import com.kozmos.components.rating.KozmosRatingSize
import com.kozmos.components.rating.KozmosRatingVariant

@Composable
fun RateReply() {
    // 0 unanswered, 1 down, 2 up, in either order.
    var value by rememberSaveable { mutableIntStateOf(0) }
    KozmosRating(
        value = value,
        onValueChange = { value = it },
        variant = KozmosRatingVariant.Thumbs,
        label = "Rate this reply",
        size = KozmosRatingSize.Sm,
        thumbsUpFirst = true
    )
}
