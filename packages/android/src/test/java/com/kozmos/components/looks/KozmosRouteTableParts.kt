package com.kozmos.components.looks

import android.content.res.Configuration
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.ViewRootForTest
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.unit.dp
import com.kozmos.components.aicompanionpanel.KozmosAICompanionPanel
import com.kozmos.components.aiinputbar.KozmosAIInputBar
import com.kozmos.components.aimessage.KozmosAIMessage
import com.kozmos.components.aimessagelist.KozmosAIMessageList
import com.kozmos.components.aisearchbutton.KozmosAISearchButton
import com.kozmos.components.arrivalpanel.KozmosArrivalPanel
import com.kozmos.components.directionstep.KozmosDirectionStep
import com.kozmos.components.directionstep.icon
import com.kozmos.components.dynamicisland.KozmosDynamicIsland
import com.kozmos.components.dynamicisland.KozmosDynamicIslandState
import com.kozmos.components.feedbackcard.KozmosFeedbackCard
import com.kozmos.utils.KozmosNavigationGlyphs
import com.kozmos.components.icon.KozmosPartMarks
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.itinerary.KozmosItinerary
import com.kozmos.components.itinerary.KozmosItineraryStep
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.manoeuvrecard.KozmosManoeuvreAppearance
import com.kozmos.components.manoeuvrecard.KozmosManoeuvreCard
import com.kozmos.components.progress.KozmosProgressPositionMode
import com.kozmos.components.progress.KozmosProgressRange
import com.kozmos.components.routelocationfield.KozmosRouteLocationField
import com.kozmos.components.routelocationfield.KozmosRouteLocationStatus
import com.kozmos.components.routeoptioncard.KozmosRouteOptionCard
import com.kozmos.components.routepreviewpanel.KozmosRoutePreviewPanel
import com.kozmos.components.routeprogressrail.KozmosRouteProgressRail
import com.kozmos.components.routeprogressrail.KozmosRouteProgressWaypoint
import com.kozmos.components.routeprogressrail.KozmosRouteTraveller
import com.kozmos.components.routesetuppanel.KozmosRouteSetupPanel
import com.kozmos.components.routesummary.KozmosRoutePresentation
import com.kozmos.components.routesummary.KozmosRouteSummary
import com.kozmos.components.routesummary.KozmosRouteSummaryState
import com.kozmos.components.routinginputgroup.KozmosRoutePoint
import com.kozmos.components.routinginputgroup.KozmosRoutingInputGroup
import com.kozmos.components.usermessage.KozmosUserMessage
import com.kozmos.components.wayfindingcard.KozmosWayfindingCard
import com.kozmos.components.wayfindingcard.KozmosWayfindingInputRow
import com.kozmos.contracts.*
import kotlin.math.hypot
import kotlinx.coroutines.delay

/** Where in its own box each symbol is drawn, as parts of the box; read once, by [KozmosRouteTableTest]. */
internal val RouteSymbols = mutableMapOf<ImageVector, Rect>()

private val turnsRight = KozmosDirectionKind.Right.icon()
private val goesOn = KozmosDirectionKind.Straight.icon()
private val liftUp = KozmosDirectionKind.LiftUp.icon()
private val turnsLeft = KozmosDirectionKind.Left.icon()

internal val routeSymbols = listOf(turnsRight, goesOn, liftUp, turnsLeft, KozmosPointrIcons.Clock, KozmosPointrIcons.NavigationPointer01, KozmosPointrIcons.MarkerPin01)

private const val Subtle = "semantics-border-subtle"
private const val Theme500 = "primitives-colors-theme-500"
private const val Theme600 = "primitives-colors-theme-600"
private const val Tag = "route part"

private val tag = Modifier.testTag(Tag)
private val part: ListDrawing.() -> Rect? = { tagged(Tag) }
private fun ListDrawing.all(): Rect = checkNotNull(part()) { "the part is not here" }

/** The room the web's rows are read in: a phone 402 wide, less 16 at each side. */
@Composable private fun Phone(width: Int = 370, window: Int = width + 32, content: @Composable () -> Unit) {
    val window = Configuration(LocalConfiguration.current).apply { screenWidthDp = window }
    CompositionLocalProvider(LocalConfiguration provides window) { Box(Modifier.width(width.dp).testTag("shell")) { content() } }
}

/** The box of a [symbol] drawn [size] wide, from the [ink] of it that is seen. */
private fun boxOf(ink: Rect, symbol: ImageVector, size: Float): Rect = RouteSymbols.getValue(symbol).let {
    val (left, top) = ink.left - it.left * size to ink.top - it.top * size
    Rect(left, top, left + size, top + size)
}

private val Rect.middle: Float get() = center.y

/** What is drawn on a card between its start and [words], in the [height] about their middle. */
private fun ListDrawing.before(words: Rect, height: Float = 60f, card: Rect = all(), inside: Float = 10f): Rect? {
    // From where the card's round corners are past.
    val within = beforeIn(card, words, inside).let { Rect(it.left, maxOf(it.top, words.middle - height / 2), it.right, minOf(it.bottom, words.middle + height / 2)) }
    return drawnIn(within, drawing.at(within.center.x, words.top + 0.5f))
}

/** A button of its own as wide as the card it stands at the foot of, from the inside of the card's line. */
private fun ListDrawing.foot(card: Rect, button: Rect, above: Float) = mapOf(
    "start" to startOf(card, button), "end" to endOf(card, button), "over" to button.top - above, "under" to card.bottom - button.bottom
)

private fun ListDrawing.corner(card: Rect, button: Rect) = mapOf("over" to button.top - card.top, "end" to endOf(card, button))

/** What is drawn in a button, inside its line. */
private fun ListDrawing.markIn(button: Rect?, by: Float = 7f): Rect? = button?.let { drawnIn(it.deflate(by), drawing.at(it.center.x, it.top + 3f)) }

/**
 * A round thing that stands on a line: how tall it is at its middle, and, from
 * how wide it is [off] its middle, clear of the line, how wide it is there.
 */
private fun ListDrawing.circle(x: Float, y: Float, off: Float, reach: Float = 20f): Rect? {
    val page = drawing.page
    // From outside it: where it is half as far from the page's colour as it is a little further in.
    fun from(step: Float, at: (Float) -> Int): Float? {
        fun ink(by: Float) = apart(at((reach - by) * step), page)
        return generateSequence(0f) { it + 0.1f }.takeWhile { it < reach }.firstOrNull { ink(it) > 24 && ink(it) * 2 >= maxOf(ink(it + 0.4f), ink(it + 0.7f)) }?.let { (reach - it) * step }
    }
    val (top, bottom) = (from(-1f) { drawing.at(x, y + it) } ?: return null) to (from(1f) { drawing.at(x, y + it) } ?: return null)
    val (left, right) = (from(-1f) { drawing.at(x + it, y - off) } ?: return null) to (from(1f) { drawing.at(x + it, y - off) } ?: return null)
    val radius = hypot((right - left) / 2, off)
    val middle = x + (left + right) / 2
    return Rect(middle - radius, y + top, middle + radius, y + bottom)
}

/** Presses what says each of these words, one after the other, as a reader would; words after `>` are typed. */
@Composable
private fun Pressing(vararg says: String, content: @Composable () -> Unit) {
    val root = LocalView.current as ViewRootForTest
    LaunchedEffect(Unit) {
        for (word in says) {
            delay(60)
            fun find(node: SemanticsNode, which: (SemanticsNode) -> Boolean): SemanticsNode? = if (which(node)) node else node.children.firstNotNullOfOrNull { find(it, which) }
            val top = root.semanticsOwner.rootSemanticsNode
            if (word.startsWith(">")) find(top) { SemanticsActions.SetText in it.config }!!.config[SemanticsActions.SetText].action!!(AnnotatedString(word.drop(1)))
            else checkNotNull(find(top) { node ->
                SemanticsActions.OnClick in node.config && (node.config.getOrNull(SemanticsProperties.ContentDescription).orEmpty() + node.config.getOrNull(SemanticsProperties.Text).orEmpty().map { it.text }).any { it == word }
            }) { "nothing to press says $word" }.config[SemanticsActions.OnClick].action!!()
        }
    }
    content()
}

