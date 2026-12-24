package com.kozmos.components.surface

import android.graphics.Paint
import android.os.Build
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ClipOp
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.addOutline
import androidx.compose.ui.graphics.asAndroidPath
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.layout.layout
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.offset
import com.kozmos.tokens.KozmosShadowLayer
import com.kozmos.tokens.KozmosShadowRole
import com.kozmos.tokens.KozmosThemeTokens

/**
 * Casts [role]'s shadow round [shape], as the token writes it and as the web
 * and iOS draw it: every layer, in the theme's colour, at its offset and its
 * blur. Material's elevation is one shadow of the platform's own light, darker
 * and tighter than any of the roles, and no darker in the dark.
 *
 * It is drawn outside the shape only, as CSS draws a box's shadow, so a glass
 * fill shows none behind its words. It does not clip what the shape holds.
 *
 * Android blurs a shape's shadow on the GPU from API 28 (`setShadowLayer`).
 * Below that the part takes the role's Material elevation, except a
 * [seeThrough] one, which takes none: an elevation is cast under the shape
 * too, and a glass fill would show it.
 */
@Composable
internal fun Modifier.kozmosShadow(role: KozmosShadowRole, shape: Shape, seeThrough: Boolean = false): Modifier {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) {
        return if (seeThrough) this else shadow(role.elevation, shape, clip = false)
    }
    val dark = KozmosThemeTokens.isDark
    return drawWithCache {
        val edge = Path().apply { addOutline(shape.createOutline(size, layoutDirection, this@drawWithCache)) }
        // The first layer is the top one, as in CSS.
        val layers = role.layers.reversed().map { it.paint(dark, this) }
        onDrawBehind {
            clipPath(edge, clipOp = ClipOp.Difference) {
                layers.forEach { drawContext.canvas.nativeCanvas.drawPath(edge.asAndroidPath(), it) }
            }
        }
    }
}

/**
 * A paint that draws the layer and not the shape: its own colour is clear.
 * Android's radius gives a gaussian of 0.57735 r + 0.5 pixels, and a blur is
 * one of half itself.
 */
private fun KozmosShadowLayer.paint(dark: Boolean, density: Density): Paint = with(density) {
    val radius = ((blur.toPx() / 2 - 0.5f) / 0.57735f).coerceAtLeast(0.01f)
    Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.Transparent.toArgb()
        setShadowLayer(radius, x.toPx(), y.toPx(), (if (dark) this@paint.dark else light).toArgb())
    }
}

/** How far past its shape the role is drawn, to where its widest layer ends. */
internal val KozmosShadowRole.reach: Dp get() = layers.maxOf { it.y + it.blur * 1.5f }

/**
 * Drawn at [alpha] with the shadow [role] casts. A fade draws into a layer the
 * node's size, which would cut the shadow at the edge; here the layer has room
 * for it all round, and the node keeps its size. The fill and the shadow are
 * drawn together, then faded, so the shadow never shows through the fill.
 */
internal fun Modifier.fadedWithShadow(alpha: Float, role: KozmosShadowRole): Modifier =
    if (alpha >= 1f) this else shadowRoom(role).alpha(alpha).insideShadowRoom(role)

/**
 * Room for [role]'s shadow all round what follows, which takes no more of the
 * layout for it. What is drawn there is put back in its place by
 * [insideShadowRoom], after the layer that would have cut it.
 */
internal fun Modifier.shadowRoom(role: KozmosShadowRole): Modifier = layout { measurable, constraints ->
    val room = role.reach.roundToPx()
    val grown = measurable.measure(constraints.offset(2 * room, 2 * room))
    layout((grown.width - 2 * room).coerceAtLeast(0), (grown.height - 2 * room).coerceAtLeast(0)) { grown.place(-room, -room) }
}

/** The part itself, inside its [shadowRoom]. */
internal fun Modifier.insideShadowRoom(role: KozmosShadowRole): Modifier = layout { measurable, constraints ->
    val room = role.reach.roundToPx()
    val own = measurable.measure(constraints.offset(-2 * room, -2 * room))
    layout(own.width + 2 * room, own.height + 2 * room) { own.place(room, room) }
}
