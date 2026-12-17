import SwiftUI
import Figma

// The node React's UserMessage.figma.tsx connects (GAP-206): Message Text is
// the words. speakerLabel is read before them and draws nothing.
struct KozmosUserMessageConnect: FigmaConnect {
    let component = KozmosUserMessage.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=2606-17960"

    @FigmaString("Message Text")
    var text: String = "Where is the nearest pharmacy?"

    var body: some View {
        KozmosUserMessage(self.text)
    }
}
