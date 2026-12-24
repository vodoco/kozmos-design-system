package com.kozmos.components.icon

import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.Paint
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Fill
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.graphics.vector.addPathNodes
import androidx.compose.ui.graphics.vector.toPath
import androidx.compose.ui.unit.Dp

/**
 * A mark with tones of its own, the web's `createSymbolIcon`: each layer is
 * drawn at one strength of the icon's colour, and what overlaps inside a layer
 * does not read darker, which an ImageVector's paths would. Its canvas is wider
 * than the icon grid, the pointer in the middle 24 of 36, so at one and a half
 * times the size of the icons beside it its pointer lines up with theirs.
 */
internal class KozmosLayeredGlyph(val side: Float, val layers: List<Layer>) {
    /** A solid shape, or a line of its own width, dashed or not. */
    class Mark(val data: String, val line: Float? = null, val dashes: FloatArray = floatArrayOf())

    class Layer(val opacity: Float, val marks: List<Mark>)
}

/** The web's own 24 grid, which a layered glyph's canvas is measured against. */
private const val IconGrid = 24f

/**
 * [glyph] in the place of an icon of [size]: it takes that icon's room, and its
 * wider canvas reaches past it evenly, as the web's does. Decoration.
 */
@Composable
internal fun KozmosLayeredMark(glyph: KozmosLayeredGlyph, size: Dp, modifier: Modifier = Modifier) {
    val painter = remember(glyph) { KozmosLayeredGlyphPainter(glyph) }
    Icon(
        painter = painter,
        contentDescription = null,
        modifier = modifier.size(size).requiredSize(size * (glyph.side / IconGrid))
    )
}

private class KozmosLayeredGlyphPainter(private val glyph: KozmosLayeredGlyph) : Painter() {
    private val layers = glyph.layers.map { layer ->
        layer.opacity to layer.marks.map { mark -> addPathNodes(mark.data).toPath() to mark }
    }
    private var alpha = 1f
    private var colorFilter: ColorFilter? = null

    override val intrinsicSize = Size.Unspecified

    override fun applyAlpha(alpha: Float): Boolean {
        this.alpha = alpha
        return true
    }

    override fun applyColorFilter(colorFilter: ColorFilter?): Boolean {
        this.colorFilter = colorFilter
        return true
    }

    override fun DrawScope.onDraw() {
        scale(size.width / glyph.side, size.height / glyph.side, pivot = Offset.Zero) {
            val canvasBounds = Rect(0f, 0f, glyph.side, glyph.side)
            for ((opacity, marks) in layers) {
                val paint = Paint().apply { alpha = opacity * this@KozmosLayeredGlyphPainter.alpha }
                drawIntoCanvas { canvas ->
                    canvas.saveLayer(canvasBounds, paint)
                    for ((path, mark) in marks) {
                        drawPath(
                            path = path,
                            color = Color.Black,
                            style = if (mark.line == null) Fill else Stroke(
                                width = mark.line,
                                cap = StrokeCap.Round,
                                join = StrokeJoin.Round,
                                pathEffect = if (mark.dashes.isEmpty()) null else PathEffect.dashPathEffect(mark.dashes)
                            ),
                            colorFilter = colorFilter
                        )
                    }
                    canvas.restore()
                }
            }
        }
    }
}