// The way to go, and how far along it.

@Composable private fun Summary(state: String) = Phone {
    if (state == "navigation") KozmosRouteSummary(
        "Gate 12", "6 min", "420 m", {}, KozmosRoutePresentation.Standalone, tag, arrivalText = "14:06", locationText = "Level 1"
    ) else KozmosRouteSummary(
        tag, etaText = "6 min", distanceText = "420 m", onEndRoute = if (state == "end") ({}) else null,
        state = if (state == "start") KozmosRouteSummaryState.Preview else KozmosRouteSummaryState.Active,
        onStartNavigation = if (state == "start") ({}) else null, startNavigationLabel = "Start",
        transportModeIcon = if (state == "no symbol") null else ({ Icon(WholeIcon, null) })
    )
}

private fun ListDrawing.end() = drawnButton(if (state == "navigation") "End" else "End route")!!
private fun ListDrawing.startsMark(): Rect? = drawnButton("Start")!!.let { drawnIn(beforeIn(it, words("Start"), 6f), drawing.at(it.center.x, it.top + 3f)) }

private val summary = listOf(
    PlacePart(
        "RouteSummary", box = part, words = { if (it == "navigation") "Gate 12" else "6 min" }, clear = 12f,
        mark = { if (state == "no symbol" || state == "navigation") null else before(words("6 min")) },
        measures = {
            val name = words(if (state == "navigation") "Gate 12" else "6 min")
            val mark = if (state == "no symbol" || state == "navigation") null else before(words("6 min"))
            mapOf("words" to startOf(all().inside, name)) + (mark?.let {
                mapOf("symbol" to startOf(all().inside, it), "level" to it.middle - (name.top + words("420 m").bottom) / 2)
            } ?: emptyMap())
        }
    ) { Summary(it) },
    PlacePart("RouteSummary distance", words = { "420 m" }, measures = {
        mapOf("under" to words("420 m").top - words("6 min").bottom, "after" to between(words("6 min"), words("420 m")))
    }) { Summary(it) },
    PlacePart(
        "RouteSummary End", box = { end() }, words = { "End" }, icon = KozmosPointrIcons.XClose, mark = { markIn(end()) },
        measures = {
            corner(all().inside, end()) + ("under" to all().inside.bottom - end().bottom) +
                if (state == "navigation") mapOf("level" to end().middle - firstLine("Gate 12")) else emptyMap()
        }
    ) { Summary(it) },
    PlacePart(
        "RouteSummary Start", box = { drawnButton("Start") }, words = { "Start" }, icon = KozmosPointrIcons.NavigationPointer01, mark = { startsMark() },
        measures = {
            foot(all().inside, drawnButton("Start")!!, words("420 m").bottom) +
                ("between" to between(boxOf(startsMark()!!, KozmosPointrIcons.NavigationPointer01, 20f), words("Start")))
        }
    ) { Summary(it) },
    PlacePart("RouteSummary place", words = { "Level 1" }) { Summary(it) },
    PlacePart("RouteSummary arrival", words = { "14:06" }, measures = { mapOf("end" to endOf(all().inside, words("14:06"))) }) { Summary(it) }
)

private val lift = KozmosRouteProgressWaypoint("l", 0.75f, KozmosDirectionKind.LiftUp, "Lift")

@Composable private fun Rail(state: String) = Phone {
    KozmosRouteProgressRail(if (state == "no position") null else 0.3f, KozmosDirectionKind.Right, "Route", tag, waypoints = listOf(lift), showCompletedTrack = state == "done")
}

@Composable private fun Track(state: String) = Phone {
    KozmosRouteProgressRail(
        if (state == "still") null else 0.3f, KozmosDirectionKind.Straight, "Route", tag, activeLeg = KozmosProgressRange(0f, 0.6f),
        waypoints = listOf(KozmosRouteProgressWaypoint("l", 0.6f, KozmosDirectionKind.LiftUp, "Lift"), KozmosRouteProgressWaypoint("t", 0.8f, KozmosDirectionKind.Right, "Turn")),
        positionMode = if (state == "still") KozmosProgressPositionMode.Static else KozmosProgressPositionMode.Live,
        traveller = if (state == "wheelchair") KozmosRouteTraveller.Wheelchair else KozmosRouteTraveller.Walking
    )
}

/** [by] from the rail's start, in the drawing's own x. */
private fun ListDrawing.along(by: Float) = all().let { if (rtl) it.right - by else it.left + by }

/** From [from] to [to] along the rail, all of its height. */
private fun ListDrawing.stretch(from: Float, to: Float) = all().let { Rect(minOf(along(from), along(to)), it.top, maxOf(along(from), along(to)), it.bottom) }

/** How far along the rail, between [from] and [to], the least of a column is drawn: where a bar's round end meets a dot. */
private fun ListDrawing.pinch(from: Float, to: Float): Float {
    val ink = generateSequence(from) { it + 0.125f }.takeWhile { it <= to }
        .associateWith { x -> generateSequence(-6f) { it + 0.25f }.takeWhile { it <= 6f }.sumOf { apart(drawing.at(along(x), all().middle + it), drawing.page) } }
    return ink.filterValues { it == ink.values.min() }.keys.average().toFloat()
}

/** The bar: as thick as it is clear of what stands on it, from where one dot ends to where the other begins. */
private fun ListDrawing.bar(): Rect {
    val clear = drawnIn(stretch(200f, 220f))!!
    val (start, end) = pinch(6f, 14f) to pinch(all().width - 14f, all().width - 6f)
    return stretch(start, end).copy(top = clear.top, bottom = clear.bottom)
}

private fun ListDrawing.travelled(): Rect? = drawnIn(stretch(pinch(6f, 14f), 40f).inflate(0.2f), Theme600)?.let { stretch(pinch(6f, 14f), 90f).copy(top = it.top, bottom = it.bottom) }

private fun ListDrawing.disc() = drawnIn(stretch(60f, 180f).let { it.copy(bottom = it.middle - 13f) })?.let { circle(it.center.x, all().middle, 5f) }

private fun ListDrawing.stop() = circle(along(10f + 17f + 0.75f * (all().width - 54f)), all().middle, 8f)

/** Where [position] is on the route's own bar, 14 in from each end of the rail. */
private fun ListDrawing.onRoute(position: Float) = along(14f + position * (all().width - 28f))

/** What is drawn in a [circle], as far [across] and [down] from its middle as its round edge leaves. */
private fun ListDrawing.inside(circle: Rect?, across: Float, down: Float): Rect? =
    circle?.center?.let { drawnIn(Rect(it.x - across, it.y - down, it.x + across, it.y + down), drawing.at(it.x, circle.top + 2.5f)) }

private fun ListDrawing.levels(circle: Rect?) = mapOf("level" to (circle?.let { it.middle - all().middle } ?: Float.NaN))

private const val UnderItsDots = "the bar's own ends are under its dots"

