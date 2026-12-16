import SwiftUI
import Figma

// The node React's AIMessageList.figma.tsx connects (GAP-206): the
// conversation drawn, its turns KozmosAIMessage and KozmosUserMessage
// instances, which show their own code. label names the thread and draws
// nothing; followLatest and live are behaviour.
struct KozmosAIMessageListConnect: FigmaConnect {
    let component = KozmosAIMessageList<AnyView>.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=2606-18038"

    var body: some View {
        KozmosAIMessageList {
            KozmosUserMessage("Where is the nearest pharmacy?")
            KozmosAIMessage("Boots is on Level 1, about 2 minutes' walk.")
        }
    }
}
