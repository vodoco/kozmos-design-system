package com.kozmos.components.completionburst

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.icon.LocalKozmosIconHostSize
import com.kozmos.components.motion.rememberKozmosAnimationsOn
import com.kozmos.tokens.KozmosMotion
import com.kozmos.tokens.KozmosThemeTokens

/**
 * The moment a long piece of work is done (GAP-244): a mark in the success
 * colours, a disc of 96dp, and sparks that fly out from it once, in 0.46 s,
 * and stay where they land. Use it for what took a person effort, such as the
 * last of many beacons installed. For a save or a small step, use a toast.
 *
 * It plays when it is first drawn and never loops, and a screen that turns
 * doesn't play it again. Put it in a `key(…) { }` and give that another key to
 * play it again. With the phone's animations off the sparks are where they
 * land from the start.
 *
 * Its box is 260 by 168dp and holds the sparks, with the mark at its foot, so
 * nothing beside it is drawn over and a screen that scrolls doesn't cut them.
 *
 * TalkBack never meets it: your own words say what is done, in a heading under
 * it, and when the screen doesn't change, in a live region that is already
 * there.
 *
 * @param icon The mark's icon, drawn at 32dp in the success text's colour. A
 *   tick when you give none.
 */
@Composable
fun KozmosCompletionBurst(
    modifier: Modifier = Modifier,
    icon: (@Composable () -> Unit)? = null
) {
    val success = KozmosThemeTokens.semanticsEmotionSuccessText
    val themed = KozmosThemeTokens.semanticsEmotionThemedText
    val animates = rememberKozmosAnimationsOn()
    // Kept over a turn of the phone, which is no second moment.
    var played by rememberSaveable { mutableStateOf(false) }
    val out = remember { Animatable(if (animates && !played) 0f else 1f) }
    LaunchedEffect(animates) {
        played = true
        if (!animates) out.snapTo(1f)
        else out.animateTo(1f, tween(KozmosMotion.semanticsMotionDurationDeliberate, easing = KozmosMotion.semanticsMotionEasingStandard))
    }
    Box(modifier.requiredSize(WIDTH, HEIGHT).clearAndSetSemantics { }, contentAlignment = Alignment.BottomCenter) {
        Box(
            Modifier.size(MARK).background(KozmosThemeTokens.semanticsEmotionSuccessSurface, CircleShape),
            contentAlignment = Alignment.Center
        ) {
            CompositionLocalProvider(LocalContentColor provides success, LocalKozmosIconHostSize provides ICON) {
                Box(Modifier.size(ICON), propagateMinConstraints = true) {
                    if (icon != null) icon() else Icon(KozmosPointrIcons.Check, contentDescription = null)
                }
            }
        }
        // Drawn from the left in either direction: a burst has no start.
        Canvas(
            Modifier.size(WIDTH, HEIGHT).graphicsLayer {
                alpha = out.value
                scaleX = NEAR + (1 - NEAR) * out.value
                scaleY = scaleX
                transformOrigin = TransformOrigin(MIDDLE.x / WIDTH.value, MIDDLE.y / HEIGHT.value)
            }
        ) {
            sparks(SuccessLines, SuccessDots, success, dot = 10.dp)
            sparks(ThemedLines, ThemedDots, themed, dot = 7.dp)
        }
    }
}

private fun DrawScope.sparks(lines: List<FloatArray>, dots: List<Offset>, colour: Color, dot: Dp) {
    fun at(x: Float, y: Float) = Offset((MIDDLE.x + x).dp.toPx(), (MIDDLE.y + y).dp.toPx())
    for ((x1, y1, x2, y2) in lines) drawLine(colour, at(x1, y1), at(x2, y2), 3.dp.toPx(), StrokeCap.Round)
    for (point in dots) drawCircle(colour, dot.toPx() / 2, at(point.x, point.y))
}

private val WIDTH = 260.dp
private val HEIGHT = 168.dp
private val MARK = 96.dp
private val ICON = 32.dp

/** The mark's middle in the box, which the sparks fly out from and are measured from. */
private val MIDDLE = Offset(130f, 120f)

/** How near the mark they begin, of where they land. */
private const val NEAR = 0.55f

/** The web's sparks (`recipes/completion-burst.ts`): each line's two ends, and each dot's middle. */
private val SuccessLines = listOf(
    floatArrayOf(-86f, 0f, -101f, 0f), floatArrayOf(-24f, -89f, -28f, -104f), floatArrayOf(74f, -43f, 88f, -51f)
)
private val ThemedLines = listOf(
    floatArrayOf(-84f, -39f, -104f, -48f), floatArrayOf(-55f, -66f, -74f, -88f), floatArrayOf(15f, -85f, 19f, -106f),
    floatArrayOf(53f, -76f, 69f, -99f), floatArrayOf(92f, -8f, 114f, -10f), floatArrayOf(81f, 29f, 108f, 39f)
)
private val SuccessDots = listOf(Offset(-111f, -30f), Offset(0f, -114f), Offset(111f, -30f))
private val ThemedDots = listOf(Offset(-63f, -109f), Offset(63f, -109f), Offset(124f, 22f))
