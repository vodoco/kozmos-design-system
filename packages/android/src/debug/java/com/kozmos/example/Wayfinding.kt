package com.kozmos.example

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.compositeOver
import androidx.compose.ui.graphics.drawscope.Fill
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.round
import androidx.compose.ui.unit.sp
import com.kozmos.components.adaptivemapshell.KozmosAdaptiveMapLayout
import com.kozmos.components.adaptivemapshell.KozmosAdaptiveMapShell
import com.kozmos.components.adaptivemapshell.KozmosMapPanelDetent
import com.kozmos.components.adaptivemapshell.KozmosMapScreen
import com.kozmos.components.adaptivemapshell.kozmosPanelScrollEndPadding
import com.kozmos.components.browsecategoriespanel.KozmosBrowseCategoriesPanel
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.button.KozmosButtonEmotion
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.categorytile.KozmosCategoryTint
import com.kozmos.components.counter.KozmosInkedFill
import com.kozmos.components.floorselector.KozmosFloorSelector
import com.kozmos.components.floorselector.KozmosFloorSelectorVariant
import com.kozmos.components.icon.KozmosIcon
import com.kozmos.components.icon.KozmosIconColor
import com.kozmos.components.icon.KozmosIconSize
import com.kozmos.components.itinerary.KozmosItinerary
import com.kozmos.components.itinerary.KozmosItineraryStep
import com.kozmos.components.languageswitcher.KozmosLanguageOption
import com.kozmos.components.languageswitcher.KozmosLanguageSwitcher
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.locationpin.KozmosLocationPin
import com.kozmos.components.locationpin.KozmosLocationPinLabelPlacement
import com.kozmos.components.locationpin.KozmosLocationPinRoute
import com.kozmos.components.locationpin.kozmosLocationPinAt
import com.kozmos.components.manoeuvrecard.KozmosManoeuvreCard
import com.kozmos.components.mapattribution.KozmosMapAttribution
import com.kozmos.components.mapattribution.KozmosMapAttributionCredit
import com.kozmos.components.mapcontrolsgroup.KozmosMapControlsGroup
import com.kozmos.components.mapinfopanel.KozmosMapInfo
import com.kozmos.components.mapinfopanel.KozmosMapInfoContent
import com.kozmos.components.mapinfopanel.KozmosMapInfoEntry
import com.kozmos.components.mapinfopanel.KozmosMapInfoTriggerPlacement
import com.kozmos.components.poidetailpanel.KozmosPOIDetailPanel
import com.kozmos.components.poidetailpanel.KozmosPOIDetailPanelPresentation
import com.kozmos.components.poiresultlist.KozmosPOIResultList
import com.kozmos.components.poiresultlist.KozmosPOIResultListItem
import com.kozmos.components.progress.KozmosProgressPositionMode
import com.kozmos.components.routeprogressrail.KozmosRouteProgressRail
import com.kozmos.components.routeprogressrail.KozmosRouteProgressWaypoint
import com.kozmos.components.routesetuppanel.KozmosRouteSetupPanel
import com.kozmos.components.routesummary.KozmosRoutePresentation
import com.kozmos.components.routesummary.KozmosRouteSummary
import com.kozmos.components.routinginputgroup.KozmosRoutePoint
import com.kozmos.components.routinginputgroup.KozmosRoutingInputGroup
import com.kozmos.components.searchbar.KozmosSearchBar
import com.kozmos.components.separator.KozmosSeparator
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.userlocationmarker.KozmosUserLocationMarker
import com.kozmos.contracts.KozmosCategoryPresentation
import com.kozmos.contracts.KozmosDirectionKind
import com.kozmos.contracts.KozmosFloorPresentation
import com.kozmos.contracts.KozmosInstructionPart
import com.kozmos.contracts.KozmosMapCollisionInsets
import com.kozmos.contracts.KozmosPOIAction
import com.kozmos.contracts.KozmosPOIAvailability
import com.kozmos.contracts.KozmosPOIDetailsPresentation
import com.kozmos.contracts.KozmosPOIPresentation
import com.kozmos.contracts.KozmosPOIResultPresentation
import com.kozmos.contracts.KozmosTravelEstimatePresentation
import com.kozmos.contracts.KozmosUserLocationState
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens
import java.io.Serializable
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

internal enum class WayfindingView { Browse, Place, Ends, Route }

