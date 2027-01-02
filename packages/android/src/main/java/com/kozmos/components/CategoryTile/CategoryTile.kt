package com.kozmos.components.categorytile

import androidx.compose.ui.text.font.FontWeight
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.clickable
import androidx.compose.foundation.indication
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.draw.clip
import androidx.compose.foundation.border
import androidx.compose.foundation.background
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.remember
import androidx.compose.material3.LocalContentColor
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.layout
import androidx.compose.ui.unit.constrainWidth
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.offset
import com.kozmos.components.counter.KozmosCounterDefaultHeight
import com.kozmos.components.counter.KozmosCounterTone
import com.kozmos.components.counter.KozmosInkedFill
import com.kozmos.components.counter.kozmosCounterHeight
import com.kozmos.components.counter.KozmosCounter
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.LocalKozmosPictureAlpha
import com.kozmos.components.surface.kozmosRing
import com.kozmos.contracts.KozmosCategoryPresentation
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens

/**
 * A single browsable category cell.
 *
 * Mirrors the React `CategoryTile`: the tile owns presentation and selection
 * semantics only. Category identity, labels, counts, and selected state are
 * supplied by the consuming app through [KozmosCategoryPresentation]. A
 * `resultCount` draws as the system's counter at the icon square's top-right;
 * `resultCountLabel` is its spoken form, joined to the tile's name ("Cafés,
 * 12 results"), and draws nothing. A `tint` — the category's colours — takes the icon, the selection's
 * stroke and the counter's fill and ink; the square stays neutral.
 */
