package com.kozmos.components.aimessage

import androidx.compose.runtime.Composable
import com.figma.code.connect.Figma
import com.figma.code.connect.FigmaConnect
import com.figma.code.connect.FigmaProperty
import com.figma.code.connect.FigmaType
import com.kozmos.components.actioncard.KozmosActionCard
import com.kozmos.contracts.KozmosAIMessageStatus

// The node React's AIMessage.figma.tsx connects (GAP-206): Status is status,
// Message Text the words, Activity Text activity (decision 330), Timed Out Text
// timedOutLabel, and Show Action Card shows the Action Card Slot, actionCard. trailing is the product's control
// and is not drawn.
@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=2606-17989")
class KozmosAIMessageConnect {
    @FigmaProperty(FigmaType.Enum, "Status")
    val status: KozmosAIMessageStatus = Figma.mapping(
        "Complete" to KozmosAIMessageStatus.Complete,
        "Streaming" to KozmosAIMessageStatus.Streaming,
        "TimedOut" to KozmosAIMessageStatus.TimedOut
    )

    @FigmaProperty(FigmaType.Text, "Message Text")
    val text: String = "Boots, on Level 1, about 2 minutes' walk."

    @FigmaProperty(FigmaType.Text, "Activity Text")
    val activity: String = "Thinking"

    @FigmaProperty(FigmaType.Text, "Timed Out Text")
    val timedOutLabel: String = "The assistant did not reply in time."

    @FigmaProperty(FigmaType.Boolean, "Show Action Card")
    val showActionCard: Boolean = false

    @Composable
    fun ComponentExample() {
        KozmosAIMessage(
            text = text,
            status = status,
            activity = activity,
            timedOutLabel = timedOutLabel,
            actionCard = if (showActionCard) ({ KozmosActionCard(title = "2 results") {} }) else null
        )
    }
}
