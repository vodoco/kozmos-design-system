package com.kozmos.components.dynamicisland

import androidx.compose.animation.animateContentSize
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.foundation.layout.wrapContentWidth
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.kozmos.components.icon.KozmosIcon
import com.kozmos.components.icon.KozmosIconSize
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.kozmosShadow
import com.kozmos.tokens.KozmosShadowRole
import com.kozmos.tokens.LocalKozmosUseDarkTokens

enum class KozmosDynamicIslandState {
    Compact,
    Expanded,
    Minimal
}

/**
 * The island's sizes, Apple's (decision 240, 9 Dec 2026: GAP-343, GAP-346):
 * the HIG's Live Activities > Specifications > iOS dimensions, in dp, as
 * React, Vue, SwiftUI and Figma draw them.
 */
internal object KozmosDynamicIslandMetrics {
    /** Apple gives the compact regions' widths, not a total: it keeps 240. */
    val CompactWidth = 240.dp
    val CompactHeight = 36.67.dp
    val MinimalMinWidth = 36.67.dp
    val MinimalMaxWidth = 45.dp
    val MinimalHeight = 36.67.dp
    /** The expanded card is the window less 11 at each side, at most 408. */
    val ExpandedInset = 11.dp
    val ExpandedMaxWidth = 408.dp
    val ExpandedMinHeight = 84.dp
    val ExpandedMaxHeight = 160.dp
    const val ExpandedRadius = 32f
    const val PillRadius = 100f
    /** What the expanded content and the compact ends keep from the edge. */
    val Padding = 16.dp
    /** Between the expanded regions' rows, and between the two ends. */
    val RegionSpacing = 8.dp
    /**
     * A 16 glyph that starts the compact leading slot is concentric with the
     * capsule's round end, (36.67 - 16) / 2 from it (decision 238, GAP-341).
     */
    val CompactGlyphInset = (CompactHeight - 16.dp) / 2

    /** The expanded card's width in a [window] wide window: 371 in 393. */
    fun expandedWidth(window: Dp): Dp = minOf(window - ExpandedInset * 2, ExpandedMaxWidth)
}

