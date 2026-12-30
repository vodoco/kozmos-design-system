package com.kozmos.components.mapoverlay

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawPart
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.contracts.KozmosMapCollisionInsets
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/** What the map draws at its own edges, kept clear of on top of the overlay's 16 (GAP-436). */
class KozmosMapOverlayInsetsTest {
    private val frames = KeptFrames()
    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** Where [width] by 40 of content stands on a map 320 by 200, from the map's own corner. */
    private fun place(position: KozmosOverlayPosition, insets: KozmosMapCollisionInsets?, width: Int = 80, direction: LayoutDirection = LayoutDirection.Ltr): Rect {
        val drawing = paparazzi.drawPart(frames, zoom = 1f) {
            CompositionLocalProvider(LocalLayoutDirection provides direction) {
                Box(Modifier.size(320.dp, 200.dp).testTag("map")) {
                    val content: @androidx.compose.runtime.Composable () -> Unit = { Box(Modifier.width(width.dp).height(40.dp).testTag("over")) }
                    if (insets == null) KozmosMapOverlay(position = position, content = content) else KozmosMapOverlay(position = position, collisionInsets = insets, content = content)
                }
            }
        }
        val map = drawing.boxOf(drawing.tree.unmerged.single { it.tag == "map" })
        return drawing.boxOf(drawing.tree.unmerged.single { it.tag == "over" }).translate(-map.left, -map.top)
    }

    private val insets = KozmosMapCollisionInsets(top = 10.0, right = 20.0, bottom = 30.0, left = 40.0)

    @Test fun eachPhysicalEdgeIsAddedToTheClearanceItKeeps() {
        for (direction in LayoutDirection.values()) {
            assertEquals("$direction, top left", Rect(56f, 26f, 136f, 66f), place(KozmosOverlayPosition.TOP_LEFT, insets, direction = direction))
            assertEquals("$direction, bottom right", Rect(204f, 114f, 284f, 154f), place(KozmosOverlayPosition.BOTTOM_RIGHT, insets, direction = direction))
        }
        // The start is the right right to left, and its own edge's inset with it.
        assertEquals(Rect(204f, 26f, 284f, 66f), place(KozmosOverlayPosition.TOP_START, insets, direction = LayoutDirection.Rtl))
    }

    @Test fun whatIsCentredStaysCentredAndIsNarrowerByBothSides() {
        for (direction in LayoutDirection.values()) {
            assertEquals("$direction, small", Rect(120f, 26f, 200f, 66f), place(KozmosOverlayPosition.TOP_CENTER, insets, direction = direction))
            // 320 less 16 and 16, 40 and 20: 228, on the map's middle.
            assertEquals("$direction, wide", Rect(46f, 114f, 274f, 154f), place(KozmosOverlayPosition.BOTTOM_CENTER, insets, width = 400, direction = direction))
        }
        assertEquals("in a corner, between the two", Rect(56f, 26f, 284f, 66f), place(KozmosOverlayPosition.TOP_LEFT, insets, width = 400))
    }

    @Test fun oneThatIsNoLengthIsNone() {
        val odd = KozmosMapCollisionInsets(top = Double.NaN, right = -8.0, bottom = Double.POSITIVE_INFINITY, left = Double.NEGATIVE_INFINITY)
        for (position in KozmosOverlayPosition.values()) assertEquals("$position", place(position, null, width = 400), place(position, odd, width = 400))
    }

    /** An overlay that names none is 16 from the map's edges, as it was. */
    @Test fun withoutThemItIsWhereItWas() {
        assertEquals(Rect(16f, 16f, 96f, 56f), place(KozmosOverlayPosition.TOP_LEFT, null))
        assertEquals(Rect(224f, 144f, 304f, 184f), place(KozmosOverlayPosition.BOTTOM_RIGHT, null))
        assertEquals(Rect(120f, 144f, 200f, 184f), place(KozmosOverlayPosition.BOTTOM_CENTER, null))
        assertEquals(Rect(16f, 16f, 304f, 56f), place(KozmosOverlayPosition.TOP_CENTER, null, width = 400))
    }
}
