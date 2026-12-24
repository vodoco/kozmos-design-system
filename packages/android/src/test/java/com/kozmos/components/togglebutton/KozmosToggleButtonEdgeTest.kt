package com.kozmos.components.togglebutton

import androidx.compose.runtime.Composable
import androidx.compose.ui.geometry.Rect
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawPart
import com.kozmos.components.pixelsPaparazzi
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * The toggle's line is on its own edge, at its own height: put on a Material
 * surface's modifier it ran round the 48 touch target, with the page showing
 * between it and the fill.
 */
class KozmosToggleButtonEdgeTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val toggles: List<Pair<String, @Composable (KozmosToggleButtonSize) -> Unit>> = listOf(
        "outline, off" to { KozmosToggleButton(false, {}, label = "Bold", variant = KozmosToggleButtonVariant.Outline, size = it) },
        "outline, on" to { KozmosToggleButton(true, {}, label = "Bold", variant = KozmosToggleButtonVariant.Outline, size = it) },
        "mixed" to { KozmosToggleButton(false, {}, label = "Bold", mixed = true, size = it) },
        "outline, mixed" to { KozmosToggleButton(false, {}, label = "Bold", mixed = true, variant = KozmosToggleButtonVariant.Outline, size = it) }
    )

    @Test fun theLineIsAsTallAsTheToggle() {
        val heights = mapOf(KozmosToggleButtonSize.Small to 32f, KozmosToggleButtonSize.Default to 36f)
        val wrong = mutableListOf<String>()
        for ((size, height) in heights) for ((name, toggle) in toggles) {
            val box = checkNotNull(paparazzi.drawPart(frames) { toggle(size) }.extent()) { "$name drew nothing" }
            if (kotlin.math.abs(box.height - height) > 1f) wrong += "$size, $name: ${box.height} tall, not $height"
        }
        assertEquals(emptyList<String>(), wrong)
    }

    @Test fun nothingOfThePageShowsBetweenTheLineAndTheFill() {
        val wrong = mutableListOf<String>()
        for (size in KozmosToggleButtonSize.entries) for ((name, toggle) in toggles.drop(1)) {
            val drawn = paparazzi.drawPart(frames) { toggle(size) }
            val box = checkNotNull(drawn.extent())
            // Down the start padding, clear of the words and of the round corners.
            val strip = Rect(box.left + 10f, box.top + 3f, box.left + 11f, box.bottom - 3f)
            val page = drawn.count(drawn.page, strip, tolerance = 2)
            if (page > 0) wrong += "$size, $name: $page of the page's pixels"
        }
        assertEquals(emptyList<String>(), wrong)
    }
}
