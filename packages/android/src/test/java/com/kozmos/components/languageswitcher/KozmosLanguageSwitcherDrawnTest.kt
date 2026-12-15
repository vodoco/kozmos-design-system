package com.kozmos.components.languageswitcher

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.offset
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawn
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import kotlin.math.roundToInt

/**
 * The switcher as it is drawn: dimmed, while unavailable or pending, the
 * whole trigger is drawn at half, its lift with it, as React's trigger at
 * opacity 50 is: the shadow still runs round its corners and under it.
 */
class KozmosLanguageSwitcherDrawnTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    // Two, so the first can change and is drawn undimmed.
    private val languages = listOf(KozmosLanguageOption("en-GB", "English (UK)"), KozmosLanguageOption("de-DE", "Deutsch"))

    @Test fun aDimmedTriggerKeepsItsShadowUncutAtHalfStrength() {
        var density = 0f
        var laidOut = 0
        val drawn = paparazzi.drawn(frames) {
            density = LocalDensity.current.density
            KozmosMaterialTheme {
                Box(Modifier.fillMaxSize().background(Color(0xFFE0E0E0)).onGloballyPositioned { laidOut = it.size.width }) {
                    // Side by side: the shadow's light is over the screen's top
                    // middle, so a lower trigger's shadow falls further.
                    KozmosLanguageSwitcher(languages, "en-GB", onLocaleRequest = {}, modifier = Modifier.offset(16.dp, 200.dp))
                    KozmosLanguageSwitcher(
                        languages, "en-GB", onLocaleRequest = {}, disabled = true, modifier = Modifier.offset(196.dp, 200.dp)
                    )
                }
            }
        }
        // The frame comes scaled down from the screen's pixels: dp to its pixels.
        val scale = density * drawn.width / laidOut
        fun at(x: Float, y: Float) = drawn.argb((x * scale).roundToInt(), (y * scale).roundToInt())
        val ground = DrawnPixels.lightness(at(8f, 8f))
        // 4 under each trigger's 48, 64 in from its start.
        val lifted = DrawnPixels.lightness(at(16f + 64f, 200f + 48f + 4f))
        val dimmed = DrawnPixels.lightness(at(196f + 64f, 200f + 48f + 4f))
        assertTrue("the trigger's shadow shows under it ($lifted on $ground)", lifted < ground - 6)
        assertTrue("dimmed, its shadow still shows under it, not cut at its edge ($dimmed on $ground)", dimmed < ground - 3)
        assertTrue("at about half the strength ($dimmed, $lifted)", dimmed > lifted)
        // Its fill is white at half over the ground, with no shadow showing through it.
        val fill = at(196f + 4f, 200f + 24f)
        assertTrue(
            "the dimmed fill is ${DrawnPixels.hex(fill)}, not white at half over the ground",
            DrawnPixels.matches(fill, 0xFFF0F0F0.toInt(), tolerance = 3)
        )
    }
}
