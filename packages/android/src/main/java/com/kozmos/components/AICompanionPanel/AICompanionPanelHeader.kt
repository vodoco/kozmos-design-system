package com.kozmos.components.aicompanionpanel

import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.Placeable
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.traversalIndex
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.constrainHeight
import androidx.compose.ui.unit.constrainWidth
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.adaptivemapshell.LocalKozmosPanelClearanceTop
import com.kozmos.components.adaptivemapshell.LocalKozmosPanelInsetTop
import com.kozmos.components.aimessagelist.kozmosHairline
import com.kozmos.components.daterangepicker.STACKED_FROM
import com.kozmos.components.heading.KozmosHeadingLevel
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.iconbutton.KozmosPlaceIconButton
import com.kozmos.components.surface.KozmosCorner
import com.kozmos.components.surface.KozmosEdge
import com.kozmos.components.surface.KozmosPlaceButtons
import com.kozmos.components.surface.kozmosDrawnSize
import com.kozmos.components.surface.kozmosInsideEdge
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.kozmosTextStyle

/** How the assistant's panel is headed, as React's `headerVariant` (GAP-506). */
enum class KozmosAICompanionPanelHeaderVariant {
    /** The assistant's mark before the title, and a line under the two. */
    Default,

    /**
     * As a product's own side panel is headed: no mark and no line, the title
     * in a level 5 heading's type, 16 from the panel's top and side.
     */
    Panel
}

/** Between the things in the header, React's `gap-2`. */
private val Gap: Dp = KozmosDimensions.primitivesLayoutSpacing100

/**
 * The panel's header: the assistant's mark, the title, the app's [actions]
 * and, given [onClose], the close, which keeps the end. The title gives way to
 * the actions, cut short; where they do not fit all the same they go on under
 * one another at the end, as the web's (GAP-501). At a large text size they
 * would leave the title nothing: from [STACKED_FROM] they stand under it, as
 * the iPhone's do, and it takes the lines it needs. [variant] Panel draws
 * neither the mark nor the line (GAP-506).
 */
@Composable
internal fun KozmosAICompanionPanelHeader(
    title: String,
    onClose: (() -> Unit)?,
    closeLabel: String,
    actions: (@Composable () -> Unit)?,
    variant: KozmosAICompanionPanelHeaderVariant
) {
    val plain = variant == KozmosAICompanionPanelHeaderVariant.Panel
    val rule = KozmosThemeTokens.semanticsBorderSubtle
    val over = if (plain) KozmosDimensions.primitivesLayoutSpacing200 else KozmosDimensions.primitivesLayoutSpacing150
    // In a shell's panel, the room above the header tops up what the shell
    // already leaves, and keeps the grip's clearance in a sheet.
    val top = maxOf(LocalKozmosPanelClearanceTop.current, over - LocalKozmosPanelInsetTop.current)
    val modifier = Modifier
        .fillMaxWidth()
        .then(if (plain) Modifier else Modifier.kozmosHairline(rule, top = false).kozmosInsideEdge(KozmosEdge.Bottom))
        .padding(
            start = KozmosDimensions.primitivesLayoutSpacing200,
            end = KozmosDimensions.primitivesLayoutSpacing200,
            top = top.coerceAtLeast(0.dp),
            bottom = KozmosDimensions.primitivesLayoutSpacing150
        )
    // As it is drawn, 44: 16 from the end, 12 over it and under it.
    val close: (@Composable () -> Unit)? = onClose?.let {
        { KozmosPlaceIconButton(KozmosPointrIcons.XClose, closeLabel, it, Modifier.kozmosDrawnSize()) }
    }
    if (actions != null && LocalDensity.current.fontScale >= STACKED_FROM) {
        return ActionsUnder(modifier, { MarkAndTitle(title, plain, lines = Int.MAX_VALUE) }, actions, close)
    }
    Row(modifier, Arrangement.spacedBy(Gap), Alignment.CenterVertically) {
        // Everything but the close, which is measured first and so never
        // gives up its room.
        Row(Modifier.weight(1f), verticalAlignment = Alignment.CenterVertically) {
            MarkAndTitle(title, plain, lines = 1)
            if (actions != null) HeaderActions(actions)
        }
        close?.invoke()
    }
}

