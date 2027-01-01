package com.kozmos.components.listbox

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.KozmosTypography
import org.junit.Rule
import org.junit.Test

/** Long names as drawn (decision 352): three lines, the "…" of a name and of a word, and the detail at the row's end. */
class KozmosListboxNamesPaparazziTest {
    @get:Rule val paparazzi = Paparazzi(maxPercentDifference = 0.0)

    @Test fun longNames() = draw(240.dp, 1f)
    @Test fun longNamesAtTwiceTheTextSize() = draw(352.dp, 2f)

    private fun draw(width: Dp, fontScale: Float) = paparazzi.snapshot {
        CompositionLocalProvider(LocalDensity provides Density(LocalDensity.current.density, fontScale)) {
            KozmosMaterialTheme(typography = KozmosTypography.typography()) {
                Box(Modifier.background(KozmosThemeTokens.primitivesColorsBackground0).padding(16.dp)) {
                    KozmosListbox(LONG_NAMES, selectedValues = listOf(LONG_NAMES[1].value), modifier = Modifier.width(width), maxHeight = 700.dp)
                }
            }
        }
    }
}