private val rail = listOf(
    PlacePart("RouteProgressRail", box = part) { Rail(it) },
    PlacePart("RouteProgressRail bar", box = { bar() }, measures = {
        levels(bar()) + mapOf("start" to startOf(all(), bar()), "end" to endOf(all(), bar()))
    }) { Rail(it) },
    PlacePart("RouteProgressRail travelled", box = { travelled() }, atItsStart = true, measures = {
        levels(travelled()) + ("start" to startOf(all(), travelled()!!))
    }) { Rail(it) },
    PlacePart("RouteProgressRail start", box = { drawnIn(stretch(0f, 10f)) }, atItsStart = true, measures = {
        drawnIn(stretch(0f, 10f)).let { levels(it) + ("start" to startOf(all(), it!!)) }
    }) { Rail(it) },
    PlacePart("RouteProgressRail end", box = { drawnIn(stretch(all().width - 10f, all().width)) }, unseen = mapOf("corner" to "the bar is at the side it is read at"), measures = {
        drawnIn(stretch(all().width - 10f, all().width)).let { levels(it) + ("end" to endOf(all(), it!!)) }
    }) { Rail(it) },
    PlacePart("RouteProgressRail stop", box = { stop() }, mark = { inside(stop(), 9.5f, 4f) }, icon = liftUp, fillAt = { Rect(it.center.x - 4f, it.top + 1.5f, it.center.x + 4f, it.top + 3.5f) }, measures = { levels(stop()) }) { Rail(it) },
    PlacePart("RouteProgressRail disc", box = { disc() }, mark = { inside(disc(), 12f, 9f) }, icon = turnsRight, measures = { levels(disc()) }) { Rail(it) },
    PlacePart("RouteProgressRail route", box = part) { Track(it) },
    PlacePart(
        "RouteProgressRail route bar", box = { drawnIn(stretch(245f, 275f)) },
        unseen = mapOf("corner" to UnderItsDots, "start" to UnderItsDots, "end" to UnderItsDots), measures = { levels(drawnIn(stretch(245f, 275f))) }
    ) { Track(it) },
    PlacePart(
        "RouteProgressRail route leg", box = { drawnIn(stretch(40f, 85f)) }, unseen = mapOf("corner" to "a leg's ends are under what stands on them"),
        measures = { levels(drawnIn(stretch(40f, 85f))) }
    ) { Track(it) },
    // Its middle is where the bar's own end is, 14 in.
    PlacePart("RouteProgressRail route end", box = { circle(onRoute(1f), all().middle, 3f) }, measures = { levels(circle(onRoute(1f), all().middle, 3f)) }) { Track(it) },
    PlacePart("RouteProgressRail route point", box = { circle(onRoute(0.8f), all().middle, 2.3f) }, unseen = mapOf("corner" to "a circle 6 across, on a bar 4 thick"), measures = { levels(circle(onRoute(0.8f), all().middle, 2.3f)) }) { Track(it) },
    PlacePart(
        "RouteProgressRail route stop", box = { circle(onRoute(0.6f), all().middle, 4.5f) }, mark = { inside(circle(onRoute(0.6f), all().middle, 4.5f), 9.5f, 4f) }, icon = liftUp,
        fillAt = { Rect(it.center.x - 4f, it.top + 1.5f, it.center.x + 4f, it.top + 3.5f) }, measures = { levels(circle(onRoute(0.6f), all().middle, 4.5f)) }
    ) { Track(it) },
    PlacePart(
        "RouteProgressRail route visitor", box = { circle(onRoute(0.3f), all().middle, 5f) }, mark = { inside(circle(onRoute(0.3f), all().middle, 5f), 9.5f, 9f) },
        iconIn = { if (it == "wheelchair") KozmosNavigationGlyphs.WheelchairAccessible else KozmosNavigationGlyphs.WalkCycle3 }, measures = { levels(circle(onRoute(0.3f), all().middle, 5f)) }
    ) { Track(it) }
)

// Its steps.

@Composable private fun Steps(modifier: Modifier = tag) = KozmosItinerary(
    "Entrance", listOf(KozmosItineraryStep("1", "Go on", KozmosDirectionKind.Straight, distance = "40 m"), KozmosItineraryStep("2", "Lift up", KozmosDirectionKind.LiftUp, isCurrent = true)),
    "Gate 12", modifier, onEditOrigin = {}
)

@Composable private fun Itin() = Phone { Steps() }

/** A button with nothing drawn but its words: 44 of what takes its press, about its middle. */
private fun ListDrawing.ghost(name: String): Rect = toPress(name).let { Rect(it.left, it.center.y - 22f, it.right, it.center.y + 22f) }

private fun ListDrawing.stepsMark(words: String) = before(words(words), height = 24f, inside = 0f)

private val itinerary = listOf(
    PlacePart("Itinerary", words = { "Go on" }, mark = { stepsMark("Go on") }, icon = goesOn, measures = {
        mapOf(
            "words" to startOf(all(), words("Go on")), "between" to words("Lift up").top - words("40 m").bottom,
            "over" to boxOf(stepsMark("Go on")!!, goesOn, 16f).top - words("Go on").top
        )
    }) { Itin() },
    PlacePart("Itinerary current step", words = { "Lift up" }, mark = { stepsMark("Lift up") }, icon = liftUp, measures = { mapOf("words" to startOf(all(), words("Lift up"))) }) { Itin() },
    PlacePart("Itinerary caption", words = { "FROM" }, measures = { mapOf("words" to startOf(all(), words("FROM"))) }) { Itin() },
    PlacePart("Itinerary origin", words = { "Entrance" }, measures = { mapOf("words" to startOf(all(), words("Entrance"))) }) { Itin() },
    PlacePart("Itinerary destination", words = { "Gate 12" }, measures = { mapOf("words" to startOf(all(), words("Gate 12"))) }) { Itin() },
    PlacePart("Itinerary distance", words = { "40 m" }, measures = { mapOf("under" to words("40 m").top - words("Go on").bottom) }) { Itin() },
    PlacePart("Itinerary Change", box = { ghost("Change From") }, words = { "Change" }, measures = { mapOf("end" to endOf(all(), ghost("Change From"))) }) { Itin() }
)

@Composable private fun Turn(state: String) = Phone(if (state == "compact") 336 else 370) {
    KozmosManoeuvreCard(
        KozmosDirectionKind.Right, "Turn right", state.startsWith("open"), {}, if (state.endsWith("surface")) KozmosManoeuvreAppearance.Background else KozmosManoeuvreAppearance.Theme,
        tag, detail = "40 m"
    ) { Steps(Modifier) }
}

/** What the card's line leaves: on its theme fill it has none. */
private fun ListDrawing.turns() = if (state.endsWith("surface")) all().inside else all()
private fun ListDrawing.turnsMark(): Rect? = before(words(if (state.startsWith("open")) "Go on" else "Turn right"), height = if (state.startsWith("open")) 24f else 50f)
private fun ListDrawing.grip(): Rect? = turns().let { drawnIn(Rect(it.center.x - 40f, it.bottom - 11f, it.center.x + 40f, it.bottom - 1f), drawing.at(it.center.x + 60f, it.bottom - 6f)) }

private val manoeuvre = listOf(
    PlacePart(
        "ManoeuvreCard", box = part, words = { if (it.startsWith("open")) "Go on" else "Turn right" }, mark = { turnsMark() }, iconIn = { if (it.startsWith("open")) goesOn else turnsRight },
        measures = {
            if (state.startsWith("open")) mapOf("over" to minOf(ghost("Change From").top, words("FROM").top) - turns().top, "start" to startOf(turns(), words("FROM")))
            else {
                val (size, instruction) = (if (state == "compact") 24f else 40f) to words("Turn right")
                val mark = boxOf(turnsMark()!!, turnsRight, size)
                val row = maxOf(mark.middle + if (state == "compact") 16f else 20f, words("40 m").bottom)
                mapOf("over" to mark.top - turns().top, "start" to startOf(turns(), mark), "between" to between(mark, instruction), "foot" to turns().bottom - row)
            }
        }
    ) { Turn(it) },
    PlacePart("ManoeuvreCard detail", words = { "40 m" }, measures = { mapOf("under" to words("40 m").top - words("Turn right").bottom) }) { Turn(it) },
    PlacePart("ManoeuvreCard grip", box = { grip() }, measures = {
        mapOf("under" to turns().bottom - grip()!!.bottom, "offCentre" to grip()!!.center.x - all().center.x)
    }) { Turn(it) },
    PlacePart("DirectionStep", box = part, words = { "Turn left" }, mark = { before(words("Turn left")) }, icon = turnsLeft, measures = {
        val mark = boxOf(before(words("Turn left"))!!, turnsLeft, 24f)
        mapOf("symbol" to startOf(all().inside, mark), "words" to startOf(all().inside, words("Turn left")), "level" to mark.middle - all().middle)
    }) { Phone { KozmosDirectionStep(KozmosDirectionKind.Left, "Turn left", tag, distance = if (it == "one line") null else "40 m") } },
    PlacePart("DirectionStep distance", words = { "40 m" }, measures = { mapOf("under" to words("40 m").top - words("Turn left").bottom) }) {
        Phone { KozmosDirectionStep(KozmosDirectionKind.Left, "Turn left", tag, distance = "40 m") }
    }
)