/** Where a visitor is on the way, and what the screen shows first. Android keeps it while it makes the screen anew, as it does when a phone turns. */
internal data class WayfindingState(
    val view: WayfindingView = WayfindingView.Browse,
    val query: String = "",
    val from: String? = null,
    val to: String? = null,
    /** The end being searched for, "from" or "to". */
    val editing: String? = null,
    val level: Int = 0,
    /** The part of the way a visitor with no blue dot is at. */
    val step: Int = 0,
    val stepsOpen: Boolean = false,
    val stepFree: Boolean = false,
    val information: Boolean = false
) : Serializable

/**
 * From a place to the way there, on every screen: `Wayfinding.tsx`'s run. With
 * a blue dot the way starts where the visitor is: Go shows it at once, and the
 * turn follows them. With none, a phone that is offline or has no Bluetooth
 * signal, Go asks From and To first, and Previous and Next go through the
 * turns. Everything drawn is a Kozmos part but the map, which is the product's.
 */
@Composable
internal fun Wayfinding(
    modifier: Modifier = Modifier,
    /** Whether the visitor's position is known. */
    blueDot: Boolean = false,
    start: WayfindingState = WayfindingState()
) {
    var state by rememberSaveable { mutableStateOf(start) }
    var layout by remember { mutableStateOf<KozmosAdaptiveMapLayout?>(null) }
    var insets by remember { mutableStateOf(KozmosMapCollisionInsets.Zero) }
    /** A sheet put away by its grip, until the next view comes into it. */
    var putAway by rememberSaveable(state.view) { mutableStateOf(false) }

    val to = places.find { it.id == state.to }
    val from = places.find { it.id == state.from }
    val phone = layout?.screen == KozmosMapScreen.Phone
    val onItsSide = phone && layout!!.mapBounds.run { right - left > bottom - top }

    fun open(id: String) { state = state.copy(view = WayfindingView.Place, to = id, query = "", level = places.first { it.id == id }.level) }
    fun ask(end: String?) { state = state.copy(view = WayfindingView.Ends, editing = end, query = "") }
    fun leave() { state = state.copy(view = WayfindingView.Place, stepsOpen = false, level = to?.level ?: 0) }

    val way = if (state.view == WayfindingView.Route && to != null && (from != null || blueDot)) wayTo(to, state.stepFree, from) else null
    val step = way?.steps?.let { it[min(state.step, it.lastIndex)] }
    fun goTo(index: Int) { way?.steps?.getOrNull(index)?.let { state = state.copy(step = index, level = it.level) } }

    val steps: @Composable () -> Unit = {
        if (way != null && to != null) KozmosItinerary(
            origin = from?.name ?: "Your location",
            destination = to.name,
            steps = way.steps.map { KozmosItineraryStep(it.id, it.instruction, it.type, isCurrent = it.id == step?.id, distance = it.distance) }
        )
    }
    val summary: @Composable () -> Unit = {
        if (way != null && to != null) KozmosRouteSummary(
            destination = to.name,
            durationText = "${way.minutes} min",
            distanceText = "${way.metres} m",
            onEndRoute = ::leave,
            presentation = KozmosRoutePresentation.Hosted,
            actions = if (blueDot) null else ({
                KozmosButton({ goTo(state.step - 1) }, variant = KozmosButtonVariant.Outline, emotion = KozmosButtonEmotion.Neutral, enabled = state.step > 0) { Text("Previous") }
                KozmosButton({ goTo(state.step + 1) }, enabled = state.step < way.steps.lastIndex) { Text("Next") }
            }),
            progress = {
                KozmosRouteProgressRail(
                    progress = state.step / way.steps.size.toFloat(),
                    type = step?.type ?: KozmosDirectionKind.Walking,
                    label = "Step ${state.step + 1} of ${way.steps.size}",
                    positionMode = if (blueDot) KozmosProgressPositionMode.Live else KozmosProgressPositionMode.Static,
                    waypoints = way.steps.drop(1).mapIndexed { index, each ->
                        KozmosRouteProgressWaypoint(each.id, (index + 1) / way.steps.size.toFloat(), each.type, each.instruction)
                    }
                )
            }
        )
    }
    // Pulled up to its steps, on a phone on its side; anywhere else the turn opens them.
    val pulls = state.view == WayfindingView.Route && onItsSide

    KozmosMapInfo(
        isOpen = state.information,
        onOpenChange = { state = state.copy(information = it) },
        content = KozmosMapInfoContent(
            title = "About this map",
            introduction = "Find a place, and see the way there.",
            credits = listOf(KozmosMapInfoEntry("map", "Map data © Northfield Campus 2027"))
        ),
        modifier = modifier,
        triggerPlacement = KozmosMapInfoTriggerPlacement.Shell
    ) {
        KozmosAdaptiveMapShell(
            modifier = Modifier.fillMaxSize(),
            mapLabel = "Map of Northfield Campus",
            onLayoutChange = { layout = it },
            onCollisionInsetsChange = { insets = it },
            followsKeyboard = true,
            map = {
                CampusMap(
                    insets = insets, level = state.level, here = blueDot, pinned = to, chosen = to.takeIf { state.view != WayfindingView.Route },
                    way = way, from = from, leg = step?.line.takeIf { !blueDot }, onPin = ::open
                )
            },
            topBar = if (step == null) null else ({
                KozmosManoeuvreCard(
                    type = step.type,
                    instruction = listOf(KozmosInstructionPart(step.instruction)),
                    detail = listOfNotNull(step.distance, floorLabel(step.level)).joinToString(" · "),
                    expanded = state.stepsOpen && !onItsSide,
                    onToggle = { state = state.copy(stepsOpen = !state.stepsOpen) },
                    itinerary = steps
                )
            }),
            panelLabel = when (state.view) {
                WayfindingView.Browse -> "Places"
                WayfindingView.Place -> "Place details"
                WayfindingView.Ends -> "Directions"
                WayfindingView.Route -> "Route"
            },
            panelHeader = when {
                state.view == WayfindingView.Browse -> ({
                    Padded { KozmosSearchBar(state.query, { state = state.copy(query = it) }, onClear = { state = state.copy(query = "") }, placeholder = "Search") }
                })
                pulls -> ({ Padded { summary() } })
                else -> null
            },
            panel = {
                when (state.view) {
                    WayfindingView.Browse -> Browse(state.query, ::open)
                    WayfindingView.Place -> if (to != null) KozmosPOIDetailPanel(
                        poi = to.presentation,
                        actionLabels = mapOf(KozmosPOIAction.Navigate to "Go"),
                        onAction = { _, _ ->
                            if (blueDot) state = state.copy(view = WayfindingView.Route, from = null, step = 0, level = 0)
                            else ask(if (from == null) "from" else null)
                        },
                        onClose = { state = state.copy(view = WayfindingView.Browse, to = null, level = 0) },
                        presentation = KozmosPOIDetailPanelPresentation.Sheet,
                        // How far it is, once there is somewhere to measure from.
                        details = if (!blueDot) KozmosPOIDetailsPresentation() else wayTo(to, state.stepFree).let {
                            KozmosPOIDetailsPresentation(KozmosTravelEstimatePresentation(it.minutes * 60.0, "${it.minutes} min", distanceLabel = "${it.metres} m"))
                        }
                    )
                    WayfindingView.Ends -> Scrolling { Ends(state, from, to, { state = it }, ::ask, ::leave) }
                    WayfindingView.Route -> if (pulls) Scrolling {
                        Column(verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100)) {
                            KozmosSeparator()
                            steps()
                        }
                    } else Padded { summary() }
                }
            },
            // Fitted to what it holds; anywhere but on an upright phone it can be put away.
            panelDetents = when {
                pulls -> listOf(KozmosMapPanelDetent.Collapsed, KozmosMapPanelDetent.Large)
                phone && !onItsSide -> listOf(KozmosMapPanelDetent.Content)
                else -> listOf(KozmosMapPanelDetent.Content, KozmosMapPanelDetent.Collapsed)
            },
            panelDetent = when {
                pulls -> if (state.stepsOpen) KozmosMapPanelDetent.Large else KozmosMapPanelDetent.Collapsed
                putAway -> KozmosMapPanelDetent.Collapsed
                else -> KozmosMapPanelDetent.Content
            },
            onPanelDetentChange = {
                if (pulls) state = state.copy(stepsOpen = it == KozmosMapPanelDetent.Large) else putAway = it == KozmosMapPanelDetent.Collapsed
            },
            controlsBottomStart = {
                if (way != null) KozmosMapControlsGroup(
                    label = "Route options",
                    stepFree = state.stepFree,
                    onStepFreeChange = { state = state.copy(stepFree = it, step = 0, level = from?.level ?: 0) }
                ) else Column(verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing200)) {
                    if (blueDot) KozmosMapControlsGroup(label = "Your location", locationState = KozmosUserLocationState.Following, onMyLocation = {})
                    if (layout != null && !phone) KozmosLanguageSwitcher(
                        languages = listOf(KozmosLanguageOption("en", "English"), KozmosLanguageOption("de", "Deutsch")),
                        selectedLocale = "en",
                        onLocaleRequest = {}
                    )
                }
            },
            controlsBottomEnd = {
                Column(horizontalAlignment = Alignment.End, verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing200)) {
                    KozmosFloorSelector(
                        floors = listOf(KozmosFloorPresentation("1", "Level 2", "2"), KozmosFloorPresentation("0", "Ground floor", "G")),
                        selectedFloor = "${state.level}",
                        onFloorSelect = { state = state.copy(level = it.toInt()) },
                        variant = KozmosFloorSelectorVariant.Collapsible,
                        userFloor = if (blueDot) "0" else null
                    )
                    if (layout != null && !phone) KozmosMapControlsGroup(label = "Zoom", onZoomIn = {}, onZoomOut = {})
                }
            },
            attribution = { KozmosMapAttribution(listOf(KozmosMapAttributionCredit("map", "Map data © Northfield Campus 2027"))) }
        )
    }
}

