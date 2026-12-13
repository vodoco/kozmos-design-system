package com.kozmos.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.unit.dp
import com.kozmos.components.checkbox.KozmosCheckbox
import com.kozmos.components.radio.KozmosRadioGroupItem
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * A chosen option in error (decision 256, the owner's ruling of 13 Dec
 * 2026), as React draws it.
 *
 * - A Radio's dot is the danger text role, as React's
 *   `aria-checked:text-destructive-text` is: it was danger 600. Its ring
 *   stays danger 600, `border-destructive`.
 * - A checked Checkbox is the theme fill, edge and all, as React's is: its
 *   checked fill and edge win over `border-destructive`.
 *
 * Each is drawn with no label, whose words in error are the danger text role
 * too, light and dark.
 */
class KozmosChoiceInErrorTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private fun count(drawn: DrawnPixels, ink: Int, tolerance: Int = 8): Int {
        var n = 0
        for (y in 0 until drawn.height) for (x in 0 until drawn.width) if (DrawnPixels.matches(drawn.argb(x, y), ink, tolerance)) n++
        return n
    }

    private fun draw(dark: Boolean, colours: List<@Composable () -> Color>, content: @Composable () -> Unit): Pair<DrawnPixels, List<Int>> {
        var resolved = emptyList<Int>()
        val drawn = paparazzi.drawn(frames) {
            CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark) {
                KozmosMaterialTheme {
                    resolved = colours.map { it().toArgb() }
                    Box(Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground0)) {
                        Box(Modifier.padding(16.dp)) { content() }
                    }
                }
            }
        }
        return drawn to resolved
    }

    @Test fun aChosenRadiosDotInErrorIsTheDangerTextRole() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            val theme = if (dark) "dark" else "light"
            val (drawn, inks) = draw(
                dark,
                listOf({ KozmosThemeTokens.semanticsEmotionDangerText }, { KozmosThemeTokens.primitivesColorsEmotionalDanger600 })
            ) { KozmosRadioGroupItem(value = "a", selectedValue = "a", onOptionSelected = {}, error = true) }
            val dot = count(drawn, inks[0])
            if (dot < 20) wrong += "$theme: $dot pixels of the danger text role ${DrawnPixels.hex(inks[0])} in its dot"
            val ring = count(drawn, inks[1])
            if (ring < 20) wrong += "$theme: $ring pixels of danger 600 ${DrawnPixels.hex(inks[1])} in its ring"
        }
        assertEquals("a chosen Radio in error that is not React's", emptyList<String>(), wrong)
    }

    @Test fun aCheckedCheckboxInErrorIsTheThemeFillEdgeAndAll() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            val theme = if (dark) "dark" else "light"
            val colours = listOf<@Composable () -> Color>(
                { KozmosThemeTokens.primitivesColorsEmotionalDanger600 },
                { KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle }
            )
            val (checked, inks) = draw(dark, colours) { KozmosCheckbox(checked = true, onCheckedChange = {}, error = true) }
            val danger = count(checked, inks[0])
            if (danger > 3) wrong += "checked, $theme: $danger pixels of danger 600 ${DrawnPixels.hex(inks[0])}, its edge"
            val fill = count(checked, inks[1], 4)
            if (fill < 100) wrong += "checked, $theme: $fill pixels of the theme fill ${DrawnPixels.hex(inks[1])}"
            // Unchecked, its edge is still danger 600, React's border-destructive.
            val (unchecked, _) = draw(dark, emptyList()) { KozmosCheckbox(checked = false, onCheckedChange = {}, error = true) }
            val edge = count(unchecked, inks[0])
            if (edge < 20) wrong += "unchecked, $theme: $edge pixels of danger 600 in its edge"
        }
        assertEquals("a Checkbox in error that is not React's", emptyList<String>(), wrong)
    }
}
