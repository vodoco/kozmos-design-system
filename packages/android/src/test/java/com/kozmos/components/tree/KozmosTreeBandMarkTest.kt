package com.kozmos.components.tree

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.drawPart
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Rule
import org.junit.Test

/**
 * GAP-329: in a divided tree a selected band has a mark at its start, 2 wide
 * in theme 600 at the bleed's edge, the row's 44 and not its line; and no
 * other selected row has one.
 */
class KozmosTreeBandMarkTest {
    private val frames = KeptFrames()
    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val data = listOf(KozmosTreeNode("a", "A"), KozmosTreeNode("b", "B"), KozmosTreeNode("c", "C"))
    private var theme = 0

    /** Where theme 600 is drawn in a tree 16 in from each side of a box 140 wide, its second row selected. */
    private fun mark(divided: Boolean = true, band: Boolean = true, selected: Set<String> = setOf("b"), dark: Boolean = false, rtl: Boolean = false): Rect? {
        val drawn: PartDrawing = paparazzi.drawPart(frames, dark) {
            theme = KozmosThemeTokens.primitivesColorsTheme600.toArgb()
            CompositionLocalProvider(LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr) {
                Box(Modifier.size(140.dp, 160.dp).padding(horizontal = 16.dp)) {
                    KozmosTree(
                        data, divided = divided, bleed = 16.dp, selectedIds = selected,
                        rowFill = if (band) KozmosTreeRowFill.Band else KozmosTreeRowFill.Inset
                    )
                }
            }
        }
        return drawn.extent { com.kozmos.components.DrawnPixels.matches(it, theme, 6) }
    }

    @Test fun aSelectedBandInADividedTreeHasAMarkAtItsStart() {
        for (dark in listOf(false, true)) for (rtl in listOf(false, true)) {
            val on = "dark $dark, rtl $rtl"
            val mark = checkNotNull(mark(dark = dark, rtl = rtl)) { "$on: no mark" }
            assertEquals("$on: 2 wide", 2f, mark.width, 0.5f)
            assertEquals("$on: at the bleed's edge", if (rtl) 138f else 0f, mark.left, 0.5f)
            // The first row and its line are 45.
            assertEquals("$on: from the row's top", 45f, mark.top, 0.5f)
            assertEquals("$on: the row's height, not its line", 44f, mark.height, 0.5f)
        }
    }

    @Test fun everySelectedRowHasOne() {
        assertEquals("two rows, and the line between them", 89f, checkNotNull(mark(selected = setOf("b", "c"))).height, 0.5f)
    }

    @Test fun noOtherTreesRowHasOne() {
        assertNull("not divided", mark(divided = false))
        assertNull("a pill", mark(band = false))
        assertNull("nothing selected", mark(selected = emptySet()))
        assertNotNull("the same reading finds one", mark())
    }
}