@Composable
fun KozmosDynamicIsland(
    modifier: Modifier = Modifier,
    state: KozmosDynamicIslandState = KozmosDynamicIslandState.Compact,
    compactLeading: @Composable () -> Unit = {},
    compactTrailing: @Composable () -> Unit = {},
    /** The expanded island's content, laid out freely, when no region is given. */
    expandedContent: @Composable () -> Unit = {},
    minimalContent: @Composable () -> Unit = {},
    /**
     * A Kozmos icon's name for the compact leading slot, drawn at 16 and
     * concentric with the capsule's round end, (36.67 - 16) / 2 from it
     * (GAP-341, decision 238). Set, it is drawn in place of [compactLeading],
     * which may be words and keeps 16: the web tells an icon from words by
     * itself, a composable here cannot be read.
     */
    compactLeadingIcon: String? = null,
    /**
     * The expanded island's regions, as ActivityKit's
     * `DynamicIslandExpandedRegion`s (decision 240): leading and trailing at
     * the two ends of a top row, center under them, bottom across the full
     * width, last, 8 apart. Any one given draws the regions in place of
     * [expandedContent].
     */
    expandedLeading: (@Composable () -> Unit)? = null,
    expandedTrailing: (@Composable () -> Unit)? = null,
    expandedCenter: (@Composable () -> Unit)? = null,
    expandedBottom: (@Composable () -> Unit)? = null
) {
    val m = KozmosDynamicIslandMetrics
    val expandedWidth = m.expandedWidth(LocalConfiguration.current.screenWidthDp.dp)
    val radius by animateFloatAsState(
        targetValue = if (state == KozmosDynamicIslandState.Expanded) m.ExpandedRadius else m.PillRadius,
        label = "KozmosDynamicIslandRadius"
    )
    val regions = expandedLeading != null || expandedTrailing != null ||
        expandedCenter != null || expandedBottom != null

    // The island is black in both themes, so what sits in it reads from the
    // dark palette, as SwiftUI scopes its island to the dark scheme. Until
    // 2026-09-22 its content took the page's theme: dark ink on black in light
    // mode.
    // Its shadow falls on the page, so that is the page's theme's.
    val shape = RoundedCornerShape(radius.dp)
    val lifted = modifier.kozmosShadow(KozmosShadowRole.Overlay, shape)
    CompositionLocalProvider(LocalKozmosUseDarkTokens provides true) {
        Surface(
            modifier = lifted,
            shape = shape,
            color = Color.Black,
            contentColor = KozmosInk.Default,
            tonalElevation = 8.dp
        ) {
            // The surface wraps this box, whose size moves to each state's
            // (decision 240): compact's fixed one, minimal's and expanded's
            // from their content. animateContentSize moves it on the system's
            // animator duration scale, as animateDpAsState did, and draws the
            // first state still; the surface's shape is drawn at the size it
            // moves through.
            Box(modifier = Modifier.animateContentSize()) {
                when (state) {
                    // 16 in from the pill's ends, and 16 around the expanded
                    // card, as React and SwiftUI inset them. Compose drew both
                    // flush to the edge until 2026-09-22.
                    KozmosDynamicIslandState.Compact -> {
                        Row(
                            modifier = Modifier
                                .size(m.CompactWidth, m.CompactHeight)
                                .padding(
                                    start = if (compactLeadingIcon != null) m.CompactGlyphInset else m.Padding,
                                    end = m.Padding
                                ),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Box(modifier = Modifier.weight(1f), contentAlignment = Alignment.CenterStart) {
                                if (compactLeadingIcon != null) {
                                    KozmosIcon(name = compactLeadingIcon, size = KozmosIconSize.Sm)
                                } else {
                                    compactLeading()
                                }
                            }
                            Spacer(modifier = Modifier.width(m.RegionSpacing))
                            Box(modifier = Modifier.weight(1f), contentAlignment = Alignment.CenterEnd) {
                                compactTrailing()
                            }
                        }
                    }
                    // The window less 11 at each side, at most 408, and as tall
                    // as its content from 84 to 160, the content at its own
                    // height from the top and clipped beyond, as iOS clips it.
                    KozmosDynamicIslandState.Expanded -> {
                        Box(
                            modifier = Modifier
                                .width(expandedWidth)
                                .heightIn(min = m.ExpandedMinHeight, max = m.ExpandedMaxHeight)
                                .padding(m.Padding)
                        ) {
                            Box(modifier = Modifier.wrapContentHeight(Alignment.Top, unbounded = true)) {
                                if (regions) {
                                    KozmosDynamicIslandExpandedRegions(
                                        leading = expandedLeading,
                                        trailing = expandedTrailing,
                                        center = expandedCenter,
                                        bottom = expandedBottom
                                    )
                                } else {
                                    expandedContent()
                                }
                            }
                        }
                    }
                    // 36.67 tall, and as wide as its content from 36.67, a
                    // circle, to 45, an oval; centred and clipped beyond.
                    KozmosDynamicIslandState.Minimal -> {
                        Box(
                            modifier = Modifier
                                .height(m.MinimalHeight)
                                .widthIn(min = m.MinimalMinWidth, max = m.MinimalMaxWidth),
                            contentAlignment = Alignment.Center
                        ) {
                            Box(modifier = Modifier.wrapContentWidth(Alignment.CenterHorizontally, unbounded = true)) {
                                minimalContent()
                            }
                        }
                    }
                }
            }
        }
    }
}

/** ActivityKit's four regions, the ones given: a top row, center, bottom. */
@Composable
private fun KozmosDynamicIslandExpandedRegions(
    leading: (@Composable () -> Unit)?,
    trailing: (@Composable () -> Unit)?,
    center: (@Composable () -> Unit)?,
    bottom: (@Composable () -> Unit)?
) {
    val spacing = KozmosDynamicIslandMetrics.RegionSpacing
    Column(
        modifier = Modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(spacing)
    ) {
        if (leading != null || trailing != null) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(spacing),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Box(modifier = Modifier.weight(1f), contentAlignment = Alignment.CenterStart) {
                    leading?.invoke()
                }
                Box(contentAlignment = Alignment.CenterEnd) {
                    trailing?.invoke()
                }
            }
        }
        if (center != null) {
            Box(modifier = Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
                center()
            }
        }
        if (bottom != null) {
            Box(modifier = Modifier.fillMaxWidth()) {
                bottom()
            }
        }
    }
}
