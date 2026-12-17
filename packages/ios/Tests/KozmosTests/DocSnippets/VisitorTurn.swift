// UserMessage.mdx's SwiftUI snippet ("Implementation"), word for word below
// this comment: compiled here, so a renamed or removed parameter fails the
// build.
import SwiftUI
import Kozmos

struct VisitorTurn: View {
    var body: some View {
        KozmosUserMessage("Wo ist der Aufzug?", speakerLabel: "Sie sagten")
    }
}
