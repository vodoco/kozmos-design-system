// RoutingInputGroup.mdx's Compose snippet ("Places, with stops"), word for
// word below the package line: compiled here, so a renamed or removed
// parameter fails in this target rather than in a reader's project. Change
// the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.routesetuppanel.KozmosRouteSetupPanel
import com.kozmos.components.routesummary.KozmosRoutePresentation
import com.kozmos.components.routinginputgroup.KozmosRoutePoint
import com.kozmos.components.routinginputgroup.KozmosRoutingInputGroup
import java.util.UUID

@Composable
fun Directions(
    start: List<KozmosRoutePoint>,
    search: (String) -> List<KozmosListboxOption>,
    onShowRoute: (List<KozmosRoutePoint>) -> Unit,
    onClose: () -> Unit
) {
    var points by remember { mutableStateOf(start) }
    var editing by remember { mutableStateOf<String?>(null) }
    var query by remember { mutableStateOf("") }
    fun edit(id: String?) {
        editing = id
        query = ""
    }
    KozmosRouteSetupPanel(
        ready = points.all { it.value.isNotEmpty() },
        onContinue = if (editing == null) ({ onShowRoute(points) }) else null,
        onClose = onClose,
        title = "Directions",
        continueLabel = "Show route"
    ) {
        KozmosRoutingInputGroup(
            points = points,
            onPointChange = { _, words -> query = words },
            onEditPoint = { edit(it) },
            presentation = KozmosRoutePresentation.Hosted,
            editingPointId = editing,
            query = query,
            options = search(query),
            onSelectPlace = { id, place ->
                points = points.map { if (it.id == id) KozmosRoutePoint(id, place.label, description = place.description) else it }
                edit(null)
            },
            onCancelEdit = { id ->
                points = points.filter { it.id != id || it.value.isNotEmpty() }
                edit(null)
            },
            onSwap = { points = points.reversed() },
            onAddPoint = {
                val stop = KozmosRoutePoint(UUID.randomUUID().toString(), "")
                points = points.dropLast(1) + stop + points.last()
                edit(stop.id)
            },
            onRemovePoint = { id -> points = points.filter { it.id != id } },
            onMovePoint = { id, index ->
                val moved = points.first { it.id == id }
                points = (points - moved).toMutableList().apply { add(index, moved) }
            }
        )
    }
}
