// Tree.mdx's SwiftUI snippet ("A row that opens but cannot be checked"), word for word
// below this comment: compiled here, so a renamed or removed parameter fails in
// this target rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

struct AccessScope: View {
    @State private var checked: Set<String> = []

    private let clients = [
        KozmosTreeNode(
            id: "acme",
            value: "Acme Airports",
            children: [
                KozmosTreeNode(id: "acme-ist", value: "Istanbul Terminal 1"),
                KozmosTreeNode(id: "acme-saw", value: "Sabiha Gökçen"),
            ],
            meta: "Has a role",
            isCheckDisabled: true // it opens, and cannot be checked
        ),
        KozmosTreeNode(id: "contoso", value: "Contoso Retail"),
    ]

    var body: some View {
        KozmosTree(nodes: clients, selection: $checked, checkable: true, label: "Access scope")
    }
}
