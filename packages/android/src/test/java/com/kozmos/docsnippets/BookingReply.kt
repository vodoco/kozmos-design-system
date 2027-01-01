// AIMessage.mdx's Compose snippet ("An answer in steps"), word for word below
// the package line: compiled here, so a renamed or removed parameter fails in
// this target rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import androidx.compose.runtime.key
import com.kozmos.components.aimessage.KozmosAIMessage
import com.kozmos.components.aimessage.KozmosAIMessageText
import com.kozmos.components.list.KozmosList
import com.kozmos.components.list.KozmosListItem
import com.kozmos.components.list.KozmosListMarker
import com.kozmos.contracts.KozmosAIMessageStatus

// Let steps grow as the answer streams: nothing already there moves, and the
// thread says the whole of it once, when status turns to Complete.
@Composable
fun BookingReply(steps: List<String>, status: KozmosAIMessageStatus) {
    KozmosAIMessage(
        content = {
            KozmosAIMessageText("To book a desk for tomorrow:")
            KozmosList(marker = KozmosListMarker.Number) {
                steps.forEachIndexed { index, step -> key(index) { KozmosListItem(step) } }
            }
        },
        status = status
    )
}
