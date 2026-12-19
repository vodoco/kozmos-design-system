// Select.mdx's SwiftUI snippet ("Words in error"), word for word below this comment:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

// Given words, the field is in error: its edge is danger 600, and the words
// are drawn under it in the danger text role and said after the field, as
// VoiceOver's hint. error: true is the look alone, as React's error={true}.
struct FloorChoice: View {
    @State private var floor: String?
    let problem: String?

    var body: some View {
        KozmosSelect(
            value: floor,
            placeholder: "Choose a floor",
            label: "Floor",
            errorMessage: problem
        ) {
            KozmosSelectItem(value: "Level 1", label: "Level 1", selection: Binding(get: { floor ?? "" }, set: { floor = $0 }))
            KozmosSelectItem(value: "Level 2", label: "Level 2", selection: Binding(get: { floor ?? "" }, set: { floor = $0 }))
        }
    }
}
