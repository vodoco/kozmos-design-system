package com.kozmos.components.table

import androidx.compose.runtime.Composable
import com.figma.code.connect.Figma
import com.figma.code.connect.FigmaConnect
import com.figma.code.connect.FigmaProperty
import com.figma.code.connect.FigmaType

@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=237-2547")
class KozmosTableConnect {
    @FigmaProperty(FigmaType.Enum, "Density")
    val density: KozmosTableDensity = Figma.mapping(
        "Default" to KozmosTableDensity.Default,
        "Compact" to KozmosTableDensity.Compact
    )

    @FigmaProperty(FigmaType.Text, "Header 1 Text")
    val header1: String = "Name"

    @FigmaProperty(FigmaType.Text, "Header 2 Text")
    val header2: String = "Status"

    @FigmaProperty(FigmaType.Text, "Header 3 Text")
    val header3: String = "Updated"

    @FigmaProperty(FigmaType.Text, "Row 1 Cell 1 Text")
    val row1Cell1: String = "Beacon sync"

    @FigmaProperty(FigmaType.Text, "Row 1 Cell 2 Text")
    val row1Cell2: String = "Ready"

    @FigmaProperty(FigmaType.Text, "Row 1 Cell 3 Text")
    val row1Cell3: String = "Today"

    @FigmaProperty(FigmaType.Text, "Row 2 Cell 1 Text")
    val row2Cell1: String = "Indoor map"

    @FigmaProperty(FigmaType.Text, "Row 2 Cell 2 Text")
    val row2Cell2: String = "Draft"

    @FigmaProperty(FigmaType.Text, "Row 2 Cell 3 Text")
    val row2Cell3: String = "Yesterday"

    @FigmaProperty(FigmaType.Text, "Row 3 Cell 1 Text")
    val row3Cell1: String = "Analytics"

    @FigmaProperty(FigmaType.Text, "Row 3 Cell 2 Text")
    val row3Cell2: String = "Queued"

    @FigmaProperty(FigmaType.Text, "Row 3 Cell 3 Text")
    val row3Cell3: String = "May 21"

    // GAP-171: Selectable is the selecting table, the header's select-all
    // box and a box at each row's start, the last row selected as Figma
    // draws it.
    @FigmaProperty(FigmaType.Boolean, "Selectable")
    val selectable: Boolean = false

    // GAP-037: Sortable is Header 1 sorted ascending, the header's onSort
    // and sortDirection. Sorting the rows is the product's.
    @FigmaProperty(FigmaType.Boolean, "Sortable")
    val sortable: Boolean = false

    // GAP-037: Numeric Column is a fourth column at the end, the header's
    // and the cells' `numeric`, with the set's sample values.
    @FigmaProperty(FigmaType.Boolean, "Numeric Column")
    val numericColumn: Boolean = false

    @Composable
    fun ComponentExample() {
        KozmosTable(
            density = density,
            header = {
                KozmosTableRow {
                    if (selectable) {
                        KozmosTableSelectAllCell(selectedCount = 1, rowCount = 3, onSelectAllChange = {})
                    }
                    KozmosTableHeaderCell(
                        text = header1,
                        sortDirection = KozmosTableSortDirection.Ascending,
                        onSort = if (sortable) ({}) else null
                    )
                    KozmosTableHeaderCell(text = header2)
                    KozmosTableHeaderCell(text = header3)
                    if (numericColumn) {
                        KozmosTableHeaderCell(text = "POIs", numeric = true)
                    }
                }
            }
        ) {
            KozmosTableRow(
                selected = false,
                onSelectedChange = if (selectable) ({}) else null,
                selectLabel = "Select $row1Cell1"
            ) {
                KozmosTableCell(text = row1Cell1)
                KozmosTableCell(text = row1Cell2)
                KozmosTableCell(text = row1Cell3)
                if (numericColumn) {
                    KozmosTableCell(text = "1,204", numeric = true)
                }
            }
            KozmosTableRow(
                selected = false,
                onSelectedChange = if (selectable) ({}) else null,
                selectLabel = "Select $row2Cell1"
            ) {
                KozmosTableCell(text = row2Cell1)
                KozmosTableCell(text = row2Cell2)
                KozmosTableCell(text = row2Cell3)
                if (numericColumn) {
                    KozmosTableCell(text = "86", numeric = true)
                }
            }
            KozmosTableRow(
                selected = selectable,
                onSelectedChange = if (selectable) ({}) else null,
                selectLabel = "Select $row3Cell1"
            ) {
                KozmosTableCell(text = row3Cell1)
                KozmosTableCell(text = row3Cell2)
                KozmosTableCell(text = row3Cell3)
                if (numericColumn) {
                    KozmosTableCell(text = "3", numeric = true)
                }
            }
        }
    }
}
