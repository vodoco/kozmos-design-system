package com.kozmos.components.textarea

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawPart
import com.kozmos.components.pixelsPaparazzi
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** GAP-398: a text area is 80 tall, as React's, and grows with its lines, never with what holds it. */
class KozmosTextareaHeightTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** How tall the drawn box is, in dp, in a page 500 tall. */
    private fun tall(words: String, text: Float = 1f, minLines: Int = 3): Float =
        checkNotNull(paparazzi.drawPart(frames, zoom = 1f) {
            CompositionLocalProvider(LocalDensity provides Density(LocalDensity.current.density, text)) {
                Column(Modifier.fillMaxSize()) { Box(Modifier.height(500.dp)) { KozmosTextarea(words, {}, minLines = minLines) } }
            }
        }.extent()).height

    @Test fun anEmptyOneIsEightyAndItGrowsWithItsLines() {
        fun lines(count: Int) = List(count) { "Gate" }.joinToString("\n")
        for ((words, height) in listOf("" to 80f, lines(1) to 80f, lines(3) to 80f, lines(4) to 98f, lines(5) to 118f)) {
            assertEquals("${words.lines().size} lines", height, tall(words), 0.75f)
        }
        assertEquals("one line asked for", 80f, tall("Gate", minLines = 1), 0.75f)
        assertTrue("and with the reader's text size", tall(lines(3), text = 2f) > 120f)
    }
}
