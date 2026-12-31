package com.kozmos.components.table

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.RowScope
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.LayoutDirection
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.Press
import com.kozmos.components.drawPart
import com.kozmos.components.live
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.press
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** GAP-037: a numeric column and a sortable header, React's `numeric`, `onSort` and `sortDirection`. */
class KozmosTableSortTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private fun PartDrawing.words(text: String) = boxOf(tree.unmerged.last { text in it.texts })

    /** Where the ink of [text]'s row is, between [from] and [to] of its width. */
    private fun PartDrawing.ink(text: String, from: Float, to: Float): Rect =
        words(text).let { row -> checkNotNull(extent(Rect(from, row.top, to, row.bottom))) { "$text is not drawn between $from and $to" } }

    @Composable private fun Counts(rtl: Boolean = false, header: @Composable RowScope.() -> Unit) {
        CompositionLocalProvider(LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr) {
            KozmosTable(header = { KozmosTableRow(content = header) }) {
                KozmosTableRow {
                    KozmosTableCell("1,204", numeric = true)
                    KozmosTableCell("Ground")
                    KozmosTableCell("88", numeric = true)
                }
                KozmosTableRow {
                    KozmosTableCell("7", numeric = true)
                    KozmosTableCell("Roof")
                    KozmosTableCell("5", numeric = true)
                }
            }
        }
    }

    // The table is 328 wide at a zoom of one; inside its 16 at each side, three
    // columns of 93.33, 8 apart. The second's words start at 117.33.
    private val first = 16f + 280f / 3
    private val second = first + 8
    private val last = 312f

    @Test fun aNumberEndsItsColumn() {
        val drawing = paparazzi.drawPart(frames, zoom = 1f) { Counts { KozmosTableHeaderCell("POIs", numeric = true); KozmosTableHeaderCell("Floor"); KozmosTableHeaderCell("Beds", numeric = true) } }
        for (number in listOf("1,204", "7")) assertEquals("$number stops 32 before the next column", second - 32, drawing.ink(number, 1f, first).right, 1.6f)
        for (number in listOf("88", "5")) assertEquals("$number ends the row", last, drawing.ink(number, last - 90, 327f).right, 1.6f)
        assertEquals("the name is over them", second - 32, drawing.ink("POIs", 1f, first).right, 1.6f)
        assertEquals("and over the last ones", last, drawing.ink("Beds", last - 90, 327f).right, 1.6f)
        assertEquals("tabular", "tnum", drawing.tree.unmerged.first { "1,204" in it.texts }.textLayout?.layoutInput?.style?.fontFeatureSettings)
        assertEquals("the name's too", "tnum", drawing.tree.unmerged.first { "POIs" in it.texts }.textLayout?.layoutInput?.style?.fontFeatureSettings)
    }

    @Test fun aNumberEndsItsColumnRightToLeft() {
        val drawing = paparazzi.drawPart(frames, zoom = 1f) { Counts(rtl = true) { KozmosTableHeaderCell("POIs", numeric = true); KozmosTableHeaderCell("Floor"); KozmosTableHeaderCell("Beds", numeric = true) } }
        assertEquals("32 before the next column", 328 - second + 32, drawing.ink("1,204", 328 - first, 327f).left, 1.6f)
        assertEquals("the last at the row's end", 16f, drawing.ink("88", 1f, 100f).left, 1.6f)
    }

    @Test fun aLongNumberTakesTheRoomBeforeASecondLine() {
        val drawing = paparazzi.drawPart(frames, zoom = 1f) {
            KozmosTable { KozmosTableRow { KozmosTableCell("1,234,567,890", numeric = true); KozmosTableCell("Ground"); KozmosTableCell("Open") } }
        }
        assertEquals(1, drawing.tree.unmerged.first { "1,234,567,890" in it.texts }.textLayout?.lineCount)
        assertTrue("into the 32", drawing.ink("1,234,567,890", 1f, first + 1).right > second - 31)
    }

    @Test fun aCellAndANameWithoutTheOptionDrawWhatTheyDrew() {
        val drawing = paparazzi.drawPart(frames, zoom = 1f) {
            KozmosTable(header = { KozmosTableRow { KozmosTableHeaderCell("POIs"); KozmosTableHeaderCell("Floor", sortDirection = KozmosTableSortDirection.Ascending) } }) {
                KozmosTableRow { KozmosTableCell("1,204"); KozmosTableCell("Ground") }
            }
        }
        for (text in listOf("POIs", "1,204")) {
            assertEquals("$text starts its column", 16f, drawing.words(text).left, 0.6f)
            assertEquals("$text has all of it", 144f, drawing.words(text).width, 0.6f)
            assertNull(drawing.tree.unmerged.first { text in it.texts }.textLayout?.layoutInput?.style?.fontFeatureSettings)
        }
        assertTrue("a direction alone makes no button", drawing.tree.unmerged.none { it.role == Role.Button || it.stateDescription != null })
        assertEquals("the header is as tall", 48f, checkNotNull(drawing.words("Ground").top) - 16 - 1, 0.6f)
    }

    private val directions = listOf(
        KozmosTableSortDirection.Ascending to "Sorted ascending",
        KozmosTableSortDirection.Descending to "Sorted descending",
        KozmosTableSortDirection.None to "Not sorted"
    )

    @Test fun aSortableNameIsAButtonThatSaysItsOrder() {
        var direction by mutableStateOf(KozmosTableSortDirection.None)
        val asked = mutableListOf<KozmosTableSortDirection>()
        paparazzi.live(content = {
            KozmosMaterialTheme {
                KozmosTable(header = {
                    KozmosTableRow {
                        KozmosTableHeaderCell("Floor", sortDirection = direction) { asked += direction }
                        KozmosTableHeaderCell("POIs", numeric = true, sortDirection = direction, sortLabel = { "Ordre : $it" }, onSort = {})
                    }
                }) { KozmosTableRow { KozmosTableCell("Ground"); KozmosTableCell("1,204", numeric = true) } }
            }
        }) {
            for ((next, said) in directions) {
                direction = next
                frames(3)
                val buttons = read().merged.filter { it.role == Role.Button }
                assertEquals(listOf(listOf("Floor"), listOf("POIs")), buttons.map { it.texts })
                assertEquals(listOf(said, "Ordre : $next"), buttons.map { it.stateDescription })
                buttons.first().click!!()
            }
            assertEquals("a press only asks", directions.map { it.first }, asked)
            assertEquals("each word is said once", 1, read().merged.count { "Floor" in it.texts })
        }
    }

    @Test fun aSortableNamesPressIs44AndMakesTheHeaderNoTaller() {
        val asked = mutableListOf<String>()
        paparazzi.live(content = {
            KozmosMaterialTheme {
                Column {
                    KozmosTable(header = { KozmosTableRow { KozmosTableHeaderCell("Floor") { asked += "Floor" }; KozmosTableHeaderCell("N", numeric = true) { asked += "N" } } }) {
                        KozmosTableRow { KozmosTableCell("Ground"); KozmosTableCell("1,204", numeric = true) }
                    }
                    KozmosTable(header = { KozmosTableRow { KozmosTableHeaderCell("Level") } }) { KozmosTableRow { KozmosTableCell("Roof") } }
                }
            }
        }) {
            val tree = read()
            val density = view.resources.displayMetrics.density
            fun top(text: String) = tree.unmerged.first { text in it.texts }.frame.top / density
            val (floor, short) = tree.merged.filter { it.role == Role.Button }.map { it.frame }
            assertEquals(44f, floor.height / density, 0.6f)
            assertEquals(44f, short.height / density, 0.6f)
            assertTrue("${short.width / density}", short.width / density >= 43.9f)
            assertEquals("8 before the words' own start", 8f, floor.left / density, 0.6f)
            assertEquals("the header is as tall as one that does not sort", top("Roof") - top("Level"), top("Ground") - (floor.center.y / density - 8), 0.8f)
            press(floor.center.copy(y = floor.top + 3 * density), Press.Finger)
            press(short.center.copy(y = short.bottom - 3 * density), Press.Finger)
            assertEquals(listOf("Floor", "N"), asked)
        }
    }

    @Test fun theArrowSaysTheOrderInTheWebsInk() {
        for (dark in listOf(false, true)) {
            var muted = Color.Unspecified
            var full = Color.Unspecified
            val drawn = directions.associate { (direction, _) ->
                direction to paparazzi.drawPart(frames, dark = dark, zoom = 2f) {
                    muted = KozmosThemeTokens.primitivesColorsForeground400
                    full = KozmosThemeTokens.primitivesColorsForeground0
                    KozmosTable(header = { KozmosTableRow { KozmosTableHeaderCell("Floor", sortDirection = direction) {} } }) {}
                }
            }
            fun reading(direction: KozmosTableSortDirection): Triple<PartDrawing, Rect, Rect> {
                val at = drawn.getValue(direction)
                val button = at.boxOf(at.tree.merged.single { it.role == Role.Button })
                val all = checkNotNull(at.extent(button.deflate(6f)))
                // The arrow's 16 end 8 before the button's own end.
                return Triple(at, Rect(all.left, all.top, button.right - 25, all.bottom), Rect(button.right - 24, button.center.y - 8, button.right - 8, button.center.y + 8))
            }
            for ((direction, _) in directions) {
                val (at, words, arrow) = reading(direction)
                val ink = if (direction == KozmosTableSortDirection.None) muted else full
                assertTrue("$direction's words are ${if (ink == full) "full" else "muted"}, dark $dark", at.count(ink.toArgb(), words) > 6)
                val drawing = checkNotNull(at.extent(arrow)) { "$direction has no arrow" }
                val middle = (drawing.left + drawing.right) / 2
                assertEquals("$direction's arrow is in its 16", (arrow.left + arrow.right) / 2, middle, 1f)
                if (direction != KozmosTableSortDirection.None) {
                    assertTrue("$direction's arrow is full", at.count(ink.toArgb(), arrow) > 6)
                    // An arrow's head is wider than its foot.
                    val head = checkNotNull(at.extent(Rect(arrow.left, arrow.top, arrow.right, arrow.center.y - 1))).width
                    val foot = checkNotNull(at.extent(Rect(arrow.left, arrow.center.y + 1, arrow.right, arrow.bottom))).width
                    assertEquals("$direction points ${if (head > foot) "up" else "down"}", direction == KozmosTableSortDirection.Ascending, head > foot)
                } else {
                    val dimmed = muted.copy(alpha = 0.6f)
                    val page = at.page
                    fun over(shift: Int) = ((dimmed.toArgb() shr shift and 0xFF) * 0.6f + (page shr shift and 0xFF) * 0.4f).toInt()
                    val want = 0xFF shl 24 or (over(16) shl 16) or (over(8) shl 8) or over(0)
                    assertTrue("the both-ways arrow is ${DrawnPixels.hex(want)}, dark $dark", at.count(want, arrow, tolerance = 5) > 6)
                    assertEquals("and never at full strength", 0, at.count(muted.toArgb(), arrow, tolerance = 4))
                }
            }
        }
    }

    @Test fun aNumericColumnsArrowIsBeforeItsWords() {
        for (rtl in listOf(false, true)) {
            val drawing = paparazzi.drawPart(frames, zoom = 2f) {
                CompositionLocalProvider(LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr) {
                    KozmosTable(header = { KozmosTableRow { KozmosTableHeaderCell("POIs", numeric = true, sortDirection = KozmosTableSortDirection.Descending) {} } }) {}
                }
            }
            val button = drawing.boxOf(drawing.tree.merged.single { it.role == Role.Button })
            val ends = if (rtl) button.left + 8 else button.right - 8
            assertEquals("the words end the row, rtl $rtl", if (rtl) 16f else 148f - 16f, ends, 0.6f)
            val arrow = if (rtl) Rect(button.right - 24, button.center.y - 8, button.right - 8, button.center.y + 8) else Rect(button.left + 8, button.center.y - 8, button.left + 24, button.center.y + 8)
            val gap = if (rtl) Rect(arrow.left - 3.4f, arrow.top, arrow.left - 0.4f, arrow.bottom) else Rect(arrow.right + 0.4f, arrow.top, arrow.right + 3.4f, arrow.bottom)
            assertTrue("an arrow, rtl $rtl", drawing.extent(arrow) != null)
            assertNull("4 clear between them, rtl $rtl", drawing.extent(gap))
        }
    }
}
