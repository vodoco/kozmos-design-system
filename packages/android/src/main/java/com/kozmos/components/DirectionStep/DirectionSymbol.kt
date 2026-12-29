package com.kozmos.components.directionstep

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.material3.LocalContentColor
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.kozmos.components.icon.LocalKozmosIconDrawnSize
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens

/** The symbol, 24, and the box it stands in the middle of, 32 (decision 315). */
internal val KozmosDirectionSymbolSize: Dp = 24.dp
internal val KozmosDirectionSymbolBox: Dp = KozmosDimensions.primitivesLayoutSizing400

/**
 * A direction's symbol, or the way of travelling, before its words: in theme
 * 600, with nothing filled behind it. A [com.kozmos.components.icon.KozmosIcon]
 * is drawn at 24 whatever size it names; anything else keeps its own size, up
 * to the box's 32, and the colour where it names none.
 */
@Composable
internal fun KozmosDirectionSymbol(symbol: @Composable () -> Unit) {
    Box(Modifier.size(KozmosDirectionSymbolBox), contentAlignment = Alignment.Center) {
        CompositionLocalProvider(
            LocalContentColor provides KozmosThemeTokens.primitivesColorsTheme600,
            LocalKozmosIconDrawnSize provides KozmosDirectionSymbolSize,
            content = symbol
        )
    }
}
