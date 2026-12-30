package com.kozmos.components.poiresultgroup

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.nestedscroll.NestedScrollConnection
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.layout.IntrinsicMeasurable
import androidx.compose.ui.layout.IntrinsicMeasureScope
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.Measurable
import androidx.compose.ui.layout.MeasurePolicy
import androidx.compose.ui.layout.MeasureResult
import androidx.compose.ui.layout.MeasureScope
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.*
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.offset
import com.kozmos.components.adaptivemapshell.KozmosPanelGroupEffect
import com.kozmos.components.adaptivemapshell.LocalKozmosPanelRoom
import com.kozmos.components.adaptivemapshell.LocalKozmosPanelScrollEnd
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.motion.rememberKozmosAnimationsOn
import com.kozmos.components.poiresultcard.*
import com.kozmos.components.poiresultlist.KozmosPOIResultGroupPlace
import com.kozmos.components.poiresultlist.KozmosPOIResultListItem
import com.kozmos.components.poiresultlist.LocalKozmosPOIResultListScroll
import com.kozmos.components.surface.KozmosCorner
import com.kozmos.components.surface.kozmosDrawnHeight
import com.kozmos.contracts.KozmosPOIResultAction
import com.kozmos.contracts.KozmosTravelTimeBand
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens

/**
 * Product-ordered branches with independent selection and expansion. Never
 * renumbers or reorders.
 *
 * Open, it is at most as tall as what its list scrolls in shows: its members
 * scroll between its top and Hide, which Show turns into (decision 293). It
 * eases open and closed, once the value has changed when the product holds
 * [expanded]. Its members are composed as they come into view, unless the list
 * is too short for one of them and Hide. TalkBack folds it from any member, by
 * the action named [hideLabel], and Escape on a keyboard goes from a member to
 * Hide.
 */
