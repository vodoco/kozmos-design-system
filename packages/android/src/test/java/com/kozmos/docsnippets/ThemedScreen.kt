// ThemeProvider.mdx's Compose snippet, word for word below the package line:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.themeprovider.KozmosThemeProvider
import com.kozmos.tokens.KozmosColors
import com.kozmos.tokens.KozmosThemeTokenSets

// Your brand: theme 500 is every prominent fill, 600 the theme as words, lines
// and rings. A colour given for a token reaches the tokens that name it.
private val brand = KozmosThemeTokenSets(
    light = mapOf(
        KozmosColors::primitivesColorsTheme500 to Color(0xFF0B7A5C),
        KozmosColors::primitivesColorsTheme600 to Color(0xFF096650)
    ),
    dark = mapOf(
        KozmosColors::primitivesColorsTheme500 to Color(0xFF0B7A5C),
        KozmosColors::primitivesColorsTheme600 to Color(0xFF2FAE86)
    )
)

// The provider starts with the phone's theme. Inside it,
// LocalThemeManager.current.setThemeMode(KozmosThemeMode.DARK) changes the
// theme of its content, and storageKey remembers it; with none, nothing is
// saved. To hold it yourself, pass theme and onThemeChange instead.
// KozmosThemeProvider { } alone follows the phone in Kozmos's own colours.
@Composable
fun ThemedScreen(onContinue: () -> Unit) {
    KozmosThemeProvider(storageKey = "guide.appearance", tokens = brand) {
        KozmosButton(onClick = onContinue) { Text("Continue") }
    }
}
