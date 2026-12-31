package com.kozmos.components.table

import com.kozmos.components.live
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** GAP-458: a row's checkbox and select all can be disabled, React's `TableRowSelect` and `TableSelectAll disabled`. */
class KozmosTableSelectEnabledTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    @Test fun aRowsBoxAndSelectAllCanBeDisabled() {
        val asked = mutableListOf<String>()
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosTable(header = {
                    KozmosTableRow {
                        KozmosTableSelectAllCell(1, 2, { asked += "all" }, enabled = false)
                        KozmosTableHeaderCell("Name")
                    }
                }) {
                    KozmosTableRow(selected = true, onSelectedChange = { asked += "Ada" }, selectLabel = "Select Ada", selectEnabled = false) { KozmosTableCell("Ada") }
                    KozmosTableRow(selected = false, onSelectedChange = { asked += "Grace" }, selectLabel = "Select Grace") { KozmosTableCell("Grace") }
                }
            }
        }) {
            val tree = read()
            val boxes = listOf("Select all rows", "Select Ada", "Select Grace").map { tree.named(it) }
            assertEquals(listOf(false, false, true), boxes.map { it.enabled })
            assertEquals("the words are not the box's", true, tree.merged.first { "Ada" in it.texts }.enabled)
            boxes[2].click!!()
            assertEquals(listOf("Grace"), asked)
        }
    }

    @Test fun withNothingSaidTheyCanBePressedAndSelectAllIsDisabledWithNoRows() {
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosTable(header = {
                    KozmosTableRow {
                        KozmosTableSelectAllCell(0, 2, {}, label = "All")
                        KozmosTableSelectAllCell(0, 0, {}, label = "None", enabled = true)
                    }
                }) { KozmosTableRow(selected = false, onSelectedChange = {}, selectLabel = "Select Ada") { KozmosTableCell("Ada") } }
            }
        }) {
            val tree = read()
            assertTrue(tree.named("All").enabled)
            assertTrue(tree.named("Select Ada").enabled)
            assertEquals(false, tree.named("None").enabled)
        }
    }
}
