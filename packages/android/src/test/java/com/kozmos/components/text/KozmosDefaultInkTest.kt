package com.kozmos.components.text

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawn
import com.kozmos.components.heading.KozmosHeading
import com.kozmos.components.heading.KozmosHeadingLevel
import com.kozmos.components.input.KozmosInput
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosColors
import com.kozmos.tokens.KozmosColorsDark
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import kotlin.math.abs

/**
 * Decision 284 (the owner's ruling of 20 Dec 2026; GAP-520): the default
 * ink is foreground/0, black in light and white in dark, as React's
 * `text-foreground`, Text's default (`.kozmos-text-default`) and a field's
 * label (`.kozmos-field-label`) draw it. Compose's KozmosHeading and
 * KozmosInput's label drew foreground/100 (#17191c and #e8e6e3), and
 * KozmosText the content colour around it, Compose's black, in dark too.
 *
 * Each part is drawn on the page, background/0, inside the Kozmos theme, and
 * again with its words as spaces, which lay out as they do and draw nothing,
 * so the pixels that differ are its glyphs. Their core, the pixel furthest in
 * lightness from what lies behind it, is the words' colour as drawn, and it
 * must be React's foreground/0, the token, light and dark.
 */
class KozmosDefaultInkTest {
    private val frames = KeptFrames()

    @get:Rule
    val paparazzi = pixelsPaparazzi(frames)

    private val words = "Floor plan"

    private fun draw(dark: Boolean, text: String, part: @Composable (String) -> Unit): DrawnPixels =
        paparazzi.drawn(frames) {
            CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark) {
                KozmosMaterialTheme {
                    Box(Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground0).padding(16.dp)) {
                        Box(Modifier.width(320.dp)) { part(text) }
                    }
                }
            }
        }

    /** The words' colour at their glyphs' core, and how many pixels differ; null if none do. */
    private fun core(dark: Boolean, part: @Composable (String) -> Unit): Pair<Int, Int>? {
        val drawn = draw(dark, words, part)
        val blank = draw(dark, " ".repeat(words.length), part)
        var best: Int? = null
        var bestAway = 0
        var glyphs = 0
        for (y in 0 until drawn.height) for (x in 0 until drawn.width) {
            val (a, b) = drawn.argb(x, y) to blank.argb(x, y)
            val away = abs(DrawnPixels.lightness(a) - DrawnPixels.lightness(b))
            if (away <= 72) continue
            glyphs++
            if (best == null || away > bestAway) {
                best = a
                bestAway = away
            }
        }
        return best?.let { it to glyphs }
    }

    private fun assertDrawsForeground0(name: String, part: @Composable (String) -> Unit) {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            val mode = if (dark) "dark" else "light"
            val ink = (if (dark) KozmosColorsDark.primitivesColorsForeground0 else KozmosColors.primitivesColorsForeground0).toArgb()
            val read = core(dark, part)
            if (read == null) {
                wrong += "$name, $mode: drew no words"
                continue
            }
            val (drawn, glyphs) = read
            if (glyphs < 20 || !DrawnPixels.matches(drawn, ink, 2)) {
                wrong += "$name, $mode: its words are ${DrawnPixels.hex(drawn)} over $glyphs pixels, " +
                    "not React's foreground/0 ${DrawnPixels.hex(ink)}"
            }
        }
        assertEquals("$name's default ink, as drawn", emptyList<String>(), wrong)
    }

    @Test fun theDefaultTextIsForeground0() = assertDrawsForeground0("KozmosText") { KozmosText(it) }

    @Test fun theDefaultHeadingIsForeground0() =
        assertDrawsForeground0("KozmosHeading") { KozmosHeading(it, level = KozmosHeadingLevel.H2) }

    @Test fun aFieldsLabelIsForeground0() =
        assertDrawsForeground0("KozmosInput's label") { KozmosInput(value = "", onValueChange = {}, label = it) }
}
