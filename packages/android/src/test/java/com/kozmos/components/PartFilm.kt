package com.kozmos.components

import android.view.View
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.AbsoluteAlignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens

/**
 * [content] kept alive for [millis] and read at its last frame, as [drawPart]
 * reads a still one: for a part that moves, or one to press first, which
 * [script] does. [margin] is the page left round it: a part that fills the
 * window takes none.
 */
fun Paparazzi.filmPart(
    frames: KeptFrames,
    millis: Long,
    dark: Boolean = false,
    rtl: Boolean = false,
    fontScale: Float = 1f,
    /** The phone's animator scale: 0 with its animations off. */
    animations: Float = 1f,
    ground: @Composable () -> Color = { KozmosThemeTokens.primitivesColorsBackground0 },
    margin: Boolean = true,
    content: @Composable () -> Unit,
    script: suspend LiveSemantics.() -> Unit = {}
): PartDrawing {
    var canvas = IntSize(1, 1)
    var density = 1f
    var page = 0
    var drawn: ReadSemantics? = null
    frames.last = null
    live(durationMillis = millis, content = {
        CompositionLocalProvider(
            LocalKozmosUseDarkTokens provides dark,
            LocalKozmosAnimatorScale provides animations,
            LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr,
            LocalDensity provides Density(LocalDensity.current.density, fontScale)
        ) {
            density = LocalDensity.current.density
            KozmosMaterialTheme {
                page = ground().toArgb()
                // From the top left in either direction, where the drawing is read from.
                Box(Modifier.fillMaxSize().onSizeChanged { canvas = it }.background(ground()), AbsoluteAlignment.TopLeft) {
                    Box(if (margin) Modifier.padding(PartDrawing.Margin.dp) else Modifier) { content() }
                }
            }
        }
    }) {
        view.setLayerType(View.LAYER_TYPE_SOFTWARE, null)
        (view.parent as? View)?.setLayerType(View.LAYER_TYPE_SOFTWARE, null)
        script()
        drawn = read()
    }
    val pixels = DrawnPixels(checkNotNull(frames.last) { "nothing was drawn" })
    return PartDrawing(pixels, checkNotNull(drawn), pixels.width.toFloat() / canvas.width * density, density, page)
}
