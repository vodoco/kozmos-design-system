// AIMessageList.mdx's Compose snippet ("Implementation"), word for word below
// the package line: compiled here, so a renamed or removed parameter fails in
// this target rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import com.kozmos.components.aimessage.KozmosAIMessage
import com.kozmos.components.aimessagelist.KozmosAIMessageList
import com.kozmos.components.usermessage.KozmosUserMessage
import com.kozmos.contracts.KozmosAIMessageStatus

// Oldest turn first. The thread follows the latest turn while the reader is
// at its end and goes there when the visitor sends; it says each turn that
// arrives, once, and the ones it appears with are not news.
@Composable
fun AssistantThread() {
    KozmosAIMessageList {
        KozmosUserMessage("Where's the nearest pharmacy?")
        KozmosAIMessage("Boots, on Level 1, about 2 minutes' walk.")
        KozmosUserMessage("Is it open now?")
        KozmosAIMessage(activity = "Checking the opening hours", status = KozmosAIMessageStatus.Streaming)
    }
}
