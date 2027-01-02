package com.kozmos.components.looks

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.wrapContentWidth
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.ReadNode
import com.kozmos.components.adaptivemapshell.KozmosAdaptiveMapShell
import com.kozmos.components.adaptivemapshell.KozmosMapPanelDetent
import com.kozmos.components.adaptivemapshell.KozmosMapPanelPresentation
import com.kozmos.components.browsecategoriespanel.KozmosBrowseCategoriesPanel
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.button.KozmosButtonEmotion
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.categoryfield.KozmosCategoryField
import com.kozmos.components.categorytile.KozmosCategoryTile
import com.kozmos.components.clientappbanner.KozmosClientAppBanner
import com.kozmos.components.emptystate.KozmosEmptyState
import com.kozmos.components.floorselector.KozmosFloorSelector
import com.kozmos.components.floorselector.KozmosFloorSelectorVariant
import com.kozmos.components.floorselector.KozmosFloorSwitcherColumn
import com.kozmos.components.icon.KozmosPartMarks
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.languageswitcher.KozmosLanguageOption
import com.kozmos.components.languageswitcher.KozmosLanguageSwitcher
import com.kozmos.components.locationpin.KozmosLocationPin
import com.kozmos.components.locationpin.KozmosLocationPinLabelPlacement
import com.kozmos.components.mapattribution.KozmosMapAttribution
import com.kozmos.components.mapattribution.KozmosMapAttributionAppearance
import com.kozmos.components.mapattribution.KozmosMapAttributionCredit
import com.kozmos.components.mapcontrolbutton.KozmosMapControlButton
import com.kozmos.components.mapcontrolbutton.KozmosMapControlButtonEmphasis
import com.kozmos.components.mapcontrolbutton.KozmosMapControlButtonPresentation
import com.kozmos.components.mapcontrolsgroup.KozmosMapControlsGroup
import com.kozmos.components.mapinfopanel.KozmosMapInfoContent
import com.kozmos.components.mapinfopanel.KozmosMapInfoEntry
import com.kozmos.components.mapinfopanel.KozmosMapInfoFAQ
import com.kozmos.components.mapinfopanel.KozmosMapInfoPanel
import com.kozmos.components.mapoverlay.KozmosMapOverlay
import com.kozmos.components.mapoverlay.KozmosOverlayPosition
import com.kozmos.components.mapstatuspill.KozmosMapStatusPill
import com.kozmos.components.mapstatuspill.KozmosMapStatusPillTone
import com.kozmos.components.mapview.KozmosMapView
import com.kozmos.components.metastrip.KozmosMetaStrip
import com.kozmos.components.metastrip.KozmosMetaStripItem
import com.kozmos.components.poicard.KozmosPOICard
import com.kozmos.components.poidetailpanel.KozmosPOIActionState
import com.kozmos.components.poidetailpanel.KozmosPOIDetailPanel
import com.kozmos.components.poidetailpanel.KozmosPOIDetailPanelPresentation
import com.kozmos.components.poimediagallery.KozmosPOIMediaGallery
import com.kozmos.components.poiresultcard.KozmosPOIResultCard
import com.kozmos.components.poiresultcard.KozmosPOIResultPresentationStyle
import com.kozmos.components.poiresultgroup.KozmosPOIResultGroup
import com.kozmos.components.poiresultlist.KozmosPOIResultList
import com.kozmos.components.poiresultlist.KozmosPOIResultListItem
import com.kozmos.components.routesetuppanel.KozmosRouteSetupPanel
import com.kozmos.components.routesummary.KozmosRouteSummary
import com.kozmos.components.savelocationcard.KozmosSaveLocationCard
import com.kozmos.components.searchbar.KozmosSearchBar
import com.kozmos.components.userlocationmarker.KozmosUserLocationMarker
import com.kozmos.contracts.*
import com.kozmos.tokens.kozmosTextStyle
import kotlin.math.abs

/**
 * A part of the table as Compose draws it: [draw] in a state, by its name in
 * the table, and where in the drawing its box, its words and its mark are.
 */
internal class PlacePart(
    val name: String,
    /** Where the part's own box is, as it is drawn. */
    val box: ListDrawing.() -> Rect? = { null },
    /** Its words, by which they are found, in a state. */
    val words: (String) -> String? = { null },
    /**
     * Where words that TalkBack does not hear, and so no node here has, are
     * drawn, and the row of `text.json` that `KozmosTextTableTest` holds
     * their type to.
     */
    val unheard: Pair<String, ListDrawing.() -> Rect?>? = null,
    /** Where its mark is drawn, and nothing else is. */
    val mark: ListDrawing.() -> Rect? = { null },
    /** The icon its mark is, whose own drawing says how large it is drawn; null, the mark is all of its box. */
    val icon: ImageVector? = null,
    /** The same, where it is another in another state. */
    val iconIn: (String) -> ImageVector? = { icon },
    /** The distances the table names. */
    val measures: ListDrawing.() -> Map<String, Float> = { emptyMap() },
    /** What it is drawn on: the page, but under a part in the page's own colour that has no edge. */
    val ground: Color? = null,
    /** What is pressed before it is read. */
    val press: (String) -> String? = { null },
    /** Whether it is read once what it measures has settled, not from its first frame. */
    val later: (String) -> Boolean = { false },
    /** The part of its box its fill and its edges are read in, where a picture is in the rest. */
    val seen: ListDrawing.(Rect) -> Rect = { it },
    /** Where its fill is read, where a mark takes more of its middle than its fill does. */
    val fillAt: (ListDrawing.(Rect) -> Rect)? = null,
    /** The one side its line is on, where it is a divider. */
    val sideIn: (String) -> String? = { null },
    /** The room it is given, where that is less than what it is drawn in. */
    val roomIn: ListDrawing.() -> Float? = { null },
    /** What the table says of it that is drawn under another part, or beside one, and cannot be read here: each with why. */
    val unseen: Map<String, String> = emptyMap(),
    /** Its theme is its own, the dark one, whatever the page's is. */
    val alwaysDark: Boolean = false,
    /** Whether its start alone is seen, and the rest is under another part. */
    val atItsStart: Boolean = false,
    /** How far under it nothing else stands: its shadow is read there. */
    val clear: Float = 16f,
    /** How large it is drawn: less, where it needs more room than a phone's 328. */
    val zoom: Float = 1f,
    val draw: @Composable (String) -> Unit
)

private const val Part = "part"

/** Where a panel needs more room than a phone's 328: at two thirds, a dp is two pixels and nothing is rounded. */
internal const val PixelsWhole = 2f / 3
private const val Subtle = "semantics-border-subtle"
private const val Theme500 = "primitives-colors-theme-500"
private const val Theme600 = "primitives-colors-theme-600"
private const val Black = "primitives-colors-foreground-0"

/** Neither theme's surface: what a card with no edge of its own is seen on. */
private val Pink = Color(0xFFFFC0FF)

/** As far from white as from black, so a letter and the line round it both show. */
private val Slate = Color(0xFF4F7FBF)
private val Red = Color(0xFFD01010)

private val tag = Modifier.testTag(Part)
private val part: ListDrawing.() -> Rect? = { tagged(Part) }

/** What stands between two things in a row, whichever way it is read. */
internal fun ListDrawing.beforeIn(box: Rect, words: Rect, inside: Float = 3f): Rect =
    if (rtl) Rect(words.right + 1f, box.top + inside, box.right - inside, box.bottom - inside)
    else Rect(box.left + inside, box.top + inside, words.left - 1f, box.bottom - inside)

/** What is drawn in [role]'s colour in [within], to the outer edge of its lines: the frame's own pixels are half in one. */
internal fun ListDrawing.edged(within: Rect, role: String = Subtle, page: Int = drawing.page): Rect? = role(role).let { line ->
    drawnIn(within, role)?.let { found -> drawing.extent(found.inflate(0.8f).intersect(within).intersect(drawing.sheet)) { apart(it, line) < apart(it, page) } }
}

