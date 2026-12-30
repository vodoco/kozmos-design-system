package com.kozmos.components.surface

import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.Dp

/**
 * A ring [width] wide outside a shape with corners of [radius], which takes no
 * room, as the web's `ring-1` is: what is chosen has it round its own edge.
 */
internal fun Modifier.kozmosRing(color: Color, radius: Dp, width: Dp = KozmosCorner.Edge): Modifier = drawBehind {
    val wide = width.toPx()
    drawRoundRect(
        color = color,
        topLeft = Offset(-wide / 2, -wide / 2),
        size = Size(size.width + wide, size.height + wide),
        cornerRadius = CornerRadius(radius.toPx() + wide / 2),
        style = Stroke(wide)
    )
}
