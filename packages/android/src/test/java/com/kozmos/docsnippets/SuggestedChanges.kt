// Table.mdx's Compose snippet ("Density"), word for word below the package
// line: compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import com.kozmos.components.table.KozmosTable
import com.kozmos.components.table.KozmosTableCell
import com.kozmos.components.table.KozmosTableDensity
import com.kozmos.components.table.KozmosTableHeaderCell
import com.kozmos.components.table.KozmosTableRow

@Composable
fun SuggestedChanges() {
    KozmosTable(
        density = KozmosTableDensity.Compact,
        header = {
            KozmosTableRow {
                KozmosTableHeaderCell("Place")
                KozmosTableHeaderCell("Change")
            }
        }
    ) {
        KozmosTableRow {
            KozmosTableCell("Pharmacy")
            KozmosTableCell("Opening hours")
        }
    }
}