internal fun ListDrawing.toPress(name: String): Rect =
    checkNotNull(node { it.click != null && (it.description == name || name in it.texts) } ?: node { it.role == androidx.compose.ui.semantics.Role.Button && (it.description == name || name in it.texts) }) {
        "nothing to press is called \"$name\" among ${drawing.tree.merged.filter { it.click != null }.map { it.words }}"
    }

/**
 * A button as it is drawn: its node may be its 48 target, past its edge. What
 * it stands on is read outside its round corner, and its line, or its fill
 * where it has none, half way down its side.
 */
internal fun ListDrawing.drawnButton(name: String): Rect? {
    // No further than half a pixel past it: a card's own corner passes there.
    val within = toPress(name).inflate(0.4f)
    val under = drawing.at(within.left + 1f, within.top + 1f)
    val drawn = drawnIn(within, under) ?: return null
    val side = Rect(drawn.left, drawn.center.y - 2f, drawn.left + 2f, drawn.center.y + 2f)
    val line = if (drawnIn(side, Subtle) != null) role(Subtle) else drawing.farthest(side, under)
    return drawing.extent(drawn) { apart(it, line) < apart(it, under) }
}

/** A button with nothing drawn but its mark: 44 about the middle of what takes its press. */
internal fun ListDrawing.bare(name: String): Rect = toPress(name).center.let { Rect(it.x - 22f, it.y - 22f, it.x + 22f, it.y + 22f) }

internal fun ListDrawing.startOf(outer: Rect, inner: Rect) = if (rtl) outer.right - inner.right else inner.left - outer.left
internal fun ListDrawing.endOf(outer: Rect, inner: Rect) = if (rtl) inner.left - outer.left else outer.right - inner.right

/** Inside an edge 1 wide, which a distance is read from. */
internal val Rect.inside: Rect get() = deflate(1f)

/** From each thing to the next; not a number where they do not agree. */
internal fun steps(all: List<Rect>, step: (Rect, Rect) -> Float): Float =
    all.zipWithNext(step).let { each -> if (each.isNotEmpty() && each.max() - each.min() <= 0.6f) each.max() else Float.NaN }

private val below: (Rect, Rect) -> Float = { one, other -> other.top - one.bottom }

/** The middle of the first line of [words]. */
internal fun ListDrawing.firstLine(words: String): Float {
    val (box, node) = checkNotNull(wordsOf(words)) { "no \"$words\"" }
    val layout = node.textLayout!!
    return box.top + box.height * ((layout.getLineTop(0) + layout.getLineBottom(0)) / 2 / layout.size.height)
}

private val nothing: () -> Unit = {}

// Categories and the banner.

private fun category(selected: Boolean = false, count: Int? = null) =
    KozmosCategoryPresentation("shops", "Shops", selected = selected, resultCount = count)

@Composable private fun Tile(state: String) = Box(Modifier.width(92.dp)) {
    KozmosCategoryTile(category(state == "chosen", if (state == "count") 12 else null), {}, icon = { Icon(WholeIcon, null) })
}

/** The square, inside whatever ring it has. */
private val tilesSquare: ListDrawing.() -> Rect? = {
    val within = toPress("Shops").let { Rect(it.left, it.top, it.right, words("Shops").top - 1f) }
    if (state == "chosen") drawnIn(within)?.let { it.deflate(tilesRing(it)) } else edged(within)
}

/** How far a chosen square's ring reaches past its edge. */
private fun ListDrawing.tilesRing(all: Rect): Float =
    ((drawnIn(all, Theme600)?.left ?: Float.NaN) - all.left).let { if (it < 0.5f) 0f else it }

/** The count, in its own fill alone: the square's line passes under it. */
private val tilesCount: ListDrawing.() -> Rect? = { drawnIn(toPress("Shops").inflate(2f), Theme500) }

@Composable private fun Field() = KozmosCategoryField("Food & drink", {}, count = 12, icon = { Icon(WholeIcon, null) })

private val fieldsMark: ListDrawing.() -> Rect? = {
    drawnIn(beforeIn(room, words("Food & drink"), 9f), drawing.at(room.center.x, room.top + 3f))
}

/** A panel's line, read where nothing but it is drawn. */
internal fun ListDrawing.lineAtTheStart(): Rect? =
    edged(if (rtl) Rect(room.right - 8f, room.top + 2f, room.right, room.bottom) else Rect(room.left, room.top + 2f, room.left + 8f, room.bottom))

private val categories = listOf(
    PlacePart(
        "CategoryTile", box = tilesSquare, words = { "Shops" }, mark = { tilesSquare()?.let { drawnIn(it.deflate(6f), drawing.at(it.left + 5f, it.center.y)) } },
        measures = {
            val square = tilesSquare()!!
            mapOf(
                "label" to words("Shops").top - square.bottom,
                "ring" to if (state == "chosen") tilesRing(drawnIn(square.inflate(1.6f))!!) else drawnIn(square.inflate(1.6f))!!.let { square.left - it.left }
            )
        }
    ) { Tile(it) },
    PlacePart(
        "CategoryTile count", box = { tilesCount() }, words = { "12" },
        measures = {
            val within = toPress("Shops").let { Rect(it.left - 2f, it.top - 2f, it.right + 2f, words("Shops").top - 1f) }
            // The square's top is read clear of the count, and its end under it.
            val clear = edged(if (rtl) Rect(within.center.x, within.top, within.right, within.bottom) else Rect(within.left, within.top, within.center.x, within.bottom))!!
            val under = edged(Rect(within.left, within.center.y, within.right, within.bottom))!!
            mapOf("over" to clear.top - tilesCount()!!.top, "past" to -endOf(under, tilesCount()!!))
        }
    ) { Tile("count") },
    PlacePart("CategoryField", box = { edged(room, Theme600) }, words = { "Food" }, mark = fieldsMark, measures = {
        val mark = fieldsMark()!!
        mapOf("start" to startOf(room.inside, mark), "markToWords" to between(mark, words("Food & drink")))
    }) { Field() },
    PlacePart("CategoryField count", box = { drawnIn(words("12").inflate(12f).let { Rect(it.left, room.top + 4f, it.right, room.bottom - 4f) }, Theme500) }, words = { "12" }) { Field() },
    PlacePart(
        "BrowseCategoriesPanel header", box = { Rect(room.left, room.top, room.right, lineAtTheStart()?.bottom ?: room.top) },
        measures = {
            val line = lineAtTheStart()!!
            val all = drawnButton("View all")!!
            val search = edged(if (rtl) Rect(all.right + 4f, room.top, room.right, line.top - 1f) else Rect(room.left, room.top, all.left - 4f, line.top - 1f), "semantics-border-input")!!
            mapOf("top" to search.top - room.top, "start" to startOf(room, search), "end" to endOf(room, all), "bottom" to line.top - all.bottom)
        }
    ) {
        KozmosBrowseCategoriesPanel(
            listOf(category()), {}, search = { KozmosSearchBar("", {}, placeholder = "Search") },
            actions = { KozmosButton({}, variant = KozmosButtonVariant.Outline) { Text("View all") } }
        )
    },
    PlacePart(
        "ClientAppBanner", box = part, words = { "Quay Mall" }, ground = Pink,
        measures = {
            val inside = part()!!.inside
            val initial = words("Q")
            val icon = edged(Rect(initial.center.x - 30f, initial.center.y - 30f, initial.center.x + 30f, initial.center.y + 30f).intersect(inside.deflate(2f)), Subtle, drawing.at(inside.center.x, inside.top + 3f))!!
            val lines = listOf("Get the app", "Quay Mall", "Step-free routes.").map(::words)
            mapOf(
                "start" to startOf(inside, icon), "top" to icon.top - inside.top, "icon" to icon.width,
                "iconToWords" to between(icon, lines[1]), "between" to steps(lines, below)
            )
        }
    ) { KozmosClientAppBanner("Quay Mall", "Open", {}, tag, promotionText = "Get the app", description = "Step-free routes.", onDismiss = {}) }
)

