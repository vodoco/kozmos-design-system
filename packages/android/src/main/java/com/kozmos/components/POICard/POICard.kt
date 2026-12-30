package com.kozmos.components.poicard

import androidx.compose.foundation.BorderStroke
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.KozmosPlaceButtons
import com.kozmos.components.surface.kozmosShadow
import com.kozmos.tokens.KozmosDimensions

import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.Placeable
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.kozmos.tokens.KozmosShadowRole
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.iconbutton.KozmosIconButton
import com.kozmos.components.motion.rememberKozmosAnimationsOn
import com.kozmos.components.surface.kozmosDrawnHeight
import com.kozmos.components.surface.kozmosInsideEdge
import com.kozmos.tokens.kozmosTextStyle

/**
 * A place's quick card, over the map or in a list, React's `POICard`: its
 * picture, its name with the line under it, badges, a description and its
 * buttons.
 *
 * With [onClick] the place is chosen by a press on any of that but its
 * buttons. TalkBack stops on the press, then on the close and on each of the
 * [actions].
 */
@Composable
fun KozmosPOICard(
    title: String,
    modifier: Modifier = Modifier,
    category: String? = null,
    description: (@Composable () -> Unit)? = null,
    imageContent: (@Composable () -> Unit)? = null,
    /**
     * The place's buttons, on one row. An outlined, neutral KozmosButton here
     * is black in the subtle edge, as every button of a place but the main one
     * is (decision 303); one that asks for a colour keeps it.
     */
    actions: (@Composable androidx.compose.foundation.layout.RowScope.() -> Unit)? = null,
    onClose: (() -> Unit)? = null,
    /**
     * The close button's spoken name, drawn when [onClose] is set. "Close" by
     * default; a product that translates passes its own.
     */
    closeLabel: String = "Close",
    /** Under the name, each a `KozmosTag` or a `KozmosBadge`: 8 apart, on as many lines as they need. */
    badges: (@Composable () -> Unit)? = null,
    /**
     * Chooses the place: a press on the card, from edge to edge, but for its
     * [actions]' row and its close.
     */
    onClick: (() -> Unit)? = null,
    /** What the press is called, in place of the words in it. */
    selectionLabel: String? = null
) {
    val shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusContainer)
    val trackEvent = LocalKozmosAnalytics.current
    val presses = remember { MutableInteractionSource() }
    // Named by the product, the press says that and nothing it holds; the
    // close in it is a button of its own and keeps its name.
    val said = if (onClick != null && selectionLabel != null) Modifier.clearAndSetSemantics {} else Modifier
    Card(
        // As wide as its room, or as the caller's modifier says: it was 300
        // wherever it stood. The container's corner and edge, as KozmosCard's.
        modifier = modifier.fillMaxWidth().kozmosShadow(KozmosShadowRole.Raised, shape),
        shape = shape,
        border = BorderStroke(1.dp, KozmosThemeTokens.semanticsBorderSubtle),
        colors = CardDefaults.cardColors(containerColor = KozmosThemeTokens.primitivesColorsBackground0)
    ) {
        Column(Modifier.kozmosInsideEdge()) {
            Column(
                if (onClick == null) Modifier else Modifier
                    .fillMaxWidth()
                    .pressRing(presses)
                    .clickable(interactionSource = presses, indication = LocalIndication.current, role = Role.Button) {
                        trackEvent(KozmosAnalyticsEvent("POICard", "poi_selected", listOfNotNull("title" to title, category?.let { "subtitle" to it }).toMap()))
                        onClick()
                    }
                    .semantics { if (selectionLabel != null) contentDescription = selectionLabel }
            ) {
                if (imageContent != null) {
                    Box(modifier = Modifier.fillMaxWidth().height(140.dp).then(said).then(if (onClick != null) Modifier.growsUnderAPointer(presses) else Modifier)) {
                        imageContent()
                    }
                }

                Column(
                    modifier = Modifier.padding(
                        start = KozmosDimensions.primitivesLayoutSpacing200,
                        top = KozmosDimensions.primitivesLayoutSpacing200,
                        end = KozmosDimensions.primitivesLayoutSpacing200,
                        // The press reaches to the buttons, as the web's does.
                        bottom = if (actions != null) KozmosDimensions.primitivesLayoutSpacing150 else KozmosDimensions.primitivesLayoutSpacing200
                    )
                ) {
                    Row(verticalAlignment = Alignment.Top) {
                        Column(
                            modifier = Modifier.weight(1f).then(said),
                            verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing25)
                        ) {
                            Text(
                                text = title,
                                style = MaterialTheme.typography.titleLarge,
                                fontWeight = FontWeight.Bold,
                                color = KozmosInk.Default
                            )
                            if (category != null) {
                                Text(
                                    text = category,
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = KozmosThemeTokens.primitivesColorsForeground400
                                )
                            }
                        }
                        if (onClose != null) {
                            // The web's card has no close: this draws as the web's
                            // card closes do, WayfindingCard's, Pointr's x-close at
                            // 16 in the ghost icon button (decision 253).
                            KozmosIconButton(KozmosPointrIcons.XClose, onClick = onClose, contentDescription = closeLabel)
                        }
                    }

                    if (badges != null) {
                        ProvideTextStyle(MaterialTheme.typography.bodyMedium) {
                            BadgeRows(Modifier.padding(top = KozmosDimensions.primitivesLayoutSpacing150).then(said), badges)
                        }
                    }

                    if (description != null) {
                        Spacer(modifier = Modifier.height(KozmosDimensions.primitivesLayoutSpacing150))
                        // 14 on React's `leading-relaxed`, and muted, for words that
                        // name no style and no colour.
                        Column(said) {
                            CompositionLocalProvider(LocalContentColor provides KozmosThemeTokens.primitivesColorsForeground400) {
                                ProvideTextStyle(kozmosTextStyle(14.sp, line = 22.75.sp, weight = FontWeight.Normal)) { description() }
                            }
                        }
                    }
                }
            }

            if (actions != null) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100),
                    modifier = Modifier
                        .padding(
                            start = KozmosDimensions.primitivesLayoutSpacing200,
                            end = KozmosDimensions.primitivesLayoutSpacing200,
                            bottom = KozmosDimensions.primitivesLayoutSpacing200
                        )
                        .fillMaxWidth()
                        .kozmosDrawnHeight()
                ) {
                    KozmosPlaceButtons { actions() }
                }
            }
        }
    }
}

