// AIInputBar.mdx's Compose snippet ("Implementation"), word for word below
// the package line: compiled here, so a renamed or removed parameter fails in
// this target rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import com.kozmos.components.aiinputbar.KozmosAIInputBar
import com.kozmos.contracts.KozmosAIVoiceState

// Voice is presentation only: the product records, runs the model and moves
// voiceState along; the bar draws where the conversation is and says it.
@Composable
fun AskTheAssistant(
    voiceState: KozmosAIVoiceState,
    onAsk: (String) -> Unit,
    onVoiceStart: () -> Unit,
    onVoiceEnd: () -> Unit
) {
    var question by remember { mutableStateOf("") }
    KozmosAIInputBar(
        value = question,
        onValueChange = { question = it },
        onSubmit = { onAsk(it); question = "" },
        onVoiceStart = onVoiceStart,
        onVoiceEnd = onVoiceEnd,
        voiceState = voiceState
    )
}
