package com.kozmos.components.aiinputbar

import androidx.compose.runtime.Composable
import com.figma.code.connect.Figma
import com.figma.code.connect.FigmaConnect
import com.figma.code.connect.FigmaProperty
import com.figma.code.connect.FigmaType
import com.kozmos.contracts.KozmosAIVoiceState

// The node React's AIInputBar.figma.tsx connects (decision 22, GAP-206):
// State is value and disabled, Empty having no words, Filled the Value Text,
// Disabled disabled. VoiceState is voiceState, Off being no onVoiceStart (no
// microphone) and Idle the default; every other VoiceState has the
// microphone, onVoiceStart and onVoiceEnd. Placeholder Text is placeholder.
@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=2606-18346")
class KozmosAIInputBarConnect {
    @FigmaProperty(FigmaType.Text, "Value Text")
    val valueText: String = "Where's the nearest pharmacy?"

    @FigmaProperty(FigmaType.Enum, "State")
    val filled: Boolean = Figma.mapping(
        "Empty" to false,
        "Filled" to true,
        "Disabled" to false
    )

    @FigmaProperty(FigmaType.Enum, "State")
    val disabled: Boolean = Figma.mapping(
        "Empty" to false,
        "Filled" to false,
        "Disabled" to true
    )

    @FigmaProperty(FigmaType.Text, "Placeholder Text")
    val placeholder: String = "Ask anything"

    @FigmaProperty(FigmaType.Enum, "VoiceState")
    val voiceState: KozmosAIVoiceState = Figma.mapping(
        "Off" to KozmosAIVoiceState.Idle,
        "Idle" to KozmosAIVoiceState.Idle,
        "Connecting" to KozmosAIVoiceState.Connecting,
        "Listening" to KozmosAIVoiceState.Listening,
        "Speaking" to KozmosAIVoiceState.Speaking,
        "Unavailable" to KozmosAIVoiceState.Unavailable,
        "Error" to KozmosAIVoiceState.Error
    )

    @FigmaProperty(FigmaType.Enum, "VoiceState")
    val voiceOn: Boolean = Figma.mapping(
        "Off" to false,
        "Idle" to true,
        "Connecting" to true,
        "Listening" to true,
        "Speaking" to true,
        "Unavailable" to true,
        "Error" to true
    )

    @Composable
    fun ComponentExample() {
        KozmosAIInputBar(
            value = if (filled) valueText else "",
            onValueChange = {},
            onSubmit = {},
            placeholder = placeholder,
            disabled = disabled,
            onVoiceStart = if (voiceOn) ({}) else null,
            onVoiceEnd = if (voiceOn) ({}) else null,
            voiceState = voiceState
        )
    }
}
