// AIMessage.mdx's Compose snippet ("Implementation"), word for word below
// the package line: compiled here, so a renamed or removed parameter fails in
// this target rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import com.kozmos.components.actioncard.KozmosActionCard
import com.kozmos.components.aimessage.KozmosAIMessage
import com.kozmos.contracts.KozmosAIMessageStatus

// The product moves status along as the model answers: streaming while the
// words arrive, complete when they stop, timed out when none come in time.
// Until the first word, doing says what it is at: "Looking through this building".
@Composable
fun AssistantReply(words: String?, doing: String?, status: KozmosAIMessageStatus, results: (@Composable () -> Unit)?) {
    KozmosAIMessage(
        text = words,
        activity = doing,
        status = status,
        actionCard = if (results == null) null else ({ KozmosActionCard(title = "2 results") { results() } })
    )
}
