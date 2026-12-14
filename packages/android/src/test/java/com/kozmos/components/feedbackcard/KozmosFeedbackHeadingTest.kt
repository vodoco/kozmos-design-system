package com.kozmos.components.feedbackcard

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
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
 * FeedbackCard's two headings, the question and the thanks, are
 * foreground/0, as React's `text-foreground` and Figma's are. Compose drew
 * both in foreground/100 until 13 Dec 2026.
 *
 * Each heading is found by its absence: drawn again with its words as
 * spaces, which lay out as they do and draw nothing, so the pixels that
 * differ are its glyphs. A glyph's core is the words' own colour, so a
 * heading in foreground/0 draws pixels of it, where one in foreground/100
 * (#17191C in light, #E8E6E3 in dark) draws none.
 */
class KozmosFeedbackHeadingTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** The theme's foreground/0, as 0xAARRGGBB, read as the card reads it. */
    private var foreground = 0

    /** The pixels [words] draws in [content], each as 0xAARRGGBB. */
    private fun glyphs(dark: Boolean, words: String, content: @Composable (String) -> Unit): List<Int> {
        fun draw(text: String) = paparazzi.drawn(frames) {
            CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark) {
                KozmosMaterialTheme {
                    foreground = KozmosThemeTokens.primitivesColorsForeground0.toArgb()
                    Box(Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground0).padding(16.dp)) {
                        content(text)
                    }
                }
            }
        }
        val drawn = draw(words)
        val blank = draw(" ".repeat(words.length))
        assertEquals("the words as spaces lay out as the words do", drawn.width to drawn.height, blank.width to blank.height)
        val found = mutableListOf<Int>()
        for (y in 0 until drawn.height) for (x in 0 until drawn.width) {
            val argb = drawn.argb(x, y)
            if (argb != blank.argb(x, y)) found += argb
        }
        return found
    }

    @Test fun theQuestionAndTheThanksAreForegroundZero() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            val theme = if (dark) "dark" else "light"
            val headings = listOf(
                "the question" to glyphs(dark, "Rate your experience") { KozmosFeedbackCard(title = it) },
                "the thanks" to glyphs(dark, "Thank you for the feedback!") {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) { KozmosFeedbackThanks(it) }
                },
            )
            for ((name, pixels) in headings) {
                val core = pixels.count { DrawnPixels.matches(it, foreground, 2) }
                if (pixels.size < 200) wrong += "$theme $name: ${pixels.size} pixels drawn, too few to be its words"
                if (core < 20) wrong += "$theme $name: $core of its ${pixels.size} pixels are foreground/0 ${DrawnPixels.hex(foreground)}"
            }
        }
        assertEquals("a FeedbackCard heading that is not React's foreground/0", emptyList<String>(), wrong)
    }
}
