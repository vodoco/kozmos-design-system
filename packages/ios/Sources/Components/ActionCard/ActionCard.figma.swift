import SwiftUI
import Figma

// The node React's ActionCard.figma.tsx connects (GAP-206): Content is
// title, Titled giving it (Title Text) and Basic leaving it out. The Content
// Slot is the turn's rich content, the product's own views.
struct KozmosActionCardConnect: FigmaConnect {
    let component = KozmosActionCard<AnyView>.self
    let figmaNodeUrl = "https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=2606-18496"

    @FigmaEnum("Content", mapping: ["Titled": true, "Basic": false])
    var titled: Bool = true

    @FigmaString("Title Text")
    var title: String = "2 results"

    var body: some View {
        KozmosActionCard(title: self.titled ? self.title : nil) {
            EmptyView()
        }
    }
}
