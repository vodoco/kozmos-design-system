package com.kozmos.components.list

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.drawPart
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.switch.KozmosSwitch
import com.kozmos.components.table.KozmosTable
import com.kozmos.components.table.KozmosTableCell
import com.kozmos.components.table.KozmosTableRow
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * A row's words stand level with the taller thing beside them, as React's
 * `items-center` sets them: a settings row's name with its switch, a status
 * row's with its mark, a table's cells with their checkbox. They hung from the
 * row's top, 13 and 12 above the middle.
 */
class KozmosRowCentringTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** The words' middle and the middle of what is [beside] them, found by what it says or does. */
    private class Row(val name: String, val words: String, val height: Float?, val draw: @Composable () -> Unit)

    private val rows = listOf(
        Row("a row with a switch", "Voice guidance", null) {
            KozmosListItem("Voice guidance", Modifier.testTag("row"), showDivider = false, trailing = { KozmosSwitch(checked = true, onCheckedChange = {}) })
        },
        Row("a status row", "Upload the plan", 48f) {
            KozmosListItem("Upload the plan", Modifier.testTag("row"), showDivider = false, leading = { KozmosListItemStatus(KozmosListItemStatusValue.Done) })
        },
        // React's: a 20 line, 16 above and below, and the line under it.
        Row("a selectable table row", "Ada Lovelace", 53f) {
            KozmosTable(Modifier.testTag("row")) {
                KozmosTableRow(selected = false, onSelectedChange = {}, selectLabel = "Select") { KozmosTableCell("Ada Lovelace") }
            }
        }
    )

    @Test fun aRowsWordsAreLevelWithWhatIsBesideThem() {
        val wrong = mutableListOf<String>()
        for (row in rows) {
            val drawn = paparazzi.drawPart(frames, zoom = 1f) { row.draw() }
            val nodes = drawn.tree.unmerged
            val words = drawn.boxOf(nodes.first { it.texts == listOf(row.words) })
            val beside = drawn.boxOf(nodes.first { it.toggleableState != null || it.description == "Done" })
            if (!PartDrawing.near(words.center.y, beside.center.y, 1f)) {
                wrong += "${row.name}: its words' middle is ${beside.center.y - words.center.y} above the other's"
            }
            if (row.height != null) {
                val height = drawn.boxOf(nodes.first { it.tag == "row" }).height
                if (!PartDrawing.near(height, row.height, 1f)) wrong += "${row.name}: $height tall, not ${row.height}"
            }
        }
        assertEquals(emptyList<String>(), wrong)
    }
}
