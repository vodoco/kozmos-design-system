package com.kozmos.components.metastrip

import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.kozmosTextStyle

/**
 * One fact in a [KozmosMetaStrip]: a label and the value it describes.
 *
 * The label is required even when it is not drawn. A tile reading "$$$$" or
 * "4.5" is clear to someone looking at it and meaningless to someone listening,
 * so the label always reaches TalkBack.
 *
 * [icon], React's (GAP-438), is drawn before the value in its colour, and is
 * decoration: the label says what it shows.
 */
data class KozmosMetaStripItem(
    val label: String,
    val value: String,
    val showLabel: Boolean = false,
    val icon: (@Composable () -> Unit)? = null
)

/**
 * A row of small facts about one thing, each a label and a value.
 *
 * Measured from the SDK's POI detail card (`HbFSXhCPxKUy2fWa5x9TKO`, node
 * `241:4772`, 2026-09-14): a 64-tall strip of bordered tiles. It scrolls rather
 * than wrapping, because a fact tile on a second row reads as a different kind
 * of thing. Facts that fit share its width between them.
 *
 * Domain-neutral: it knows about facts, not about places.
 */
@Composable
fun KozmosMetaStrip(
    items: List<KozmosMetaStripItem>,
    modifier: Modifier = Modifier
) {
    val border = KozmosThemeTokens.semanticsBorderSubtle

    Column(modifier = modifier.background(KozmosThemeTokens.primitivesColorsBackground0)) {
        Divider(border)
        Facts(
            items,
            border,
            Modifier
                .fillMaxWidth()
                // 64 with its two lines, and taller only where the reader's font
                // size needs it: at the largest a drawn label was cut.
                .heightIn(min = STRIP_HEIGHT.dp - 2.dp)
                // Hands on the strip's own width as the least the facts take.
                .horizontalScroll(rememberScrollState())
        )
        Divider(border)
    }
}

/**
 * The facts side by side with a line between them, each as tall as the tallest.
 * They share a strip with room to spare, as the web's do; with none each keeps
 * its own width, at least 128, and the strip scrolls.
 */
@Composable
private fun Facts(items: List<KozmosMetaStripItem>, line: Color, modifier: Modifier) {
    Layout(
        content = {
            items.forEach { Tile(it) }
            repeat(items.size - 1) { Box(Modifier.background(line)) }
        },
        modifier = modifier
    ) { measurables, constraints ->
        val facts = measurables.take(items.size)
        val lineWidth = 1.dp.roundToPx()
        val lines = lineWidth * (items.size - 1).coerceAtLeast(0)
        val widths = sharedWidths(
            facts.map { it.maxIntrinsicWidth(Constraints.Infinity).coerceAtLeast(MIN_TILE_WIDTH.dp.roundToPx()) },
            constraints.minWidth - lines
        )
        val height = facts.mapIndexed { index, fact -> fact.minIntrinsicHeight(widths[index]) }
            .fold(constraints.minHeight) { tallest, own -> maxOf(tallest, own) }
        val tiles = facts.mapIndexed { index, fact -> fact.measure(Constraints.fixed(widths[index], height)) }
        val between = measurables.drop(items.size).map { it.measure(Constraints.fixed(lineWidth, height)) }
        layout(widths.sum() + lines, height) {
            var x = 0
            tiles.forEachIndexed { index, tile ->
                tile.placeRelative(x, 0)
                x += tile.width
                between.getOrNull(index)?.placeRelative(x, 0)
                x += lineWidth
            }
        }
    }
}

/**
 * [own] widths grown to fill [room]: equal shares, but for one that needs more
 * than its share, which keeps its own. With no room to spare, [own].
 */
private fun sharedWidths(own: List<Int>, room: Int): List<Int> {
    if (own.isEmpty() || own.sum() >= room) return own
    var sharing = own.indices.toList()
    var left = room
    while (true) {
        val (wide, rest) = sharing.partition { own[it] > left / sharing.size }
        if (wide.isEmpty()) break
        left -= wide.sumOf { own[it] }
        sharing = rest
    }
    val share = left / sharing.size
    // The pixels that do not divide go one each to the first.
    val spare = left % sharing.size
    return own.mapIndexed { index, width ->
        val place = sharing.indexOf(index)
        if (place < 0) width else share + if (place < spare) 1 else 0
    }
}

@Composable
private fun Divider(color: Color) {
    Box(
        Modifier
            .fillMaxWidth()
            .height(1.dp)
            .background(color)
    )
}

@Composable
private fun Tile(item: KozmosMetaStripItem) {
    Column(
        modifier = Modifier
            .padding(horizontal = 16.dp, vertical = KozmosDimensions.primitivesLayoutSpacing50)
            .clearAndSetSemantics { contentDescription = "${item.label}: ${item.value}" },
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing25, Alignment.CenterVertically)
    ) {
        Row(
            horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing50),
            verticalAlignment = Alignment.CenterVertically
        ) {
            item.icon?.let { icon ->
                CompositionLocalProvider(LocalContentColor provides KozmosInk.Default) { icon() }
            }
            Text(
                text = item.value,
                style = kozmosTextStyle(16.sp),
                fontWeight = FontWeight.Medium,
                color = KozmosInk.Default
            )
        }
        if (item.showLabel) {
            Text(
                text = item.label,
                style = kozmosTextStyle(12.sp),
                color = KozmosThemeTokens.primitivesColorsForeground400
            )
        }
    }
}

private const val STRIP_HEIGHT = 64
private const val MIN_TILE_WIDTH = 128
