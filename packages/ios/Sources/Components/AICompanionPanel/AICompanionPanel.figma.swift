import SwiftUI
import Figma

// The node React's AICompanionPanel.figma.tsx connects (GAP-206): Title Text
// is title, Show Close is onClose, and Show Banner shows the Banner Slot,
// banner. The thread and the input are KozmosAIMessageList and
// KozmosAIInputBar instances, which show their own code. open, titleLevel
// and the focus callbacks are behaviour.
struct KozmosAICompanionPanelConnect: FigmaConnect {
    let component = KozmosAICompanionPanel<AnyView, AnyView>.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=2606-18482"

    @FigmaString("Title Text")
    var title: String = "Assistant"

    @FigmaBoolean("Show Close")
    var showClose: Bool = true

    @FigmaBoolean("Show Banner")
    var showBanner: Bool = false

    var body: some View {
        KozmosAICompanionPanel(title: self.title, onClose: self.showClose ? {} : nil) {
            if self.showBanner {
                KozmosNotice("Answers can be wrong.", tone: .info)
            }
        } content: {
            KozmosAIMessageList {
                KozmosAIMessage("Hello. What are you looking for?")
            }
            KozmosAIInputBar(text: .constant(""), onSubmit: { _ in })
        }
    }
}
