package com.kozmos.components.poiresultlist

import com.kozmos.components.adaptivemapshell.LocalKozmosPanelClearanceTop
import com.kozmos.components.emptystate.KozmosEmptyStateSlot
import com.kozmos.components.emptystate.LocalKozmosEmptyStateSlot
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.layout
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.offset
import com.kozmos.components.poiresultcard.KozmosPOIResultCard
import com.kozmos.components.poiresultcard.KozmosPOIResultPresentationStyle
import com.kozmos.contracts.KozmosPOIPresentation
import com.kozmos.contracts.KozmosPOIResultAction
import com.kozmos.contracts.KozmosPOIResultPresentation
import com.kozmos.contracts.KozmosTravelTimeBand
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.components.surface.kozmosDashedEdge

/** Preserves the existing positional and trailing-action list API. */
@Composable
fun KozmosPOIResultList(
    items: List<KozmosPOIResultListItem>,
    resultCountLabel: String,
    onSelect: (String) -> Unit,
    modifier: Modifier = Modifier,
    label: String = "Points of interest",
    selectedPoiId: String? = null,
    featuredLabel: String = "Featured",
    emptyState: (@Composable () -> Unit)? = null,
    currentFloorId: String? = null,
    travelTimeBandLabels: Map<KozmosTravelTimeBand, String> = emptyMap(),
    numbered: Boolean = false,
    actionsLabel: String = "Actions for this result",
    onAction: ((KozmosPOIResultAction, String) -> Unit)? = null
) = KozmosPOIResultList(
    items, resultCountLabel, onSelect, modifier, label, selectedPoiId,
    featuredLabel, emptyState, currentFloorId, travelTimeBandLabels, numbered,
    actionsLabel, "Language not listed", onAction
)

/** One row of a POI result list, pairing a POI with its result metadata. */
data class KozmosPOIResultListItem(
    val poi: KozmosPOIPresentation,
    val result: KozmosPOIResultPresentation
)

/** Preserves the previous full positional and trailing-action signature. */
@Composable
fun KozmosPOIResultList(
    items: List<KozmosPOIResultListItem>, resultCountLabel: String, onSelect: (String) -> Unit,
    modifier: Modifier = Modifier, label: String = "Points of interest", selectedPoiId: String? = null,
    featuredLabel: String = "Featured", emptyState: (@Composable () -> Unit)? = null,
    currentFloorId: String? = null, travelTimeBandLabels: Map<KozmosTravelTimeBand, String> = emptyMap(),
    numbered: Boolean = false, actionsLabel: String = "Actions for this result", languageNotListedLabel: String,
    onAction: ((KozmosPOIResultAction, String) -> Unit)? = null
) = KozmosPOIResultList(items, resultCountLabel, onSelect, modifier, label, selectedPoiId,
    featuredLabel, emptyState, currentFloorId, travelTimeBandLabels, numbered, actionsLabel,
    languageNotListedLabel, KozmosPOIResultPresentationStyle.Sdk, onAction)

/**
 * A list of POI search results.
 *
 * Mirrors the React `POIResultList`. When [selectedPoiId] is supplied it wins
 * over each result's own `selected` flag, so marker and list selection stay
 * derived from a single canonical ID.
 *
 * The selected result shows the actions its `result.actions` carries; one
 * pressed reaches [onAction] with the action and the POI's ID, and never
 * selects. Without [onAction] those actions are drawn disabled, as
 * POIDetailPanel draws a supplementary action it has no handler for on the
 * web and iOS.
 *
 * This is a plain [Column] rather than a `LazyColumn` so it can be nested
 * inside an already-scrolling detail panel. Callers rendering very long result
 * sets should place it in a scroll container of their own.
 */
