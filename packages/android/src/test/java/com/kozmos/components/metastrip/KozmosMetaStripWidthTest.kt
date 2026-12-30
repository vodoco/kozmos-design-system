package com.kozmos.components.metastrip

import androidx.compose.foundation.layout.width
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawPart
import com.kozmos.components.pixelsPaparazzi
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** The facts share a strip with room to spare, as the web's do, and scroll when it has none. */
class KozmosMetaStripWidthTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private fun tiles(width: Int, values: List<String>, rtl: Boolean = false): List<Rect> {
        val strip = paparazzi.drawPart(frames, zoom = 1f) {
            CompositionLocalProvider(LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr) {
                KozmosMetaStrip(values.map { KozmosMetaStripItem("Fact", it, true) }, Modifier.width(width.dp))
            }
        }
        // What TalkBack reads stands inside the tile's own 16 at each side.
        return values.map { value -> strip.boxOf(strip.tree.merged.first { it.description == "Fact: $value" }).let { Rect(it.left - 16f, it.top, it.right + 16f, it.bottom) } }
    }

    @Test fun twoFactsShareTheStripBetweenThem() {
        for (rtl in listOf(false, true)) {
            val (first, second) = tiles(297, listOf("4.5", "4 min"), rtl)
            assertEquals("the first, right to left $rtl", 148f, first.width, 0.6f)
            assertEquals("the second, right to left $rtl", 148f, second.width, 0.6f)
            assertEquals("the line between, right to left $rtl", 1f, if (rtl) first.left - second.right else second.left - first.right, 0.6f)
            assertEquals("from end to end", 297f, maxOf(first.right, second.right) - minOf(first.left, second.left), 0.6f)
            assertTrue("the first is at the start, right to left $rtl", if (rtl) first.left > second.left else first.left < second.left)
        }
    }

    @Test fun aLongFactKeepsItsWordsOnALineAndTheOtherTakesTheRest() {
        val (long, short) = tiles(310, listOf("Open until midnight", "4.5"))
        assertTrue("the long one, ${long.width}", long.width > 156f)
        assertEquals("the short one", 310f - 1f - long.width, short.width, 0.6f)
        assertTrue("the short one has some of the rest, ${short.width}", short.width > 129f)
        assertEquals("from end to end", 310f, short.right - long.left, 0.6f)
    }

    @Test fun factsWithNoRoomToShareKeepTheirWidthAndScroll() {
        val all = tiles(296, listOf("4.5", "4 min", "210 m"))
        assertEquals(listOf(128f, 128f, 128f), all.map { it.width })
        assertEquals("the third runs off the end", 386f, all.last().right - all.first().left, 0.6f)
    }
}
