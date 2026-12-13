package com.kozmos.components.dialog

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Rule
import org.junit.Test

/**
 * Decision 245 (GAP-360): Dialog's close as Drawer's, borderless, its glyph
 * Foreground/400; over media inside the padding, on the dialog's surface with
 * no edge. The dialog's surface as its window holds it, on the page surface,
 * in each theme. [KozmosDialogCloseLookTest] reads the same in numbers.
 */
class KozmosDialogClosePaparazziTest {
    @get:Rule
    val paparazzi = Paparazzi(maxPercentDifference = CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE)

    @Test
    fun theCloseInLightMode() = snapshotIn(dark = false)

    @Test
    fun theCloseInDarkMode() = snapshotIn(dark = true)

    private fun snapshotIn(dark: Boolean) {
        paparazzi.snapshot {
            CompositionLocalProvider(
                LocalKozmosUseDarkTokens provides dark,
                LocalKozmosAnimatorScale provides 0f
            ) {
                KozmosMaterialTheme {
                    Column(
                        verticalArrangement = Arrangement.spacedBy(24.dp),
                        modifier = Modifier
                            .background(KozmosThemeTokens.semanticsSurface100)
                            .padding(16.dp)
                            .width(352.dp)
                    ) {
                        KozmosDialogPanel(
                            onDismissRequest = {},
                            content = KozmosDialogContent(
                                title = "Delete this source?",
                                description = "Its floors and places stop updating."
                            )
                        )
                        KozmosDialogPanel(
                            onDismissRequest = {},
                            content = KozmosDialogContent(title = "Interested in Analytics?"),
                            media = KozmosDialogMedia {
                                Box(
                                    Modifier
                                        .fillMaxWidth()
                                        .height(120.dp)
                                        .background(KozmosThemeTokens.primitivesColorsTheme500)
                                )
                            }
                        )
                    }
                }
            }
        }
    }
}
