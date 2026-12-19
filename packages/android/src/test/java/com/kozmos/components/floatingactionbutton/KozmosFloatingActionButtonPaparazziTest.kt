package com.kozmos.components.floatingactionbutton

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Rule
import org.junit.Test

/**
 * React's FloatingActionButton stories, drawn by Compose: the theme fill at
 * 56, and React's small size, 48, in the theme fill and the neutral
 * `secondary` fill with a Kozmos glyph, in each theme. Round, as React's are.
 */
class KozmosFloatingActionButtonPaparazziTest {
    @get:Rule val paparazzi = Paparazzi(maxPercentDifference = CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE)

    private fun snapshotIn(dark: Boolean) {
        paparazzi.snapshot {
            CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark) {
                KozmosMaterialTheme {
                    Row(
                        Modifier.background(KozmosThemeTokens.primitivesColorsBackground0).padding(24.dp),
                        horizontalArrangement = Arrangement.spacedBy(24.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        KozmosFloatingActionButton(onClick = {}, contentDescription = "Add place")
                        KozmosFloatingActionButton(onClick = {}, contentDescription = "Add place", size = KozmosFloatingActionButtonSize.Sm)
                        KozmosFloatingActionButton(
                            onClick = {},
                            icon = KozmosPointrIcons.ArrowDown,
                            contentDescription = "Jump to latest",
                            variant = KozmosFloatingActionButtonVariant.Secondary,
                            size = KozmosFloatingActionButtonSize.Sm
                        )
                    }
                }
            }
        }
    }

    @Test fun sizesAndVariantsLight() = snapshotIn(dark = false)

    @Test fun sizesAndVariantsDark() = snapshotIn(dark = true)
}