@Composable
fun KozmosPOIResultGroup(
    items: List<KozmosPOIResultListItem>,
    onSelect: (String) -> Unit,
    modifier: Modifier = Modifier,
    label: String? = null,
    collapsedCount: Int = 1,
    defaultExpanded: Boolean = false,
    expanded: Boolean? = null,
    onExpandedChange: ((Boolean) -> Unit)? = null,
    showMoreLabel: (Int) -> String = { "Show $it more" },
    hideLabel: String = "Hide",
    selectedPoiId: String? = null,
    numbered: Boolean = false,
    featuredLabel: String = "Featured",
    languageNotListedLabel: String = "Language not listed",
    actionsLabel: String = "Actions for this result",
    currentFloorId: String? = null,
    travelTimeBandLabels: Map<KozmosTravelTimeBand, String> = emptyMap(),
    presentationStyle: KozmosPOIResultPresentationStyle = KozmosPOIResultPresentationStyle.Sdk,
    /** A second quick tap on a member opens its details: the card's `onOpen` (decision 72). */
    onOpen: ((String) -> Unit)? = null,
    /** Names each member's open action for TalkBack: the card's. */
    openLabel: String = "Open details",
    /** Runs one of the product's own actions, a member's `hostActions`: the card's `onHostAction`. */
    onHostAction: ((String, String) -> Unit)? = null,
    onAction: ((KozmosPOIResultAction, String) -> Unit)? = null
) {
    var internalExpanded by remember { mutableStateOf(defaultExpanded) }
    val open = expanded ?: internalExpanded
    val count = collapsedCount.coerceIn(0, items.size)
    val hidden = items.size - count
    fun toggle(): Boolean {
        if (expanded == null) internalExpanded = !open
        onExpandedChange?.invoke(!open)
        return true
    }
    val hoverSource = remember { MutableInteractionSource() }
    val hovered by hoverSource.collectIsHoveredAsState()

    // Open, its members scroll between its top and Hide (decision 293).
    val folds = open && hidden > 0
    val animated = rememberKozmosAnimationsOn()
    val list = rememberLazyListState()
    val panel = LocalKozmosPanelRoom.current
    val panelEnd = LocalKozmosPanelScrollEnd.current
    val density = LocalDensity.current
    val view = LocalView.current
    val scroll = remember { KozmosPOIResultGroupScroll(folds, list) { view.rootView.height } }
    scroll.panel = panel
    scroll.panelEnd = { if (panelEnd != null && panelEnd.claims > 0) with(density) { panelEnd.inset.roundToPx() } else 0 }
    LaunchedEffect(folds) { scroll.follow(folds, count, animated) }
    KozmosPanelGroupEffect(scroll, folds || scroll.unfolded)
    val seen = remember { arrayOf(selectedPoiId) }
    // In a list that brings its selected result into view, that does it.
    val inList = LocalKozmosPOIResultListScroll.current
    if (inList != null) SideEffect {
        val index = items.indexOfFirst { it.poi.id == selectedPoiId }
        if (index >= 0) inList.member = KozmosPOIResultGroupPlace(items[index].poi.id, index, count, scroll)
    }
    LaunchedEffect(selectedPoiId) {
        if (seen[0] == selectedPoiId || inList != null) return@LaunchedEffect
        seen[0] = selectedPoiId
        val index = items.indexOfFirst { it.poi.id == selectedPoiId }
        if (index >= 0) scroll.reveal(index, count, animated)
    }

    @Composable
    fun Member(index: Int, item: KozmosPOIResultListItem) {
        val chosen = if (inList != null && item.poi.id == selectedPoiId) inList.chosen else Modifier
        Column(chosen.onSizeChanged { scroll.measured(index, it.height) }) {
            if (index > 0) Divider(color = KozmosThemeTokens.semanticsBorderSubtle)
            KozmosPOIResultCard(poi = item.poi, result = item.result.selecting(selectedPoiId),
                onSelect = onSelect, onAction = onAction, numbered = numbered,
                presentationStyle = presentationStyle, appearance = KozmosPOIResultAppearance.Row,
                featuredLabel = featuredLabel, languageNotListedLabel = languageNotListedLabel,
                actionsLabel = actionsLabel, currentFloorId = currentFloorId,
                travelTimeBandLabels = travelTimeBandLabels, onOpen = onOpen, openLabel = openLabel,
                onHostAction = onHostAction)
        }
    }

    // A member is far from Hide in a group of 250: TalkBack folds the group
    // from any of them, by an action with Hide's words, and Escape on a
    // keyboard goes from one to Hide.
    val press by rememberUpdatedState { toggle() }
    val hide = remember(hideLabel) { CustomAccessibilityAction(hideLabel) { press() } }
    val hideFocus = remember { FocusRequester() }
    val lazy = (folds || (hidden > 0 && scroll.unfolded)) && scroll.capped
    // A list may not hold the same key twice, and a product's items may.
    val keyed = remember(items) { items.distinctBy { it.poi.id }.size == items.size }
    Surface(
        modifier = modifier.fillMaxWidth().onGloballyPositioned(scroll::placed)
            .nestedScroll(NothingOfItsOwn, scroll.dispatcher)
            .semantics { if (label != null) contentDescription = label },
        shape = RoundedCornerShape(KozmosDimensions.semanticsRadiusControl),
        color = KozmosThemeTokens.primitivesColorsBackground0,
        border = BorderStroke(1.dp, KozmosThemeTokens.semanticsBorderSubtle)) {
        Layout(content = {
            Box(Modifier.onKeyEvent {
                if (!folds || it.key != Key.Escape) return@onKeyEvent false
                if (it.type == KeyEventType.KeyDown) hideFocus.requestFocus()
                true
            }) {
                CompositionLocalProvider(LocalKozmosPOIResultGroupHide provides if (folds) hide else null) {
                    if (lazy) {
                        LazyColumn(state = list) {
                            itemsIndexed(items, key = if (keyed) { _, item -> item.poi.id } else null) { index, item -> Member(index, item) }
                        }
                    } else {
                        Column {
                            (if (open || scroll.unfolded) items else items.take(count)).forEachIndexed { index, item ->
                                key(item.poi.id) { Member(index, item) }
                            }
                        }
                    }
                }
            }
            if (hidden > 0) Column {
                Divider(color = KozmosThemeTokens.semanticsBorderSubtle)
                Surface(onClick = { toggle() },
                    modifier = Modifier.kozmosDrawnHeight().fillMaxWidth().focusRequester(hideFocus).hoverable(hoverSource).semantics {
                        if (open) collapse { toggle() } else expand { toggle() }
                    },
                    shape = RoundedCornerShape(0.dp),
                    color = if (hovered) KozmosThemeTokens.semanticsResultHoverSurface else KozmosThemeTokens.semanticsResultSelectedSurface) {
                    // 44 under its line, as the web's; a finger has 48.
                    Row(Modifier.defaultMinSize(minHeight = 44.dp).padding(horizontal = 16.dp, vertical = 12.dp),
                        horizontalArrangement = Arrangement.spacedBy(6.dp, Alignment.CenterHorizontally),
                        verticalAlignment = Alignment.CenterVertically) {
                        Text(if (open) hideLabel else showMoreLabel(hidden), color = KozmosThemeTokens.primitivesColorsForeground400,
                            style = MaterialTheme.typography.labelLarge, modifier = Modifier.weight(1f, fill = false))
                        Icon(KozmosPointrIcons.ChevronDown, contentDescription = null,
                            modifier = Modifier.size(16.dp).graphicsLayer { rotationZ = 180f * scroll.turned },
                            tint = KozmosThemeTokens.primitivesColorsForeground400)
                    }
                }
            }
        }, measurePolicy = remember(scroll, folds, lazy) { KozmosPOIResultGroupLayout(scroll, folds, lazy) })
    }
}