@Composable
fun KozmosPOIResultList(
    items: List<KozmosPOIResultListItem>,
    resultCountLabel: String,
    onSelect: (String) -> Unit,
    modifier: Modifier = Modifier,
    label: String = "Points of interest",
    selectedPoiId: String? = null,
    featuredLabel: String = "Featured",
    emptyState: (@Composable () -> Unit)? = null,
    /** The floor the map shows: a result on it carries a dot before its floor. */
    currentFloorId: String? = null,
    /** Each result's words for a walk shown as a band: the card's. */
    travelTimeBandLabels: Map<KozmosTravelTimeBand, String> = emptyMap(),
    /**
     * Number every result with its `resultIndex`, the number its pin shows:
     * the card's `numbered`, given to every card. Off unless the product turns
     * it on, for a list whose pins are numbered, as quick access's are. The
     * list never renumbers. SDK rows keep the number alongside Featured or
     * badge labels. Only explicit legacy presentation hides Featured numbers
     * and lets a number replace a badge. Marker sprites remain host-owned.
     */
    numbered: Boolean = false,
    /** Names each result's action row for TalkBack: the card's. */
    actionsLabel: String = "Actions for this result",
    languageNotListedLabel: String = "Language not listed",
    presentationStyle: KozmosPOIResultPresentationStyle,
    /**
     * A second quick tap on a result opens its details: the card's `onOpen`
     * (decision 72, GAP-143), given to every card. The first tap selects, as
     * without it.
     */
    onOpen: ((String) -> Unit)? = null,
    /** Names each result's open action for TalkBack: the card's. */
    openLabel: String = "Open details",
    /**
     * Runs one of the product's own actions, a result's `hostActions`, told
     * its id and the POI's ID: the card's `onHostAction`, given to every card.
     */
    onHostAction: ((String, String) -> Unit)? = null,
    /**
     * Runs an action from the selected result's action row, told which
     * action and the POI's ID. Without it those actions are drawn disabled.
     */
    onAction: ((KozmosPOIResultAction, String) -> Unit)? = null
) {
    Box(
        modifier = modifier
            .fillMaxWidth()
            .semantics { contentDescription = label }
    ) {
        // Announced by TalkBack without occupying layout space, matching the
        // web implementation's visually hidden live region: beside the
        // results, not above them, where the list's spacing put every first
        // result 13 lower.
        Box(
            modifier = Modifier
                .size(1.dp)
                .semantics {
                    contentDescription = resultCountLabel
                    liveRegion = LiveRegionMode.Polite
                }
        )

        Column(
            // Under a sheet's handle, its clearance: the first result stays
            // out of the circle the handle's target keeps clear.
            modifier = Modifier.padding(top = LocalKozmosPanelClearanceTop.current),
            verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing150)
        ) {
            if (items.isEmpty()) {
                // Dashed, in the container edge's role, themed, as React's
                // (border-dashed border-border) and SwiftUI's are; it was a solid
                // foreground/300 edge until 2026-09-22.
                Surface(
                    modifier = Modifier
                        .fillMaxWidth()
                        .kozmosDashedEdge(KozmosThemeTokens.semanticsBorderSubtle, KozmosDimensions.semanticsRadiusContainer),
                    shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusContainer),
                    color = KozmosThemeTokens.primitivesColorsBackground100.copy(alpha = 0.4f)
                ) {
                    // Words are padded; a KozmosEmptyState pads itself, and with
                    // both, one line of no results was a tall empty box. Read
                    // while measuring, or its first frame was that box.
                    val slot = remember { KozmosEmptyStateSlot() }
                    Box(
                        modifier = Modifier.layout { measurable, constraints ->
                            val pad = if (slot.held) 0 else KozmosDimensions.primitivesLayoutSpacing300.roundToPx()
                            val words = measurable.measure(constraints.offset(-2 * pad, -2 * pad))
                            layout(words.width + 2 * pad, words.height + 2 * pad) { words.place(pad, pad) }
                        },
                        contentAlignment = Alignment.Center
                    ) {
                        CompositionLocalProvider(LocalKozmosEmptyStateSlot provides slot) { emptyState?.invoke() }
                    }
                }
            } else {
                items.forEach { item ->
                    // An action pressed on the selected result reaches onAction,
                    // as React's list hands its onAction to every card.
                    KozmosPOIResultCard(
                        currentFloorId = currentFloorId,
                        poi = item.poi,
                        result = item.result.selecting(selectedPoiId),
                        onSelect = onSelect,
                        featuredLabel = featuredLabel,
                        languageNotListedLabel = languageNotListedLabel,
                        actionsLabel = actionsLabel,
                        travelTimeBandLabels = travelTimeBandLabels,
                        numbered = numbered,
                        presentationStyle = presentationStyle,
                        onOpen = onOpen,
                        openLabel = openLabel,
                        onHostAction = onHostAction,
                        onAction = onAction
                    )
                }
            }
        }
    }
}

/**
 * The list as 0.14.0 declared it, with no onHostAction: it sits before
 * [onAction], so that [onAction] stays the trailing lambda, and this overload
 * keeps the positional call.
 */
@Composable
fun KozmosPOIResultList(
    items: List<KozmosPOIResultListItem>,
    resultCountLabel: String,
    onSelect: (String) -> Unit,
    modifier: Modifier = Modifier,
    label: String = "Points of interest",
    selectedPoiId: String? = null,
    featuredLabel: String = "Featured",
    emptyState: (@Composable () -> Unit)? = null,
    currentFloorId: String? = null,
    travelTimeBandLabels: Map<KozmosTravelTimeBand, String> = emptyMap(),
    numbered: Boolean = false,
    actionsLabel: String = "Actions for this result",
    languageNotListedLabel: String = "Language not listed",
    presentationStyle: KozmosPOIResultPresentationStyle,
    onOpen: ((String) -> Unit)? = null,
    openLabel: String = "Open details",
    onAction: ((KozmosPOIResultAction, String) -> Unit)? = null
) = KozmosPOIResultList(
    items, resultCountLabel, onSelect, modifier, label, selectedPoiId, featuredLabel, emptyState,
    currentFloorId, travelTimeBandLabels, numbered, actionsLabel, languageNotListedLabel,
    presentationStyle, onOpen, openLabel, onHostAction = null, onAction = onAction
)

/**
 * The list as 0.10.0 declared it, [onAction] fifteenth and last. onOpen and
 * openLabel came after it in order but sit before it, so that [onAction]
 * stays the trailing lambda; this overload keeps the positional call.
 */
@Composable
fun KozmosPOIResultList(
    items: List<KozmosPOIResultListItem>,
    resultCountLabel: String,
    onSelect: (String) -> Unit,
    modifier: Modifier = Modifier,
    label: String = "Points of interest",
    selectedPoiId: String? = null,
    featuredLabel: String = "Featured",
    emptyState: (@Composable () -> Unit)? = null,
    currentFloorId: String? = null,
    travelTimeBandLabels: Map<KozmosTravelTimeBand, String> = emptyMap(),
    numbered: Boolean = false,
    actionsLabel: String = "Actions for this result",
    languageNotListedLabel: String = "Language not listed",
    presentationStyle: KozmosPOIResultPresentationStyle,
    onAction: ((KozmosPOIResultAction, String) -> Unit)? = null
) = KozmosPOIResultList(
    items, resultCountLabel, onSelect, modifier, label, selectedPoiId, featuredLabel, emptyState,
    currentFloorId, travelTimeBandLabels, numbered, actionsLabel, languageNotListedLabel,
    presentationStyle, onOpen = null, onAction = onAction
)