// Levels, language and the pins.

private val levels = listOf(
    KozmosFloorPresentation("3", "Level 3", "3"), KozmosFloorPresentation("2", "Level 2", "2"),
    KozmosFloorPresentation("1", "Level 1", "1"), KozmosFloorPresentation("g", "Ground floor", "G", disabled = true)
)

@Composable private fun Levels(variant: KozmosFloorSelectorVariant, selected: String) =
    KozmosFloorSelector(levels, selected, {}, tag, variant = variant)

/** The list with four results on level 2. */
@Composable private fun CountedLevels(selected: String) = KozmosFloorSelector(
    levels.map { if (it.id == "2") it.copy(resultCount = 4) else it }, selected, {}, tag,
    variant = KozmosFloorSelectorVariant.VerticalList, showResultCounts = true, resultCountLabel = { "$it" }
)

private val countedLevel: ListDrawing.() -> Rect = { node { it.description?.startsWith("Level 2") == true && it.selected != null }!! }

private val levelsCount: ListDrawing.() -> Rect? = {
    val (level, chosen) = countedLevel() to (state == "chosen")
    val fill = role(if (chosen) "components-primary-buttons-themed-button-foreground-content-idle" else Theme500)
    val half = apart(fill, role(if (chosen) Theme500 else "primitives-colors-background-0")) / 2
    // Read through its middle, both ways, clear of the level's word. A chosen
    // level's count is the list's own white, so also clear of the level's corner.
    val clear = if (chosen) 1.3f else -1f
    fun strip(near: Float, far: Float, top: Float, bottom: Float) = drawing.extent(
        Rect(if (rtl) level.left + near else level.right - far, level.top + top, if (rtl) level.left + far else level.right - near, level.top + bottom)
    ) { apart(it, fill) < half }
    val (across, down) = strip(clear, 22f, 9f, 12f) to strip(10f, 12f, clear, 21f)
    if (across == null || down == null) null else Rect(across.left, down.top, across.right, down.bottom)
}

private val levelButtons: ListDrawing.() -> List<Rect> = { levels.map { level -> node { it.description == level.label && it.selected != null }!! } }

private fun levelOf(state: String) = when (state) {
    "chosen" -> "2"
    "rest" -> "3"
    else -> "G"
}

private val level: ListDrawing.() -> Rect? = { levelButtons()[levels.indexOfFirst { it.shortLabel == levelOf(state) }] }

private const val Named = "Hall   Quay Bakery   Hill"

@Composable private fun Pinned(content: @Composable () -> Unit) = Box(Modifier.padding(start = 100.dp, top = 40.dp)) { content() }

@Composable private fun NamedPin(state: String) = Pinned {
    KozmosLocationPin(
        label = "Quay Bakery", number = if (Regex("featured|place").containsMatchIn(state)) null else 4, selected = state.endsWith("chosen"),
        featured = state.startsWith("featured"), place = state == "place", enabled = !state.startsWith("disabled"), externalLabel = Named, onClick = {},
        labelPlacement = if (state == "at the side") KozmosLocationPinLabelPlacement.Right else KozmosLocationPinLabelPlacement.Bottom
    )
}

/** The role a marker is drawn in, whose drawing says where the marker ends. */
private fun markersRole(state: String) = when {
    state.startsWith("disabled") -> Subtle
    state.startsWith("featured") -> Black
    state == "place" -> "primitives-colors-emotional-success-800"
    else -> Theme600
}

/** The room a pin's name is in: under the marker, or at its side. */
private fun ListDrawing.besideTheMarker(): Pair<Rect, Rect> {
    val body = toPress("Quay Bakery" + if (state.startsWith("featured")) ", Featured" else "")
    val around = Rect(body.left - 2f, body.top - 2f, body.right + 2f, body.bottom + 12f)
    // A featured marker's name is in its own black: the marker ends with its dot, 6 wide.
    val marker = (if (state.startsWith("disabled")) role(Subtle).let { grey ->
        // The grey is no further from its own shadow than from the map: it is what is well nearer to it.
        val marker = drawnIn(Rect(around.left, around.top, around.right, body.bottom - 1f), Subtle)!!
        drawing.extent(marker.inflate(0.8f)) { apart(it, grey) * 2 < apart(it, drawing.page) }
    } else edged(if (markersRole(state) == Black) Rect(body.center.x - 27f, body.top - 2f, body.center.x + 27f, body.bottom + 10.5f) else around, markersRole(state)))!!
    val name = if (state == "at the side") Rect(marker.right + 1.5f, body.top - 4f, drawing.sheet.right, body.bottom)
    else Rect(drawing.sheet.left, marker.bottom + 3f, drawing.sheet.right, marker.bottom + 28f)
    return marker to name
}

private fun namesInk(state: String) = if (state.startsWith("disabled")) "semantics-disabled-foreground" else Black

/** What is drawn of a pin's name, its outline with it. */
private fun ListDrawing.nameDrawn(): Rect? = drawing.extent(besideTheMarker().second) { apart(it, drawing.page) > 60 }

private val nameMeasures: ListDrawing.() -> Map<String, Float> = {
    val (marker, within) = besideTheMarker()
    // Nearer to the outline's colour than to the map's, which the marker's shadow is not.
    val half = apart(roleOver(role("primitives-colors-background-0"), drawing.page, 0.8f), drawing.page) / 2
    fun drawnOf(name: Rect) = drawing.extent(name) { apart(it, drawing.page) > half }!!
    val name = drawnOf(within)
    // The first letter, or the last beside a marker: neither is under its shadow.
    val side = state == "at the side"
    val letter = drawnOf(if (side) Rect(name.right - 6f, name.top - 1f, name.right + 1f, name.bottom + 1f) else Rect(name.left - 1f, name.top - 1f, name.left + 6f, name.bottom + 1f))
    val plain = if (side) NamesLead.last else NamesLead.first
    val (across, down) = (name.width - NamesLead.ink.width) / 2 to (letter.height - plain.height) / 2
    // Between two words there is the map, and no box.
    val box = apart(drawing.at(name.left + across + NamesLead.gap, letter.center.y), drawing.page) > half
    mapOf(
        "outline" to if (box) Float.NaN else listOf(across, down).maxByOrNull { abs(it - 1f) }!!,
        "gap" to if (side) name.right - across - NamesLead.ink.right - marker.right else letter.top + down - plain.top - marker.bottom
    )
}

/** [over] at [share] of its strength on [under]. */
internal fun roleOver(over: Int, under: Int, share: Float): Int = listOf(24, 16, 8, 0).fold(0) { argb, shift ->
    val (a, b) = (over ushr shift and 0xFF) to (under ushr shift and 0xFF)
    argb or (Math.round(b + (a - b) * share) shl shift)
}

/** Where a name's [ink] is in its own box, its [first] letter's and its [last]'s, and how far in the first [gap] between its words is. */
internal class NameLead(val ink: Rect, val first: Rect, val last: Rect, val gap: Float)

/** Read once from plain words, by [KozmosPlaceTableTest]. */
internal var NamesLead = Rect.Zero.let { NameLead(it, it, it, 0f) }

@Composable internal fun PlainName() = Text(Named, style = kozmosTextStyle(12.sp, weight = FontWeight.Medium), color = Color.Black, maxLines = 1)

/** A marker's body: its height is twice what is over the middle of its number, whatever hangs under it. */
private fun ListDrawing.body(role: String, width: Float): Rect? {
    val all = edged(toPress("4").inflate(8f), role) ?: return null
    return Rect(all.left, all.top, all.right, all.top + width)
}