// Which way to go.

private fun option(id: String = "a", label: String = "Quickest", selected: Boolean = false, available: Boolean = true, warning: String? = null) =
    KozmosRouteOptionPresentation(id, label, 240.0, "4 min", 250.0, "250 m", KozmosRoutePreference.Quickest, selected, available, warning)

@Composable private fun Option(state: String) = Phone {
    KozmosRouteOptionCard(option(selected = state.startsWith("chosen"), available = !state.endsWith("unavailable"), warning = if (state.startsWith("warning")) "A lift is shut" else null), {}, tag)
}

/** The foot of the time, whose line is as tall as it is large. */
private fun ListDrawing.timesFoot() = words("4 min").middle + 10f
private fun ListDrawing.clock(): Rect? = before(words("Quickest"), height = 20f)

private val options = listOf(
    PlacePart("RouteOptionCard", box = part, words = { "Quickest" }, mark = { clock() }, icon = KozmosPointrIcons.Clock, measures = {
        val mark = boxOf(clock()!!, KozmosPointrIcons.Clock, 16f)
        mapOf("over" to words("Quickest").top - all().inside.top, "start" to startOf(all().inside, mark), "between" to between(mark, words("Quickest")))
    }) { Option(it) },
    PlacePart("RouteOptionCard time", words = { "4 min" }, measures = {
        mapOf("start" to startOf(all().inside, words("4 min")), "under" to all().inside.bottom - timesFoot())
    }) { Option(it) },
    PlacePart("RouteOptionCard distance", words = { "250 m" }, measures = { mapOf("end" to endOf(all().inside, words("250 m"))) }) { Option(it) },
    PlacePart("RouteOptionCard warning", words = { "A lift is shut" }, measures = {
        val warning = words("A lift is shut")
        mapOf("over" to warning.top - maxOf(timesFoot(), words("250 m").bottom), "start" to startOf(all().inside, warning), "under" to all().inside.bottom - warning.bottom)
    }) { Option(it) }
)

@Composable private fun Preview(state: String) = Phone {
    val status = when (state) {
        "waiting" -> KozmosRouteReadiness.Calculating
        "failed" -> KozmosRouteReadiness.Error
        "no route" -> KozmosRouteReadiness.NoRoute
        else -> KozmosRouteReadiness.Ready
    }
    val ready = status == KozmosRouteReadiness.Ready
    KozmosRoutePreviewPanel(
        "Gate 12", if (ready) listOf(option(selected = state != "none chosen"), option("b", "Quiet")) else emptyList(), status, "Back", "Go", {}, {}, {}, tag,
        optionsCountLabel = "2 routes", statusContent = if (ready) null else ({ Text("One moment") }), alert = if (ready) ({ Text("A lift is shut") }) else null
    )
}

/** The line under the panel's head, or over its foot, drawn from side to side of it. */
private fun ListDrawing.across(from: Float, to: Float): Rect = checkNotNull(edged(Rect(all().center.x + 140f, from, all().center.x + 170f, to))) { "no line" }
private fun ListDrawing.headsLine() = words("Gate 12").bottom.let { across(it + 1f, it + 30f) }
private fun ListDrawing.footsLine() = drawnButton("Back")!!.top.let { across(it - 30f, it - 1f) }
private fun ListDrawing.notice() = edged(words("A lift is shut").let { Rect(all().left + 2f, it.top - 14f, all().right - 2f, it.bottom + 14f) }, "semantics-emotion-alert-surface")
private fun ListDrawing.status(): Rect? = edged(Rect(all().left + 2f, headsLine().bottom + 2f, all().right - 2f, footsLine().top - 2f))

private val preview = listOf(
    PlacePart("RoutePreviewPanel", box = part, words = { "Gate 12" }, measures = { mapOf("words" to startOf(all(), words("Gate 12"))) }) { Preview(it) },
    PlacePart("RoutePreviewPanel caption", words = { "TO" }, measures = {
        val caption = words("TO")
        mapOf("over" to caption.top - all().top, "start" to startOf(all(), caption), "between" to words("Gate 12").top - caption.bottom)
    }) { Preview(it) },
    PlacePart(
        "RoutePreviewPanel line", sideIn = { if (it == "rest") "bottom" else "top" },
        box = { if (state == "rest") Rect(all().left, headsLine().bottom - 11f, all().right, headsLine().bottom) else Rect(all().left, footsLine().top, all().right, footsLine().top + 11f) },
        seen = { Rect(it.center.x + 140f, it.top, it.center.x + 170f, it.bottom) }, measures = { mapOf("under" to headsLine().top - words("Gate 12").bottom) }
    ) { Preview(it) },
    PlacePart("RoutePreviewPanel option", box = { toPress("Quickest, 4 min, 250 m") }, measures = {
        val (one, other) = toPress("Quickest, 4 min, 250 m") to toPress("Quiet, 4 min, 250 m")
        mapOf("start" to startOf(all(), one), "over" to one.top - headsLine().bottom, "between" to between(one, other))
    }) { Preview(it) },
    PlacePart("RoutePreviewPanel count", words = { "2 routes" }, measures = { mapOf("start" to startOf(all(), words("2 routes"))) }) { Preview(it) },
    PlacePart("RoutePreviewPanel notice", box = { notice()?.let { it.copy(left = maxOf(it.left, all().left), right = minOf(it.right, all().right)) } }, words = { "A lift is shut" }, roomIn = { all().width - 32f }, measures = {
        mapOf("start" to startOf(notice()!!, words("A lift is shut")), "over" to notice()!!.top - words("2 routes").bottom)
    }) { Preview(it) },
    PlacePart("RoutePreviewPanel status", box = { status() }, words = { "One moment" }, roomIn = { all().width - 32f }, measures = {
        mapOf("over" to words("One moment").top - status()!!.inside.top, "offCentre" to words("One moment").center.x - status()!!.center.x)
    }) { Preview(it) },
    PlacePart("RoutePreviewPanel Back", box = { drawnButton("Back") }, mark = { markIn(drawnButton("Back")) }, icon = KozmosPartMarks.ArrowBack, measures = {
        val back = drawnButton("Back")!!
        mapOf("start" to startOf(all(), back), "over" to back.top - footsLine().bottom, "under" to all().bottom - back.bottom)
    }) { Preview(it) },
    PlacePart("RoutePreviewPanel Continue", box = { drawnButton("Go") }, words = { "Go" }, measures = {
        mapOf("after" to between(drawnButton("Back")!!, drawnButton("Go")!!), "end" to endOf(all(), drawnButton("Go")!!))
    }) { Preview(it) }
)

// Where from and where to.

private val gate = KozmosListboxOption("gate", "Gate 12", "Level 1")

@Composable private fun Place(state: String) = Column {
    Phone { TheField(state) }
    // The label over a field is said by the field, and no node holds it: the same word, to read its line by.
    if (!state.startsWith("chosen") && state != "open") Text("From", Modifier.padding(top = 24.dp), style = MaterialTheme.typography.bodyMedium)
}

@Composable private fun TheField(state: String) {
    val chosen = state.startsWith("chosen")
    KozmosRouteLocationField(
        "From", if (chosen) gate else null, if (state in listOf("query", "failed", "open")) "ga" else "", listOf(gate), {}, {}, {}, tag, onChooseMap = {},
        status = if (state == "failed") KozmosRouteLocationStatus.Error else KozmosRouteLocationStatus.Idle, statusText = if (state == "failed") "Try again" else null,
        enabled = !state.endsWith("disabled"), onEdit = if (state == "chosen, change") ({}) else null, currentPosition = KozmosListboxOption("me", "Here")
    )
}

