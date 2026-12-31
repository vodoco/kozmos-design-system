package com.kozmos.components.table

import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.Density
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.Press
import com.kozmos.components.UnpaintedIndication
import com.kozmos.components.drawPart
import com.kozmos.components.edgesOfSquare
import com.kozmos.components.live
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.press
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * A compact table (GAP-503), as React's `density="compact"`: 8 over a row's
 * words and under them where the default has 16, a row with a checkbox 44
 * tall, and the box's 44 to touch kept inside it.
 */
class KozmosTableDensityTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    @Composable
    private fun People(density: KozmosTableDensity?, selectable: Boolean) {
        val header: @Composable () -> Unit = {
            KozmosTableRow(Modifier.testTag("header")) {
                if (selectable) KozmosTableSelectAllCell(0, 2, {})
                KozmosTableHeaderCell("Name")
            }
        }
        val rows: @Composable () -> Unit = {
            for (name in listOf("Ada", "Grace")) {
                if (selectable) KozmosTableRow(selected = false, onSelectedChange = {}, modifier = Modifier.testTag(name), selectLabel = "Select $name") { KozmosTableCell(name) }
                else KozmosTableRow(Modifier.testTag(name)) { KozmosTableCell(name) }
            }
        }
        if (density == null) KozmosTable(header = header, content = rows) else KozmosTable(header = header, density = density, content = rows)
    }

    private fun PartDrawing.row(tag: String) = boxOf(tree.unmerged.first { it.tag == tag })
    private fun PartDrawing.words(text: String) = boxOf(tree.unmerged.first { text in it.texts })

    @Test fun aCompactRowPads8OverItsWordsAndUnderThem() {
        for ((density, room) in listOf(null to 16f, KozmosTableDensity.Default to 16f, KozmosTableDensity.Compact to 8f)) {
            val drawing = paparazzi.drawPart(frames, zoom = 1f) { People(density, selectable = false) }
            val row = drawing.row("Grace")
            val words = drawing.words("Grace")
            assertEquals("$density: over", room, words.top - row.top, 0.4f)
            assertEquals("$density: from the side", 16f, words.left - row.left, 0.4f)
            assertEquals("$density: under", room, row.bottom - words.bottom, 1.4f)
        }
    }

    @Test fun aCompactRowWithACheckboxAndTheHeaderAre44() {
        val drawing = paparazzi.drawPart(frames, zoom = 1f) { People(KozmosTableDensity.Compact, selectable = true) }
        for (tag in listOf("Ada", "Grace", "header")) assertEquals(tag, 44f, drawing.row(tag).height, 1.4f)
        val plain = paparazzi.drawPart(frames, zoom = 1f) { People(KozmosTableDensity.Compact, selectable = false) }
        assertEquals("a header with no box too", 44f, plain.row("header").height, 1.4f)
    }

    /** The header is 48 with the box that selects every row as without, as the web's and the iPhone's: it was 52. */
    @Test fun aHeaderIsAsTallWithItsBoxAndWordsStand16AfterOne() {
        for (selectable in listOf(true, false)) {
            val drawing = paparazzi.drawPart(frames, zoom = 1f) { People(KozmosTableDensity.Default, selectable) }
            assertEquals("the header, selectable $selectable", 48f, drawing.row("header").height, 0.4f)
            assertEquals("a row and its line, selectable $selectable", 53f, drawing.row("Grace").top - drawing.row("Ada").top, 0.4f)
            for (words in listOf("Name", "Ada")) assertEquals("$words, selectable $selectable", if (selectable) 16f + 20 + 16 else 16f, drawing.words(words).left, 0.4f)
        }
    }

    @Test fun aCompactRowGrowsWithTheLargestText() {
        val drawing = paparazzi.drawPart(frames, zoom = 1f) {
            CompositionLocalProvider(LocalDensity provides Density(LocalDensity.current.density, 2f)) { People(KozmosTableDensity.Compact, selectable = true) }
        }
        val row = drawing.row("Ada")
        val words = drawing.words("Ada")
        assertEquals("over", 8f, words.top - row.top, 0.6f)
        assertEquals("under", 8f, row.bottom - words.bottom, 1.6f)
    }

    /**
     * 21 from the middle, each way, by a finger; and over it and under it by a
     * pointer too, which Compose does not widen: the box is all 44 of its row,
     * and no two rows' targets meet.
     */
    @Test fun aCompactRowsBoxIsStill44ToTouch() {
        var chosen by mutableStateOf<String?>(null)
        var density = 1f
        paparazzi.live(content = {
            density = LocalDensity.current.density
            KozmosMaterialTheme {
                CompositionLocalProvider(LocalIndication provides UnpaintedIndication) {
                    Column {
                        KozmosTable(density = KozmosTableDensity.Compact) {
                            for (name in listOf("Ada", "Grace", "Mary")) KozmosTableRow(selected = false, onSelectedChange = { chosen = name }, selectLabel = "Select $name") { KozmosTableCell(name) }
                        }
                    }
                }
            }
        }) {
            val apart = read().let { it.named("Select Grace").frame.center.y - it.named("Select Ada").frame.center.y } / density
            assertEquals("a compact row's box is a row of 44 and its line from the next", 45f, apart, 0.75f)
            for ((edge, at) in edgesOfSquare(read().named("Select Grace").frame, 44f, density)) {
                for (how in if (edge in listOf("top", "bottom")) Press.entries else listOf(Press.Finger)) {
                    chosen = null
                    press(at, how)
                    assertEquals("its $edge, by a $how", "Grace", chosen)
                }
            }
        }
    }
}
