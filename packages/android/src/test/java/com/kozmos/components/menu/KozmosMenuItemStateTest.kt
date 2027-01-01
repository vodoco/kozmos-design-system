package com.kozmos.components.menu

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.Press
import com.kozmos.components.drawPart
import com.kozmos.components.live
import com.kozmos.components.looks.farthest
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.press
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** GAP-437: a menu's row that cannot be picked, and words that start where a ticked row's do. */
class KozmosMenuItemStateTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** One row of each kind that can be disabled: a plain one, one ticked, one chosen and one with a submenu. */
    private fun rows(enabled: Boolean) = listOf(
        KozmosMenuContentType.Basic to KozmosMenuItem("Row", external = true, enabled = enabled),
        KozmosMenuContentType.Checkbox to KozmosMenuItem("Row", checked = true, enabled = enabled),
        KozmosMenuContentType.Radio to KozmosMenuItem("Row", selected = true, enabled = enabled),
        KozmosMenuContentType.Submenu to KozmosMenuItem("Row", submenuItems = listOf("More"), enabled = enabled)
    )

    @Test fun aDisabledRowIsListedAndTakesNoPressAndLeavesTheMenuOpen() {
        for ((type, row) in rows(enabled = false)) {
            val picked = mutableListOf<String>()
            var shut = 0
            paparazzi.live(content = {
                KozmosMaterialTheme { Column(Modifier.width(240.dp)) { KozmosMenuItems(KozmosMenuContent(items = listOf(row, row.copy(text = "Other", enabled = true, submenuItems = emptyList())), contentType = type), { picked += it.text }, { shut++ }) } }
            }) {
                val off = read().merged.single { "Row" in it.texts }
                assertEquals("$type: said to be disabled", false, off.enabled)
                press(off.bounds.center, Press.Finger)
                off.click?.invoke()
                assertEquals("$type", emptyList<String>() to 0, picked to shut)
                press(read().merged.single { "Other" in it.texts }.bounds.center, Press.Finger)
                assertEquals("$type: the next is picked, and shuts it", listOf("Other") to 1, picked to shut)
            }
        }
    }

    @Test fun aDisabledRowsMarkAndItsIconAreTheDisabledGrey() {
        for (dark in listOf(false, true)) for (index in 0..3) {
            var grey = Color.Unspecified
            fun row(enabled: Boolean): Pair<PartDrawing, Rect> {
                val (type, item) = rows(enabled)[index]
                val drawing = paparazzi.drawPart(frames, dark) {
                    grey = KozmosDisabled.Ink
                    Column(Modifier.width(140.dp)) { KozmosMenuItems(KozmosMenuContent(items = listOf(item), contentType = type), {}, {}) }
                }
                val words = drawing.boxOf(drawing.tree.unmerged.first { "Row" in it.texts })
                val beside = if (type == KozmosMenuContentType.Checkbox || type == KozmosMenuContentType.Radio) Rect(4f, 8f, 26f, 40f) else Rect(112f, 8f, 136f, 40f)
                assertTrue("dark $dark, $type: the words are clear of it", !words.overlaps(beside))
                return drawing to beside
            }
            val (off, at) = row(false)
            assertTrue("dark $dark, row $index: something is drawn there", off.extent(at) != null)
            val disabled = DrawnPixels.hex(grey.toArgb())
            assertEquals("dark $dark, row $index", disabled, DrawnPixels.hex(off.farthest(at, off.page)))
            val (on, _) = row(true)
            assertTrue("dark $dark, row $index: one that can be picked is not grey", DrawnPixels.hex(on.farthest(at, on.page)) != disabled)
        }
    }

    private fun starts(direction: LayoutDirection, content: KozmosMenuContent): Map<String, Float> {
        val drawing = paparazzi.drawPart(frames, zoom = 1f) {
            CompositionLocalProvider(LocalLayoutDirection provides direction) { Column(Modifier.width(240.dp)) { KozmosMenuItems(content, {}, {}) } }
        }
        return listOf("Label", "Row", "Inset").mapNotNull { word ->
            val node = drawing.tree.unmerged.firstOrNull { word in it.texts } ?: return@mapNotNull null
            val box = drawing.boxOf(node)
            word to (if (direction == LayoutDirection.Ltr) box.left else 240 - box.right)
        }.toMap()
    }

    @Test fun insetWordsStartWhereATickedRowsDo() {
        for (direction in LayoutDirection.entries) {
            val items = listOf(KozmosMenuItem("Row"), KozmosMenuItem("Inset", inset = true))
            fun held(content: KozmosMenuContent, want: Map<String, Float>) {
                val got = starts(direction, content)
                assertEquals("$direction, ${content.contentType}", want.keys, got.keys)
                for ((word, at) in want) assertEquals("$direction, ${content.contentType}: $word", at, got.getValue(word), 0.6f)
            }
            held(KozmosMenuContent("Label", items), mapOf("Label" to 8f, "Row" to 8f, "Inset" to 32f))
            held(KozmosMenuContent("Label", items, KozmosMenuContentType.Submenu, labelInset = true), mapOf("Label" to 32f, "Row" to 8f, "Inset" to 32f))
            held(KozmosMenuContent("Label", items, KozmosMenuContentType.Checkbox, labelInset = true), mapOf("Label" to 32f, "Row" to 32f, "Inset" to 32f))
        }
    }
}
