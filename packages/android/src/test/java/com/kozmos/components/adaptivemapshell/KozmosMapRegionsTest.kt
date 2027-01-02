package com.kozmos.components.adaptivemapshell

import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.DpRect
import androidx.compose.ui.unit.dp
import com.kozmos.contracts.KozmosMapCollisionInsets
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** Which region of the shell the map and its panel take: React's `resolveAdaptiveMapLayout` (GAP-404). */
class KozmosMapRegionsTest {
    private fun at(left: Int, top: Int, width: Int, height: Int) = DpRect(left.dp, top.dp, (left + width).dp, (top + height).dp)

    private fun regions(
        width: Int, height: Int,
        vararg usable: DpRect,
        strip: KozmosMapCollisionInsets = KozmosMapCollisionInsets.Zero,
        panel: Boolean = true,
        presentation: KozmosMapPanelPresentation = KozmosMapPanelPresentation.Auto,
        panelRight: Boolean = false
    ) = kozmosMapRegions(width.dp, height.dp, strip.strip(), usable.toList().ifEmpty { null }, panel, presentation, panelRight)

    @Test fun withNoneNamedItIsWhatTheStripLeaves() {
        assertEquals(KozmosMapRegions(at(0, 0, 390, 800), null, beside = false), regions(390, 800))
        assertEquals(KozmosMapRegions(at(10, 20, 340, 740), null, beside = false), regions(390, 800, strip = KozmosMapCollisionInsets(20.0, 40.0, 40.0, 10.0)))
        // A tablet's panel is a sheet too (decision 337). With none its map says so, by the width that is left and not the shell's.
        assertTrue(!regions(1194, 834).beside)
        assertTrue(regions(720, 800, panel = false).beside)
        assertTrue(!regions(730, 800, strip = KozmosMapCollisionInsets(left = 20.0), panel = false).beside)
        // More than there is leaves nothing, and what is no length takes nothing.
        assertTrue(regions(390, 800, strip = KozmosMapCollisionInsets(top = 900.0)).none)
        assertEquals(at(0, 0, 390, 800), regions(390, 800, strip = KozmosMapCollisionInsets(Double.NaN, -4.0, Double.POSITIVE_INFINITY, -1.0)).map)
    }

    @Test fun oneOverTheOtherTheMapIsTheUpper() {
        val upper = at(0, 0, 700, 380)
        val lower = at(0, 420, 700, 400)
        for (order in listOf(listOf(upper, lower), listOf(lower, upper))) for (right in listOf(true, false)) {
            assertEquals(KozmosMapRegions(upper, lower, beside = true), regions(700, 820, *order.toTypedArray(), panelRight = right))
        }
    }

    @Test fun sideBySideThePanelIsWhereItIsPlaced() {
        val left = at(0, 0, 400, 800)
        val right = at(420, 0, 380, 800)
        assertEquals(KozmosMapRegions(right, left, beside = true), regions(800, 800, left, right))
        assertEquals(KozmosMapRegions(left, right, beside = true), regions(800, 800, left, right, panelRight = true))
    }

    /** The map has the largest alone, where there is no panel, one is asked for over the map, or the second will not do. */
    @Test fun otherwiseTheLargestHasThemBoth() {
        val large = at(0, 0, 500, 800)
        val second = at(520, 0, 280, 800)
        assertEquals(KozmosMapRegions(large, null, beside = false), regions(800, 800, second, large, panel = false))
        assertEquals(KozmosMapRegions(large, null, beside = false), regions(800, 800, second, large, presentation = KozmosMapPanelPresentation.Bottom))
        assertEquals(KozmosMapRegions(large, null, beside = true), regions(800, 800, second, large, presentation = KozmosMapPanelPresentation.Side))
        for (small in listOf(at(520, 0, 239, 800), at(520, 0, 280, 119), at(480, 0, 280, 800))) {
            assertEquals("$small", KozmosMapRegions(large, null, beside = false), regions(800, 800, small, large))
        }
        // Of two as large the upper, and then the left.
        assertEquals(at(0, 0, 400, 100), regions(800, 800, at(400, 0, 400, 100), at(0, 700, 400, 100), at(0, 0, 400, 100), panel = false).map)
    }

    @Test fun aRegionIsCutToTheShellAndWhatIsNoneIsPassedOver() {
        val strip = KozmosMapCollisionInsets(top = 50.0)
        assertEquals(at(0, 50, 390, 350), regions(390, 800, at(-20, 0, 500, 400), strip = strip).map)
        assertTrue(regions(390, 800, at(0, 0, 0, 400), at(400, 0, 100, 100), DpRect(Dp.Unspecified, 0.dp, 100.dp, 100.dp)).none)
        assertTrue(kozmosMapRegions(390.dp, 800.dp, KozmosMapCollisionInsets.Zero.strip(), emptyList(), true, KozmosMapPanelPresentation.Auto, false).none)
    }
}
