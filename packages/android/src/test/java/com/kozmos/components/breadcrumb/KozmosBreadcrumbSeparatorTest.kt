package com.kozmos.components.breadcrumb

import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.Text
import androidx.compose.ui.graphics.toArgb
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawPart
import com.kozmos.components.icon.KozmosIcon
import com.kozmos.components.icon.KozmosIconSize
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** GAP-410: a separator of the product's own between two crumbs. */
class KozmosBreadcrumbSeparatorTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val trail = listOf("Home", "Level 1", "Gate B14")

    @Test fun theProductsSeparatorIsDrawnBetweenTheNamesAndNotRead() {
        for (dark in listOf(false, true)) {
            var drawnTimes = 0
            var ink = 0
            var muted = 0
            val crumbs = paparazzi.drawPart(frames, dark, zoom = 1f) {
                muted = KozmosThemeTokens.primitivesColorsForeground400.toArgb()
                KozmosBreadcrumb(trail, {}, separator = { drawnTimes++; ink = LocalContentColor.current.toArgb(); Text("/") })
            }
            assertEquals("between names alone", 2, drawnTimes)
            assertEquals("muted, dark $dark", muted, ink)
            assertEquals("the names are all that is read", trail, crumbs.tree.merged.mapNotNull { it.words })
            // Between the first two names, clear of both.
            val (home, level) = listOf("Home", "Level 1").map { name -> crumbs.boxOf(crumbs.tree.unmerged.last { it.texts == listOf(name) }) }
            val gap = androidx.compose.ui.geometry.Rect(home.right, home.top, level.left, home.bottom)
            val mark = crumbs.extent(gap)!!
            assertTrue("8 from the name before it: $mark in $gap", mark.left - gap.left >= 7.5f)
            assertTrue("8 from the name after it: $mark in $gap", gap.right - mark.right >= 7.5f)
        }
    }

    @Test fun aKozmosIconTakesTheChevronsSizeAndColour() {
        for (size in KozmosIconSize.entries) {
            var muted = 0
            val crumbs = paparazzi.drawPart(frames, zoom = 1f) {
                muted = KozmosThemeTokens.primitivesColorsForeground400.toArgb()
                KozmosBreadcrumb(trail, {}, separator = { KozmosIcon("arrow-right", size = size) })
            }
            val (home, level) = listOf("Home", "Level 1").map { name -> crumbs.boxOf(crumbs.tree.unmerged.last { it.texts == listOf(name) }) }
            assertEquals("8, the chevron's 14 and 8, asked for at $size", 30f, level.left - home.right, 1f)
            val gap = androidx.compose.ui.geometry.Rect(home.right, home.top, level.left, home.bottom)
            assertTrue("muted, at $size", crumbs.count(muted, gap) > 0)
        }
    }

    @Test fun withNoneItIsTheChevronItWas() {
        val crumbs = paparazzi.drawPart(frames) { KozmosBreadcrumb(trail, {}) }
        val (home, level) = listOf("Home", "Level 1").map { name -> crumbs.boxOf(crumbs.tree.unmerged.last { it.texts == listOf(name) }) }
        assertEquals("8, the 14 of the chevron and 8", 30f, level.left - home.right, 1f)
    }
}