/** In from the panel's sides, as the parts of a route leave to what holds them. */
@Composable
private fun Padded(content: @Composable () -> Unit) = Box(Modifier.padding(horizontal = KozmosDimensions.primitivesLayoutSpacing200)) { content() }

/** As [Padded], and scrolled where the panel is shorter than it, to the panel's own edge. */
@Composable
private fun Scrolling(content: @Composable () -> Unit) {
    val end = kozmosPanelScrollEndPadding()
    Box(Modifier.verticalScroll(rememberScrollState()).padding(bottom = end)) { Padded(content) }
}

@Composable
private fun Browse(query: String, onOpen: (String) -> Unit) {
    val found = matching(query)
    val tints = Categories.entries.associate { it.id to it.tint() }
    if (found.isNotEmpty()) Scrolling {
        KozmosPOIResultList(
            items = found.mapIndexed { index, place ->
                KozmosPOIResultListItem(place.presentation, KozmosPOIResultPresentation(place.id, index + 1, selected = false, featured = false))
            },
            resultCountLabel = if (found.size == 1) "1 place" else "${found.size} places",
            onSelect = onOpen
        )
    } else KozmosBrowseCategoriesPanel(
        categories = Categories.entries.map { KozmosCategoryPresentation(it.id, it.label) },
        label = "Quick access",
        renderIcon = { category -> KozmosIcon(Categories.entries.first { it.id == category.id }.icon, size = KozmosIconSize.Lg) },
        tint = { tints[it.id] },
        onSelect = { id -> onOpen(places.filter { it.category == id }.minBy { wayTo(it, false).metres }.id) }
    )
}

