package com.kozmos.components.pagination


import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.HorizontalAlignmentLine
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.Measured
import androidx.compose.ui.layout.Placeable
import androidx.compose.ui.unit.constrainHeight
import androidx.compose.ui.unit.constrainWidth
import androidx.compose.ui.unit.dp
import com.kozmos.components.icon.KozmosPartMarks
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.components.kozmosNamedRegion

/**
 * The pagination's parts in a row that wraps, as React's `flex flex-row
 * flex-wrap justify-center items-center gap-1` does and #392's
 * KozmosPaginationRowLayout wraps SwiftUI's: each part keeps its own width,
 * a part that would pass the end of a line starts the next one, each line is
 * centred, and each part sits on its line's middle, lines 4dp apart. A part
 * wider than the whole line is given the line's width. Placement is relative,
 * so right to left mirrors it. It takes all the room it is given, as React's
 * `w-full` does, so its lines are centred there (decision 308): it was as
 * wide as its longest line, at the start. The parts sit 4dp apart along a
 * line, React's `gap-1`, so Previous, three pages and Next are one line on a
 * 360dp phone.
 *
 * It was a Row, which cannot wrap: with 44dp links, Code Connect's Basic
 * composition, 346dp, is wider than a 360dp phone's 328dp line, and the Row
 * squeezed Next to 64dp of its 82; on a 379dp line it squeezed the Ellipsis
 * composition's Next to 27dp, its word broken over four lines.
 * The content is still a [RowScope], so a call that compiled compiles, but
 * the scope's `weight`, `align` and `alignBy` do nothing here: a wrapping
 * row has no room to share out and centres every part.
 */
@Composable
fun KozmosPagination(
    modifier: Modifier = Modifier,
    // The navigation's name, as React's `aria-label` names its `<nav>`
    // (decision 271). Before the content, as a trailing lambda must be last.
    label: String = "pagination",
    content: @Composable RowScope.() -> Unit
) {
    Layout(content = { PaginationRowScope.content() }, modifier = modifier.kozmosNamedRegion(label).fillMaxWidth()) { measurables, constraints ->
        val gap = PaginationGap.roundToPx()
        val loose = constraints.copy(minWidth = 0, minHeight = 0)
        val placeables = measurables.map { it.measure(loose) }
        val lineWidth = if (constraints.hasBoundedWidth) constraints.maxWidth else Int.MAX_VALUE
        val lines = mutableListOf<MutableList<Placeable>>()
        var widthSoFar = 0
        for (placeable in placeables) {
            val line = lines.lastOrNull()
            if (line == null || widthSoFar + gap + placeable.width > lineWidth) {
                lines += mutableListOf(placeable)
                widthSoFar = placeable.width
            } else {
                line += placeable
                widthSoFar += gap + placeable.width
            }
        }
        val widths = lines.map { line -> line.sumOf { it.width } + gap * (line.size - 1) }
        val heights = lines.map { line -> line.maxOf { it.height } }
        val width = constraints.constrainWidth(widths.maxOrNull() ?: 0)
        val height = constraints.constrainHeight(heights.sum() + gap * (lines.size - 1).coerceAtLeast(0))
        layout(width, height) {
            var y = 0
            lines.forEachIndexed { index, line ->
                var x = (width - widths[index]) / 2
                for (placeable in line) {
                    placeable.placeRelative(x, y + Alignment.CenterVertically.align(placeable.height, heights[index]))
                    x += placeable.width + gap
                }
                y += heights[index] + gap
            }
        }
    }
}

/**
 * The signature before `label` (decision 271), kept for a call that passes
 * the content by position inside the parentheses. Every parameter is
 * required here, so only such a call comes here.
 */
@Composable
fun KozmosPagination(
    modifier: Modifier,
    content: @Composable RowScope.() -> Unit
) = KozmosPagination(modifier, "pagination", content)

/** The pagination's [RowScope]: its parts are placed by the wrapping row, so these change nothing. */
private object PaginationRowScope : RowScope {
    override fun Modifier.weight(weight: Float, fill: Boolean): Modifier = this
    override fun Modifier.align(alignment: Alignment.Vertical): Modifier = this
    override fun Modifier.alignBy(alignmentLine: HorizontalAlignmentLine): Modifier = this
    override fun Modifier.alignByBaseline(): Modifier = this
    override fun Modifier.alignBy(alignmentLineBlock: (Measured) -> Int): Modifier = this
}

/**
 * A page: black words, and the page the visitor is on white with a blue edge
 * and a blue number (decision 308).
 *
 * [enabled] false takes no press, says so to TalkBack and draws the one
 * disabled grey (decision 301), as React's `aria-disabled` does.
 */
