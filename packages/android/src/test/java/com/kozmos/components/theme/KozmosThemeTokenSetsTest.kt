package com.kozmos.components.theme

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.drawn
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.themeprovider.KozmosThemeMode
import com.kozmos.components.themeprovider.KozmosThemeProvider
import com.kozmos.tokens.KozmosColors
import com.kozmos.tokens.KozmosColorsDark
import com.kozmos.tokens.KozmosThemeTokenSets
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * An app's own colours for the palette's, given to the theme provider
 * (GAP-462): what they reach is what an override of the same token reaches on
 * the web.
 */
class KozmosThemeTokenSetsTest {
    private val frames = KeptFrames()

    @get:Rule
    val paparazzi = pixelsPaparazzi(frames)

    private val green = Color(0xFF0B7A5C)
    private val mint = Color(0xFF2FAE86)
    private val brand = KozmosThemeTokenSets(
        light = mapOf(KozmosColors::primitivesColorsTheme500 to green),
        dark = mapOf(KozmosColors::primitivesColorsTheme500 to mint)
    )

    /** What [colours] reads inside a provider given [tokens]. */
    private fun read(
        theme: KozmosThemeMode,
        tokens: KozmosThemeTokenSets?,
        colours: @Composable () -> List<Color>
    ): List<Color> {
        var found = emptyList<Color>()
        paparazzi.drawn(frames) { KozmosThemeProvider(theme = theme, tokens = tokens) { found = colours() } }
        return found
    }

    @Test
    fun aStepReachesTheTokensThatNameItInItsOwnTheme() {
        val colours: @Composable () -> List<Color> = {
            listOf(
                KozmosThemeTokens.primitivesColorsTheme500,
                KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle,
                KozmosThemeTokens.primitivesColorsTheme600
            )
        }
        assertEquals(listOf(green, green, KozmosColors.primitivesColorsTheme600), read(KozmosThemeMode.LIGHT, brand, colours))
        assertEquals(listOf(mint, mint, KozmosColorsDark.primitivesColorsTheme600), read(KozmosThemeMode.DARK, brand, colours))
    }

    @Test
    fun aTokenOfItsOwnStandsOverTheStepItNames() {
        val both = KozmosThemeTokenSets(
            mapOf(
                KozmosColors::primitivesColorsTheme500 to green,
                KozmosColors::componentsPrimaryButtonsThemedButtonBackgroundIdle to mint
            )
        )
        val colours: @Composable () -> List<Color> = {
            listOf(KozmosThemeTokens.primitivesColorsTheme500, KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle)
        }
        assertEquals(listOf(green, mint), read(KozmosThemeMode.LIGHT, both, colours))
        assertEquals("one map is both themes'", listOf(green, mint), read(KozmosThemeMode.DARK, both, colours))
    }

    @Test
    fun materialsOwnRolesFollowThem() {
        val sets = KozmosThemeTokenSets(light = mapOf(KozmosColors::primitivesColorsTheme600 to green))
        assertEquals(listOf(green), read(KozmosThemeMode.LIGHT, sets) { listOf(MaterialTheme.colorScheme.primary) })
    }

    @Test
    fun aProviderInsideTakesBothItsOwnOverTheOneRoundIt() {
        val inner = KozmosThemeTokenSets(mapOf(KozmosColors::primitivesColorsTheme600 to mint))
        var found = emptyList<Color>()
        paparazzi.drawn(frames) {
            KozmosThemeProvider(theme = KozmosThemeMode.LIGHT, tokens = brand) {
                KozmosThemeProvider(theme = KozmosThemeMode.DARK, tokens = inner) {
                    // The other theme's set of the provider round it.
                    found = listOf(KozmosThemeTokens.primitivesColorsTheme500, KozmosThemeTokens.primitivesColorsTheme600)
                }
            }
        }
        assertEquals(listOf(mint, mint), found)
    }

    @Test
    fun withNoneThePaletteIsItsOwn() {
        assertEquals(
            listOf(KozmosColors.primitivesColorsTheme500, KozmosColors.semanticsBorderSubtle),
            read(KozmosThemeMode.LIGHT, null) { listOf(KozmosThemeTokens.primitivesColorsTheme500, KozmosThemeTokens.semanticsBorderSubtle) }
        )
    }

    @Test
    fun aButtonIsDrawnInTheBrand() {
        for ((theme, colour) in listOf(KozmosThemeMode.LIGHT to green, KozmosThemeMode.DARK to mint)) {
            val drawn = paparazzi.drawn(frames) {
                KozmosThemeProvider(theme = theme, tokens = brand) {
                    Box(Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground0).padding(16.dp)) {
                        KozmosButton(onClick = {}) { Text("Book a visit") }
                    }
                }
            }
            var filled = 0
            for (y in 0 until 200) for (x in 0 until 300) if (DrawnPixels.matches(drawn.argb(x, y), colour.toArgb())) filled++
            assertTrue("$theme: $filled pixels of the brand", filled > 2000)
        }
    }
}
