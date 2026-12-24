package com.kozmos.components.progress

import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.unit.dp
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawPart
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.PartDrawing
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** A bar fills its room and stays inside it, as React's: [KozmosProgress] 8 tall and [KozmosProgressTrack] 6, their ends round. */
class KozmosProgressBoundsTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** [draw] in a room 120 wide. */
    private fun fills(height: Float, draw: @Composable () -> Unit) {
        val drawn = paparazzi.drawPart(frames) { draw() }
        val box = checkNotNull(drawn.extent()) { "nothing was drawn" }
        val room = Rect(0f, 0f, 120f, height)
        assertTrue("drawn in $box, not in $room",
            listOf(box.left to room.left, box.top to room.top, box.right to room.right, box.bottom to room.bottom)
                .all { (drawnAt, meant) -> PartDrawing.near(drawnAt, meant) })
        assertEquals("a corner is round", drawn.page, drawn.at(0.3f, 0.3f))
        assertNotEquals("the end's middle is drawn", drawn.page, drawn.at(0.6f, height / 2))
    }

    @Test fun aBarFillsItsRoom() = fills(8f) { KozmosProgress(progress = 0.4f, modifier = Modifier.width(120.dp)) }

    @Test fun aTrackStaysInsideItsRoom() = fills(6f) {
        KozmosProgressTrack(activeRange = KozmosProgressRange(0f, 1f), value = 0.4f, modifier = Modifier.width(120.dp))
    }
}