/** The ink of the label over a field. */
private fun ListDrawing.labelsInk(): Rect? = words("From").let { word -> drawnIn(Rect(0f, 0f, word.width, minOf(44f, fields()[0].top - 2f)).let { if (rtl) it.translate(all().right - word.width, 0f) else it }) }

/** The label's line, from its ink and from the same word's. */
private fun ListDrawing.label(): Rect = words("From").let { word -> word.translate(0f, labelsInk()!!.top - drawnIn(word)!!.top) }

/** A field as it is drawn, under its label. */
private fun ListDrawing.fieldUnder(label: Rect): Rect? = drawnIn(Rect(all().left - 2f, label.bottom + 6f, all().right + 2f, label.bottom + 66f).let { it.copy(bottom = minOf(it.bottom, if (state == "failed") words("Try again").top - 1f else it.bottom)) })

private const val ClearIt = "Clear location"
private const val ClearsSearch = "Clear search"

/** Clear search as it is drawn, 28 round its words: it has no fill and no line, and its press reaches further up. */
private fun ListDrawing.clearsSearch(): Rect = words(ClearsSearch).let { it.copy(left = toPress(ClearsSearch).left, top = it.top - 4f, right = toPress(ClearsSearch).right, bottom = it.bottom + 4f) }

private fun ListDrawing.actions(): List<Rect> = listOf("Current position", "Select from the map").map { ghostRow(it) }

/** A row of the list, by its words: all of what takes its press. */
private fun ListDrawing.ghostRow(words: String): Rect = toPress(words)

private fun ListDrawing.actionsLine(): Rect? = actions()[0].let { edged(Rect(it.center.x + 60f, it.top - 3f, it.center.x + 90f, it.top + 3f)) }

private fun ListDrawing.mapsMark(): Rect? = before(words("Select from the map"), height = 24f, card = actions()[1], inside = 3f)

private val places = listOf(
    PlacePart("RouteLocationField label", unheard = "RouteLocationField: label" to { labelsInk() }, measures = {
        mapOf("under" to fieldUnder(label())!!.top - label().bottom) + if (state == "rest") emptyMap() else mapOf("level" to label().middle - words(ClearsSearch).middle)
    }) { Place(it) },
    PlacePart("RouteLocationField field", box = { fieldUnder(label()) }) { Place(it) },
    PlacePart("RouteLocationField Clear search", box = { clearsSearch() }, words = { ClearsSearch }, unseen = mapOf("corner" to "it has no fill and no line"), measures = {
        mapOf("end" to endOf(all(), clearsSearch()))
    }) { Place(it) },
    PlacePart("RouteLocationField message", words = { "Try again" }) { Place(it) },
    PlacePart("RouteLocationField place", box = part, words = { "Gate 12" }, measures = { mapOf("words" to startOf(all().inside, words("Gate 12"))) }) { Place(it) },
    PlacePart("RouteLocationField place label", words = { "From" }, measures = { mapOf("start" to startOf(all().inside, words("From"))) }) { Place(it) },
    PlacePart("RouteLocationField place description", words = { "Level 1" }, measures = { mapOf("under" to words("Level 1").top - words("Gate 12").bottom) }) { Place(it) },
    PlacePart("RouteLocationField Clear", box = { if (state.endsWith("disabled")) drawnButton(ClearIt) else ghost(ClearIt) }, words = { ClearIt }, measures = {
        corner(all().inside, ghost(ClearIt)) + ("level" to ghost(ClearIt).middle - words("From").middle)
    }) { Place(it) },
    PlacePart("RouteLocationField Change", box = { ghost("Change From") }, words = { "Change" }, unseen = mapOf("corner" to "it has no fill and no line"), measures = {
        mapOf("end" to endOf(all().inside, ghost("Change From")), "offMiddle" to ghost("Change From").middle - all().middle)
    }) { Place(it) },
    PlacePart("RouteLocationField list action", box = { actions()[1] }, words = { "Select from the map" }, mark = { mapsMark() }, icon = KozmosPointrIcons.MarkerPin01, later = { true }, measures = {
        val mark = boxOf(mapsMark()!!, KozmosPointrIcons.MarkerPin01, 16f)
        mapOf("mark" to startOf(actions()[1], mark), "between" to between(mark, words("Select from the map")))
    }) { Pressing("Open options") { Place(it) } },
    PlacePart(
        "RouteLocationField list line", box = { actionsLine()?.let { Rect(actions()[0].left, it.top, actions()[0].right, it.top + 20f) } }, sideIn = { "top" },
        seen = { Rect(it.center.x + 60f, it.top, it.center.x + 90f, it.bottom) }, later = { true }
    ) { Pressing("Open options") { Place(it) } }
)

@Composable private fun Setup(state: String) = Phone {
    KozmosRouteSetupPanel(
        state != "not ready", {}, {}, tag, pending = state == "waiting", title = "Set up", description = "Choose a start.", continueLabel = "Go", presentation = KozmosRoutePresentation.Standalone
    ) { Box(Modifier.fillMaxWidth().height(40.dp).testTag("content")) }
}

@Composable private fun Arrived(state: String) = Phone {
    KozmosArrivalPanel(
        "Gate 12", {}, tag, locationText = "Level 1", message = "Boarding soon.", actualDurationText = "6 min", actualDistanceText = "420 m", durationLabel = "Time", distanceLabel = "Distance",
        pending = state == "waiting", presentation = KozmosRoutePresentation.Standalone
    )
}

/** One fact, as wide as the wider of its two lines. */
private fun ListDrawing.fact(label: String, value: String) = (words(label) to words(value)).let { (a, b) -> Rect(minOf(a.left, b.left), a.top, maxOf(a.right, b.right), b.bottom) }

private val panels = listOf(
    PlacePart("RouteSetupPanel", box = part, words = { "Set up" }, measures = { mapOf("words" to startOf(all().inside, words("Set up"))) }) { Setup(it) },
    PlacePart("RouteSetupPanel description", words = { "Choose a start." }, measures = { mapOf("start" to startOf(all().inside, words("Choose a start."))) }) { Setup(it) },
    PlacePart("RouteSetupPanel close", box = { drawnButton("Close route setup") }, mark = { markIn(drawnButton("Close route setup")) }, icon = KozmosPointrIcons.XClose, measures = {
        drawnButton("Close route setup")!!.let { corner(all().inside, it) + ("level" to it.middle - firstLine("Set up")) }
    }) { Setup(it) },
    PlacePart("RouteSetupPanel Continue", box = { drawnButton("Go") }, words = { "Go" }, measures = { foot(all().inside, drawnButton("Go")!!, tagged("content")!!.bottom) }) { Setup(it) },
    PlacePart("ArrivalPanel", box = part, words = { "You've arrived" }, measures = {
        mapOf("over" to words("You've arrived").top - all().inside.top, "words" to startOf(all().inside, words("You've arrived")))
    }) { Arrived(it) },
    PlacePart("ArrivalPanel destination", words = { "Gate 12" }, measures = { mapOf("over" to words("Gate 12").top - words("You've arrived").bottom) }) { Arrived(it) },
    PlacePart("ArrivalPanel place", words = { "Level 1" }, measures = { mapOf("under" to words("Level 1").top - words("Gate 12").bottom) }) { Arrived(it) },
    PlacePart("ArrivalPanel message", words = { "Boarding soon." }, measures = { mapOf("over" to words("Boarding soon.").top - words("Level 1").bottom) }) { Arrived(it) },
    PlacePart("ArrivalPanel fact label", words = { "Time" }, measures = { mapOf("over" to words("Time").top - words("Boarding soon.").bottom) }) { Arrived(it) },
    PlacePart("ArrivalPanel fact", words = { "6 min" }, measures = {
        mapOf("under" to words("6 min").top - words("Time").bottom, "between" to between(fact("Time", "6 min"), fact("Distance", "420 m")))
    }) { Arrived(it) },
    PlacePart("ArrivalPanel Done", box = { drawnButton("Done") }, words = { "Done" }, measures = { foot(all().inside, drawnButton("Done")!!, words("6 min").bottom) }) { Arrived(it) }
)

