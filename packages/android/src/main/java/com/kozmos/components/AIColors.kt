package com.kozmos.components

import androidx.compose.foundation.layout.Box
import androidx.compose.material3.LocalContentColor
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.ColorMatrix
import androidx.compose.ui.graphics.Paint
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.withSaveLayer
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosThemeTokens

/**
 * The assistant's colours in one place, as the web's recipes/ai-colors.ts and
 * its one rule are (GAP-532): AISearchButton's ring, the edge of a Button, an
 * IconButton and a SplitButton in their Ai variant, and the icon in them are
 * all drawn from here.
 */
internal object KozmosAIColors {
    /** Red, yellow, green, teal, blue and purple, clockwise from the right. */
    val ring: List<Color>
        @Composable @ReadOnlyComposable get() = listOf(
            KozmosThemeTokens.semanticsDataRed,
            KozmosThemeTokens.semanticsDataYellow,
            KozmosThemeTokens.primitivesColorsEmotionalSuccess500,
            KozmosThemeTokens.semanticsDataTeal,
            KozmosThemeTokens.semanticsDataBlue,
            KozmosThemeTokens.semanticsDataPurple
        )

    /** Round a button, and round the search's disc: the pure colours, closed. */
    val edge: Brush
        @Composable @ReadOnlyComposable get() = ring.let { Brush.sweepGradient(it + it.first()) }

    /** An Ai button's edge. It is drawn over the button and takes no room. */
    val EdgeWidth: Dp = 2.dp

    /**
     * How much of each colour is on an icon or a bar, the rest the ink: on
     * white, yellow, green and teal are too pale for a mark. So mixed, every
     * colour along the gradient reads 3:1 or more on the page, the muted and
     * hover fills and theme 0, in both themes.
     */
    private val Shares = listOf(1f, 0.85f, 0.7f, 0.95f, 1f, 1f)

    /** The six on a mark, [Shares] of them. */
    val mark: List<Color>
        @Composable @ReadOnlyComposable get() = mixed(Shares)

    /** As [Shares], for words: every colour a word is drawn in reads 4.6:1 or more on a bubble, in both themes. */
    private val WordShares = listOf(1f, 0.8f, 0.64f, 0.87f, 1f, 1f)

    /** The six as words wear them, as the web's `kozmos-ai-activity`. */
    val words: List<Color>
        @Composable @ReadOnlyComposable get() = mixed(WordShares)

    /** Mixed with the ink channel by channel, as the web's `color-mix(in srgb)`; Compose's `lerp` is not. */
    @Composable @ReadOnlyComposable
    private fun mixed(shares: List<Float>): List<Color> {
        val ink = KozmosInk.Default
        return ring.zip(shares) { colour, share ->
            fun mixed(a: Float, b: Float) = a * share + b * (1 - share)
            Color(mixed(colour.red, ink.red), mixed(colour.green, ink.green), mixed(colour.blue, ink.blue))
        }
    }

    /**
     * [mark] across [icon], from its bottom left corner to its top right, the
     * way a sparkle leans, in every reading direction. The first and the last
     * are an eighth in, since few icons draw in their corners.
     */
    fun across(mark: List<Color>, icon: Rect): Brush = Brush.linearGradient(
        colorStops = mark.mapIndexed { i, colour -> (0.125f + i * 0.15f) to colour }.toTypedArray(),
        start = icon.bottomLeft,
        end = icon.topRight
    )
}

/**
 * What an app's icon is drawn in inside an Ai part, before its colours: the
 * icon is the app's, drawn with whatever it uses, and all of those take the
 * content's colour. It is given this one, which no icon has of its own, and
 * what comes out in it takes the paint. An image, and an icon with colours of
 * its own, are left as they are.
 */
internal val KozmosUnpainted = Color(1f, 0f, 1f)

/** Keeps what is drawn in [KozmosUnpainted] and drops the rest: red and blue over 1.6 together, less the green. */
private val OnlyUnpainted = ColorFilter.colorMatrix(
    ColorMatrix(
        floatArrayOf(
            0f, 0f, 0f, 0f, 0f,
            0f, 0f, 0f, 0f, 0f,
            0f, 0f, 0f, 0f, 0f,
            20f, -20f, 20f, 0f, -20f * 1.6f * 255f
        )
    )
)

/** How far past its own box an icon may draw, a line's round end. */
private val PastTheIcon = 2.dp

/** What is [KozmosUnpainted] in it takes [mark] across each of [icons], and the [ink] everywhere else. */
internal fun Modifier.kozmosPainted(mark: List<Color>, ink: Color, icons: (Size) -> List<Rect>): Modifier = drawWithContent {
    val content = this
    val past = PastTheIcon.toPx()
    val all = Rect(Offset.Zero, size).inflate(4 * past)
    drawIntoCanvas { canvas ->
        canvas.withSaveLayer(all, Paint()) {
            content.drawContent()
            // The same once more, only what is unpainted, as a stencil for
            // its colours; laid over what is there, it keeps its edges.
            canvas.withSaveLayer(all, Paint().apply { blendMode = BlendMode.SrcAtop }) {
                canvas.withSaveLayer(all, Paint().apply { colorFilter = OnlyUnpainted }) { content.drawContent() }
                drawRect(ink, all.topLeft, all.size, blendMode = BlendMode.SrcIn)
                for (icon in icons(size)) {
                    val over = icon.inflate(past)
                    drawRect(KozmosAIColors.across(mark, icon), over.topLeft, over.size, blendMode = BlendMode.SrcAtop)
                }
            }
        }
    }
}

/** One icon in the assistant's colours, across its own box, whatever it is drawn with. */
@Composable
internal fun KozmosAIMark(modifier: Modifier = Modifier, icon: @Composable () -> Unit) {
    Box(modifier.kozmosPainted(KozmosAIColors.mark, KozmosInk.Default) { listOf(Rect(Offset.Zero, it)) }, contentAlignment = Alignment.Center) {
        CompositionLocalProvider(LocalContentColor provides KozmosUnpainted, content = icon)
    }
}
