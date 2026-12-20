package com.kozmos.components.separator

import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Divider
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.kozmos.tokens.KozmosThemeTokens

enum class KozmosSeparatorOrientation {
    Horizontal,
    Vertical
}

@Composable
fun KozmosSeparator(
    modifier: Modifier = Modifier,
    orientation: KozmosSeparatorOrientation = KozmosSeparatorOrientation.Horizontal
) {
    if (orientation == KozmosSeparatorOrientation.Horizontal) {
        Divider(modifier = modifier, color = KozmosThemeTokens.primitivesColorsBackground300)
    } else {
        Divider(
            modifier = modifier
                .fillMaxHeight()
                .width(1.dp),
            color = KozmosThemeTokens.primitivesColorsBackground300
        )
    }
}

// The names before decision 274 (the owner's ruling of 20 Dec 2026): every
// public type takes the Kozmos prefix. Kept for one minor release.

@Deprecated("Renamed KozmosSeparatorOrientation (decision 274)", ReplaceWith("KozmosSeparatorOrientation"))
typealias SeparatorOrientation = KozmosSeparatorOrientation
