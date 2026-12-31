// TreeSelect.mdx's SwiftUI snippet, word for word below this comment: compiled
// here, so a renamed or removed parameter fails in this target rather than in
// a reader's project. Change the two together.
import SwiftUI
import Kozmos

struct ClientTypeField: View {
    @State private var type = "clinic"
    private let types = [
        KozmosTreeNode(id: "aviation", value: "Aviation"),
        KozmosTreeNode(id: "healthcare", value: "Healthcare", children: [
            KozmosTreeNode(id: "clinic", value: "Clinic"),
            KozmosTreeNode(id: "hospital", value: "Hospital")
        ])
    ]

    var body: some View {
        KozmosTreeSelect(
            nodes: types,
            value: $type,
            label: "Client type",
            placeholder: "Choose a type"
        )
    }
}
