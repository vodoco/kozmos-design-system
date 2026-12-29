package com.kozmos.components.list

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.drawPart
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.iconbutton.KozmosIconButton
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.switch.KozmosSwitch
import com.kozmos.components.table.KozmosTable
import com.kozmos.components.table.KozmosTableCell
import com.kozmos.components.table.KozmosTableRow
import com.kozmos.components.tag.KozmosTag
import com.kozmos.components.tag.KozmosTagVariant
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

    /** From a title's first line's middle down to its mark's, for a title of [words] with [addon] beside it. */
    private fun markUnderTitle(words: String, description: String? = null, addon: @Composable () -> Unit): Float {
        val drawn = paparazzi.drawPart(frames, zoom = 1f) {
            KozmosListItem(
                words, showDivider = false, description = description, titleAddon = addon,
                leading = { KozmosListItemStatus(KozmosListItemStatusValue.Done) }
            )
        }
        val title = drawn.tree.unmerged.first { it.texts == listOf(words) }
        val mark = drawn.boxOf(drawn.tree.unmerged.first { it.description == "Done" })
        return mark.center.y - (drawn.boxOf(title).top + 10f)
    }

    /** A tag is taller than the title's line and moves it down: the mark goes with it. */
    @Test fun aMarkIsLevelWithATitleThatHasATag() {
        val tag = @Composable { KozmosTag(text = "Viewer", variant = KozmosTagVariant.Secondary) }
        assertEquals("one line", 0f, markUnderTitle("Explore the map", addon = tag), 0.75f)
        assertEquals("with a description", 0f, markUnderTitle("Explore the map", "Pan, zoom and change levels.", tag), 0.75f)
    }

    /** So is a help button's 48 target; and a title that wraps beside one is marked on its first line. */
    @Test fun aMarkIsLevelWithATitleThatHasAHelpButton() {
        val help = @Composable { KozmosIconButton(icon = KozmosPointrIcons.InfoCircle, onClick = {}, contentDescription = "Help") }
        assertEquals("one line", 0f, markUnderTitle("Explore the map", addon = help), 0.75f)
        assertEquals("with a description", 0f, markUnderTitle("Explore the map", "Pan, zoom and change levels.", help), 0.75f)
        assertEquals("on two lines", 0f, markUnderTitle("Explore the map of the north wing and of every level under it", addon = help), 0.75f)
    }

    /** A picture taller than the line starts at the row's top beside two lines, and beside one the title is in its middle. */
    @Test fun aPictureTallerThanTheTitlesLineKeepsItsPlace() {
        for ((description, meant) in listOf(null to 0f, "Pan, zoom and change levels." to 10f)) {
            val drawn = paparazzi.drawPart(frames, zoom = 1f) {
                KozmosListItem(
                    "Explore the map", Modifier.testTag("row"), showDivider = false, description = description,
                    leading = { Box(Modifier.size(40.dp).semantics { contentDescription = "Picture" }) }
                )
            }
            val nodes = drawn.tree.unmerged
            val picture = drawn.boxOf(nodes.first { it.description == "Picture" })
            val title = drawn.boxOf(nodes.first { it.texts == listOf("Explore the map") })
            assertEquals("$description: the picture from the row's top", 12f, picture.top - drawn.boxOf(nodes.first { it.tag == "row" }).top, 0.75f)
            assertEquals("$description: the title over the picture's middle", meant, picture.center.y - title.center.y, 0.75f)
        }
    }
}