/** Words that start and end with letters drawn to the ends of their own box: a field's own words are read by their ink. */
private const val Origin = "West"

@Composable private fun Wayfinding(state: String) = Phone {
    KozmosWayfindingCard(tag, title = "Route", onClose = if (state == "no close") null else ({})) { KozmosWayfindingInputRow(Origin, {}, "Gate 12", {}, {}) }
}

private fun ListDrawing.fields(): List<Rect> = nodes { it.setText != null }.sortedBy { it.top }

/** What is typed in a field: its ink, clear of the field's ends. */
private fun ListDrawing.typed(field: Rect): Rect? = drawnIn(Rect(field.left + 4f, field.middle - 9f, field.right - 4f, field.middle + 9f).let { if (rtl) it.copy(left = it.center.x) else it.copy(right = it.center.x) }, drawing.at(field.center.x, field.top + 3f))

/** The rail before the fields, from the inside of the card's line to them. */
private fun ListDrawing.points(from: Float, to: Float): Rect = fields()[0].let { field ->
    if (rtl) Rect(field.right + 2f, from, all().inside.right - 8f, to) else Rect(all().inside.left + 8f, from, field.left - 2f, to)
}

/** The pin the rail ends in, by its box: the rail's own line is the middle of it. */
private fun ListDrawing.pin(): Rect = boxOf(pinsInk()!!, KozmosPointrIcons.MarkerPin01, 16f)
private fun ListDrawing.pinsInk(): Rect? = fields().last().let { drawnIn(points(it.top, it.bottom + 4f), Theme600) }?.let { ink -> drawnIn(ink.inflate(0.9f).copy(top = maxOf(ink.top - 0.9f, ink.bottom - 15f)), role("primitives-colors-background-0")) }
/** A ring on the rail: how tall it is beside the line that runs into it, and how wide at its own middle. */
private fun ListDrawing.ring(at: Int = 0): Rect? {
    val page = role("primitives-colors-background-0")
    val field = fields()[at]
    val rail = points(field.top + 2f, field.bottom - 2f)
    val beside = drawnIn(rail.copy(right = pin().center.x - 1.2f), page) ?: return null
    val across = drawnIn(points(beside.middle - 1f, beside.middle + 1f), page) ?: return null
    return Rect(across.left, beside.top, across.right, beside.bottom)
}
/** The line from the point [after] to the next. */
private fun ListDrawing.joint(after: Int = 0): Rect? =
    drawnIn(points(ring(after)!!.bottom + 1f, (if (after == fields().size - 2) pin() else ring(after + 1)!!).top - 1f), role("primitives-colors-background-0"))
/** The mark of the point [at]: how far it is from the rail's own middle, and from the middle of its field. */
private fun ListDrawing.onTheRail(at: Int) = mapOf("offLine" to ring(at)!!.center.x - pin().center.x, "level" to ring(at)!!.middle - fields()[at].middle)
private fun ListDrawing.swapFor(name: String): Rect? = toPress(name).let { target -> drawnIn(target.inflate(0.4f), "primitives-colors-background-200") }

private const val Swaps = "Swap origin and destination"

private val wayfinding = listOf(
    PlacePart("WayfindingCard", box = part, words = { "Route" }, measures = {
        mapOf("over" to words("Route").top - all().inside.top, "words" to startOf(all().inside, words("Route")))
    }) { Wayfinding(it) },
    PlacePart("WayfindingCard close", box = { drawnButton("Close navigation") }, mark = { markIn(drawnButton("Close navigation")) }, icon = KozmosPointrIcons.XClose, measures = {
        drawnButton("Close navigation")!!.let { corner(all().inside, it) + ("level" to it.middle - firstLine("Route")) }
    }) { Wayfinding(it) },
    PlacePart(
        "WayfindingCard field", box = { fields()[0] }, unheard = "WayfindingCard: place" to { typed(fields()[0]) }, clear = 7f, unseen = mapOf("shadow" to "the next field is 8 under it"),
        measures = {
            val (one, other) = fields()
            mapOf("end" to endOf(all().inside, one), "between" to other.top - one.bottom, "words" to startOf(one, typed(one)!!))
        }
    ) { Wayfinding(it) },
    PlacePart(
        "WayfindingCard swap", box = { swapFor(Swaps) }, mark = { markIn(swapFor(Swaps)) }, icon = KozmosPointrIcons.SwitchVertical01, unseen = mapOf("shadow" to "it is on two fields and the space between them"),
        measures = { swapFor(Swaps)!!.let { mapOf("end" to endOf(fields()[0], it), "level" to it.middle - (fields()[0].top + fields()[1].bottom) / 2) } }
    ) { Wayfinding(it) },
    PlacePart("WayfindingCard start", box = { ring() }, measures = { mapOf("offLine" to ring()!!.center.x - pin().center.x) }) { Wayfinding(it) },
    PlacePart("WayfindingCard line", box = { joint() }, fillAt = { it }, measures = { mapOf("offLine" to joint()!!.center.x - pin().center.x) }) { Wayfinding(it) },
    PlacePart("WayfindingCard pin", mark = { pinsInk() }, icon = KozmosPointrIcons.MarkerPin01, measures = {
        mapOf("offLine" to pin().center.x - ring()!!.center.x, "start" to startOf(all().inside, pin()), "between" to between(pin(), fields()[0]))
    }) { Wayfinding(it) }
)

@Composable private fun Routing(state: String) = Phone {
    KozmosRoutingInputGroup(
        listOfNotNull(KozmosRoutePoint("a", Origin), if (state == "three points") KozmosRoutePoint("b", "Café") else null, KozmosRoutePoint("c", "Gate 12")), { _, _ -> },
        tag, onSwap = {}, onAddPoint = {}, onRemovePoint = {}
    )
}

private const val Points = "Swap route points"
private const val Adds = "Add route point"
private const val Removes = "Remove Café"

private val routing = listOf(
    PlacePart("RoutingInputGroup", box = part) { Routing(it) },
    PlacePart("RoutingInputGroup field", box = { fields()[0] }, unheard = "RoutingInputGroup: point" to { typed(fields()[0]) }, unseen = mapOf("corner" to "its fill is the card's own"), measures = {
        val (one, other) = fields()
        mapOf("over" to one.top - all().inside.top, "after" to between(pin(), one), "between" to other.top - one.bottom, "words" to startOf(one, typed(one)!!))
    }) { Routing(it) },
    PlacePart("RoutingInputGroup start", box = { ring() }, measures = { onTheRail(0) }) { Routing(it) },
    PlacePart("RoutingInputGroup stop", box = { ring(1) }, measures = { onTheRail(1) }) { Routing(it) },
    // From the first mark to the first line, and from the last line to the pin.
    PlacePart("RoutingInputGroup line", box = { joint(0) }, fillAt = { it }, unseen = mapOf("corner" to "a line 2 wide"), measures = {
        mapOf("over" to joint(0)!!.top - ring()!!.bottom, "under" to pin().top - joint(fields().size - 2)!!.bottom)
    }) { Routing(it) },
    PlacePart("RoutingInputGroup pin", mark = { pinsInk() }, icon = KozmosPointrIcons.MarkerPin01, measures = {
        mapOf("start" to startOf(all().inside, pin()), "level" to pin().middle - fields().last().middle)
    }) { Routing(it) },
    PlacePart("RoutingInputGroup swap", box = { swapFor(Points) }, mark = { markIn(swapFor(Points)) }, icon = KozmosPointrIcons.SwitchVertical01, measures = {
        swapFor(Points)!!.let { mapOf("end" to endOf(all().inside, it), "offMiddle" to it.middle - (fields()[0].top + fields()[1].bottom) / 2) }
    }) { Routing(it) },
    PlacePart("RoutingInputGroup add", box = { bare(Adds) }, mark = { markIn(bare(Adds)) }, icon = KozmosPointrIcons.Plus, unseen = mapOf("corner" to "it has no fill and no line"), measures = {
        mapOf("end" to endOf(all().inside, bare(Adds)))
    }) { Routing(it) },
    PlacePart("RoutingInputGroup remove", box = { bare(Removes) }, mark = { markIn(bare(Removes)) }, icon = KozmosPointrIcons.XClose, unseen = mapOf("corner" to "it has no fill and no line"), measures = {
        mapOf("after" to between(fields()[1], bare(Removes)), "level" to bare(Removes).middle - fields()[1].middle)
    }) { Routing(it) }
)

