import SwiftUI
import Figma

// The node React's AICompanionPanel.figma.tsx connects (GAP-206): Title Text
// is title, Show Close is onClose, Show Banner shows the Banner Slot, banner,
// and Header is headerVariant (GAP-506). Show Actions shows the Actions Slot,
// actions (GAP-501), a closure of its own, so a panel with them has the second
// snippet. The thread and the input are KozmosAIMessageList and
// KozmosAIInputBar instances, which show their own code. open, titleLevel and
// the focus callbacks are behaviour.
struct KozmosAICompanionPanelConnect: FigmaConnect {
    let component = KozmosAICompanionPanel<AnyView, AnyView>.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=2606-18482"
    var variant: [String: Any] = ["Show Actions": false]

    @FigmaString("Title Text")
    var title: String = "Assistant"

    @FigmaBoolean("Show Close")
    var showClose: Bool = true

    @FigmaBoolean("Show Banner")
    var showBanner: Bool = false

    @FigmaEnum(
        "Header",
        mapping: [
            "Default": KozmosAICompanionPanelHeaderVariant.`default`,
            "Panel": KozmosAICompanionPanelHeaderVariant.panel
        ]
    )
    var header: KozmosAICompanionPanelHeaderVariant = .default

    var body: some View {
        KozmosAICompanionPanel(title: self.title, onClose: self.showClose ? {} : nil, headerVariant: self.header) {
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

struct KozmosAICompanionPanelActionsConnect: FigmaConnect {
    let component = KozmosAICompanionPanel<AnyView, AnyView>.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=2606-18482"
    var variant: [String: Any] = ["Show Actions": true]

    @FigmaString("Title Text")
    var title: String = "Assistant"

    @FigmaBoolean("Show Close")
    var showClose: Bool = true

    @FigmaBoolean("Show Banner")
    var showBanner: Bool = false

    @FigmaEnum(
        "Header",
        mapping: [
            "Default": KozmosAICompanionPanelHeaderVariant.`default`,
            "Panel": KozmosAICompanionPanelHeaderVariant.panel
        ]
    )
    var header: KozmosAICompanionPanelHeaderVariant = .default

    var body: some View {
        KozmosAICompanionPanel(title: self.title, onClose: self.showClose ? {} : nil, headerVariant: self.header) {
            if self.showBanner {
                KozmosNotice("Answers can be wrong.", tone: .info)
            }
        } content: {
            KozmosAIMessageList {
                KozmosAIMessage("Hello. What are you looking for?")
            }
            KozmosAIInputBar(text: .constant(""), onSubmit: { _ in })
        } actions: {
            KozmosIconButton(iconName: "plus", variant: .ghost, action: {})
                .accessibilityLabel("New conversation")
        }
    }
}