/** From and To, the place for each found by its name. */
@Composable
private fun Ends(
    state: WayfindingState,
    from: Place?,
    to: Place?,
    onChange: (WayfindingState) -> Unit,
    onAsk: (String?) -> Unit,
    onLeave: () -> Unit
) {
    val editing = state.editing
    val offered = offered(state.query, if (editing == "from") state.to else state.from)
    KozmosRouteSetupPanel(
        ready = from != null && to != null && editing == null,
        onContinue = if (editing != null) null else ({ onChange(state.copy(view = WayfindingView.Route, step = 0, level = from?.level ?: 0)) }),
        onClose = onLeave,
        title = "Directions",
        description = if (editing == "from") "Your position isn’t available here. Choose where you start." else null,
        continueLabel = "Show route",
        closeLabel = "Close directions"
    ) {
        KozmosRoutingInputGroup(
            points = listOf("from" to from, "to" to to).map { (id, place) ->
                KozmosRoutePoint(id, place?.name.orEmpty(), if (id == "from") "Where do you start?" else "Where do you go?", description = place?.where)
            },
            onPointChange = { _, words -> onChange(state.copy(query = words)) },
            onEditPoint = onAsk,
            presentation = KozmosRoutePresentation.Hosted,
            editingPointId = editing,
            query = state.query,
            options = offered,
            statusText = if (offered.isEmpty()) "No place has that name." else null,
            onSelectPlace = { id, place ->
                onChange(if (id == "from") state.copy(from = place.value, editing = null, query = "") else state.copy(to = place.value, editing = null, query = ""))
            },
            onCancelEdit = { onAsk(null) },
            onSwap = if (from != null && to != null) ({ onChange(state.copy(from = state.to, to = state.from)) }) else null
        )
    }
}

