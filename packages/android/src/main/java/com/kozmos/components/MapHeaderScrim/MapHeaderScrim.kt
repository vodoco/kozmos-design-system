package com.kozmos.components.mapheaderscrim

import android.graphics.BlendMode
import android.graphics.ColorMatrix
import android.graphics.ColorMatrixColorFilter
import android.graphics.LinearGradient
import android.graphics.RenderEffect
import android.graphics.RenderNode
import android.graphics.Shader
import android.os.Build
import androidx.annotation.RequiresApi
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.displayCutout
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.union
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Canvas
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.draw
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInWindow
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.kozmos.components.surface.LocalKozmosGlassIsWhole
import com.kozmos.tokens.KozmosThemeTokens
import kotlin.math.ceil

/**
 * What lets the words at the top of a map be read, when the map runs to the
 * screen's edge (GAP-243): a blur of the map under them, [height] tall, whole
 * for 55 % of that and fading to nothing at its foot. It has no tint, no box
 * and no edge. It takes no press, so the map under it still pans, and TalkBack
 * never meets it.
 *
 * Where it stands under the status bar or a notch, as it does over a map that
 * fills the screen, it covers that too and [height] starts below it, where the
 * words do.
 *
 * Compose can only blur what it is given, so give it the [map], with the pins
 * that stand on it, and put the words after it, or in
 * `KozmosAdaptiveMapShell`'s `topBar`:
 *
 * ```
 * KozmosAdaptiveMapShell(
 *     map = { KozmosMapHeaderScrim { KozmosMapView(variant = KozmosMapViewVariant.Fill) { renderer() } } },
 *     topBar = { header() }
 * )
 * ```
 *
 * It is a plain fade of surface 0 in the same shape on Android 11 and before,
 * which can't blur, where the theme provider's configuration reduces
 * transparency or turns glass off, and laid over a map on its own, without
 * [map]. A map that draws in a `SurfaceView` is not in the app's own picture
 * and can't be blurred either: have it draw in a `TextureView`, which most
 * renderers offer, or lay the scrim over it on its own.
 *
 * Write on it in the text ink, `KozmosText`'s and `KozmosHeading`'s own: muted
 * and theme-coloured words fall short of 4.5:1 there.
 *
 * @param height How far down it reaches. Words belong in the whole part, 99 of
 *   its 180: lower ones need more.
 * @param map The map, drawn as it is, with the blur over its top.
 */
@Composable
fun KozmosMapHeaderScrim(
    modifier: Modifier = Modifier,
    height: Dp = 180.dp,
    map: (@Composable () -> Unit)? = null
) {
    val ground = KozmosThemeTokens.semanticsSurface0
    val bar = WindowInsets.statusBars.union(WindowInsets.displayCutout)
    var top by remember { mutableFloatStateOf(0f) }
    // Read as it is drawn, after the part is placed.
    val over: Density.() -> Float = { (bar.getTop(this) - top).coerceAtLeast(0f) }
    val placed = Modifier.onGloballyPositioned { top = it.positionInWindow().y }
    if (map == null) {
        Spacer(modifier.fillMaxWidth().height(height).then(placed).drawWithCache {
            val fade = fade(ground, over(), size.height)
            onDrawBehind { drawFade(fade, over() + size.height) }
        })
        return
    }
    val blurs = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !LocalKozmosGlassIsWhole.current
    Box(
        modifier.then(placed).drawWithCache {
            val tall = (over() + height.toPx()).coerceAtMost(size.height)
            val fade = fade(ground, over(), height.toPx())
            val blur = if (blurs && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && size.width >= 1f && tall >= 1f) {
                blurNode(size.width, tall, over(), height.toPx(), BLUR.toPx())
            } else {
                null
            }
            onDrawWithContent {
                drawContent()
                val canvas = drawContext.canvas.nativeCanvas
                // A canvas in memory, such as a screenshot's, draws no blur.
                if (blur != null && canvas.isHardwareAccelerated && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    try {
                        draw(this, layoutDirection, Canvas(blur.beginRecording()), size) { this@onDrawWithContent.drawContent() }
                    } finally {
                        blur.endRecording()
                    }
                    canvas.drawRenderNode(blur)
                } else {
                    drawFade(fade, tall)
                }
            }
        },
        propagateMinConstraints = true
    ) { map() }
}

/** The web's `linear-gradient(#000 55%, transparent)`, in [colour], from [top] down. */
private fun fade(colour: Color, top: Float, height: Float): Brush =
    Brush.verticalGradient(WHOLE to colour, 1f to colour.copy(alpha = 0f), startY = top, endY = top + height)

private fun DrawScope.drawFade(fade: Brush, height: Float) = drawRect(fade, size = Size(size.width, height))

/** What is recorded in it is drawn blurred by [blur] and a little stronger in its colours, and fades out down [height] from [top]. */
@RequiresApi(Build.VERSION_CODES.S)
private fun blurNode(width: Float, tall: Float, top: Float, height: Float, blur: Float): RenderNode {
    // Android's radius for a standard deviation, which is what CSS's blur is.
    val radius = (blur - 0.5f) / 0.57735f
    // At its edges it blurs what is inside them, mirrored, as browsers do. Where
    // that isn't done it blurs nothing in from outside, and comes out as little
    // as a quarter there at the corners, over the sharp map: four times its
    // opacity makes it whole, and leaves a map that draws nothing yet alone.
    val blurred = RenderEffect.createBlurEffect(radius, radius, Shader.TileMode.MIRROR)
    val colours = ColorMatrix().apply { setSaturation(SATURATION) }
    colours.array[ALPHA_OF_ALPHA] = 4f
    val coloured = RenderEffect.createColorFilterEffect(ColorMatrixColorFilter(colours), blurred)
    val mask = LinearGradient(
        0f, top, 0f, top + height,
        intArrayOf(android.graphics.Color.BLACK, android.graphics.Color.TRANSPARENT), floatArrayOf(WHOLE, 1f),
        Shader.TileMode.CLAMP
    )
    return RenderNode("KozmosMapHeaderScrim").apply {
        setPosition(0, 0, ceil(width).toInt(), ceil(tall).toInt())
        setRenderEffect(RenderEffect.createBlendModeEffect(coloured, RenderEffect.createShaderEffect(mask), BlendMode.DST_IN))
    }
}

private val BLUR = 28.dp
private const val SATURATION = 1.2f

/** How much of its height is whole. */
private const val WHOLE = 0.55f

/** Where a colour matrix's fourth row takes the alpha from the alpha. */
private const val ALPHA_OF_ALPHA = 18
