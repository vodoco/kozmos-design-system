import SwiftUI
import Figma

// The node React's AIMessage.figma.tsx connects (GAP-206): Status is status,
// Message Text the words, Activity Text activity (decision 330), Timed Out Text
// timedOutLabel, and Show Action Card shows the Action Card Slot, actionCard. trailing is the product's control
// and is not drawn.
struct KozmosAIMessageConnect: FigmaConnect {
    let component = KozmosAIMessage<EmptyView, AnyView>.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=2606-17989"

    @FigmaEnum(
        "Status",
        mapping: [
            "Complete": KozmosAIMessageStatus.complete,
            "Streaming": KozmosAIMessageStatus.streaming,
            "TimedOut": KozmosAIMessageStatus.timedOut
        ]
    )
    var status: KozmosAIMessageStatus = .complete

    @FigmaString("Message Text")
    var text: String = "Boots is on Level 1, about 2 minutes' walk."

    @FigmaString("Activity Text")
    var activity: String = "Thinking"

    @FigmaString("Timed Out Text")
    var timedOutLabel: String = "The assistant did not reply in time."

    @FigmaBoolean("Show Action Card")
    var showActionCard: Bool = false

    var body: some View {
        KozmosAIMessage(self.text, status: self.status, activity: self.activity, timedOutLabel: self.timedOutLabel, actionCard: {
            if self.showActionCard {
                KozmosActionCard(title: "2 results") {
                    EmptyView()
                }
            }
        })
    }
}