private enum class Categories(val id: String, val label: String, val icon: String) {
    Food("food", "Food & drink", "utensils"),
    Shops("shops", "Shops", "shopping-bag-01"),
    Elevators("elevators", "Elevators", "elevator-up-and-down"),
    Study("study", "Study", "book-open-01");

    @Composable
    fun tint() = with(KozmosThemeTokens) {
        when (this@Categories) {
            Food -> KozmosCategoryTint(semanticsCategoryAccentOrange, KozmosInkedFill(semanticsCategoryFillOrange, semanticsCategoryOnfillOrange))
            Shops -> KozmosCategoryTint(semanticsCategoryAccentBlue, KozmosInkedFill(semanticsCategoryFillBlue, semanticsCategoryOnfillBlue))
            Elevators -> KozmosCategoryTint(semanticsCategoryAccentNavy, KozmosInkedFill(semanticsCategoryFillNavy, semanticsCategoryOnfillNavy))
            Study -> KozmosCategoryTint(semanticsCategoryAccentPink, KozmosInkedFill(semanticsCategoryFillPink, semanticsCategoryOnfillPink))
        }
    }
}

// An invented campus of two floors, `campusPlan.ts`'s: its rooms, its places
// and the ways between them. A product has all of it from its map and its
// routing; nothing below is Kozmos's but the pins that stand on it.

private data class Place(
    val id: String, val name: String, val category: String, val kind: String, val level: Int, val at: Offset, val hours: String, val about: String
) {
    /** What a visitor can tell a place by: two of them may share a name. */
    val where get() = "$kind · ${floorLabel(level)}"
    val presentation get() = KozmosPOIPresentation(
        id = id, name = name, categoryLabel = kind, floorId = "$level", floorLabel = floorLabel(level),
        availability = if (hours.startsWith("Opens")) KozmosPOIAvailability.Closed else KozmosPOIAvailability.Open,
        availabilityLabel = hours, description = about, actions = listOf(KozmosPOIAction.Navigate)
    )
}

private fun floorLabel(level: Int) = if (level == 1) "Level 2" else "Ground floor"

private data class Room(val box: Rect, val colour: Int)

/** Two halls of rooms along the corridors, the same each time they are made. */
private fun roomsOn(level: Int): List<Room> {
    var seed = 11L + level * 5
    fun next(): Double { seed = seed * 16807 % 2147483647; return seed / 2147483647.0 }
    val rooms = mutableListOf<Room>()
    for ((top, foot) in listOf(40 to 170, 170 to 410, 520 to 700, 700 to 800, 880 to 1010)) for ((left, right) in listOf(40 to 660, 800 to 1560)) {
        var x = left
        while (x < right) {
            var width = 70 + floor(next() * 9 + 0.5).toInt() * 10
            if (right - x - width < 70) width = right - x
            rooms += Room(Rect(x.toFloat(), top.toFloat(), (x + width).toFloat(), foot.toFloat()), floor(next() * 7).toInt())
            x += width
        }
    }
    return rooms
}

private val rooms = listOf(roomsOn(0), roomsOn(1))

