package com.kozmos.components.breadcrumb

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.offset
import com.kozmos.components.icon.KozmosPartMarks
import com.kozmos.components.icon.LocalKozmosIconHostSize
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens

/**
 * The trail to the page the visitor is on, from the start edge, 8 between a
 * name and its chevron. A trail longer than its room goes on to another line,
 * as React's does: on one line the page the visitor is on was the part cut
 * off. A chevron stays with the name before it.
 *
 * [separator] is drawn in the chevron's place, in its colour (GAP-410), and
 * is decoration as it is; a KozmosIcon takes the chevron's size, 14. One that
 * points is yours to turn right to left.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun KozmosBreadcrumb(
    items: List<String>,
    onItemClick: (Int) -> Unit,
    modifier: Modifier = Modifier,
    separator: (@Composable () -> Unit)? = null
) {
    FlowRow(
        modifier = modifier,
        horizontalArrangement = Arrangement.spacedBy(CrumbGap),
        verticalArrangement = Arrangement.spacedBy(CrumbGap)
    ) {
        items.forEachIndexed { index, item ->
            val isLast = index == items.size - 1
            Crumb(goesOn = !isLast, separator) {
                Text(
                    text = item,
                    style = MaterialTheme.typography.bodyMedium,
                    color = if (isLast) KozmosInk.Default else KozmosThemeTokens.primitivesColorsForeground400,
                    modifier = Modifier
                        .clickable(enabled = !isLast) { onItemClick(index) }
                        // The page the visitor is on, as React's
                        // `aria-current="page"`: selected, as the navigation
                        // item marks its current destination.
                        .semantics { if (isLast) selected = true }
                )
            }
        }
    }
}

/**
 * A name and, where the trail goes on, the chevron or [separator] after it. The name takes
 * the lines it needs in what the chevron leaves: a Row's `weight` gives it
 * nothing where the room has no end.
 */
@Composable
private fun Crumb(goesOn: Boolean, separator: (@Composable () -> Unit)?, name: @Composable () -> Unit) {
    Layout(content = {
        name()
        if (goesOn && separator != null) {
            Box(Modifier.clearAndSetSemantics {}) {
                CompositionLocalProvider(
                    LocalContentColor provides KozmosThemeTokens.primitivesColorsForeground400,
                    LocalKozmosIconHostSize provides CrumbMark
                ) {
                    ProvideTextStyle(MaterialTheme.typography.bodyMedium, separator)
                }
            }
        } else if (goesOn) {
            Icon(
                imageVector = KozmosPartMarks.ChevronForward,
                contentDescription = null,
                tint = KozmosThemeTokens.primitivesColorsForeground400,
                modifier = Modifier.size(CrumbMark)
            )
        }
    }) { measurables, constraints ->
        val loose = constraints.copy(minWidth = 0, minHeight = 0)
        val chevron = measurables.getOrNull(1)?.measure(loose)
        val after = if (chevron == null) 0 else CrumbGap.roundToPx() + chevron.width
        val words = measurables[0].measure(loose.offset(horizontal = -after))
        val height = maxOf(words.height, chevron?.height ?: 0)
        layout(words.width + after, height) {
            words.placeRelative(0, (height - words.height) / 2)
            chevron?.placeRelative(words.width + after - chevron.width, (height - chevron.height) / 2)
        }
    }
}

/** Between a name and a chevron, and between two lines of a trail: Figma's 8. */
private val CrumbGap = KozmosDimensions.primitivesLayoutSpacing100

/** The chevron, and a KozmosIcon in its place. */
private val CrumbMark = 14.dp