/** What the group's place in nested scrolling adds: only a way to ask its list to move. */
private object NothingOfItsOwn : NestedScrollConnection

/** The members, as tall as they are to be drawn, and Hide under them, over any that are still leaving. */
private class KozmosPOIResultGroupLayout(
    private val scroll: KozmosPOIResultGroupScroll,
    private val folds: Boolean,
    private val lazy: Boolean
) : MeasurePolicy {
    override fun MeasureScope.measure(measurables: List<Measurable>, constraints: Constraints): MeasureResult {
        // All of it stands inside the group's own line.
        val line = KozmosCorner.Edge.roundToPx()
        val loose = constraints.copy(minHeight = 0).offset(horizontal = -2 * line)
        val foot = measurables.getOrNull(1)?.measure(loose)
        val under = (foot?.height ?: 0) + 2 * line
        // Asked while it is open and scrolls nothing inside itself, too: that
        // may have come to fit.
        val room = if (folds || lazy) scroll.room(under, constraints.maxHeight) else 0
        val most = when {
            lazy -> room
            constraints.hasBoundedHeight -> (constraints.maxHeight - under).coerceAtLeast(0)
            else -> Constraints.Infinity
        }
        val members = measurables[0].measure(loose.copy(maxHeight = most))
        val shown = scroll.drawn(folds, members.height, under)
        val width = maxOf(members.width, foot?.width ?: 0) + 2 * line
        return layout(width.coerceIn(constraints.minWidth, constraints.maxWidth), (shown + under).coerceIn(constraints.minHeight, constraints.maxHeight)) {
            members.place(line, line)
            foot?.place(line, line + shown)
        }
    }

    // A lazy list cannot be asked: the last it was laid out as answers for it.
    override fun IntrinsicMeasureScope.minIntrinsicHeight(measurables: List<IntrinsicMeasurable>, width: Int): Int =
        (if (lazy) scroll.lastDrawn else measurables[0].minIntrinsicHeight(width)) + (measurables.getOrNull(1)?.minIntrinsicHeight(width) ?: 0) + 2 * KozmosCorner.Edge.roundToPx()

    override fun IntrinsicMeasureScope.maxIntrinsicHeight(measurables: List<IntrinsicMeasurable>, width: Int): Int =
        (if (lazy) scroll.lastDrawn else measurables[0].maxIntrinsicHeight(width)) + (measurables.getOrNull(1)?.maxIntrinsicHeight(width) ?: 0) + 2 * KozmosCorner.Edge.roundToPx()

    override fun IntrinsicMeasureScope.minIntrinsicWidth(measurables: List<IntrinsicMeasurable>, height: Int): Int =
        (measurables.drop(if (lazy) 1 else 0).maxOfOrNull { it.minIntrinsicWidth(Constraints.Infinity) } ?: 0) + 2 * KozmosCorner.Edge.roundToPx()

    override fun IntrinsicMeasureScope.maxIntrinsicWidth(measurables: List<IntrinsicMeasurable>, height: Int): Int =
        (measurables.drop(if (lazy) 1 else 0).maxOfOrNull { it.maxIntrinsicWidth(Constraints.Infinity) } ?: 0) + 2 * KozmosCorner.Edge.roundToPx()
}