// How it was.

private const val Stars = "Rate 4 out of 5 stars"
private const val Send = "Submit Feedback"

@Composable private fun Feedback(state: String) {
    val card = @Composable { KozmosFeedbackCard(tag, title = "How was it?", description = "Tell us.", isSubmitting = state == "waiting", successMessage = "Thank you") }
    Phone {
        when (state) {
            "rated" -> Pressing(Stars, content = card)
            "sent" -> Pressing(Stars, Send, content = card)
            "typed" -> Pressing(">West", content = card)
            else -> card()
        }
    }
}

private fun ListDrawing.stars(): Rect = (1..5).map { star -> toPress("Rate $star out of 5 stars") }.let { all -> Rect(all.minOf { it.left }, all.minOf { it.center.y } - 22f, all.maxOf { it.right }, all.maxOf { it.center.y } + 22f) }
private fun ListDrawing.sends() = if (state == "waiting") "Submitting..." else Send
private fun ListDrawing.thanksDisc(): Rect? = words("Thank you").let { drawnIn(Rect(it.center.x - 40f, all().top + 6f, it.center.x + 40f, it.top - 2f), role("primitives-colors-background-0")) }

private val feedback = listOf(
    PlacePart("FeedbackCard", box = part, words = { "How was it?" }, measures = {
        mapOf("over" to words("How was it?").top - all().inside.top, "offCentre" to words("How was it?").center.x - all().center.x)
    }) { Feedback(it) },
    PlacePart("FeedbackCard question", words = { "Tell us." }, measures = {
        mapOf("under" to words("Tell us.").top - words("How was it?").bottom, "offCentre" to words("Tell us.").center.x - all().center.x)
    }) { Feedback(it) },
    PlacePart("FeedbackCard stars", measures = {
        mapOf("over" to stars().top - words("Tell us.").bottom, "under" to fields()[0].top - stars().bottom, "offCentre" to stars().center.x - all().center.x)
    }) { Feedback(it) },
    PlacePart("FeedbackCard comment", box = { fields()[0] }, unheard = "FeedbackCard: comment" to { typed(fields()[0].let { it.copy(bottom = it.top + 34f) }) }, unseen = mapOf("corner" to "its fill is near the card's own"), later = { true }, measures = {
        mapOf("start" to startOf(all().inside, fields()[0]), "end" to endOf(all().inside, fields()[0]))
    }) { Feedback("typed") },
    PlacePart("FeedbackCard Submit", box = { drawnButton(sends()) }, words = { if (it == "waiting") "Submitting" else Send }, later = { it == "rated" }, measures = { foot(all().inside, drawnButton(sends())!!, fields()[0].bottom) }) { Feedback(it) },
    PlacePart("FeedbackCard thanks", box = part, words = { "Thank you" }, later = { true }, measures = { mapOf("offCentre" to words("Thank you").center.x - all().center.x) }) { Feedback(it) },
    PlacePart("FeedbackCard thanks mark", box = { thanksDisc() }, mark = { thanksDisc()?.let { drawnIn(it.deflate(9f), drawing.at(it.center.x, it.top + 4f)) } }, icon = KozmosPointrIcons.CheckCircle, fillAt = { Rect(it.center.x - 6f, it.top + 2f, it.center.x + 6f, it.top + 7f) }, later = { true }, measures = {
        mapOf("over" to thanksDisc()!!.top - all().inside.top, "under" to words("Thank you").top - thanksDisc()!!.bottom)
    }) { Feedback(it) },
    PlacePart("DynamicIsland", box = part, words = { if (it == "minimal") "6" else if (it == "compact") "Gate 12" else "Turn right" }, alwaysDark = true, ground = Color(0xFFFFC0FF), measures = {
        // It is as wide as its window less its inset, in the middle of it.
        ((402f - all().width) / 2).let { mapOf("start" to it, "end" to it) }
    }) { state ->
        Phone(width = 402, window = 402) {
            KozmosDynamicIsland(
                tag, KozmosDynamicIslandState.entries.first { it.name.equals(state, ignoreCase = true) }, compactLeading = { Text("Gate 12") }, compactTrailing = { Text("6 min") },
                minimalContent = { Text("6") }, expandedContent = { Box(Modifier.height(100.dp)) { Text("Turn right") } }
            )
        }
    }
)

// The assistant.

private const val Long = "The nearest one is on Level 1, beside the gate and the lifts, two minutes from here."
private const val LongQuestion = "And is there step-free access to it from the east entrance, near the lifts by the gate?"

@Composable private fun Reply(state: String) = Phone {
    when (state) {
        "waiting" -> KozmosAIMessage("Two minutes", tag, status = KozmosAIMessageStatus.Streaming)
        "failed" -> KozmosAIMessage(null, tag, status = KozmosAIMessageStatus.TimedOut, timedOutLabel = "Two minutes")
        "long" -> KozmosAIMessage(Long, tag)
        else -> KozmosAIMessage("Two minutes", tag)
    }
}

@Composable private fun Question(state: String) = Phone { KozmosUserMessage(if (state == "long") LongQuestion else "Where is it?", tag) }

private fun ListDrawing.said(by: String): Rect = checkNotNull(drawing.tree.merged.firstOrNull { it.description?.startsWith(by) == true }) { "nobody said anything" }.let(drawing::boxOf)
private fun ListDrawing.reply() = said("Assistant said")
private fun ListDrawing.question() = said("You said")

/** What a bubble says, whose words TalkBack hears as the bubble's own: their ink, inside its line. */
private fun ListDrawing.inkIn(bubble: Rect, role: String? = null): Rect? = Rect(bubble.left + 6f, bubble.top + 10f, bubble.right - 6f, bubble.bottom - 10f).let { if (role == null) drawnIn(it, drawing.at(bubble.center.x, bubble.top + 4f)) else drawnIn(it, role) }

/** The three dots before a reply's words. */
private fun ListDrawing.dots(): List<Rect> {
    val all = edged(reply().deflate(6f), Theme600, role("primitives-colors-background-0"))!!
    return List(3) { at -> edged(Rect(all.left + at * 10f - 1f, all.top - 1f, all.left + at * 10f + 7f, all.bottom + 1f), Theme600, role("primitives-colors-background-0"))!! }
}

private val messages = listOf(
    PlacePart("AIMessage", box = { reply() }, unheard = "AIMessage: message" to { if (state == "waiting") afterDots() else inkIn(reply()) }, measures = {
        val waits = state == "waiting"
        mapOf("start" to startOf(all(), reply()), "words" to startOf(reply().inside, (if (waits) afterDots() else inkIn(reply()))!!)) +
            if (waits) mapOf("dots" to startOf(reply().inside, dots().let { if (rtl) it.last() else it.first() })) else emptyMap()
    }) { Reply(it) },
    PlacePart("AIMessage dot", box = { dots()[0] }, measures = {
        dots().let { mapOf("between" to steps(it) { one, other -> other.left - one.right }, "last" to between(if (rtl) it.first() else it.last(), afterDots()!!)) }
    }) { Reply(it) },
    PlacePart("UserMessage", box = { question() }, unheard = "UserMessage: message" to { inkIn(question()) }, measures = {
        mapOf("end" to endOf(all(), question()), "words" to startOf(question(), inkIn(question())!!))
    }) { Question(it) }
)

private fun ListDrawing.afterDots(): Rect? = dots().let { dots ->
    val bubble = reply().deflate(6f)
    drawnIn(if (rtl) bubble.copy(right = dots.first().left - 1f) else bubble.copy(left = dots.last().right + 1f), role("primitives-colors-background-0"))
}

