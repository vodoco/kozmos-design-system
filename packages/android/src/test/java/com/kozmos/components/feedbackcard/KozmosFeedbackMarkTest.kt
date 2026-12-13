package com.kozmos.components.feedbackcard

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.layout.onGloballyPositioned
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
 * FeedbackCard's thanks mark, as React's (the status colour audit of 13 Dec
 * 2026, item 9): a check in the success text role on a 48dp disc of success
 * 800 at 10 %, React's `bg-success/10 text-success-text`. Compose drew the
 * check alone, with no disc.
 */
class KozmosFeedbackMarkTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    @Test fun theMarkIsACheckInTheSuccessRoleOnASuccessDiscAtATenth() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            val theme = if (dark) "dark" else "light"
            var role = 0
            var size = 0
            var pixelsPerDp = 0f
            val drawn = paparazzi.drawn(frames) {
                CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark) {
                    KozmosMaterialTheme {
                        role = KozmosThemeTokens.semanticsEmotionSuccessText.toArgb()
                        Box(Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground0)) {
                            // The disc's colour, as Compose composites it, at the top left.
                            Box(Modifier.size(8.dp).background(KozmosThemeTokens.primitivesColorsEmotionalSuccess800.copy(alpha = 0.1f)))
                            Box(Modifier.padding(top = 20.dp).onGloballyPositioned { size = it.size.width; pixelsPerDp = it.size.width / 48f }) {
                                KozmosFeedbackMark()
                            }
                        }
                    }
                }
            }
            val tenth = drawn.argb(2, 2)
            val below = 14 * drawn.width / 360
            var disc = 0
            var check = 0
            for (y in below until drawn.height) for (x in 0 until drawn.width) {
                val argb = drawn.argb(x, y)
                if (DrawnPixels.matches(argb, tenth, 3)) disc++
                if (DrawnPixels.matches(argb, role, 12)) check++
            }
            if (disc < 500) wrong += "$theme: $disc pixels of success 800 at a tenth ${DrawnPixels.hex(tenth)}, its disc"
            if (check < 30) wrong += "$theme: $check pixels of the success text role ${DrawnPixels.hex(role)}, its check"
            if (pixelsPerDp <= 0f) wrong += "$theme: nothing drawn ($size px)"
        }
        assertEquals("a thanks mark that is not React's", emptyList<String>(), wrong)
    }
}
