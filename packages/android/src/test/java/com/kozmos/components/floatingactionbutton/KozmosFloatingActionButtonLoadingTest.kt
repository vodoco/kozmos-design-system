package com.kozmos.components.floatingactionbutton

import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.button.KozmosButtonEmotion
import com.kozmos.components.drawPart
import com.kozmos.components.live
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** GAP-426: React's FloatingActionButton `emotion` and `isLoading`. */
class KozmosFloatingActionButtonLoadingTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** The fill, read near the top of the circle, over the mark. */
    private fun fill(dark: Boolean, expected: @Composable () -> Color, button: @Composable () -> Unit) {
        var want = 0
        val drawn = paparazzi.drawPart(frames, dark) { want = expected().toArgb(); button() }
        val box = drawn.boxOf(drawn.tree.merged.single { it.click != null })
        val got = drawn.at(box.center.x, box.center.y - 20f)
        assertTrue("dark $dark: ${DrawnPixels.hex(got)}, not ${DrawnPixels.hex(want)}", DrawnPixels.matches(got, want))
    }

    @Test fun theEmotionDecidesTheFillOverTheVariant() {
        for (dark in listOf(false, true)) {
            fill(dark, { KozmosThemeTokens.componentsPrimaryButtonsDangerButtonBackgroundIdle }) {
                KozmosFloatingActionButton({}, variant = KozmosFloatingActionButtonVariant.Secondary, emotion = KozmosButtonEmotion.Danger)
            }
            fill(dark, { KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle }) { KozmosFloatingActionButton({}) }
        }
    }

    @Test fun loadingItKeepsItsFillAndTakesNoPress() {
        for (dark in listOf(false, true)) fill(dark, { KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle }) {
            KozmosFloatingActionButton({}, isLoading = true)
        }
        var pressed = 0
        paparazzi.live(content = {
            KozmosMaterialTheme { KozmosFloatingActionButton({ pressed++ }, contentDescription = "Add place", isLoading = true, loadingLabel = "Chargement") }
        }) {
            val button = read().merged.single { it.description == "Add place" }
            assertEquals("Chargement", button.stateDescription)
            assertEquals(false, button.enabled)
        }
        paparazzi.live(content = { KozmosMaterialTheme { KozmosFloatingActionButton({ pressed++ }, contentDescription = "Add place") } }) {
            val button = read().merged.single { it.description == "Add place" }
            assertEquals("no state unless it loads", null, button.stateDescription)
            button.click!!()
            assertEquals(1, pressed)
        }
    }

    /** 16 across, where the icon is 24. */
    @Test fun aSpinnerStandsInTheIconsPlace() {
        var ink = 0
        fun mark(loading: Boolean) = paparazzi.drawPart(frames) {
            ink = KozmosThemeTokens.componentsPrimaryButtonsThemedButtonForegroundContentIdle.toArgb()
            KozmosFloatingActionButton({}, isLoading = loading)
        }.let { drawn ->
            val box = drawn.boxOf(drawn.tree.merged.single { it.click != null })
            drawn.extent(box.deflate(14f)) { DrawnPixels.matches(it, ink, 40) }!!
        }
        assertTrue("the spinner is ${mark(true)}", mark(true).height in 6f..16.6f)
        assertTrue("differs from the plus, ${mark(false)}", mark(false) != mark(true))
    }
}