@Composable
fun KozmosPaginationLink(
    text: String,
    isActive: Boolean = false,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    // Last, so a call by position still compiles.
    enabled: Boolean = true
) {
    val trackEvent = com.kozmos.providers.LocalKozmosAnalytics.current
    val current = isActive && enabled
    PaginationPart(
        onClick = {
            trackEvent(com.kozmos.providers.KozmosAnalyticsEvent(component = "Pagination", eventName = "page_changed"))
            onClick()
        },
        enabled = enabled,
        // A 44dp square, as React's link is Button's icon size in touch
        // (`h-icon-control w-icon-control`), and all of it takes a press.
        // It was 36.
        modifier = modifier.defaultMinSize(minWidth = PaginationTarget),
        current = current
    ) {
        Text(
            text = text,
            color = if (current) KozmosThemeTokens.primitivesColorsTheme600 else paginationInk(enabled),
            style = MaterialTheme.typography.labelLarge
        )
    }
}

/** The page before. [enabled] false, as on the first page, is [KozmosPaginationLink]'s. */
@Composable
fun KozmosPaginationPrevious(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    /**
     * The word drawn beside the arrow, and what TalkBack says. "Previous" by
     * default, as React's `label`; a product that translates passes its own.
     */
    label: String = "Previous",
    enabled: Boolean = true
) {
    PaginationPart(
        onClick = onClick,
        enabled = enabled,
        modifier = modifier,
        padding = PaddingValues(start = BesideTheChevron, end = BesideTheWord)
    ) {
        // Decoration, as React's hidden chevron: the word names the
        // control. Described as "Previous" too, TalkBack said it twice.
        Icon(KozmosPartMarks.ChevronBack, contentDescription = null, tint = paginationInk(enabled), modifier = Modifier.size(16.dp))
        Spacer(modifier = Modifier.width(KozmosDimensions.primitivesLayoutSpacing50))
        Text(label, color = paginationInk(enabled), style = MaterialTheme.typography.labelLarge)
    }
}

/** The page after. [enabled] false, as on the last page, is [KozmosPaginationLink]'s. */
@Composable
fun KozmosPaginationNext(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    /**
     * The word drawn beside the arrow, and what TalkBack says. "Next" by
     * default, as React's `label`; a product that translates passes its own.
     */
    label: String = "Next",
    enabled: Boolean = true
) {
    PaginationPart(
        onClick = onClick,
        enabled = enabled,
        modifier = modifier,
        padding = PaddingValues(start = BesideTheWord, end = BesideTheChevron)
    ) {
        Text(label, color = paginationInk(enabled), style = MaterialTheme.typography.labelLarge)
        Spacer(modifier = Modifier.width(KozmosDimensions.primitivesLayoutSpacing50))
        // Decoration, as React's hidden chevron: the word names the
        // control. Described as "Next" too, TalkBack said it twice.
        Icon(KozmosPartMarks.ChevronForward, contentDescription = null, tint = paginationInk(enabled), modifier = Modifier.size(16.dp))
    }
}

/** What takes a press in the row: 44 tall, as every part is (decision 82), on a button's corner. */
@Composable
private fun PaginationPart(
    onClick: () -> Unit,
    enabled: Boolean,
    modifier: Modifier,
    current: Boolean = false,
    padding: PaddingValues = PaddingValues(0.dp),
    content: @Composable RowScope.() -> Unit
) {
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
    Row(
        modifier = modifier
            .defaultMinSize(minHeight = PaginationTarget)
            .clip(shape)
            .background(
                when {
                    !enabled -> KozmosDisabled.Fill
                    current -> KozmosThemeTokens.primitivesColorsBackground0
                    else -> Color.Transparent
                }
            )
            // Guarded here as well as by `enabled`: in Compose 1.6 a disabled
            // node's semantics click still runs its handler.
            .clickable(enabled = enabled) { if (enabled) onClick() }
            .then(if (current) Modifier.border(1.dp, KozmosThemeTokens.primitivesColorsTheme600, shape) else Modifier)
            .padding(padding),
        horizontalArrangement = Arrangement.Center,
        verticalAlignment = Alignment.CenterVertically,
        content = content
    )
}

@Composable
@ReadOnlyComposable
private fun paginationInk(enabled: Boolean): Color = if (enabled) KozmosInk.Default else KozmosDisabled.Ink

/** A page link's side, and Previous's and Next's height: React's touch size, 44. */
private val PaginationTarget = 44.dp

/** Beside Previous's and Next's chevron, and beside their word: React's `ps-2.5` and `pe-4`. */
private val BesideTheChevron = 10.dp
private val BesideTheWord = KozmosDimensions.primitivesLayoutSpacing200

/** Between two parts, and between two lines of them: React's `gap-1`. */
private val PaginationGap = KozmosDimensions.primitivesLayoutSpacing50

@Composable
fun KozmosPaginationEllipsis(modifier: Modifier = Modifier) {
    // React's 36 (`h-9 w-9`): it takes no press.
    Box(
        modifier = modifier.defaultMinSize(minWidth = 36.dp, minHeight = 36.dp),
        contentAlignment = Alignment.Center
    ) {
        // The web's three dots; TalkBack reads what it read when they were words.
        Icon(
            KozmosPointrIcons.DotsHorizontal,
            contentDescription = "...",
            tint = KozmosThemeTokens.primitivesColorsForeground400,
            modifier = Modifier.size(16.dp)
        )
    }
}
