package com.kozmos.components.usermessage

import androidx.compose.runtime.Composable
import com.figma.code.connect.FigmaConnect
import com.figma.code.connect.FigmaProperty
import com.figma.code.connect.FigmaType

// The node React's UserMessage.figma.tsx connects (GAP-206): Message Text is
// the words. speakerLabel is read before them and draws nothing.
@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=2606-17960")
class KozmosUserMessageConnect {
    @FigmaProperty(FigmaType.Text, "Message Text")
    val text: String = "Where's the nearest pharmacy?"

    @Composable
    fun ComponentExample() {
        KozmosUserMessage(text = text)
    }
}
