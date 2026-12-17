package com.kozmos.components.aimessagelist

import androidx.compose.runtime.Composable
import com.figma.code.connect.FigmaConnect
import com.kozmos.components.aimessage.KozmosAIMessage
import com.kozmos.components.usermessage.KozmosUserMessage

// The node React's AIMessageList.figma.tsx connects (GAP-206). Its turns are
// KozmosUserMessage and KozmosAIMessage instances, which show their own code;
// the three here stand for Turn 1 to Turn 3. label names the thread and draws
// nothing; followLatest and live are behaviour.
@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=2606-18038")
class KozmosAIMessageListConnect {
    @Composable
    fun ComponentExample() {
        KozmosAIMessageList {
            KozmosUserMessage(text = "Where's the nearest pharmacy?")
            KozmosAIMessage(text = "Boots, on Level 1, about 2 minutes' walk.")
            KozmosUserMessage(text = "Is it open now?")
        }
    }
}
