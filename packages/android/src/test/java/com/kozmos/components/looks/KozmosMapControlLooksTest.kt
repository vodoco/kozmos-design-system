package com.kozmos.components.looks

import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.testTag
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.drawPart
import com.kozmos.components.floorselector.KozmosFloorSelector
import com.kozmos.components.floorselector.KozmosFloorSelectorVariant
import com.kozmos.components.mapcontrolsgroup.KozmosMapControlsGroup
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/** The floor lists' and the map controls' faults, each measured against what React draws. */
class KozmosMapControlLooksTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** The two lists: an edge, the container's corner, 4 inside it, and 44 levels at the control's corner. */
    @Test fun aListOfFloorsIsAnEdgedBoxOfFortyFourSquares() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) for (variant in listOf(KozmosFloorSelectorVariant.VerticalList, KozmosFloorSelectorVariant.HorizontalList)) {
            var edge = 0
            val drawn = paparazzi.drawPart(frames, dark) {
                edge = KozmosThemeTokens.semanticsBorderSubtle.toArgb()
                KozmosFloorSelector(listOf("2", "1"), "1", {}, Modifier.testTag("floors"), variant = variant)
            }
            val name = "${if (dark) "dark" else "light"}, $variant"
            val box = drawn.boxOf(drawn.tree.unmerged.first { it.tag == "floors" })
            val levels = drawn.tree.merged.filter { it.click != null }.map { drawn.boxOf(it) }
            // Its side's middle, and its corner: along the diagonal a 20 corner's edge runs from 5.9 to 6.6, a 24 one's from 7.
            if (!DrawnPixels.matches(drawn.at(box.left + 0.5f, box.center.y), edge, 6)) wrong += "$name: no edge"
            if (!DrawnPixels.matches(drawn.at(box.left + 6.2f, box.top + 6.2f), edge, 24)) wrong += "$name: its corner is not the container's"
            if (levels.any { !PartDrawing.near(it.width, 44f) || !PartDrawing.near(it.height, 44f) }) wrong += "$name: its levels are ${levels.map { it.size }}"
            if (!PartDrawing.near(levels.minOf { it.left } - box.left, 4f, 1.1f)) wrong += "$name: ${levels.minOf { it.left } - box.left} inside its box"
        }
        assertEquals(emptyList<String>(), wrong)
    }

    /** A product without zoom gets no zoom, not two buttons that do nothing. */
    @Test fun theZoomPairIsDrawnOnlyWithSomethingToDo() {
        fun controls(content: @Composable () -> Unit) = paparazzi.drawPart(frames, zoom = 1f) { content() }.tree.merged.mapNotNull { if (it.click != null) it.description else null }
        assertEquals(emptyList<String>(), controls { KozmosMapControlsGroup() })
        assertEquals("a compass alone", 1, controls { KozmosMapControlsGroup(onCompassReset = {}) }.size)
        assertEquals(listOf("Zoom in"), controls { KozmosMapControlsGroup(onZoomIn = {}) })
        assertEquals(listOf("Zoom in", "Zoom out"), controls { KozmosMapControlsGroup(onZoomIn = {}, onZoomOut = {}) })
    }
}