private val pins = listOf(
    PlacePart("LanguageSwitcher", words = { if (it == "rest") "English" else "Choose language" }) {
        KozmosLanguageSwitcher(listOf(KozmosLanguageOption("en", "English"), KozmosLanguageOption("tr", "Türkçe")), if (it == "rest") "en" else "", {})
    },
    PlacePart("FloorSelector list", box = part, ground = Pink, measures = {
        val (list, all) = part()!!.inside to levelButtons()
        val (over, side) = all[0].top - list.top to startOf(list, all[0])
        mapOf("inset" to if (abs(over - side) < 0.6f) over else Float.NaN, "apart" to steps(all, if (state == "vertical") below else ::between))
    }) { Levels(if (it == "vertical") KozmosFloorSelectorVariant.VerticalList else KozmosFloorSelectorVariant.HorizontalList, "2") },
    PlacePart("FloorSelector level", box = level, words = ::levelOf) { Levels(KozmosFloorSelectorVariant.VerticalList, if (it == "disabled and chosen") "g" else "2") },
    PlacePart("FloorSelector count", box = levelsCount, unheard = "FloorSelector: count" to levelsCount, measures = {
        val (level, count) = countedLevel() to levelsCount()!!
        mapOf("top" to count.top - level.top, "end" to endOf(level, count))
    }) { CountedLevels(if (it == "chosen") "2" else "3") },
    PlacePart(
        "FloorSelector tile", box = { toPress(if (state == "rest") "Level 2" else "Level 3") }, ground = Pink,
        words = { if (it == "rest") "2" else "3" },
        measures = { mapOf("moved" to toPress(if (state == "rest") "Level 2" else "Level 3").top - part()!!.top) }
    ) { Levels(KozmosFloorSelectorVariant.Collapsible, if (it == "rest") "2" else "3") },
    PlacePart(
        "FloorSelector column level", box = level, words = ::levelOf,
        measures = { levelButtons().let { all -> mapOf("inset" to startOf(part()!!, all[0]), "apart" to steps(all, below)) } }
    ) { KozmosFloorSwitcherColumn(levels, "2", null, "your level", { "$it" }, DpSize(48.dp, 48.dp), {}, tag) },
    PlacePart(
        "LocationPin", box = { body(Theme600, 32f) }, unheard = "LocationPin: number" to { body(Theme600, 32f)?.let { Rect(it.center.x - 6f, it.center.y - 7f, it.center.x + 6f, it.center.y + 7f) } }
    ) { Pinned { KozmosLocationPin(label = "4", number = 4, selected = it == "chosen", onClick = {}) } },
    PlacePart("LocationPin featured", box = { toPress("4, Featured").center.x.let { x -> edged(toPress("4, Featured").inflate(4f), Black)?.let { Rect(it.left, it.top, it.right, it.top + it.width) } } }) {
        Pinned { KozmosLocationPin(label = "4", featured = true, selected = it == "chosen", onClick = {}) }
    },
    PlacePart(
        "LocationPin place", mark = { drawnIn(toPress("4").inflate(4f), "primitives-colors-emotional-success-800") },
        measures = { mapOf("across" to (edged(toPress("4").inflate(4f), "primitives-colors-emotional-success-800")?.width ?: Float.NaN)) }
    ) { Pinned { KozmosLocationPin(label = "4", place = true, onClick = {}) } },
    PlacePart("LocationPin name", unheard = "LocationPin: name" to { nameDrawn() }, ground = Slate, measures = nameMeasures) { NamedPin(it) }
)

// The map's own furniture.

@Composable private fun Credits(state: String) = KozmosMapAttribution(
    listOf(KozmosMapAttributionCredit("a", "Indoor data"), KozmosMapAttributionCredit("b", "Outdoor", "https://example.com/credits")),
    appearance = if (state == "on a surface") KozmosMapAttributionAppearance.Surface else KozmosMapAttributionAppearance.Map, showCredits = true
)

@Composable private fun Info(expanded: String? = null, credits: Boolean = false) = KozmosMapInfoPanel(
    KozmosMapInfoContent(
        "About this map", "Find the places you need.",
        listOf(KozmosMapInfoFAQ("a", "Which door is step-free?", "The north."), KozmosMapInfoFAQ("b", "How do I change levels?", "Press 1.")),
        if (credits) listOf(KozmosMapInfoEntry("owner", "Map data © Quay", "https://example.com/quay"), KozmosMapInfoEntry("tiles", "Tiles © Harbour"), KozmosMapInfoEntry("photos", "Photos © Mole")) else emptyList(),
        listOf(KozmosMapInfoEntry("help", "Help", "https://example.com/help"), KozmosMapInfoEntry("terms", "Terms", "https://example.com/terms"))
    ), {}, tag, expandedFAQ = expanded, onExpandedFAQChange = {}
)

private val controls: ListDrawing.() -> List<Rect> = {
    val group = part()!!
    val all = nodes { it.click != null }.filter { it.overlaps(group.inflate(1f)) }.sortedBy { it.top }
    // Zoom in and out are one control, a line between them.
    val zoom = listOf("Zoom in", "Zoom out").map(::toPress)
    listOf(Rect(zoom[0].left, zoom[0].top, zoom[1].right, zoom[1].bottom)) + all.filter { it !in zoom }
}

private val corners = mapOf(
    "top-left" to KozmosOverlayPosition.TOP_LEFT, "top-right" to KozmosOverlayPosition.TOP_RIGHT,
    "bottom-left" to KozmosOverlayPosition.BOTTOM_LEFT, "bottom-right" to KozmosOverlayPosition.BOTTOM_RIGHT
)

