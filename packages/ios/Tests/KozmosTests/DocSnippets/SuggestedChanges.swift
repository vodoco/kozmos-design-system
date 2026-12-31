// Table.mdx's SwiftUI snippet ("Density"), word for word
// below this comment: compiled here, so a renamed or removed parameter fails in
// this target rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

struct SuggestedChanges: View {
    struct Change: Identifiable {
        let id: String
        let place: String
        let change: String
    }

    private let changes = [
        Change(id: "pharmacy", place: "Pharmacy", change: "Opening hours"),
    ]

    var body: some View {
        KozmosTable(changes, density: .compact) { change in
            KozmosTableRow {
                KozmosTableCell(change.place)
                KozmosTableCell(change.change)
            }
        } header: {
            KozmosTableRow {
                KozmosTableHeaderCell("Place")
                KozmosTableHeaderCell("Change")
            }
        }
    }
}
