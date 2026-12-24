package com.kozmos.components.iconbutton

import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.toArgb
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawPart
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/** The line round an outline icon button, at rest and loading, in light and dark. */
class KozmosIconButtonEdgeTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val states: List<Pair<String, @Composable () -> Unit>> = listOf(
        "at rest" to { KozmosIconButton(KozmosPointrIcons.XClose, onClick = {}, contentDescription = "Close", variant = KozmosIconButtonVariant.Outline) },
        "loading" to { KozmosIconButton(KozmosPointrIcons.XClose, onClick = {}, contentDescription = "Close", variant = KozmosIconButtonVariant.Outline, isLoading = true) }
    )

    /**
     * React's and Figma's: the edge is the glyph's own ink. Material's outline
     * takes the content colour round the button, so the edge was black, and on
     * a dark page there was none to see.
     */
    @Test fun anOutlinesEdgeIsItsGlyphsInk() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) for ((state, button) in states) {
            var ink = 0
            val drawn = paparazzi.drawPart(frames, dark) {
                ink = KozmosThemeTokens.componentsSecondaryButtonsThemedButtonForegroundContentIdle.toArgb()
                button()
            }
            // Halfway down the 44 circle's start edge.
            val edge = drawn.at(0.5f, 22f)
            if (!DrawnPixels.matches(edge, ink, 12)) {
                wrong += "${if (dark) "dark" else "light"}, $state: ${DrawnPixels.hex(edge)}, not ${DrawnPixels.hex(ink)}"
            }
        }
        assertEquals(emptyList<String>(), wrong)
    }
}