/**
 * The web's ring round the press while a keyboard's focus is on it: 2, inside
 * its box (`ring-inset`), and the card's corner cuts it.
 */
@Composable
private fun Modifier.pressRing(presses: MutableInteractionSource): Modifier {
    val focused by presses.collectIsFocusedAsState()
    if (!focused) return this
    val ring = KozmosThemeTokens.primitivesColorsTheme600
    return drawWithContent {
        drawContent()
        val width = 2.dp.toPx()
        drawRect(ring, Offset(width / 2, width / 2), Size(size.width - width, size.height - width), style = Stroke(width))
    }
}

/** The web's hover: the picture grows to 105 % in half a second, inside its frame. */
@Composable
private fun Modifier.growsUnderAPointer(presses: MutableInteractionSource): Modifier {
    val hovered by presses.collectIsHoveredAsState()
    val scale by animateFloatAsState(
        targetValue = if (hovered) 1.05f else 1f,
        animationSpec = if (rememberKozmosAnimationsOn()) tween(500, easing = PictureEasing) else snap(),
        label = "kozmos-poi-card-picture"
    )
    return clipToBounds().graphicsLayer {
        scaleX = scale
        scaleY = scale
    }
}

/** Tailwind's own curve, which `transition-transform` moves on. */
private val PictureEasing = CubicBezierEasing(0.4f, 0f, 0.2f, 1f)

/**
 * The badges, 8 apart, on to the next row where they do not fit, each its own
 * height on its row's middle line: a Tag is 24 beside a Badge's 32. FlowRow
 * leaves the shorter one at its row's top, and what it holds cannot be told
 * otherwise from here.
 */
@Composable
private fun BadgeRows(modifier: Modifier, badges: @Composable () -> Unit) {
    Layout(content = badges, modifier = modifier) { measurables, constraints ->
        val gap = KozmosDimensions.primitivesLayoutSpacing100.roundToPx()
        val loose = constraints.copy(minWidth = 0, minHeight = 0)
        val rows = mutableListOf<MutableList<Placeable>>()
        var end = 0
        for (measurable in measurables) {
            val badge = measurable.measure(loose)
            val goesOn = rows.isNotEmpty() && end + gap + badge.width <= constraints.maxWidth
            if (goesOn) rows.last() += badge else rows += mutableListOf(badge)
            end = if (goesOn) end + gap + badge.width else badge.width
        }
        val heights = rows.map { row -> row.maxOf { it.height } }
        layout(
            width = (rows.maxOfOrNull { row -> row.sumOf { it.width } + gap * (row.size - 1) } ?: 0).coerceAtLeast(constraints.minWidth),
            height = (heights.sum() + gap * (rows.size - 1).coerceAtLeast(0)).coerceAtLeast(constraints.minHeight)
        ) {
            var top = 0
            rows.forEachIndexed { index, row ->
                var start = 0
                for (badge in row) {
                    badge.placeRelative(start, top + (heights[index] - badge.height) / 2)
                    start += badge.width + gap
                }
                top += heights[index] + gap
            }
        }
    }
}