/** The assistant's mark, unless the header is a [plain] panel's, and the title in what is left. */
@Composable
private fun RowScope.MarkAndTitle(title: String, plain: Boolean, lines: Int) {
    if (!plain) {
        Box(
            Modifier
                .size(32.dp)
                .border(1.dp, KozmosThemeTokens.semanticsBorderSubtle, CircleShape)
                .clearAndSetSemantics { },
            contentAlignment = Alignment.Center
        ) {
            Icon(
                KozmosPointrIcons.Stars01,
                contentDescription = null,
                tint = KozmosThemeTokens.primitivesColorsTheme600,
                modifier = Modifier.size(16.dp)
            )
        }
        Spacer(Modifier.width(Gap))
    }
    Text(
        text = title,
        modifier = Modifier.weight(1f).semantics { heading() },
        style = if (plain) kozmosTextStyle(KozmosHeadingLevel.H5.fontSize.sp, weight = FontWeight.Bold)
        else MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.SemiBold),
        maxLines = lines,
        overflow = TextOverflow.Ellipsis
    )
}

/**
 * The header at a large text size: [words] and the [close] on the first line
 * and the [actions] under them, at the end. The actions are still reached
 * before the close, by TalkBack and the keyboard both.
 */
@Composable
private fun ActionsUnder(
    modifier: Modifier,
    words: @Composable RowScope.() -> Unit,
    actions: @Composable () -> Unit,
    close: (@Composable () -> Unit)?
) = Layout(
    content = {
        Row(verticalAlignment = Alignment.CenterVertically, content = words)
        HeaderActions(actions)
        Box(Modifier.semantics { isTraversalGroup = true; traversalIndex = 1f }) { close?.invoke() }
    },
    modifier = modifier.semantics { isTraversalGroup = true }
) { (first, second, last), constraints ->
    val gap = Gap.roundToPx()
    val width = constraints.maxWidth
    val loose = constraints.copy(minWidth = 0, minHeight = 0)
    val end = last.measure(loose)
    val title = first.measure(loose.copy(maxWidth = (width - if (end.width > 0) end.width + gap else 0).coerceAtLeast(0)))
    val under = second.measure(loose)
    val line = maxOf(title.height, end.height)
    layout(width, line + if (under.height > 0) gap + under.height else 0) {
        title.placeRelative(0, (line - title.height) / 2)
        under.placeRelative(width - under.width, line + gap)
        end.placeRelative(width - end.width, (line - end.height) / 2)
    }
}

/**
 * The app's [actions], 8 after the title and 8 apart, each as large as it is
 * drawn: a row at the end, and more rows of it where one does not hold them.
 * Nothing in it takes no room. An outline neutral button among them is black
 * in the subtle edge, as the close beside it is.
 */
@Composable
private fun HeaderActions(actions: @Composable () -> Unit) {
    Layout({ KozmosPlaceButtons(actions) }) { measurables, constraints ->
        val gap = Gap.roundToPx()
        val room = (constraints.maxWidth - gap).coerceAtLeast(0)
        // Its 48 target reaches 2 past what is drawn, on every side.
        fun beyond(side: Int) = with(KozmosCorner) { beyondDrawing(side) }
        fun Placeable.across() = width - 2 * beyond(width)
        fun Placeable.tall() = height - 2 * beyond(height)
        val lines = mutableListOf<MutableList<Placeable>>()
        var used = 0
        for (measurable in measurables) {
            val action = measurable.measure(constraints.copy(minWidth = 0, minHeight = 0, maxWidth = room))
            if (action.width == 0) continue
            if (lines.isEmpty() || used + gap + action.across() > room) {
                lines += mutableListOf(action)
                used = action.across()
            } else {
                lines.last() += action
                used += gap + action.across()
            }
        }
        if (lines.isEmpty()) return@Layout layout(0, 0) { }
        fun List<Placeable>.across() = sumOf { it.across() } + (size - 1) * gap
        val width = constraints.constrainWidth(gap + lines.maxOf { it.across() })
        val height = constraints.constrainHeight(lines.sumOf { line -> line.maxOf { it.tall() } } + (lines.size - 1) * gap)
        layout(width, height) {
            var y = 0
            for (line in lines) {
                val tall = line.maxOf { it.tall() }
                var x = width - line.across()
                for (action in line) {
                    action.placeRelative(x - beyond(action.width), y + (tall - action.tall()) / 2 - beyond(action.height))
                    x += action.across() + gap
                }
                y += tall + gap
            }
        }
    }
}