private val furniture = listOf(
    PlacePart("MapAttribution credit", words = { "Indoor data" }) { Credits(it) },
    PlacePart("MapAttribution linked credit", words = { "Outdoor" }) { Credits(it) },
    PlacePart(
        "MapControlButton", box = part, ground = Pink,
        mark = { part()!!.let { drawnIn(it.deflate(9f), drawing.at(it.left + 5f, it.center.y)) } }
    ) {
        KozmosMapControlButton(
            "Find me", {}, tag, icon = { Icon(WholeIcon, null) }, enabled = !it.startsWith("disabled"),
            emphasis = if (it.startsWith("filled")) KozmosMapControlButtonEmphasis.Filled else KozmosMapControlButtonEmphasis.Tinted,
            pressed = if (it == "off") false else if (it.endsWith("on")) true else null
        )
    },
    PlacePart("MapControlsGroup", measures = {
        val (group, all) = part()!! to controls()
        check(all.size == 3) { "${all.size} controls" }
        mapOf("apart" to steps(all, below), "offEnd" to all.maxOf { endOf(group, it) })
    }) {
        KozmosMapControlsGroup(
            tag, onZoomIn = {}, onZoomOut = {}, onCompassReset = {}, onMyLocation = {}, locationLabel = "Find me",
            locationPresentation = if (it == "rest") KozmosMapControlButtonPresentation.IconOnly else KozmosMapControlButtonPresentation.Labelled
        )
    },
    PlacePart("MapInfoPanel", box = part, words = { "About this map" }, measures = { mapOf("start" to startOf(part()!!, words("About this map"))) }) { Info() },
    PlacePart("MapInfoPanel close", box = { bare("Close information") }, measures = {
        bare("Close information").let { mapOf("top" to it.top - part()!!.top, "end" to endOf(part()!!, it)) }
    }) { Info() },
    PlacePart("MapInfoPanel heading", words = { "Frequently asked questions" }) { Info() },
    PlacePart(
        "MapInfoPanel question", words = { if (it == "open") "The north." else "Which door" },
        box = {
            if (state != "open") null else {
                val (question, answer) = toPress("Which door is step-free?") to words("The north.")
                val line = edged(Rect(room.center.x - 4f, answer.bottom, room.center.x + 4f, answer.bottom + 30f))
                line?.let { Rect(question.left, question.top, question.right, it.bottom) }
            }
        },
        measures = { mapOf("start" to startOf(part()!!, words(if (state == "open") "The north." else "Which door is step-free?"))) }
    ) { Info(if (it == "open") "a" else null) },
    PlacePart("MapInfoPanel link", words = { "Help" }, measures = {
        val links = listOf("Help", "Terms").map(::words)
        mapOf("apart" to steps(links, ::between), "rows" to links.map { Math.round(it.top) }.distinct().size.toFloat())
    }) { Info() },
    PlacePart("MapInfoPanel credit", measures = {
        mapOf("apart" to steps(listOf("Map data © Quay", "Tiles © Harbour", "Photos © Mole").map(::words), below))
    }) { Info(credits = true) },
    PlacePart("MapOverlay", measures = {
        val map = part()!!
        val at = corners.keys.associateWith { tagged(it)!! }
        fun agree(one: Float, other: Float) = if (abs(one - other) <= 0.6f) one else Float.NaN
        val left = agree(at.getValue("top-left").left - map.left, at.getValue("bottom-left").left - map.left)
        val right = agree(map.right - at.getValue("top-right").right, map.right - at.getValue("bottom-right").right)
        mapOf(
            "top" to agree(at.getValue("top-left").top - map.top, at.getValue("top-right").top - map.top),
            "bottom" to agree(map.bottom - at.getValue("bottom-left").bottom, map.bottom - at.getValue("bottom-right").bottom),
            "start" to if (rtl) right else left, "end" to if (rtl) left else right
        )
    }) {
        Box(tag.fillMaxWidth().height(240.dp)) { corners.forEach { (name, position) -> KozmosMapOverlay(position = position) { Box(Modifier.size(40.dp).testTag(name)) } } }
    },
    PlacePart(
        "MapStatusPill", box = part, words = { "Map updated" }, ground = Pink,
        mark = { part()!!.let { drawnIn(beforeIn(it, words("Map updated"), 8f), drawing.at(it.center.x, it.top + 4f)) } }
    ) { state ->
        if (state == "rest") KozmosMapStatusPill("Map updated", tag)
        else KozmosMapStatusPill("Map updated", tag, KozmosMapStatusPillTone.values().first { it.name.lowercase() == state }, icon = { Icon(WholeIcon, null) })
    },
    PlacePart("MapView", box = part) { KozmosMapView(tag) },
    PlacePart("MetaStrip", box = part, words = { "12 min" }, measures = {
        if (state == "rest") emptyMap() else mapOf("between" to words("Travel time").top - words("12 min").bottom)
    }) { state ->
        // One, so that the strip's middle, where its fill is read, is a fact and not the line between two.
        KozmosMetaStrip(listOf(KozmosMetaStripItem("Travel time", "12 min", state == "with labels")), tag.fillMaxWidth())
    },
    PlacePart("UserLocationMarker", box = {
        val middle = node { it.description?.startsWith("User location") == true }!!.center
        drawnIn(Rect(middle.x - 12f, middle.y - 12f, middle.x + 12f, middle.y + 12f), drawing.at(middle.x - 11f, middle.y + 11f))
    }, ground = Pink) { state -> Box(Modifier.padding(40.dp)) { KozmosUserLocationMarker(showHeading = false, compact = state == "small", offFloor = state == "on another level") } }
)

// Places: the small card, the place card and what it holds.

@Composable private fun SmallCard(state: String) = KozmosPOICard(
    "Quay Bakery", tag, category = "Level 1, Main Mall",
    imageContent = if (state == "words alone") null else { { Box(Modifier.fillMaxSize().background(Red)) } },
    actions = if (state == "words alone") null else {
        {
            KozmosButton({}) { Text("Navigate") }
            KozmosButton({}, enabled = state != "disabled", variant = KozmosButtonVariant.Outline, emotion = KozmosButtonEmotion.Neutral) { Text("Share") }
        }
    }
)

private val place = KozmosPOIPresentation(
    "bakery", "Quay Bakery", floorId = "1", floorLabel = "Level 1", buildingLabel = "Main Mall",
    actions = listOf(KozmosPOIAction.Favourite, KozmosPOIAction.Bookmark, KozmosPOIAction.Navigate, KozmosPOIAction.Share)
)

private val names = mapOf(
    KozmosPOIAction.Navigate to "Go", KozmosPOIAction.Favourite to "Favourite", KozmosPOIAction.Bookmark to "Bookmark",
    KozmosPOIAction.Share to "Share", KozmosPOIAction.Order to "Order"
)

@Composable private fun Place(
    poi: KozmosPOIPresentation = place,
    states: Map<KozmosPOIAction, KozmosPOIActionState> = emptyMap(),
    details: KozmosPOIDetailsPresentation = KozmosPOIDetailsPresentation(),
    presentation: KozmosPOIDetailPanelPresentation = KozmosPOIDetailPanelPresentation.Inline
) = KozmosPOIDetailPanel(poi, names, { _, _ -> }, tag, states, onClose = {}, presentation = presentation, details = details)

private fun every(state: String) = place.actions.associateWith { KozmosPOIActionState(disabled = state.startsWith("disabled"), pressed = state.endsWith("pressed")) }

/** The map shell, with [content] in its own panel: a sheet as wide as a phone, or a wide screen's side panel. */
@Composable internal fun InShell(
    side: Boolean = false,
    detents: List<KozmosMapPanelDetent> = listOf(KozmosMapPanelDetent.Content, KozmosMapPanelDetent.Large),
    detent: KozmosMapPanelDetent? = KozmosMapPanelDetent.Content,
    width: Int = 370,
    height: Int = 460,
    attribution: (@Composable () -> Unit)? = null,
    header: (@Composable () -> Unit)? = null,
    topBar: (@Composable () -> Unit)? = null,
    content: @Composable () -> Unit
) = Box(Modifier.wrapContentWidth(Alignment.Start, unbounded = true).width(if (side) 900.dp else width.dp).height(height.dp).testTag("shell")) {
    KozmosAdaptiveMapShell(
        map = { Box(Modifier.fillMaxSize()) }, panel = content, panelHeader = header, panelLabel = ShellsPanel, panelDetents = detents, panelDetent = detent,
        attribution = attribution, topBar = topBar,
        panelPresentation = if (side) KozmosMapPanelPresentation.Side else KozmosMapPanelPresentation.Auto
    )
}

/** What the shell's panel is called in these tests. */
internal const val ShellsPanel = "The panel"
private val shellsPanel: ListDrawing.() -> Rect = { drawing.tree.unmerged.first { it.description == ShellsPanel }.let(drawing::boxOf) }

/** The room a product gives what it puts in the panel. */
@Composable internal fun Padded(content: @Composable () -> Unit) = Box(Modifier.padding(start = 16.dp, end = 16.dp, bottom = 16.dp)) { content() }

private fun ListDrawing.inTheCorner(name: String): Map<String, Float> {
    val (panel, button) = shellsPanel().inside to drawnButton(name)!!
    return mapOf("top" to button.top - panel.top, "end" to endOf(panel, button))
}

private val quick = listOf("Favourite", "Bookmark", "Close details")
private val card: ListDrawing.() -> Rect = { part()!!.inside }

private fun details(what: KozmosPOIDetailsPresentation): @Composable (String) -> Unit = { Place(details = what) }

private val hours = details(
    KozmosPOIDetailsPresentation(openingHours = KozmosPOIOpeningHoursPresentation("Opening hours", "Open until 21:00", listOf(KozmosPOIOpeningHoursRow("mon", "Monday", "08:00-21:00"))))
)
private val hoursBox: ListDrawing.() -> Rect? = {
    // Open, the box's line is 4 and 12 under the last day.
    words("Open until").let { edged(Rect(room.left + 8f, it.center.y - 30f, room.right - 8f, if (state == "open") words("Monday").bottom + 18f else it.center.y + 30f)) }
}
private val hoursMark: ListDrawing.() -> Rect? = {
    hoursBox()?.let { box -> words("Open until").center.y.let { y -> drawnIn(if (rtl) Rect(box.left + 4f, y - 12f, box.left + 36f, y + 12f) else Rect(box.right - 36f, y - 12f, box.right - 4f, y + 12f)) } }
}
private val hoursSection = details(
    KozmosPOIDetailsPresentation(groups = listOf(KozmosPOIDetailAttributeGroup("a", "Getting there", listOf(KozmosPOIServicePresentation("b", "Bus stop")))))
)