private val places = listOf(
    Place("coffee", "Coffee House", "food", "Café", 0, Offset(430f, 610f), "Open until 20:00", "Coffee, tea and fresh pastries. Seats for forty, and a window to the garden."),
    Place("juice", "Juice Bar", "food", "Drinks", 0, Offset(560f, 300f), "Open until 18:00", "Juices and smoothies, made while you wait."),
    Place("dining", "Dining Hall", "food", "Restaurant", 1, Offset(1080f, 300f), "Open until 21:00", "Hot meals all day, a salad bar, and long tables for groups. The quiet room is at the back."),
    Place("noodle", "Noodle Bar", "food", "Restaurant", 1, Offset(900f, 610f), "Open until 21:00", "Noodles and broth, cooked to order."),
    Place("terrace", "Terrace", "food", "Bar", 1, Offset(1330f, 610f), "Opens at 17:00", "Drinks and small plates on the roof."),
    Place("books", "Books", "shops", "Shop", 0, Offset(200f, 300f), "Open until 19:00", "Course books, novels and paper."),
    Place("flowers", "Dina’s Flowers", "shops", "Shop", 0, Offset(960f, 610f), "Open until 18:00", "Cut flowers and plants."),
    Place("pharmacy", "Pharmacy", "shops", "Shop", 0, Offset(930f, 300f), "Open until 22:00", "Medicine, and advice without an appointment."),
    Place("restrooms-ground", "Restrooms", "restrooms", "Step-free", 0, Offset(620f, 610f), "Always open", "Step-free, with a changing table."),
    Place("restrooms-level-2", "Restrooms", "restrooms", "Step-free", 1, Offset(560f, 300f), "Always open", "Step-free."),
    Place("cash", "Cash machine", "cash", "Bank", 0, Offset(430f, 300f), "Always open", "Takes every card."),
    Place("first-aid", "First aid", "first-aid", "Help", 0, Offset(1200f, 300f), "Always open", "A nurse is here day and night."),
    Place("elevator", "Elevator B", "elevators", "To Level 2", 0, Offset(730f, 590f), "Always open", "To every floor."),
    Place("library", "Library", "study", "Study", 1, Offset(420f, 300f), "Open until 23:00", "Quiet rooms, group rooms and desks with power."),
    Place("studio", "Studio", "study", "Study", 1, Offset(300f, 610f), "Open until 22:00", "Drawing tables and printers."),
    Place("door-1", "Door 1", "exits", "Main street", 0, Offset(1500f, 610f), "Always open", "To the main street and the buses.")
).map { place -> place.copy(at = rooms[place.level].find { it.box.contains(place.at) }?.box?.center ?: place.at) }

/** Places with these letters, nearest first. */
private fun matching(query: String, not: String? = null) = query.trim().let { letters ->
    if (letters.isEmpty()) emptyList()
    else places.filter { it.id != not && letters.lowercase() in "${it.name} ${it.kind}".lowercase() }.sortedBy { wayTo(it, false).metres }
}

/** Places with these letters; with none, where people know themselves to be: at a door, by the elevators, at a shop. */
private fun offered(query: String, not: String?): List<KozmosListboxOption> {
    val landmarks = if (query.isNotBlank()) null else listOf("exits", "elevators", "shops").flatMap { category ->
        places.filter { it.category == category && it.id != not }.sortedBy { wayTo(it, false).metres }
    }
    return (landmarks ?: matching(query, not)).take(5).map {
        KozmosListboxOption(it.id, it.name, it.where, group = if (landmarks != null) "Doors, elevators and shops" else null)
    }
}

private class Step(
    val id: String, val type: KozmosDirectionKind, val instruction: String, val distance: String?,
    /** The floor it is walked on, and the part of the way's line. */
    val level: Int, val line: List<Offset>
)
private class Way(val lines: List<List<Offset>>, val metres: Int, val minutes: Int, val stepFree: Boolean, val steps: List<Step>)

/** Where the visitor stands, in the ground floor's corridor, and where the stairs and the elevators meet it. */
private val Here = Offset(180f, 465f)
private val Stairs = Offset(730f, 465f)

/** From where the visitor is, or from a place, to another: along the corridor, and up or down when it is on the other floor. */
private fun wayTo(place: Place, stepFree: Boolean, from: Place? = null): Way {
    val level = from?.level ?: 0
    val start = from?.at ?: Here
    fun metres(one: Float, other: Float) = (abs(one - other) * 0.105f).roundToInt()
    /** The side a room is on, and the side to turn out of it, going [along]. */
    fun side(along: Float, y: Float) = if ((along > 0) == (y < Here.y)) KozmosDirectionKind.Left else KozmosDirectionKind.Right
    fun door(at: Offset) = Offset(at.x, if (at.y < Here.y) 410f else 520f)
    val out = listOfNotNull(from?.let { door(it.at) }, Offset(start.x, Here.y))
    val end = listOf(Offset(place.at.x, Here.y), door(place.at))
    fun follow(to: Float, where: String, distance: Int, line: List<Offset>): Step {
        val turn = if (from == null) null else side(to - start.x, start.y)
        return Step(
            "corridor", turn ?: KozmosDirectionKind.Walking,
            if (turn == null) "Follow the corridor$where" else "Turn ${turn.value} and follow the corridor$where",
            "$distance m", level, line
        )
    }
    if (place.level == level) {
        val along = metres(start.x, place.at.x)
        val its = side(place.at.x - start.x, place.at.y)
        val line = out + end
        return Way(
            List(2) { if (it == level) line else emptyList() }, along + 6, max(1, ceil((along + 6) / 60.0 - 0.2).toInt()), true,
            listOf(follow(place.at.x, "", along, line.dropLast(1)), Step("door", its, "It is on your ${its.value}", null, level, end))
        )
    }
    val before = metres(start.x, Stairs.x)
    val after = metres(Stairs.x, place.at.x)
    val up = place.level == 1
    // Out of the elevator a visitor faces the other way than off the stairs.
    val turn = if ((place.at.x > Stairs.x) == stepFree) KozmosDirectionKind.Right else KozmosDirectionKind.Left
    val first = out + Stairs
    val last = listOf(Stairs) + end
    return Way(
        List(2) { if (it == level) first else last }, before + after + 18, ceil((before + after + 18) / 60.0 + if (stepFree) 1.5 else 0.6).toInt(), stepFree,
        listOf(
            follow(Stairs.x, " to the ${if (stepFree) "elevator" else "stairs"}", before, first),
            Step(
                "floor",
                if (stepFree) { if (up) KozmosDirectionKind.LiftUp else KozmosDirectionKind.LiftDown } else if (up) KozmosDirectionKind.StairsUp else KozmosDirectionKind.StairsDown,
                "${if (stepFree) "Take the elevator" else "Go ${if (up) "up" else "down"} the stairs"} to ${if (up) "Level 2" else "the ground floor"}",
                null, level, listOf(Stairs)
            ),
            Step("turn", turn, "Turn ${turn.value}. It is on your ${side(place.at.x - Stairs.x, place.at.y).value}", "$after m", place.level, last)
        )
    )
}

