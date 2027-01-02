package com.kozmos.components.routepreviewpanel

import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Divider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.LocalTextStyle
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.kozmos.components.surface.kozmosInsideEdge
import com.kozmos.components.surface.kozmosDrawnHeight
import com.kozmos.components.adaptivemapshell.LocalKozmosPanelClearanceTop
import com.kozmos.components.adaptivemapshell.LocalKozmosPanelInsetBottom
import com.kozmos.components.adaptivemapshell.LocalKozmosPanelInsetTop
import com.kozmos.components.adaptivemapshell.LocalKozmosPanelSurface
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.iconbutton.KozmosPlaceIconButton
import com.kozmos.components.icon.KozmosPartMarks
import com.kozmos.components.routeoptioncard.KozmosRouteOptionCard
import com.kozmos.components.surface.KozmosInk
import com.kozmos.contracts.KozmosRouteOptionPresentation
import com.kozmos.contracts.KozmosRouteReadiness
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.components.surface.kozmosDashedEdge
import com.kozmos.components.surface.kozmosMutedForeground

/**
 * Not in the SDK yet, so use it only when it is asked for by name.
 *
 * A route preview with selectable options and a continue action.
 *
 * Mirrors the React `RoutePreviewPanel`. The panel never changes its own
 * selected route, and continuation is disabled while the route status is
 * `Calculating`, `NoRoute`, `Error`, or `Idle`.
 *
 * Standing alone it fills with the background colour, and it draws no border
 * of its own. As the content of the map shell's panel it is that panel's
 * top: its destination row tops its padding up to what the panel already
 * leaves above it ([LocalKozmosPanelInsetTop], [LocalKozmosPanelClearanceTop])
 * rather than adding to it, so the destination sits as far from the panel's
 * top as from its side and keeps the handle's target clear (decision 14). And
 * it paints no fill there ([LocalKozmosPanelSurface]): the panel's surface,
 * solid or glass, is the one surface (decision 43). On glass its muted text,
 * "To" and the count of options, takes the foreground colour, so it reads at
 * 4.5:1 over any map (decision 48).
 */
