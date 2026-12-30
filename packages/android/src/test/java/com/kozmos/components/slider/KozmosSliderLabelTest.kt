package com.kozmos.components.slider

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.dp
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.Press
import com.kozmos.components.colorpicker.KozmosColorPicker
import com.kozmos.components.drawPart
import com.kozmos.components.live
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.press
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * A slider is as tall as its thumb, 20, so its label stands 6 above the thumb,
 * as every field's stands 6 above its field: Material's took 48, and the label
 * was 20 away. What answers a finger is still 48, over the label, which takes
 * no press, and into the room below.
 */
class KozmosSliderLabelTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** From the foot of a label's line to the top of the thumb under it, as drawn. */
    private fun gap(label: String, dark: Boolean, content: @Composable () -> Unit): Float {
        val drawn = paparazzi.drawPart(frames, dark, zoom = 1f) { content() }
        val words = drawn.boxOf(drawn.tree.unmerged.first { it.texts == listOf(label) })
        // Under the words and inside the panel's line, down to before the next label: the track and, taller, the thumb.
        val thumb = checkNotNull(drawn.extent(Rect(4f, words.bottom + 1f, 324f, words.bottom + 36f)))
        return thumb.top - words.bottom
    }

    @Test fun aSlidersLabelStandsSixAboveItsThumb() {
        val gaps = linkedMapOf<String, Float>()
        for (dark in listOf(false, true)) {
            val theme = if (dark) "dark" else "light"
            gaps["Slider, $theme"] = gap("Volume", dark) { KozmosSlider(40f, {}, valueRange = 0f..100f, label = "Volume") }
            gaps["Slider with its readout, $theme"] =
                gap("Volume", dark) { KozmosSlider(40f, {}, valueRange = 0f..100f, label = "Volume", showValue = true) }
            for (label in listOf("Hue", "Opacity")) {
                gaps["ColorPicker's $label, $theme"] =
                    gap(label, dark) { KozmosColorPicker("#1051E8", {}, alpha = 50f, defaultExpanded = true) }
            }
        }
        println("from a slider's label to its thumb: $gaps")
        assertEquals(emptyMap<String, Float>(), gaps.filterValues { !PartDrawing.near(6f, it, 0.9f) })
    }

    /** 20 is the readout's line and the thumb: neither makes the other's row taller. */
    @Test fun aSlidersRowIsAsTallAsItsThumb() {
        val heights = linkedMapOf<String, Float>()
        fun measure(name: String, content: @Composable () -> Unit) {
            paparazzi.drawPart(frames, zoom = 1f) {
                val density = LocalDensity.current.density
                Box(Modifier.onGloballyPositioned { heights[name] = it.size.height / density }) { content() }
            }
        }
        measure("a slider") { KozmosSlider(40f, {}, valueRange = 0f..100f) }
        measure("with its readout") { KozmosSlider(40f, {}, valueRange = 0f..100f, showValue = true) }
        measure("with its label too") { KozmosSlider(40f, {}, valueRange = 0f..100f, showValue = true, label = "Volume") }
        val expected = mapOf("a slider" to 20f, "with its readout" to 20f, "with its label too" to 46f)
        println("a slider's height: $heights")
        assertEquals(expected.keys, heights.keys)
        assertEquals(emptyMap<String, Float>(), heights.filter { (name, height) -> !PartDrawing.near(expected.getValue(name), height, 0.5f) })
    }

    /** By a pointer Compose does not widen, so the press reaches the slider only where its own box is, and by a finger. */
    @Test fun aPressTwentyFromTheThumbsMiddleMovesIt() {
        val wrong = mutableListOf<String>()
        for (how in Press.values()) for (away in listOf(-20f, 0f, 20f)) {
            var moved: Float? = null
            var density = 1f
            paparazzi.live(content = {
                density = LocalDensity.current.density
                KozmosMaterialTheme {
                    Box(Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground0).padding(40.dp)) {
                        KozmosSlider(20f, { moved = it }, valueRange = 0f..100f, label = "Volume")
                    }
                }
            }) {
                val slider = read().merged.single { it.progressRange != null }.frame
                assertTrue("the slider's own box, ${slider.height / density}", slider.height / density >= 44f)
                press(Offset(slider.left + slider.width * 0.75f, slider.center.y + away * density), how)
                frames(2)
            }
            if (moved == null || !PartDrawing.near(75f, moved ?: 0f, 3f)) wrong += "$how, $away from the thumb's middle: moved to $moved"
        }
        assertEquals(emptyList<String>(), wrong)
    }
}
