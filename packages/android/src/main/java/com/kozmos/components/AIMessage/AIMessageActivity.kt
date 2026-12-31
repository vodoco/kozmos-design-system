package com.kozmos.components.aimessage

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Paint
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.withSaveLayer
import com.kozmos.components.KozmosAIColors
import com.kozmos.components.motion.rememberKozmosAnimationsOn
import com.kozmos.components.surface.KozmosSurfaceStyle
import com.kozmos.components.surface.kozmosMutedForeground

/** What a coming reply says before its first word, in an app that says nothing: React's `AI_MESSAGE_ACTIVITY`. */
private const val THINKING = "Thinking"

/** How long the light takes to pass, from out of sight to out of sight. */
private const val PASSES = 2800

/**
 * What the assistant is doing, before its first word (decision 330): muted
 * words in the reply's type, with a light in the assistant's colours passing
 * over them from the left to the right, as the web's `kozmos-ai-activity`.
 * With the system's animations off they are plain and still.
 *
 * [at] holds the light where it is that far through its passing, for a test.
 */
@Composable
internal fun KozmosActivityWords(words: String?, modifier: Modifier = Modifier, at: Float? = null) {
    val muted = kozmosMutedForeground(KozmosSurfaceStyle.Solid)
    val light: (() -> Float)? = when {
        at != null -> ({ at })
        rememberKozmosAnimationsOn() -> {
            // Read as it is drawn, so nothing is composed or laid out again.
            val passing = rememberInfiniteTransition(label = "kozmos-ai-activity")
                .animateFloat(0f, 1f, infiniteRepeatable(tween(PASSES, easing = LinearEasing)), label = "kozmos-ai-activity")
            ({ passing.value })
        }
        else -> null
    }
    Text(
        words?.ifEmpty { null } ?: THINKING,
        if (light == null) modifier else modifier.kozmosLight(muted, KozmosAIColors.words, light),
        style = MaterialTheme.typography.bodyMedium,
        color = muted
    )
}

/** Draws the words in the [muted] ink, and where the light is, in [colours]: a third of what it passes over is as wide as they are. */
private fun Modifier.kozmosLight(muted: Color, colours: List<Color>, passed: () -> Float): Modifier {
    val stops = listOf(0.34f to muted) + colours.mapIndexed { i, colour -> (0.4f + i * 0.04f) to colour } + (0.66f to muted)
    return drawWithContent {
        val content = this
        val start = 2 * size.width * (passed() - 1)
        val light = Brush.horizontalGradient(*stops.toTypedArray(), startX = start, endX = start + 3 * size.width)
        drawIntoCanvas { canvas ->
            // The words are the stencil; a letter may lean out of their box.
            val all = Rect(Offset.Zero, size).inflate(size.height / 2)
            canvas.withSaveLayer(all, Paint()) {
                content.drawContent()
                drawRect(light, all.topLeft, Size(all.width, all.height), blendMode = BlendMode.SrcIn)
            }
        }
    }
}