@Composable
fun KozmosRoutePreviewPanel(
    destinationName: String,
    options: List<KozmosRouteOptionPresentation>,
    status: KozmosRouteReadiness,
    backLabel: String,
    continueLabel: String,
    onOptionSelect: (String) -> Unit,
    onBack: () -> Unit,
    onContinue: (String) -> Unit,
    modifier: Modifier = Modifier,
    destinationLabel: String = "To",
    optionsLabel: String = "Route options",
    optionsCountLabel: String? = null,
    selectedRouteAnnouncement: String? = null,
    statusContent: (@Composable () -> Unit)? = null,
    alert: (@Composable () -> Unit)? = null
) {
    val selectedOption = options.filter { it.selected }.singleOrNull()?.takeIf { it.available }
    val validIds = options.all { it.id.isNotBlank() } && options.map { it.id }.toSet().size == options.size
    val ready = status == KozmosRouteReadiness.Ready && validIds
    val padding = KozmosDimensions.primitivesLayoutSpacing200
    // The destination row's top padding. Hosted in the shell's panel, the
    // space the panel leaves above it — the handle's row — is the preview's
    // own top: the row tops its 16 up to it rather than adding 16 to it, and
    // keeps the clearance the panel asks for under a handle. It padded 16
    // under the handle's 16dp row: the destination sat 32 from the sheet's
    // top and 16 from its side. Outside a shell both are 0, and it keeps its
    // 16. The options under the row keep theirs.
    val firstRowTop = maxOf(LocalKozmosPanelClearanceTop.current, padding - LocalKozmosPanelInsetTop.current)
    val lastRowBottom = (padding - LocalKozmosPanelInsetBottom.current).coerceAtLeast(0.dp)
    // Its fill: the background colour standing alone, and nothing on the
    // shell's panel, whose surface is the one surface (decision 43). On a
    // glass sheet it was an opaque block from under the handle's row down.
    val fill = if (LocalKozmosPanelSurface.current == null) {
        Modifier.background(KozmosThemeTokens.primitivesColorsBackground0)
    } else {
        Modifier
    }

    // The options list scrolls between a pinned header and a pinned footer,
    // which requires a bounded height. When the caller nests the panel
    // somewhere unbounded (another scroll container, wrapContentSize) Compose
    // would throw, so fall back to growing naturally — the same way the web
    // panel behaves.
    BoxWithConstraints(modifier = modifier.fillMaxWidth()) {
    val bodyScrolls = constraints.hasBoundedHeight
    val bodyScrollState = rememberScrollState()
    // An option is 224 wide, or 78 % of the room they are in where that is
    // less, so the next one shows beside it: React's `min(78%, 14rem)`.
    // Two ways share the row in a panel under 381 wide, each 136 or more and
    // more with large text: the second was cut, with nothing after it to go on
    // to (GAP-653). Two that do not fit scroll, as any others do.
    val room = maxWidth - padding * 2
    val optionWidth = if (options.size == 2 && room < 349.dp) {
        ((room - KozmosDimensions.primitivesLayoutSpacing150) / 2).coerceAtLeast(136.dp * LocalDensity.current.fontScale.coerceAtLeast(1f)).coerceAtMost(224.dp)
    } else {
        minOf(224.dp, room * 0.78f)
    }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .then(fill)
            .semantics { contentDescription = "Route preview" }
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(start = padding, top = firstRowTop, end = padding, bottom = padding),
            verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing50)
        ) {
            Text(
                text = destinationLabel.uppercase(),
                style = MaterialTheme.typography.bodySmall,
                fontWeight = FontWeight.SemiBold,
                color = kozmosMutedForeground()
            )
            Text(
                text = destinationName,
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.SemiBold,
                color = KozmosInk.Default,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }

        Divider(color = KozmosThemeTokens.semanticsBorderSubtle)

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .then(
                    if (bodyScrolls) {
                        Modifier
                            .weight(1f, fill = false)
                            .verticalScroll(bodyScrollState)
                    } else {
                        Modifier
                    }
                )
                .padding(KozmosDimensions.primitivesLayoutSpacing200),
            verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing150)
        ) {
            if (selectedRouteAnnouncement != null) {
                Box(
                    modifier = Modifier
                        .size(1.dp)
                        .semantics {
                            contentDescription = selectedRouteAnnouncement
                            liveRegion = LiveRegionMode.Polite
                        }
                )
            }

            if (status != KozmosRouteReadiness.Ready && statusContent != null) {
                // Dashed, in the container edge's role, themed, as React's
                // and SwiftUI's are; it was a solid foreground/300 edge until
                // 2026-09-22. Its words are muted, 24 from inside its line.
                Surface(
                    modifier = Modifier
                        .fillMaxWidth()
                        .kozmosDashedEdge(KozmosThemeTokens.semanticsBorderSubtle, KozmosDimensions.semanticsRadiusContainer),
                    shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusContainer),
                    color = KozmosThemeTokens.primitivesColorsBackground100.copy(alpha = 0.4f),
                    contentColor = kozmosMutedForeground()
                ) {
                    Box(
                        modifier = Modifier.kozmosInsideEdge().padding(KozmosDimensions.primitivesLayoutSpacing300),
                        contentAlignment = Alignment.Center
                    ) {
                        // 14 on 20, as React's box sets its words.
                        ProvideTextStyle(MaterialTheme.typography.bodyMedium) { statusContent() }
                    }
                }
            } else {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        // Each as tall as the tallest, as the web's grid has them.
                        .height(IntrinsicSize.Max)
                        .horizontalScroll(rememberScrollState())
                        .semantics { contentDescription = optionsLabel },
                    horizontalArrangement = Arrangement.spacedBy(
                        KozmosDimensions.primitivesLayoutSpacing150
                    )
                ) {
                    options.forEach { option ->
                        KozmosRouteOptionCard(
                            option = option,
                            enabled = ready,
                            onSelect = onOptionSelect,
                            modifier = Modifier.width(optionWidth).fillMaxHeight()
                        )
                    }
                }

                if (options.size > 1 && optionsCountLabel != null) {
                    Text(
                        text = optionsCountLabel,
                        style = MaterialTheme.typography.bodySmall,
                        color = kozmosMutedForeground()
                    )
                }
            }

            // The alert emotion's surface under its onSurface words, as
            // React's slot draws it (`EMOTION_FILLED_CLASSES` with the alert
            // emotion's properties; the status-colour audit of 13 Dec, item
            // 6). It was alert 500 at 15 % under the page's words.
            if (alert != null) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(KozmosDimensions.semanticsRadiusControl))
                        .background(KozmosThemeTokens.semanticsEmotionAlertSurface)
                        // React's `px-3 py-2 text-sm`: with no style, the
                        // words were body text's 16.
                        .padding(
                            horizontal = KozmosDimensions.primitivesLayoutSpacing150,
                            vertical = KozmosDimensions.primitivesLayoutSpacing100
                        )
                ) {
                    CompositionLocalProvider(
                        LocalContentColor provides KozmosThemeTokens.semanticsEmotionAlertOnsurface,
                        LocalTextStyle provides MaterialTheme.typography.bodyMedium
                    ) {
                        alert()
                    }
                }
            }
        }

        Divider(color = KozmosThemeTokens.semanticsBorderSubtle)

        // The footer's bottom padding tops its 16 up to what the panel leaves
        // below it (GAP-085), as the destination row tops up at the top.
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(start = padding, top = padding, end = padding, bottom = lastRowBottom),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing150)
        ) {
            // Black in the subtle edge, so going on is the one coloured button (decision 319).
            KozmosPlaceIconButton(KozmosPartMarks.ArrowBack, backLabel, onBack)

            KozmosButton(
                onClick = { selectedOption?.let { onContinue(it.id) } },
                // 16 over it and under it to what is drawn: its target reaches 2 past that.
                modifier = Modifier.weight(1f).kozmosDrawnHeight(),
                enabled = ready && selectedOption != null,
                isLoading = status == KozmosRouteReadiness.Calculating
            ) {
                Text(continueLabel)
            }
        }
    }
    }
}
