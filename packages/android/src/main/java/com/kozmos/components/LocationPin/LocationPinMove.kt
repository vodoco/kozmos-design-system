package com.kozmos.components.locationpin

import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.layout
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import com.kozmos.tokens.KozmosThemeTokens
import kotlin.math.PI
import kotlin.math.roundToInt

/**
 * Where a thing stood before it was moved, beside its pin (GAP-249): a dashed
 * ring of 26dp on the old point, and a dashed line from the ring's edge to the
 * new one. There is no line where the ring covers the new point.
 *
 * Put it in the `Box` that fills the map, as the pins are, and before them, so
 * that they are drawn over the line's end. It fills that box and takes no
 * press: a pan that starts on it is the map's. Right to left, it isn't
 * mirrored, as the map isn't.
 *
 * ```
 * Box(Modifier.fillMaxSize()) {
 *     KozmosLocationPinMove(from = old, to = now, label = "Beacon 7, its old place")
 *     KozmosLocationPin("Beacon 7, moved", status, Modifier.kozmosLocationPinAt { now.round() })
 * }
 * ```
 *
 * @param from Where it stood, the ring's centre. Both points are in pixels from
 *   the top left of that box, as the map projects them: give them again when
 *   the map moves.
 * @param to Where it is now, the point its pin stands on.
 * @param label What TalkBack hears on the ring: what stood there. The line is
 *   not read, so say in the pin's own label that it was moved.
 */
@Composable
fun KozmosLocationPinMove(
    from: Offset,
    to: Offset,
    label: String,
    modifier: Modifier = Modifier
) {
    val ink = KozmosThemeTokens.semanticsEmotionThemedText
    val ground = KozmosThemeTokens.semanticsSurface0
    val half = RING / 2
    Spacer(
        modifier
            .layout { measurable, constraints ->
                val ring = measurable.measure(constraints.copy(minWidth = 0, minHeight = 0))
                val width = if (constraints.hasBoundedWidth) constraints.maxWidth else ring.width
                val height = if (constraints.hasBoundedHeight) constraints.maxHeight else ring.height
                // Absolute, not relative: a map's point is from its top left in either direction.
                layout(width, height) { ring.place(ringCorner(from, half.toPx())) }
            }
            .size(RING)
            .semantics {
                contentDescription = label
                role = Role.Image
            }
            .drawBehind {
                // The ring stands on whole pixels; what is drawn stands on the point itself.
                val corner = ringCorner(from, half.toPx())
                val centre = Offset(from.x - corner.x, from.y - corner.y)
                val reach = half.toPx()
                val edge = EDGE.toPx()
                drawCircle(ground, reach, centre)
                // Paths, not a circle and a line: before Android 9 those draw no dashes.
                val circle = Path().apply { addArc(Rect(centre, reach - edge / 2), -90f, 359.99f) }
                val round = (2 * PI).toFloat() * (reach - edge / 2)
                val dash = RING_DASH.toPx()
                drawPath(circle, ink, style = Stroke(edge, pathEffect = PathEffect.dashPathEffect(floatArrayOf(dash, round / RING_DASHES - dash))))
                val way = to - from
                val length = way.getDistance()
                if (length > reach) {
                    val line = Path().apply {
                        val start = centre + way * (reach / length)
                        moveTo(start.x, start.y)
                        lineTo(centre.x + way.x, centre.y + way.y)
                    }
                    val step = LINE_DASH.toPx()
                    drawPath(line, ink, style = Stroke(edge, pathEffect = PathEffect.dashPathEffect(floatArrayOf(step, step))))
                }
            }
    )
}

/** The ring's top left, on a whole pixel. */
private fun ringCorner(from: Offset, half: Float) = IntOffset((from.x - half).roundToInt(), (from.y - half).roundToInt())

/** The ring across its edge, and its edge, which the line is as wide as. */
private val RING = 26.dp
private val EDGE = 2.dp

/** How the web's 2 wide dashed edge falls on a ring of 26: seven dashes of 6, evenly round it. */
private val RING_DASH = 6.dp
private const val RING_DASHES = 7
private val LINE_DASH = 4.dp
