// RoutingInputGroup.mdx's SwiftUI snippet, word for word below this comment,
// so that what a product copies for a route with stops (decision 345) compiles
// here. Change the two together.
import SwiftUI
import Kozmos

struct RouteDirections: View {
    @State var points: [KozmosRoutePoint]
    let search: (String) -> [KozmosListboxOption]
    let onShowRoute: ([KozmosRoutePoint]) -> Void
    let onClose: () -> Void
    @State private var editing: String?
    @State private var query = ""

    private func edit(_ id: String?) {
        editing = id
        query = ""
    }

    var body: some View {
        KozmosRouteSetupPanel(
            ready: points.allSatisfy { !$0.value.isEmpty },
            title: "Directions",
            continueLabel: "Show route",
            onContinue: editing == nil ? { onShowRoute(points) } : nil,
            onClose: onClose
        ) {
            KozmosRoutingInputGroup(
                points: points,
                presentation: .hosted,
                editingPointId: editing,
                query: query,
                options: search(query),
                onPointChange: { _, words in query = words },
                onEditPoint: { edit($0) },
                onSelectPlace: { id, place in
                    points = points.map {
                        $0.id == id ? KozmosRoutePoint(id: id, value: place.label, description: place.description) : $0
                    }
                    edit(nil)
                },
                onCancelEdit: { id in
                    points.removeAll { $0.id == id && $0.value.isEmpty }
                    edit(nil)
                },
                onSwap: { points.reverse() },
                onAddPoint: {
                    let stop = KozmosRoutePoint(id: UUID().uuidString, value: "")
                    points.insert(stop, at: points.count - 1)
                    edit(stop.id)
                },
                onRemovePoint: { id in points.removeAll { $0.id == id } },
                onMovePoint: { id, index in
                    guard let from = points.firstIndex(where: { $0.id == id }) else { return }
                    points.insert(points.remove(at: from), at: index)
                }
            )
        }
    }
}
