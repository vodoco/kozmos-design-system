package com.kozmos.components.poiresultlist

import com.kozmos.components.adaptivemapshell.LocalKozmosPanelClearanceTop
import com.kozmos.components.adaptivemapshell.LocalKozmosPanelRoom
import com.kozmos.components.adaptivemapshell.LocalKozmosPanelScrollEnd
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
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.offset
import com.kozmos.components.motion.rememberKozmosAnimationsOn
import com.kozmos.components.poiresultcard.KozmosPOIResultCard
import com.kozmos.components.poiresultcard.KozmosPOIResultPresentationStyle
import com.kozmos.components.poiresultgroup.KozmosPOIResultGroup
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

/** What a list of results holds, in the product's order: a [KozmosPOIResultListItem], or several together, a [KozmosPOIResultListGroup]. */
sealed interface KozmosPOIResultListEntry

/** One row of a POI result list, pairing a POI with its result metadata. */
data class KozmosPOIResultListItem(
    val poi: KozmosPOIPresentation,
    val result: KozmosPOIResultPresentation
) : KozmosPOIResultListEntry

/** Results the list draws as one `KozmosPOIResultGroup`: a chain's shops, say, the first of them shown and the rest behind Show more. */
data class KozmosPOIResultListGroup(
    /** The group's own, which [KozmosPOIResultList]'s `onGroupExpandedChange` is told. */
    val id: String,
    val items: List<KozmosPOIResultListItem>,
    /** What TalkBack calls it. */
    val label: String? = null,
    /** How many of its results show while it is closed. */
    val collapsedCount: Int = 1,
    /** Whether it starts open. */
    val defaultExpanded: Boolean = false,
    /** Whether it is open, for a product that holds that itself. */
    val expanded: Boolean? = null
) : KozmosPOIResultListEntry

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
) = KozmosPOIResultList(
    items, resultCountLabel, onSelect, modifier, label, selectedPoiId, featuredLabel, emptyState,
    currentFloorId, travelTimeBandLabels, numbered, actionsLabel, languageNotListedLabel,
    presentationStyle, onOpen, openLabel, onHostAction, header = null, onAction = onAction
)

/**
 * The list with something over its results, with groups among them, or
 * bringing its selected result into view. What it shares with the list of
 * results alone is that one's.
 */
@Composable
fun KozmosPOIResultList(
    items: List<KozmosPOIResultListEntry>,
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
    presentationStyle: KozmosPOIResultPresentationStyle = KozmosPOIResultPresentationStyle.Sdk,
    onOpen: ((String) -> Unit)? = null,
    openLabel: String = "Open details",
    onHostAction: ((String, String) -> Unit)? = null,
    /**
     * First in the list, 12 over its first result or its empty state: a
     * notice, a sort, a filter. It scrolls with the results.
     */
    header: (@Composable () -> Unit)? = null,
    /** A closed group's button, told how many results it hides. */
    showMoreLabel: (Int) -> String = { "Show $it more" },
    /** An open group's. */
    hideLabel: String = "Hide",
    /** Told a group's `id` and whether it is to be open, as its button is pressed. */
    onGroupExpandedChange: ((String, Boolean) -> Unit)? = null,
    /**
     * Brings the selected result into view, once for each selection and the
     * first one too, in whatever scrolls the list: by the least distance, and
     * nothing further out moves. A pin's tap selects a result that may be
     * anywhere in the list. It waits for a finger to leave the list and for a
     * scroll that is under way, and a finger that comes down ends it. A
     * selection whose result comes later is brought in then, and one in a
     * closed group brings in the group.
     */
    scrollSelectedIntoView: Boolean = false,
    onAction: ((KozmosPOIResultAction, String) -> Unit)? = null
) {
    val scroll = rememberListScroll(scrollSelectedIntoView, selectedPoiId, items)
    Box(
        modifier = modifier
            .fillMaxWidth()
            .then(scroll?.listening ?: Modifier)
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
            // Under a sheet's handle, its clearance: the first result, or what
            // is over it, stays out of the circle the handle's target keeps
            // clear.
            modifier = Modifier.padding(top = LocalKozmosPanelClearanceTop.current),
            verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing150)
        ) {
            // One thing to the spacing, as React's `div` is.
            if (header != null) Column { header() }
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
                items.forEach { entry -> when (entry) {
                    is KozmosPOIResultListGroup -> key(entry.id) {
                        CompositionLocalProvider(LocalKozmosPOIResultListScroll provides scroll) {
                            KozmosPOIResultGroup(
                                items = entry.items,
                                onSelect = onSelect,
                                label = entry.label,
                                collapsedCount = entry.collapsedCount,
                                defaultExpanded = entry.defaultExpanded,
                                expanded = entry.expanded,
                                onExpandedChange = { onGroupExpandedChange?.invoke(entry.id, it) },
                                showMoreLabel = showMoreLabel,
                                hideLabel = hideLabel,
                                selectedPoiId = selectedPoiId,
                                numbered = numbered,
                                featuredLabel = featuredLabel,
                                languageNotListedLabel = languageNotListedLabel,
                                actionsLabel = actionsLabel,
                                currentFloorId = currentFloorId,
                                travelTimeBandLabels = travelTimeBandLabels,
                                presentationStyle = presentationStyle,
                                onOpen = onOpen,
                                openLabel = openLabel,
                                onHostAction = onHostAction,
                                onAction = onAction
                            )
                        }
                    }
                    // An action pressed on the selected result reaches onAction,
                    // as React's list hands its onAction to every card.
                    is KozmosPOIResultListItem -> KozmosPOIResultCard(
                        currentFloorId = currentFloorId,
                        poi = entry.poi,
                        result = entry.result.selecting(selectedPoiId),
                        onSelect = onSelect,
                        modifier = if (scroll != null && entry.poi.id == selectedPoiId) scroll.chosen else Modifier,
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
                } }
            }
        }
    }
}

/** What brings the selected result into view, while [on]: null when that is off. */
@Composable
private fun rememberListScroll(on: Boolean, selected: String?, items: List<KozmosPOIResultListEntry>): KozmosPOIResultListScroll? {
    val scroll = remember { KozmosPOIResultListScroll() }
    val animated = rememberKozmosAnimationsOn()
    val panelEnd = LocalKozmosPanelScrollEnd.current
    val density = LocalDensity.current
    scroll.panel = LocalKozmosPanelRoom.current
    scroll.panelEnd = { if (panelEnd != null && panelEnd.claims > 0) with(density) { panelEnd.inset.roundToPx() } else 0 }
    scroll.gap = with(density) { KozmosDimensions.primitivesLayoutSpacing150.toPx() }
    // Brought in once, when its result is in the list. Kept while a lazy list
    // has this one out of sight, so scrolling back to it moves nothing.
    var shown by rememberSaveable { mutableStateOf<String?>(null) }
    val listed = selected != null && items.any { entry ->
        when (entry) {
            is KozmosPOIResultListItem -> entry.poi.id == selected
            is KozmosPOIResultListGroup -> entry.items.any { it.poi.id == selected }
        }
    }
    LaunchedEffect(on, selected, listed) {
        if (!listed) shown = null
        else if (on && shown != selected) {
            shown = selected
            scroll.reveal(selected!!, animated)
        }
    }
    return scroll.takeIf { on }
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