/** The plan, moved so that what matters is in the room the sheet and the controls leave. */
@Composable
private fun CampusMap(
    insets: KozmosMapCollisionInsets, level: Int, here: Boolean, pinned: Place?, chosen: Place?, way: Way?, from: Place?,
    /** The part of the way to look at; without one, all of it on this floor. */
    leg: List<Offset>?,
    onPin: (String) -> Unit
) {
    val paper = KozmosThemeTokens.primitivesColorsBackground0
    val outside = KozmosThemeTokens.primitivesColorsBackground100
    val wall = KozmosThemeTokens.primitivesColorsBackground200
    val route = KozmosThemeTokens.primitivesColorsTheme500
    val words = KozmosThemeTokens.primitivesColorsForeground400
    val colours = with(KozmosThemeTokens) {
        listOf(
            semanticsCategoryAccentNavy, semanticsCategoryAccentBlue, semanticsCategoryAccentOrange, semanticsCategoryAccentGreen,
            semanticsCategoryAccentPink, semanticsCategoryAccentNavy, semanticsCategoryAccentNavy
        )
    }.map { it.copy(alpha = 0.09f).compositeOver(paper) }
    val text = rememberTextMeasurer()
    val line = way?.lines?.get(level).orEmpty()

    BoxWithConstraints(Modifier.fillMaxSize().clipToBounds().background(outside)) {
        val density = LocalDensity.current.density
        val size = Size(maxWidth.value, maxHeight.value)
        val inView = when {
            way != null -> leg ?: line
            chosen != null -> listOf(chosen.at)
            // As much of the ground floor as there is room for.
            else -> listOf(Offset(60f, 230f), Offset(if (size.width > size.height) 1500f else 1020f, 690f))
        }
        val box = Rect(inView.minOf { it.x }, inView.minOf { it.y }, inView.maxOf { it.x }, inView.maxOf { it.y })
        val room = Rect(insets.left.toFloat(), insets.top.toFloat(), size.width - insets.right.toFloat(), size.height - insets.bottom.toFloat())
        val scale = max(
            0.42f,
            minOf(if (way != null) 1.3f else if (chosen != null) 0.95f else 0.72f, (room.width - 150) / max(box.width, 1f), (room.height - 130) / max(box.height, 1f))
        )
        val origin = room.center - box.center * scale
        /** A point of the plan, in pixels. */
        fun at(point: Offset) = (origin + point * scale) * density

        Canvas(Modifier.fillMaxSize()) {
            fun plan(rect: Rect, fill: Color, stroke: Float) {
                val corner = at(rect.topLeft)
                val drawn = Size(rect.width, rect.height) * scale * density
                drawRect(fill, corner, drawn)
                drawRect(wall, corner, drawn, style = Stroke(stroke * scale * density))
            }
            plan(Rect(20f, 20f, 1580f, 1030f), paper, 3f)
            for (each in rooms[level]) plan(each.box.deflate(2f), colours[each.colour], 1f)
            for (y in listOf(180f, 560f)) plan(Rect(690f, y, 770f, y + 60f), outside, 1f)
            for (place in places) {
                if (place.level != level || place == pinned || way != null && place == from || place.id == "elevator" && scale <= 0.56f) continue
                val style = TextStyle(fontSize = 11.sp, lineHeight = 13.sp, fontWeight = FontWeight.SemiBold, textAlign = TextAlign.Center)
                val name = text.measure(place.name.replace(' ', '\n'), style)
                val corner = at(place.at) - Offset(name.size.width / 2f, name.size.height / 2f)
                drawText(name, paper, corner, drawStyle = Stroke(3.dp.toPx(), join = StrokeJoin.Round))
                drawText(name, words, corner, drawStyle = Fill)
            }
            if (line.size > 1) {
                val path = Path().apply {
                    line.forEachIndexed { index, point -> at(point).let { if (index == 0) moveTo(it.x, it.y) else lineTo(it.x, it.y) } }
                }
                for ((colour, width) in listOf(paper to 11.dp, route to 7.dp)) drawPath(path, colour, style = Stroke(width.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round))
            }
        }
        if (way != null && way.lines.all { it.isNotEmpty() }) Box(
            Modifier
                .centredAt { at(Stairs) }
                .size(34.dp)
                .background(paper, RoundedCornerShape(12.dp))
                .border(2.dp, route, RoundedCornerShape(12.dp)),
            Alignment.Center
        ) { KozmosIcon(if (way.stepFree) "elevator-up-and-down" else "stairs-up", color = KozmosIconColor.Primary) }
        if (here && level == 0) KozmosUserLocationMarker(modifier = Modifier.centredAt { at(Here) }, compact = true, showHeading = false, label = "You are here")
        if (way != null && from != null && from.level == level) KozmosLocationPin(
            label = "Start, ${from.name}", route = KozmosLocationPinRoute.Start,
            modifier = Modifier.kozmosLocationPinAt { at(line.first()).round() },
            externalLabel = from.name, labelPlacement = KozmosLocationPinLabelPlacement.Left
        )
        if (pinned != null && pinned.level == level) {
            if (way != null) KozmosLocationPin(
                label = pinned.name, route = KozmosLocationPinRoute.End,
                modifier = Modifier.kozmosLocationPinAt { at(line.last()).round() },
                externalLabel = pinned.name, labelPlacement = KozmosLocationPinLabelPlacement.Right
            ) else KozmosLocationPin(
                modifier = Modifier.kozmosLocationPinAt { at(pinned.at).round() },
                label = pinned.name, selected = true, externalLabel = pinned.name,
                onClick = { onPin(pinned.id) },
                markerContent = { KozmosIcon("marker-pin-01") }
            )
        }
    }
}