private fun ListDrawing.chip(words: String, past: Float = 14f): Rect? = words(words).let { edged(Rect(it.left - past, it.top - 12f, it.right + past, it.bottom + 12f)) }

/** The strip of facts, from one of its lines to the other. */
private val facts: ListDrawing.() -> Rect? = {
    val y = words("4.7").center.y
    val x = card().let { if (rtl) it.right - 12f else it.left + 6f }
    edged(Rect(x, y - 40f, x + 6f, y + 40f))?.let { Rect(card().left, it.top, card().right, it.bottom) }
}
private val factsMark: ListDrawing.() -> Rect? = {
    words("4.7").let { drawnIn(if (rtl) Rect(it.right + 1f, it.top - 4f, it.right + 34f, it.bottom + 4f) else Rect(it.left - 34f, it.top - 4f, it.left - 1f, it.bottom + 4f)) }
}

private val go: ListDrawing.() -> Rect? = { drawnButton("Go") }
private val message: ListDrawing.() -> Rect? = {
    drawing.tree.unmerged.filter { it.liveRegion != null && it.placed }.map(drawing::boxOf).firstOrNull { it.overlaps(words("No route")) }
}

/** The edge of what a place asks of who enters it. */
private val restriction: ListDrawing.() -> Rect? = { words("Boarding pass").let { edged(Rect(room.left + 6f, it.top - 20f, room.right - 6f, it.bottom + 20f)) } }

private val placeCard = listOf(
    PlacePart("POICard", box = part, words = { "Quay Bakery" }, seen = { Rect(it.left, words("Quay Bakery").top, it.right, it.bottom) }, measures = {
        val (title, subtitle) = words("Quay Bakery") to words("Level 1, Main Mall")
        val read = mapOf("start" to startOf(card(), title), "between" to subtitle.top - title.bottom)
        if (state == "words alone") read + mapOf("top" to title.top - card().top, "bottom" to card().bottom - subtitle.bottom)
        else {
            val image = drawing.extent { DrawnPixels.matches(it, Red.toArgb(), 3) }!!
            val actions = listOf("Navigate", "Share").map { drawnButton(it)!! }
            read + mapOf("image" to image.height, "top" to title.top - image.bottom, "under" to actions[0].top - subtitle.bottom, "apart" to steps(actions, ::between), "bottom" to card().bottom - actions[1].bottom)
        }
    }) { SmallCard(it) },
    PlacePart("POICard subtitle", words = { "Level 1, Main Mall" }) { SmallCard(it) },
    PlacePart("POICard description", words = { "Bread and" }) { KozmosPOICard("Quay Bakery", category = "Level 1, Main Mall", description = { Text("Bread and pastries, baked on the quay.") }) },
    PlacePart("POICard action", box = { drawnButton("Share") }, words = { "Share" }) { SmallCard(it) },
    PlacePart("POIDetailPanel", box = part, words = { "Quay Bakery" }, measures = {
        words("Quay Bakery").let { mapOf("start" to startOf(card(), it), "top" to it.top - card().top) }
    }) { Place() },
    PlacePart(
        "POIDetailPanel quick action", box = { drawnButton("Favourite") }, icon = KozmosPointrIcons.Heart, zoom = PixelsWhole,
        mark = { drawnButton("Favourite")?.let { drawnIn(it.deflate(8f), drawing.at(it.left + 5f, it.center.y)) } },
        measures = {
            val row = quick.map { drawnButton(it)!! }
            val corner = if (state.startsWith("in a")) inTheCorner("Close details") else mapOf("top" to row[2].top - card().top, "end" to endOf(card(), row[2]))
            corner + ("apart" to steps(row, ::between))
        }
    ) {
        if (it.startsWith("in a")) InShell(it == "in a side panel") { Place(presentation = KozmosPOIDetailPanelPresentation.Sheet) } else Place(states = every(it))
    },
    PlacePart("POIDetailPanel level", words = { "Level 1" }) { Place() },
    PlacePart("POIDetailPanel availability", words = { if (it == "open") "Open now" else "Closed now" }, measures = {
        mapOf("end" to endOf(card(), words(if (state == "open") "Open now" else "Closed now")))
    }) {
        Place(place.copy(availability = if (it == "open") KozmosPOIAvailability.Open else KozmosPOIAvailability.Closed, availabilityLabel = if (it == "open") "Open now" else "Closed now"))
    },
    PlacePart("POIDetailPanel description", words = { "Bread and coffee" }, measures = {
        mapOf("start" to startOf(card(), words("Bread and coffee, from six.")), "under" to firstLine("Bread") - 10f - words("Level 1").bottom)
    }) { Place(place.copy(description = "Bread and coffee, from six.")) },
    PlacePart("POIDetailPanel Go", box = go, words = { "Go" }, icon = KozmosPointrIcons.NavigationPointer01, mark = {
        go()?.let { box -> drawnIn(beforeIn(box, words("Go"), 6f), drawing.at(box.center.x, box.top + 3f)) }
    }) { Place(states = every(it)) },
    PlacePart("POIDetailPanel action", box = { drawnButton("Share") }, words = { "Share" }, measures = {
        mapOf("side" to startOf(drawnButton("Share")!!.inside, words("Share")), "apart" to steps(listOf("Share", "Order").map { drawnButton(it)!! }, ::between))
    }) {
        val off = KozmosPOIActionState(disabled = it == "disabled")
        Place(
            place.copy(actions = listOf(KozmosPOIAction.Navigate, KozmosPOIAction.Share, KozmosPOIAction.Order)),
            mapOf(KozmosPOIAction.Share to off, KozmosPOIAction.Order to off)
        )
    },
    PlacePart("POIDetailPanel message", box = message, words = { "No route" }, measures = { mapOf("start" to startOf(card(), message()!!)) }) {
        Place(states = mapOf(KozmosPOIAction.Navigate to KozmosPOIActionState(
            message = "No route from here", messageTone = if (it == "error") KozmosPOIActionState.MessageTone.Error else KozmosPOIActionState.MessageTone.Status
        )))
    },
    PlacePart("POIDetailPanel restriction", box = { chip("Boarding pass needed")?.let { edged(Rect(room.left + 6f, it.top - 1f, room.right - 6f, it.bottom + 1f)) } }, words = { "Boarding pass" }, measures = {
        mapOf("start" to startOf(card(), restriction()!!))
    }) { Place(place.copy(accessRestrictions = KozmosPOIAccessRestrictions.Present, accessRestrictionsLabel = "Boarding pass needed")) },
    PlacePart("POIDetailPanel logo", box = { node { it.description == "Quay" } }, measures = {
        mapOf("toName" to between(node { it.description == "Quay" }!!, words("Quay Bakery")))
    }) { Place(place.copy(logo = KozmosPOILogoPresentation("https://example.com/quay.png", "Quay"))) },
    PlacePart("POIDetailPanel summary", box = facts, seen = { Rect(it.left, it.top, it.left + 40f, it.bottom) }, words = { "4.7" }, mark = factsMark, icon = KozmosPointrIcons.Star01, measures = {
        if (state == "last") mapOf("under" to card().bottom - facts()!!.bottom)
        // The mark leaves some of its box empty: the box is 20 about its middle.
        else words("4.7").let { value -> factsMark()!!.center.x.let { mapOf("markToWords" to if (rtl) it - 10f - value.right else value.left - it - 10f) } }
    }) {
        Place(
            if (it == "last") place else place.copy(services = listOf(KozmosPOIServicePresentation("dine-in", "Dine-in"))),
            details = KozmosPOIDetailsPresentation(summary = listOf(
                KozmosPOIDetailSummary("rating", KozmosPOIDetailSummaryKind.Rating, "Rating", "4.7"),
                KozmosPOIDetailSummary("crowd", KozmosPOIDetailSummaryKind.Crowd, "Crowd", "Quiet")
            ))
        )
    },
    PlacePart("POIDetailPanel section", words = { "Getting there" }, measures = {
        val heading = words("Getting there")
        mapOf("start" to startOf(card(), heading), "under" to chip("Bus stop")!!.top - heading.bottom, "over" to heading.top - go()!!.bottom)
    }) { hoursSection(it) },
    PlacePart("POIDetailPanel chip", box = { chip("Free Wi-Fi") }, words = { "Free Wi-Fi" }, measures = {
        mapOf("apart" to steps(listOf("Free Wi-Fi", "Open late").map { chip(it)!! }, ::between))
    }, draw = details(KozmosPOIDetailsPresentation(tags = listOf(KozmosPOIServicePresentation("wifi", "Free Wi-Fi"), KozmosPOIServicePresentation("late", "Open late"))))),
    PlacePart("POIDetailPanel hours", box = hoursBox, words = { "Open until" }, mark = hoursMark, icon = KozmosPointrIcons.ChevronDown, measures = {
        val (box, mark) = hoursBox()!!.inside to hoursMark()!!
        // The chevron leaves some of its 16 empty at each end.
        mapOf("start" to startOf(box, words("Open until 21:00")), "end" to (if (rtl) mark.center.x - 8f - box.left else box.right - mark.center.x - 8f), "level" to mark.center.y - words("Open until").center.y)
    }, press = { if (it == "open") "Open until" else null }, draw = hours),
    PlacePart("POIDetailPanel Read more", box = { bare("Read more") }, words = { "Read more" }, measures = {
        val (over, more) = words("Family-run since 1998.") to words("Read more")
        mapOf("start" to startOf(card(), more) - startOf(card(), over), "under" to more.top - over.bottom)
    }, draw = details(KozmosPOIDetailsPresentation(description = KozmosPOIDetailDescription("Family-run since 1998.", "Family-run since 1998. Bread is baked here every morning.")))),
    PlacePart("POIDetailPanel foot", zoom = PixelsWhole, measures = {
        val last = when (state) {
            "under a message" -> message()
            "under a restriction" -> restriction()
            else -> node { it.description == "The counter" }
        }
        mapOf("under" to card().bottom - last!!.bottom)
    }) {
        when (it) {
            "under a message" -> Place(states = mapOf(KozmosPOIAction.Navigate to KozmosPOIActionState(message = "No route from here")))
            "under a restriction" -> Place(place.copy(accessRestrictions = KozmosPOIAccessRestrictions.Present, accessRestrictionsLabel = "Boarding pass needed"))
            else -> Place(place.copy(media = listOf(KozmosPOIMediaPresentation("1", "https://example.com/1.png", "The counter"))))
        }
    },
    PlacePart(
        "POIMediaGallery arrow", icon = KozmosPartMarks.ChevronForward, box = { drawnButton(if (state == "disabled") "Previous image" else "Next image") },
        mark = { drawnButton(if (state == "disabled") "Previous image" else "Next image")?.let { drawnIn(it.deflate(8f), drawing.at(it.left + 5f, it.center.y)) } },
        measures = { mapOf("apart" to steps(listOf("Previous image", "Next image").map { drawnButton(it)!! }, ::between)) }
    ) {
        KozmosPOIMediaGallery(
            listOf(KozmosPOIMediaPresentation("1", "https://example.com/1.png", "The counter"), KozmosPOIMediaPresentation("2", "https://example.com/2.png", "The oven")),
            "Photos", { current, total -> "Image $current of $total" }
        )
    }
)

