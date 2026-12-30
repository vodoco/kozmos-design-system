package com.kozmos.components.timeline

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.AlignmentLine
import androidx.compose.ui.layout.HorizontalAlignmentLine
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.constrainHeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.kozmosLineToPx
import com.kozmos.tokens.kozmosTextStyle
import kotlin.math.min
import kotlin.math.roundToInt

data class KozmosTimelineEntry(
    val time: String,
    val title: String,
    val description: String
)

enum class KozmosTimelineDensity {
    Default,
    Compact
}

private val LocalKozmosTimelineDensity = staticCompositionLocalOf {
    KozmosTimelineDensity.Default
}

private val KozmosTimelineDensity.contentSpacing
    get() = if (this == KozmosTimelineDensity.Compact) {
        KozmosDimensions.primitivesLayoutSpacing25
    } else {
        KozmosDimensions.primitivesLayoutSpacing50
    }

private val KozmosTimelineDensity.itemBottomPadding
    get() = if (this == KozmosTimelineDensity.Compact) {
        KozmosDimensions.primitivesLayoutSpacing200
    } else {
        KozmosDimensions.primitivesLayoutSpacing400
    }

/** Where an event's first line of words has its middle, whichever part says it: its dot is level with it. */
private val FirstLineMiddle = HorizontalAlignmentLine(::min)

/** Says where the middle of this text's first line is: a text of [size] on its own line. */
@Composable
private fun Modifier.saysItsFirstLine(size: TextUnit): Modifier {
    val middle = with(LocalDensity.current) { kozmosLineToPx(size) / 2 }.roundToInt()
    return layout { measurable, constraints ->
        val text = measurable.measure(constraints)
        layout(text.width, text.height, mapOf(FirstLineMiddle to middle)) { text.place(0, 0) }
    }
}

@Composable
fun KozmosTimeline(
    modifier: Modifier = Modifier,
    density: KozmosTimelineDensity = KozmosTimelineDensity.Default,
    content: @Composable ColumnScope.() -> Unit
) {
    CompositionLocalProvider(LocalKozmosTimelineDensity provides density) {
        Column(
            modifier = modifier,
            verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing0)
        ) {
            content()
        }
    }
}

@Composable
fun KozmosTimelineItem(
    modifier: Modifier = Modifier,
    isLast: Boolean = false,
    content: @Composable ColumnScope.() -> Unit
) {
    val density = LocalKozmosTimelineDensity.current
    val line = with(LocalDensity.current) { kozmosLineToPx(14.sp) }
    Layout(
        modifier = modifier.fillMaxWidth(),
        content = {
            // The one marker every event has (decision 309), a mark on a
            // surface: theme/600 (decision 59).
            Box(Modifier.size(DotSize).background(KozmosThemeTokens.primitivesColorsTheme600, CircleShape))
            Column(
                modifier = Modifier.padding(start = WordsStart),
                verticalArrangement = Arrangement.spacedBy(density.contentSpacing),
                content = content
            )
            if (!isLast) Box(Modifier.width(LineWidth).background(KozmosThemeTokens.semanticsBorderSubtle, CircleShape))
        }
    ) { measurables, constraints ->
        val dot = measurables[0].measure(Constraints())
        val words = measurables[1].measure(constraints.copy(minHeight = 0))
        val under = if (isLast) 0 else density.itemBottomPadding.roundToPx()
        val height = constraints.constrainHeight(words.height + under)
        // An event that begins with something else than a time or a title: a line of its size.
        val middle = words[FirstLineMiddle].takeIf { it != AlignmentLine.Unspecified } ?: (line / 2).roundToInt()
        // From under this dot to over the next event's, whose first line is
        // taken to be as tall as this one's.
        val clear = dot.height / 2 + LineGap.roundToPx()
        val joining = measurables.getOrNull(2)?.measure(Constraints.fixedHeight((height - 2 * clear).coerceAtLeast(0)))
        layout(words.width, height) {
            val centre = DotMiddle.roundToPx()
            joining?.placeRelative(centre - joining.width / 2, middle + clear)
            dot.placeRelative(centre - dot.width / 2, middle - dot.height / 2)
            words.placeRelative(0, 0)
        }
    }
}

private val DotSize = 10.dp
private val LineWidth = KozmosDimensions.primitivesLayoutSpacing25

/** From the start edge to the middle of the dots, and to the words. */
private val DotMiddle = 14.dp
private val WordsStart = 36.dp

/** Between a dot and the line at either side of it. */
private val LineGap = KozmosDimensions.primitivesLayoutSpacing50

@Composable
fun KozmosTimelineTime(
    time: String,
    modifier: Modifier = Modifier
) {
    Text(
        text = time,
        style = kozmosTextStyle(14.sp, weight = FontWeight.Normal),
        color = KozmosThemeTokens.primitivesColorsForeground400,
        modifier = modifier.saysItsFirstLine(14.sp)
    )
}

@Composable
fun KozmosTimelineTitle(
    title: String,
    modifier: Modifier = Modifier
) {
    Text(
        text = title,
        // The same in either density, which changes the room alone (decision 309).
        style = kozmosTextStyle(16.sp, weight = FontWeight.SemiBold),
        color = KozmosInk.Default,
        modifier = modifier.saysItsFirstLine(16.sp)
    )
}

@Composable
fun KozmosTimelineDescription(
    description: String,
    modifier: Modifier = Modifier
) {
    Text(
        text = description,
        style = kozmosTextStyle(14.sp, weight = FontWeight.Normal),
        color = KozmosThemeTokens.primitivesColorsForeground400,
        modifier = modifier.saysItsFirstLine(14.sp)
    )
}

// The names before decision 274 (the owner's ruling of 20 Dec 2026): every
// public type takes the Kozmos prefix. Kept for one minor release.

/** `KozmosTimelineItem` is the item's composable, so the entry is `KozmosTimelineEntry`. */
@Deprecated("Renamed KozmosTimelineEntry (decision 274)", ReplaceWith("KozmosTimelineEntry"))
typealias TimelineItem = KozmosTimelineEntry
