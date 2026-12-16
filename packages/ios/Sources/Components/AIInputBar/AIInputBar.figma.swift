import SwiftUI
import Figma

// The node React's AIInputBar.figma.tsx connects (decision 22, GAP-206):
// State is text and disabled, Empty having no words, Filled the Value Text,
// Disabled disabled. VoiceState is voiceState, Off being no onVoiceStart (no
// microphone) and Idle the default; every other VoiceState has the
// microphone, onVoiceStart and onVoiceEnd. Placeholder Text is placeholder.
struct KozmosAIInputBarConnect: FigmaConnect {
    let component = KozmosAIInputBar<EmptyView>.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=2606-18346"

    @FigmaString("Value Text")
    var valueText: String = "Where is the nearest pharmacy?"

    @FigmaEnum("State", mapping: ["Empty": false, "Filled": true, "Disabled": false])
    var filled: Bool = false

    @FigmaEnum("State", mapping: ["Empty": false, "Filled": false, "Disabled": true])
    var disabled: Bool = false

    @FigmaString("Placeholder Text")
    var placeholder: String = "Ask anything"

    @FigmaEnum(
        "VoiceState",
        mapping: [
            "Off": KozmosAIVoiceState.idle,
            "Idle": KozmosAIVoiceState.idle,
            "Connecting": KozmosAIVoiceState.connecting,
            "Listening": KozmosAIVoiceState.listening,
            "Speaking": KozmosAIVoiceState.speaking,
            "Unavailable": KozmosAIVoiceState.unavailable,
            "Error": KozmosAIVoiceState.error
        ]
    )
    var voiceState: KozmosAIVoiceState = .idle

    @FigmaEnum(
        "VoiceState",
        mapping: [
            "Off": false,
            "Idle": true,
            "Connecting": true,
            "Listening": true,
            "Speaking": true,
            "Unavailable": true,
            "Error": true
        ]
    )
    var voiceOn: Bool = true

    var body: some View {
        KozmosAIInputBar(
            text: .constant(self.filled ? self.valueText : ""),
            onSubmit: { _ in },
            placeholder: self.placeholder,
            disabled: self.disabled,
            onVoiceStart: self.voiceOn ? {} : nil,
            onVoiceEnd: self.voiceOn ? {} : nil,
            voiceState: self.voiceState
        )
    }
}