/**
 * The group as 0.14.0 declared it, with no onHostAction: it sits before
 * [onAction], so that [onAction] stays the trailing lambda, and this overload
 * keeps the positional call.
 */
@Composable
fun KozmosPOIResultGroup(
    items: List<KozmosPOIResultListItem>,
    onSelect: (String) -> Unit,
    modifier: Modifier = Modifier,
    label: String? = null,
    collapsedCount: Int = 1,
    defaultExpanded: Boolean = false,
    expanded: Boolean? = null,
    onExpandedChange: ((Boolean) -> Unit)? = null,
    showMoreLabel: (Int) -> String = { "Show $it more" },
    hideLabel: String = "Hide",
    selectedPoiId: String? = null,
    numbered: Boolean = false,
    featuredLabel: String = "Featured",
    languageNotListedLabel: String = "Language not listed",
    actionsLabel: String = "Actions for this result",
    currentFloorId: String? = null,
    travelTimeBandLabels: Map<KozmosTravelTimeBand, String> = emptyMap(),
    presentationStyle: KozmosPOIResultPresentationStyle = KozmosPOIResultPresentationStyle.Sdk,
    onOpen: ((String) -> Unit)? = null,
    openLabel: String = "Open details",
    onAction: ((KozmosPOIResultAction, String) -> Unit)? = null
) = KozmosPOIResultGroup(
    items, onSelect, modifier, label, collapsedCount, defaultExpanded, expanded, onExpandedChange,
    showMoreLabel, hideLabel, selectedPoiId, numbered, featuredLabel, languageNotListedLabel,
    actionsLabel, currentFloorId, travelTimeBandLabels, presentationStyle, onOpen, openLabel,
    onHostAction = null, onAction = onAction
)

/**
 * The group as 0.10.0 declared it, [onAction] last. onOpen and openLabel came
 * after it in order but sit before it, so that [onAction] stays the trailing
 * lambda; this overload keeps the positional call.
 */
@Composable
fun KozmosPOIResultGroup(
    items: List<KozmosPOIResultListItem>,
    onSelect: (String) -> Unit,
    modifier: Modifier = Modifier,
    label: String? = null,
    collapsedCount: Int = 1,
    defaultExpanded: Boolean = false,
    expanded: Boolean? = null,
    onExpandedChange: ((Boolean) -> Unit)? = null,
    showMoreLabel: (Int) -> String = { "Show $it more" },
    hideLabel: String = "Hide",
    selectedPoiId: String? = null,
    numbered: Boolean = false,
    featuredLabel: String = "Featured",
    languageNotListedLabel: String = "Language not listed",
    actionsLabel: String = "Actions for this result",
    currentFloorId: String? = null,
    travelTimeBandLabels: Map<KozmosTravelTimeBand, String> = emptyMap(),
    presentationStyle: KozmosPOIResultPresentationStyle = KozmosPOIResultPresentationStyle.Sdk,
    onAction: ((KozmosPOIResultAction, String) -> Unit)? = null
) = KozmosPOIResultGroup(
    items, onSelect, modifier, label, collapsedCount, defaultExpanded, expanded, onExpandedChange,
    showMoreLabel, hideLabel, selectedPoiId, numbered, featuredLabel, languageNotListedLabel,
    actionsLabel, currentFloorId, travelTimeBandLabels, presentationStyle, onOpen = null, onAction = onAction
)
