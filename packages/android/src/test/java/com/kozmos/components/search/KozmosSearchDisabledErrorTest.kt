package com.kozmos.components.search

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawn
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * A disabled Search in error keeps its danger/600 edge, as SwiftUI's Search
 * does, and as Compose's Input keeps its edge: its label and its message are
 * foreground/500 disabled, so the edge is what says it is in error. Compose's
 * Search set no disabled edge, and Material drew its grey outline: nothing
 * said the field was in error.
 */
class KozmosSearchDisabledErrorTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** The pixels of danger/600 a Search draws, disabled, in error or not. */
    private fun dangerEdge(dark: Boolean, inError: Boolean): Int {
        var edge = 0
        val drawn = paparazzi.drawn(frames) {
            CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark) {
                KozmosMaterialTheme {
                    edge = KozmosThemeTokens.primitivesColorsEmotionalDanger600.toArgb()
                    Box(Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground0)) {
                        Box(Modifier.padding(16.dp).width(320.dp)) {
                            KozmosSearch(
                                value = "Gate 99",
                                onValueChange = {},
                                label = "Destination",
                                enabled = false,
                                errorMessage = if (inError) "No place matches." else null
                            )
                        }
                    }
                }
            }
        }
        var n = 0
        for (y in 0 until drawn.height) for (x in 0 until drawn.width) if (DrawnPixels.matches(drawn.argb(x, y), edge, 6)) n++
        return n
    }

    @Test fun aDisabledSearchInErrorKeepsItsDangerEdge() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            val theme = if (dark) "dark" else "light"
            // A 320 by 56dp outline, 1dp wide, is some 750dp of edge.
            val inError = dangerEdge(dark, inError = true)
            if (inError < 400) wrong += "$theme: $inError pixels of danger/600, disabled in error"
            val atRest = dangerEdge(dark, inError = false)
            if (atRest > 3) wrong += "$theme: $atRest pixels of danger/600, disabled at rest"
        }
        assertEquals("a disabled Search's edge", emptyList<String>(), wrong)
    }
}
