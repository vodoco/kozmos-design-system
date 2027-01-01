package com.kozmos.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens

/** A golden of [content] on the page, at rest: in light or dark, in either direction, at a text size. */
fun Paparazzi.snapshotPart(dark: Boolean = false, rtl: Boolean = false, fontScale: Float = 1f, content: @Composable () -> Unit) = snapshot {
    CompositionLocalProvider(
        LocalKozmosUseDarkTokens provides dark,
        LocalKozmosAnimatorScale provides 0f,
        LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr,
        LocalDensity provides Density(LocalDensity.current.density, fontScale)
    ) {
        KozmosMaterialTheme {
            Box(Modifier.fillMaxWidth().background(KozmosThemeTokens.semanticsSurface0)) { content() }
        }
    }
}
