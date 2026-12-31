// Table.mdx's SwiftUI snippet ("Sorting and numbers"), word for word below
// this comment: compiled here, so a renamed or removed parameter fails in
// this target rather than in a reader's project. Change the two together.
import SwiftUI
import Kozmos

// A press on the name asks, and the app sorts: pass the new direction, and
// the rows in their new order.
struct FloorCounts: View {
    struct Floor: Identifiable {
        let name: String
        let pois: Int
        var id: String { name }
    }

    let floors = [Floor(name: "Ground", pois: 1204), Floor(name: "Roof", pois: 3)]
    @State private var direction = KozmosTableSortDirection.descending

    var body: some View {
        KozmosTable(floors.sorted { direction == .ascending ? $0.pois < $1.pois : $0.pois > $1.pois }) { floor in
            KozmosTableRow {
                KozmosTableCell(floor.name)
                KozmosTableCell(floor.pois.formatted(), numeric: true)
            }
        } header: {
            KozmosTableRow {
                KozmosTableHeaderCell("Floor")
                KozmosTableHeaderCell("POIs", numeric: true, sortDirection: direction) {
                    direction = direction == .ascending ? .descending : .ascending
                }
            }
        }
    }
}
