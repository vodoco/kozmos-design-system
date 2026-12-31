// Table.mdx's Compose snippet ("Sorting and numbers"), word for word below the package line:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import com.kozmos.components.table.KozmosTable
import com.kozmos.components.table.KozmosTableCell
import com.kozmos.components.table.KozmosTableHeaderCell
import com.kozmos.components.table.KozmosTableRow
import com.kozmos.components.table.KozmosTableSortDirection
import java.text.NumberFormat

@Composable
fun FloorCounts() {
    val floors = listOf("Ground" to 1204, "Roof" to 3)
    var direction by remember { mutableStateOf(KozmosTableSortDirection.Descending) }
    val ascending = direction == KozmosTableSortDirection.Ascending
    KozmosTable(
        header = {
            KozmosTableRow {
                KozmosTableHeaderCell(text = "Floor")
                KozmosTableHeaderCell(
                    text = "POIs",
                    numeric = true,
                    sortDirection = direction,
                    onSort = {
                        direction = if (ascending) KozmosTableSortDirection.Descending else KozmosTableSortDirection.Ascending
                    }
                )
            }
        }
    ) {
        val rows = if (ascending) floors.sortedBy { it.second } else floors.sortedByDescending { it.second }
        rows.forEach { (name, pois) ->
            KozmosTableRow {
                KozmosTableCell(text = name)
                KozmosTableCell(text = NumberFormat.getIntegerInstance().format(pois), numeric = true)
            }
        }
    }
}
