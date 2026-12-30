package com.kozmos.components.bottomnavigation

import androidx.compose.ui.semantics.Role
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawPart
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.pixelsPaparazzi
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/** GAP-408: React's `inset`, 8 between the bar's line and its places. */
class KozmosBottomNavigationInsetTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private fun tiles(inset: Boolean?): List<Float> {
        val items = listOf("Map", "Saved").map { KozmosBottomNavigationItem(it, KozmosPointrIcons.Check, it) }
        val bar = paparazzi.drawPart(frames, zoom = 1f) {
            if (inset == null) KozmosBottomNavigation(items, "Map", {}) else KozmosBottomNavigation(items, "Map", {}, inset = inset)
        }
        return bar.tree.merged.filter { it.role == Role.Tab }.map { bar.boxOf(it).top }
    }

    @Test fun thePlacesStandEightUnderTheLine() = tiles(true).zip(tiles(false)).forEach { (with, without) -> assertEquals(8f, with - without, 0.3f) }

    @Test fun unlessAskedTheyMeetItAsTheyDid() = assertEquals(tiles(false), tiles(null))
}