@Composable
fun KozmosCategoryTile(
    category: KozmosCategoryPresentation,
    onSelect: (String) -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    /** The category's own colour, as the chosen-category field wears it: it
     *  takes the icon and the counter's fill; the square stays neutral. */
    tint: KozmosCategoryTint? = null,
    icon: (@Composable () -> Unit)? = null
) {
    val trackEvent = LocalKozmosAnalytics.current
    val isEnabled = enabled && !category.disabled

    val interactions = remember { MutableInteractionSource() }
    // Not a Surface, which cuts what it holds at its shape: a name runs 3 past the tile.
    Box(
        modifier = modifier
            .fillMaxWidth()
            .semantics {
                // The count joins the name, as React's hidden span and the
                // floor selector's levels do. Not the state description: in
                // Compose that replaces the "Selected" TalkBack would say, so
                // a chosen category with results was never said to be chosen.
                contentDescription = category.resultCountLabel
                    ?.let { "${category.label}, $it" }
                    ?: category.label
                selected = category.selected
            }
            .clickable(interactionSource = interactions, indication = null, enabled = isEnabled) {
                trackEvent(
                    KozmosAnalyticsEvent(
                        component = "CategoryTile",
                        eventName = "category_selected",
                        properties = mapOf("categoryId" to category.id)
                    )
                )
                onSelect(category.id)
            },
        propagateMinConstraints = true
    ) {
        Column(
            modifier = Modifier.padding(vertical = KozmosDimensions.primitivesLayoutSpacing50),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing75)
        ) {
            // The icon goes down by what a large font size adds to the count,
            // which would cover its top.
            val iconDrop = if (category.resultCount == null) 0.dp else kozmosCounterHeight() - KozmosCounterDefaultHeight
            // The icon's square: 64, radius Control, the container edge; the
            // selection shows on it. The label sits under it, two lines at most.
            Box {
                val accent = tint?.accent ?: KozmosThemeTokens.primitivesColorsTheme600
                Box(
                    modifier = Modifier
                        .size(KozmosDimensions.primitivesLayoutSizing800)
                        // Chosen: its edge in the accent, and 1 round that at
                        // a fifth of its strength, as React's ring.
                        .then(if (category.selected && isEnabled) Modifier.kozmosRing(accent.copy(alpha = 0.2f), KozmosDimensions.semanticsRadiusControl) else Modifier)
                        .clip(RoundedCornerShape(KozmosDimensions.semanticsRadiusControl))
                        .background(
                            // No tint: the theme's accent, theme/600, for the
                            // wash, the edge and the icon (decision 59).
                            if (category.selected && !isEnabled) KozmosDisabled.Fill
                            else if (category.selected) accent.copy(alpha = 0.05f)
                            else KozmosThemeTokens.primitivesColorsBackground0
                        )
                        .border(
                            // Unavailable, it is grey, chosen or not, its count
                            // and its category's own colour with it (decision 301).
                            width = 1.dp,
                            color = if (category.selected && isEnabled) accent else KozmosThemeTokens.semanticsBorderSubtle,
                            shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)
                        ),
                    contentAlignment = Alignment.Center
                ) {
                    if (icon != null) {
                        // The icon in the theme colour, as on the other platforms;
                        // decorative, as there: the label names what it shows.
                        CompositionLocalProvider(
                            LocalContentColor provides if (isEnabled) accent else KozmosDisabled.Ink,
                            LocalKozmosPictureAlpha provides KozmosDisabled.pictureAlpha(isEnabled)
                        ) {
                            // At 24 whatever size it came in, as React sizes it.
                            Box(
                                modifier = Modifier.offset(y = iconDrop).size(KozmosDimensions.primitivesLayoutSizing300).clearAndSetSemantics {},
                                propagateMinConstraints = true
                            ) { icon() }
                        }
                    }
                }
                category.resultCount?.let { count ->
                    // The count: the system's counter, brand tone, at the
                    // square's top-right, four beyond its edges so the icon
                    // stays clear. The spoken form is `resultCountLabel`.
                    KozmosCounter(
                        text = count.toString(),
                        tone = KozmosCounterTone.Brand,
                        // Unavailable, the greys the other way round, as React's.
                        fill = if (isEnabled) tint?.fill else KozmosInkedFill(KozmosDisabled.Ink, KozmosDisabled.Fill),
                        modifier = Modifier.align(Alignment.TopEnd).offset(x = 4.dp, y = (-4).dp)
                    )
                }
            }

            Text(
                text = category.label,
                // Its tile's whole width, and 3 past it at each side, before
                // it breaks; the grid's gap of 8 is between two names.
                modifier = Modifier.layout { measurable, constraints ->
                    val past = LabelPastTile.roundToPx()
                    val placeable = measurable.measure(constraints.offset(horizontal = 2 * past))
                    layout(constraints.constrainWidth(placeable.width - 2 * past), placeable.height) { placeable.place(-past, 0) }
                },
                style = MaterialTheme.typography.labelSmall,
                fontWeight = FontWeight.Normal,
                // A CJK name gets a third line, so a long word shows whole
                // rather than cut (decision 78, GAP-010).
                maxLines = categoryLabelMaxLines(category.label),
                overflow = TextOverflow.Ellipsis,
                color = if (isEnabled) KozmosInk.Default else KozmosDisabled.Ink,
                textAlign = TextAlign.Center
            )
        }
        // The press, over all of it and at the tile's own corners.
        Box(Modifier.matchParentSize().clip(RoundedCornerShape(KozmosDimensions.semanticsRadiusControl)).indication(interactions, LocalIndication.current))
    }
}

private val LabelPastTile = 3.dp

/**
 * Three lines for a category name in Han, kana or Hangul, which break between
 * characters, so a long word shows whole (decision 78, GAP-010); two for
 * every other script.
 */
internal fun categoryLabelMaxLines(label: String): Int =
    if (label.any { ch -> CJK_RANGES.any { ch.code in it } }) 3 else 2

private val CJK_RANGES = listOf(
    0x1100..0x11FF, 0x2E80..0x2FDF, 0x3000..0x30FF, 0x3100..0x31FF,
    0x3400..0x4DBF, 0x4E00..0x9FFF, 0xAC00..0xD7AF, 0xF900..0xFAFF,
    0xFF00..0xFFEF,
)
