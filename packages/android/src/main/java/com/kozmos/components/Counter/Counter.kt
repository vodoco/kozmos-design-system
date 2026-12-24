package com.kozmos.components.counter

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.constrainHeight
import androidx.compose.ui.unit.constrainWidth
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.components.KozmosEmotion
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.kozmosLineToPx
import com.kozmos.tokens.kozmosTextStyle

enum class KozmosCounterTone {
    Neutral,
    Brand,
    Destructive,
    Inverse
}

enum class KozmosCounterSize {
    Default,
    Sm
}

@Composable
fun KozmosCounter(
    text: String,
    modifier: Modifier = Modifier,
    tone: KozmosCounterTone = KozmosCounterTone.Neutral,
    size: KozmosCounterSize = KozmosCounterSize.Default,
    /**
     * Unset and `tone` draws as it always has; set and the emotion decides the
     * colour. A counter is always a filled pill, so there is one treatment.
     */
    emotion: KozmosEmotion? = null,
    /** A fill of the host's own — a category's colour — over the tone's and
     *  the emotion's, with the ink that reads on it. */
    fill: KozmosInkedFill? = null
) {
    val height = if (size == KozmosCounterSize.Sm) 18.dp else KozmosCounterDefaultHeight
    val horizontalPadding = if (size == KozmosCounterSize.Sm) 5.dp else KozmosDimensions.primitivesLayoutSpacing75
    val fontSize = if (size == KozmosCounterSize.Sm) 11.sp else 12.sp

    val containerColor = when (tone) {
        KozmosCounterTone.Neutral -> KozmosThemeTokens.componentsPrimaryButtonsNeutralButtonBackgroundIdle
        KozmosCounterTone.Brand -> KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle
        // React's recipe (`packages/react/src/recipes/counter.ts`, decision
        // 256): `bg-destructive`, the danger fill, danger 600; it was the
        // Button's danger fill, danger 700.
        KozmosCounterTone.Destructive -> KozmosThemeTokens.primitivesColorsEmotionalDanger600
        KozmosCounterTone.Inverse -> KozmosThemeTokens.primitivesColorsBackground0
    }

    val contentColor = when (tone) {
        KozmosCounterTone.Neutral -> KozmosThemeTokens.componentsPrimaryButtonsNeutralButtonForegroundContentIdle
        KozmosCounterTone.Brand -> KozmosThemeTokens.componentsPrimaryButtonsThemedButtonForegroundContentIdle
        // foreground/1000: 5.19:1 light and 6.19:1 dark on danger 600.
        KozmosCounterTone.Destructive -> KozmosThemeTokens.primitivesColorsForeground1000
        KozmosCounterTone.Inverse -> KozmosInk.Default
    }

    val resolvedContainer = fill?.fill ?: emotion?.surface ?: containerColor
    val resolvedContent = fill?.ink ?: emotion?.onSurface ?: contentColor

    Box(
        modifier = modifier
            .kozmosCountPill(height)
            .background(resolvedContainer, CircleShape)
            .padding(horizontal = horizontalPadding),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text = normalizeCounterText(text),
            color = resolvedContent,
            style = kozmosTextStyle(fontSize),
            fontWeight = FontWeight.SemiBold,
            maxLines = 1
        )
    }
}

private fun normalizeCounterText(value: String): String {
    val trimmed = value.trim()
    if (trimmed.startsWith("(") && trimmed.endsWith(")")) {
        return trimmed.removePrefix("(").removeSuffix(")").trim()
    }

    return trimmed
}

/**
 * A count's pill: [height] tall, and as tall as its number where the reader's
 * font size makes that taller. A fixed height cut the number at the largest
 * sizes. Never narrower than it is tall, so one figure keeps its circle.
 */
internal fun Modifier.kozmosCountPill(height: Dp): Modifier = layout { measurable, constraints ->
    val tall = constraints.constrainHeight(
        maxOf(height.roundToPx(), measurable.minIntrinsicHeight(Constraints.Infinity))
    )
    val placeable = measurable.measure(
        constraints.copy(minWidth = constraints.constrainWidth(tall), minHeight = tall, maxHeight = tall)
    )
    layout(placeable.width, placeable.height) { placeable.place(0, 0) }
}

/**
 * A default counter's height: what a part that holds one, as Badge does,
 * needs to sit it concentric with its own end (decision 238).
 */
internal val KozmosCounterDefaultHeight: Dp = 20.dp

/** How tall a default counter stands at the reader's font size: 20, or its number's line. */
@Composable
internal fun kozmosCounterHeight(): Dp =
    maxOf(KozmosCounterDefaultHeight, with(LocalDensity.current) { kozmosLineToPx(12.sp).toDp() })

// The names before decision 274 (the owner's ruling of 20 Dec 2026): every
// public type takes the Kozmos prefix. Kept for one minor release.

@Deprecated("Renamed KozmosCounterTone (decision 274)", ReplaceWith("KozmosCounterTone"))
typealias CounterTone = KozmosCounterTone

@Deprecated("Renamed KozmosCounterSize (decision 274)", ReplaceWith("KozmosCounterSize"))
typealias CounterSize = KozmosCounterSize