/** With the middle of it on a point of the map. */
private fun Modifier.centredAt(point: () -> Offset) = layout { measurable, constraints ->
    val placeable = measurable.measure(constraints.copy(minWidth = 0, minHeight = 0))
    layout(constraints.maxWidth, constraints.maxHeight) { placeable.place((point() - Offset(placeable.width / 2f, placeable.height / 2f)).round()) }
}

// What the screens show, a state for each of `Wayfinding.stories.tsx`'s.

internal object WayfindingStates {
    val Place = WayfindingState(WayfindingView.Place, to = "dining", level = 1)
    val AsksFrom = Place.copy(view = WayfindingView.Ends, editing = "from")
    val FromAndTo = Place.copy(view = WayfindingView.Ends, from = "door-1")
    val Route = FromAndTo.copy(view = WayfindingView.Route, level = 0)
    val LiveRoute = Route.copy(from = null)
}

@Preview(name = "A phone", widthDp = 390, heightDp = 844)
@Preview(name = "A phone on its side", widthDp = 844, heightDp = 390)
@Preview(name = "A tablet", widthDp = 834, heightDp = 1194)
@Preview(name = "A tablet on its side", widthDp = 1194, heightDp = 834)
private annotation class EveryScreen

@EveryScreen
@Composable
private fun TryIt() = KozmosMaterialTheme { Wayfinding() }

@EveryScreen
@Composable
private fun TryItWithABlueDot() = KozmosMaterialTheme { Wayfinding(blueDot = true) }

@EveryScreen
@Composable
private fun TheRoute() = KozmosMaterialTheme { Wayfinding(start = WayfindingStates.Route) }