// Results.

private val result = KozmosPOIResultPresentation(place.id, 1, floorId = place.floorId)

@Composable private fun Result(state: String, poi: KozmosPOIPresentation = place.copy(categoryLabel = "Food & drink"), more: KozmosPOIResultPresentation = result) = KozmosPOIResultCard(
    poi, more.copy(available = if (state == "unavailable") false else null, featured = state.startsWith("featured"), selected = more.selected || state.endsWith("chosen")), {}, tag,
    presentationStyle = if (state.startsWith("older")) KozmosPOIResultPresentationStyle.Legacy else KozmosPOIResultPresentationStyle.Sdk,
    onAction = if (state == "disabled") null else { { _, _ -> } }
)

private val results = listOf("Quay Bakery", "Harbour Coffee", "Tessel Shoes").mapIndexed { index, name ->
    KozmosPOIResultListItem(place.copy(id = name, name = name, categoryLabel = "Food & drink"), result.copy(poiId = name, resultIndex = index + 1))
}

@Composable private fun Group(open: Boolean, all: Boolean = false) = KozmosPOIResultGroup(results, {}, tag, label = "Food, 3 results", collapsedCount = if (all) 3 else 1, defaultExpanded = open)

private val resultsAction: ListDrawing.() -> Rect? = { drawnButton("Details") }
private val resultsLine: ListDrawing.() -> Rect? = { card().center.x.let { x -> edged(Rect(x - 3f, words("Level 1").bottom, x + 3f, resultsAction()!!.top - 1f)) } }

private val moreRow: ListDrawing.() -> Rect? = {
    val words = words(if (state == "open") "Hide" else "Show 2 more")
    val x = card().let { if (rtl) it.right - 12f else it.left + 6f }
    drawnIn(Rect(x, words.top - 20f, x + 6f, words.top), Subtle)?.let { edged(it.inflate(1.2f)) }?.let { Rect(card().left + 0.4f, it.top, card().right - 0.4f, card().bottom) }
}

