// AICompanionPanel.mdx's Compose snippet ("Implementation"), word for word
// below the package line: compiled here, so a renamed or removed parameter
// fails in this target rather than in a reader's project. Change the two
// together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import com.kozmos.components.aicompanionpanel.KozmosAICompanionPanel
import com.kozmos.components.aiinputbar.KozmosAIInputBar
import com.kozmos.components.aimessage.KozmosAIMessage
import com.kozmos.components.aimessagelist.KozmosAIMessageList
import com.kozmos.components.usermessage.KozmosUserMessage

// Kept composed, and turned on when the visitor opens it: focus moves in
// then, and back to what had it in what the panel covers as it closes.
@Composable
fun AssistantPanel(open: Boolean, onClose: () -> Unit, covered: @Composable () -> Unit) {
    var question by remember { mutableStateOf("") }
    KozmosAICompanionPanel(open = open, onClose = onClose, covering = covered) {
        KozmosAIMessageList {
            KozmosUserMessage("Where's the nearest pharmacy?")
            KozmosAIMessage("Boots, on Level 1, about 2 minutes' walk.")
        }
        KozmosAIInputBar(value = question, onValueChange = { question = it }, onSubmit = { question = "" })
    }
}