private fun voice(state: String) = when (state) {
    "failed" -> KozmosAIVoiceState.Error
    "connecting", "listening", "speaking", "unavailable" -> KozmosAIVoiceState.entries.first { it.name.equals(state, ignoreCase = true) }
    else -> KozmosAIVoiceState.Idle
}

@Composable private fun Bar(state: String) = Phone {
    KozmosAIInputBar(if (state == "written") "Where is it?" else "", {}, {}, tag, disabled = state == "disabled", onVoiceStart = {}, onVoiceEnd = {}, voiceState = voice(state))
}

private fun ListDrawing.microphone(): Rect = nodes { it.click != null && it.description?.contains("oice conversation") == true }.single().center.let { Rect(it.x - 22f, it.y - 22f, it.x + 22f, it.y + 22f) }
private fun ListDrawing.pill(): Rect? = microphone().let { mic -> edged(if (rtl) Rect(mic.right + 3f, all().top + 2f, all().right - 2f, all().bottom) else Rect(all().left + 2f, all().top + 2f, mic.left - 3f, all().bottom)) }
private fun ListDrawing.sendButton(): Rect? = drawnButton("Send")

/** A spinner's box, from its arc: 20 across in a box of 24, as it is drawn in every size. */
private fun Rect.spinnersBox() = inflate(width / 20 * 2)

private val bar = listOf(
    PlacePart("AIInputBar", box = part, sideIn = { "top" }) { Bar(it) },
    PlacePart("AIInputBar field", box = { pill() }, unheard = "AIInputBar: field" to { typed(pill()!!) }, measures = {
        mapOf("over" to pill()!!.top - all().top - 1f, "start" to startOf(all(), pill()!!), "words" to startOf(pill()!!.inside, fields()[0]))
    }) { Bar(it) },
    PlacePart("AIInputBar send", box = { sendButton() }, mark = { markIn(sendButton()) }, icon = KozmosPointrIcons.Send01, measures = {
        mapOf("after" to between(microphone(), sendButton()!!), "end" to endOf(all(), sendButton()!!))
    }) { Bar(it) },
    PlacePart(
        "AIInputBar microphone", box = { drawnIn(microphone().inflate(1f)) }, mark = { markIn(microphone(), 9f)?.let { if (state == "connecting") it.spinnersBox() else it } }, measures = { mapOf("after" to between(pill()!!, microphone())) },
        iconIn = {
            when (it) {
                "connecting" -> null
                "speaking" -> KozmosPointrIcons.VolumeMax
                "unavailable", "failed", "disabled" -> KozmosPointrIcons.MicrophoneOff01
                else -> KozmosPointrIcons.Microphone01
            }
        }
    ) { Bar(it) }
)

@Composable private fun Assistant() = Phone {
    Box(Modifier.height(300.dp)) { KozmosAICompanionPanel(tag, title = "Assistant", onClose = {}, banner = { Box(Modifier.fillMaxWidth().height(40.dp).testTag("banner")) }) {} }
}

private fun ListDrawing.lineUnder(y: Float): Rect = checkNotNull(edged(Rect(all().center.x - 10f, y + 1f, all().center.x + 10f, y + 30f))) { "no line" }
private fun ListDrawing.close() = drawnButton("Close assistant")!!
private fun ListDrawing.assistantsMark(): Rect? = words("Assistant").let { edged(if (rtl) Rect(it.right + 2f, close().top, all().right - 2f, close().bottom) else Rect(all().left + 2f, close().top, it.left - 2f, close().bottom)) }

private val companion = listOf(
    PlacePart("AICompanionPanel", box = part, words = { "Assistant" }, measures = { mapOf("over" to close().top - all().top, "words" to startOf(all(), words("Assistant"))) }) { Assistant() },
    PlacePart(
        "AICompanionPanel line", box = { lineUnder(if (state == "rest") close().bottom else tagged("banner")!!.bottom).let { Rect(all().left, it.bottom - 11f, all().right, it.bottom) } }, sideIn = { "bottom" },
        seen = { Rect(it.center.x - 10f, it.top, it.center.x + 10f, it.bottom) },
        measures = {
            val (over, under) = lineUnder(close().bottom) to lineUnder(tagged("banner")!!.bottom)
            if (state == "rest") mapOf("under" to over.top - close().bottom) else mapOf("over" to tagged("banner")!!.top - over.bottom, "under" to under.top - tagged("banner")!!.bottom)
        }
    ) { Assistant() },
    PlacePart("AICompanionPanel mark", box = { assistantsMark() }, mark = { markIn(assistantsMark(), 6f) }, icon = KozmosPointrIcons.Stars01, measures = {
        assistantsMark()!!.let { mapOf("start" to startOf(all(), it), "level" to it.middle - close().middle) }
    }) { Assistant() },
    PlacePart("AICompanionPanel close", box = { close() }, mark = { markIn(close()) }, icon = KozmosPointrIcons.XClose, measures = {
        mapOf("end" to endOf(all(), close()), "level" to close().middle - firstLine("Assistant"))
    }) { Assistant() }
)

/** A thread the reader has not followed to its end, and what then arrives below. */
@Composable private fun Thread(state: String) = Phone {
    var turns by remember { mutableStateOf(6) }
    LaunchedEffect(Unit) {
        delay(150)
        if (state == "news") turns = 7
    }
    Column(Modifier.height(240.dp)) { KozmosAIMessageList(tag, followLatest = false) { repeat(turns) { KozmosAIMessage("Turn ${it + 1}") } } }
}

private const val Jump = "Jump to latest"
private fun ListDrawing.jump(): Rect = checkNotNull(node { it.click != null && it.description?.startsWith(Jump) == true }) { "no $Jump" }.center.let { Rect(it.x - 24f, it.y - 24f, it.x + 24f, it.y + 24f) }
private fun ListDrawing.jumpDot(): Rect? = jump().let { button ->
    val within = if (rtl) Rect(button.left, button.top, button.left + 17f, button.top + 17f) else Rect(button.right - 17f, button.top, button.right, button.top + 17f)
    edged(within, Theme600, role("primitives-colors-background-0"))?.inflate(2f)
}

private val thread = listOf(
    PlacePart("AIMessageList", later = { true }, measures = {
        val said = nodes { it.description?.startsWith("Assistant said") == true }.sortedBy { it.top }
        mapOf("start" to startOf(all(), said[0]), "over" to said[0].top - all().top, "between" to said[1].top - said[0].bottom)
    }) { Thread(it) },
    PlacePart("AIMessageList jump", box = { jump() }, mark = { markIn(jump(), 15f) }, icon = KozmosPointrIcons.ArrowDown, later = { true }, unseen = mapOf("shadow" to "the turns are under it"), measures = {
        mapOf("under" to all().bottom - jump().bottom, "offCentre" to jump().center.x - all().center.x)
    }) { Thread(it) },
    PlacePart("AIMessageList jump dot", box = { jumpDot() }, later = { true }, fillAt = { it.deflate(3f) }, measures = {
        mapOf("over" to jumpDot()!!.top - jump().top, "end" to endOf(jump(), jumpDot()!!))
    }) { Thread(it) },
    PlacePart("AISearchButton", box = part, mark = { markIn(all(), 14f) }, icon = KozmosPointrIcons.Stars01) { KozmosAISearchButton({}, tag, enabled = it != "disabled") },
    PlacePart("AISearchButton disc", box = { all().deflate(2.5f) }) { KozmosAISearchButton({}, tag, enabled = it != "disabled") },
    PlacePart("AISearchButton ring", box = part, fillAt = { Rect(it.left + 0.5f, it.center.y - 6f, it.left + 2f, it.center.y + 6f) }) { KozmosAISearchButton({}, tag, enabled = it != "disabled") }
)

/** Every part of the table, drawn. */
internal val routeTableParts: List<PlacePart> =
    summary + rail + itinerary + manoeuvre + options + preview + places + panels + wayfinding + routing + feedback + messages + bar + companion + thread