private val resultParts = listOf(
    PlacePart("POIResultCard", box = part, words = { "Quay Bakery" }, measures = {
        val name = words("Quay Bakery")
        if (state.startsWith("older")) {
            // The theme's line, from its outer edge in, past the one that is the card's own edge.
            val y = part()!!.center.y
            val line = generateSequence(part()!!.left + TableStep) { it + TableStep }.takeWhile { DrawnPixels.matches(drawing.at(it, y), role(Theme600), 90) }.count() * TableStep
            mapOf("edgeInside" to (if (rtl) line else line) - 1f)
        } else if (state == "rest") mapOf("start" to startOf(card(), name), "top" to name.top - card().top) else emptyMap()
    }) { Result(it) },
    PlacePart("POIResultCard category", words = { "Food & drink" }) { Result(it) },
    PlacePart("POIResultCard place", words = { "Unit 114" }, measures = {
        mapOf("parts" to drawing.tree.unmerged.first { node -> node.textLayout != null && node.texts.any { "Unit 114" in it } }.texts.first().split(" · ").size.toFloat())
    }) { Result(it, more = result.copy(unitLabel = "Unit 114")) },
    PlacePart("POIResultCard status", words = { "Open" }, measures = { mapOf("over" to words("Open").top - words("Level 1").bottom) }) {
        Result(it, place.copy(availability = KozmosPOIAvailability.Open, availabilityLabel = "Open"))
    },
    PlacePart("POIResultCard chip", box = { chip("Step-free", 11f) }, words = { "Step-free" }, measures = { mapOf("apart" to steps(listOf("Step-free", "Vegan").map { chip(it, 11f)!! }, ::between)) }) {
        Result(it, place.copy(services = listOf(
            KozmosPOIServicePresentation("a", "Step-free", kind = KozmosPOIAttributeKind.Accessibility), KozmosPOIServicePresentation("b", "Vegan", kind = KozmosPOIAttributeKind.Dietary)
        )))
    },
    PlacePart("POIResultCard logo", box = { drawing.tree.unmerged.firstOrNull { it.description == "Quay" }?.let(drawing::boxOf) }) { Result(it, place.copy(logo = KozmosPOILogoPresentation("https://example.com/quay.png", "Quay"))) },
    PlacePart("POIResultCard action", box = resultsAction, words = { "Details" }, measures = {
        val action = resultsAction()!!
        mapOf("over" to action.top - resultsLine()!!.bottom, "under" to card().bottom - action.bottom, "apart" to steps(listOf("Details", "Share").map { drawnButton(it)!! }, ::between))
    }) {
        Result(it, more = result.copy(selected = true, actions = listOf(
            KozmosPOIResultActionPresentation(KozmosPOIResultAction.Details, "Details"), KozmosPOIResultActionPresentation(KozmosPOIResultAction.Share, "Share")
        )))
    },
    PlacePart("POIResultGroup", box = part, measures = {
        val lines = results.zipWithNext { above, next ->
            val (from, to) = words(above.poi.name).bottom to words(next.poi.name).top
            card().center.x.let { x -> edged(Rect(x + 40f, from + 30f, x + 46f, to))?.height ?: 0f }
        }
        mapOf("lines" to if (lines.max() - lines.min() < 0.3f) lines.max() else Float.NaN)
    }) { Group(open = true, all = true) },
    PlacePart(
        "POIResultGroup more", box = moreRow, words = { if (it == "open") "Hide" else "Show 2 more" }, icon = KozmosPointrIcons.ChevronDown,
        mark = {
            val words = words(if (state == "open") "Hide" else "Show 2 more")
            val fill = drawing.at(card().center.x, words.top - 4f)
            drawnIn(if (rtl) Rect(card().left + 6f, words.top - 2f, words.left - 1f, words.bottom + 2f) else Rect(words.right + 1f, words.top - 2f, card().right - 6f, words.bottom + 2f), fill)
        }
    ) { Group(it == "open") },
    PlacePart("POIResultList", measures = {
        val cards = results.map { item -> checkNotNull(edged(words(item.poi.name).let { Rect(room.center.x + 20f, it.top - 14f, room.center.x + 60f, it.bottom + 62f) })) }
        mapOf("over" to cards[0].top - part()!!.top, "apart" to steps(cards, below))
    }) { KozmosPOIResultList(results, "3 places", {}, tag) },
    PlacePart("POIResultList empty", box = { edged(room) }, measures = { mapOf("over" to edged(room)!!.top - part()!!.top) }) {
        KozmosPOIResultList(emptyList(), "No places", {}, tag, emptyState = { KozmosEmptyState("No places found", "Try another word.") })
    }
)

// A saved place, and the shell with its panels.

@Composable private fun Saved(state: String) = KozmosSaveLocationCard(
    tag, title = "My car", isSaved = state == "saved", onSaveToggle = {}, onRouteToLocation = {}, onEditNote = {}
)

private val savedActions: ListDrawing.() -> List<Rect> = {
    (if (state == "saved") listOf("Remove Location", "Guide Me") else listOf("Save Location")).map { drawnButton(it)!! }
}

/** All that is drawn of the disc, its ring of 1 with it, and part of a pixel past that at either end. */
private val discDrawn: ListDrawing.() -> Rect = { card().let { inside -> edged(if (rtl) Rect(words("My car").right + 4f, inside.top + 8f, inside.right - 8f, inside.top + 72f) else Rect(inside.left + 8f, inside.top + 8f, words("My car").left - 4f, inside.top + 72f))!! } }
private val discsRing: ListDrawing.() -> Float = {
    val all = discDrawn()
    val fill = role(if (state == "saved") Theme500 else "primitives-colors-background-0")
    generateSequence(all.left + 0.05f) { it + TableStep }.takeWhile { !DrawnPixels.matches(drawing.at(it, all.center.y), fill, 3) }.count() * TableStep
}

private val shell = listOf(
    PlacePart("SaveLocationCard", box = part, words = { "My car" }, measures = {
        val (disc, actions) = discDrawn() to savedActions()
        val header = disc.center.let { Rect(it.x - 24f, it.y - 24f, it.x + 24f, it.y + 24f) }
        mapOf(
            "start" to startOf(card(), header), "toActions" to actions[0].top - maxOf(header.bottom, words("Remember").bottom),
            "bottom" to card().bottom - actions[0].bottom, "rows" to actions.map { Math.round(it.top) }.distinct().size.toFloat()
        )
    }) { Saved(it) },
    PlacePart(
        "SaveLocationCard disc", box = { discDrawn().deflate(1.1f) }, measures = { mapOf("ring" to discsRing()) }, icon = KozmosPointrIcons.Car01,
        mark = { discDrawn().center.let { drawnIn(Rect(it.x - 13f, it.y - 13f, it.x + 13f, it.y + 13f), drawing.at(it.x - 15f, it.y)) } }
    ) { Saved(it) },
    PlacePart("AdaptiveMapShell sheet", box = { shellsPanel() }, zoom = PixelsWhole, later = { it == "at its tallest" }, measures = {
        val (all, sheet) = tagged("shell")!! to shellsPanel()
        when (state) {
            "at its tallest" -> mapOf("overLogo" to sheet.top - all.top - drawing.tree.unmerged.first { it.tag == "logo" }.let(drawing::boxOf).height)
            "with a place" -> mapOf("taller" to sheet.inside.height - part()!!.height)
            else -> mapOf("start" to startOf(all, sheet), "end" to endOf(all, sheet))
        }
    }) {
        InShell(
            detents = listOf(KozmosMapPanelDetent.Content, KozmosMapPanelDetent.Medium, KozmosMapPanelDetent.Large),
            width = if (it == "at its tallest") 328 else 370,
            height = if (it == "at its tallest") 360 else 460,
            detent = when (it) {
                "at its tallest" -> KozmosMapPanelDetent.Large
                "with a place" -> KozmosMapPanelDetent.Content
                else -> KozmosMapPanelDetent.Medium
            },
            attribution = if (it == "at its tallest") { { KozmosMapAttribution(emptyList(), Modifier.testTag("logo"), showCredits = false) } } else null
        ) { Place(presentation = KozmosPOIDetailPanelPresentation.Sheet) }
    },
    PlacePart("AdaptiveMapShell side panel", box = { shellsPanel() }, zoom = PixelsWhole, measures = {
        mapOf("start" to startOf(tagged("shell")!!, shellsPanel()), "top" to shellsPanel().top - tagged("shell")!!.top)
    }) { InShell(side = true) { Place(presentation = KozmosPOIDetailPanelPresentation.Sheet) } },
    PlacePart("AdaptiveMapShell top bar", zoom = PixelsWhole, measures = {
        mapOf("start" to startOf(tagged("shell")!!, tagged("bar")!!), "end" to endOf(tagged("shell")!!, tagged("bar")!!))
    }) { InShell(topBar = { Box(Modifier.fillMaxWidth().height(40.dp).testTag("bar")) }) { Place(presentation = KozmosPOIDetailPanelPresentation.Sheet) } },
    PlacePart("RouteSetupPanel close", box = { drawnButton("Close route setup") }, zoom = PixelsWhole, measures = { inTheCorner("Close route setup") }) {
        InShell(it == "in a side panel") { Padded { KozmosRouteSetupPanel(true, {}, {}) { Text("From the main entrance") } } }
    },
    PlacePart("RouteSummary End", box = { drawnButton("End") }, zoom = PixelsWhole, measures = { inTheCorner("End") }) {
        InShell(it == "in a side panel") { Padded { KozmosRouteSummary("Quay Bakery", "6 min", "420 m", {}) } }
    }
)

/** Every part of the table, drawn. */
internal val placeTableParts: List<PlacePart> = categories + pins + furniture + placeCard + resultParts + shell
