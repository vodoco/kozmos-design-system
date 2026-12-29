package com.kozmos.components.looks

import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.drawPart
import com.kozmos.components.icon.KozmosIcon
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.splitbutton.KozmosSplitButtonMenuRows
import com.kozmos.components.splitbutton.KozmosSplitContextMenuItem
import com.kozmos.tokens.KozmosThemeTokens
import kotlin.math.abs
import kotlin.math.sqrt
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * Every control and field as `scripts/component-looks/controls.json` says it
 * looks when it is disabled, read-only or in error (decisions 301, 310 and
 * 311): the one table the web, the iPhone and Android are held to. Each part
 * is drawn and read back pixel by pixel, in light, in dark, and once more
 * with every token in a colour of its own, so a part that draws the right
 * grey from the wrong token fails too.
 *
 * A row that nothing here draws fails [everyRowOfTheTableIsHeld], so a part
 * added to the table is a part to add to [controlTableParts], or a reason to
 * write in [notDrawnHere].
 */
class KozmosControlTableTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val table = KozmosControlTable.rows

    /** The rows Compose has no such state to draw for, each with why. */
    private val notDrawnHere = mapOf(
        "FileUpload: disabled" to "Compose's file field takes no `enabled` (GAP-425)",
        "SegmentedControl one segment: disabled" to "Compose's segments are words, disabled together or not at all",
        "ToggleButton: disabled" to "Compose's toggle button takes no `enabled`",
        "ToggleButton: disabled-on" to "Compose's toggle button takes no `enabled`",
        "Tabs tab: disabled" to "Compose's tab takes no `enabled`",
        "Menu item: disabled" to "a menu's item takes no `enabled`; a split button's does: aSplitButtonsDisabledItemIsTheTables",
        "Menu shortcut: disabled" to "a menu on a phone draws no shortcut",
        "Toast action: disabled" to "a toast's action is there to be pressed: Compose's takes no `enabled`",
        "Calendar month button: rest" to WAITS,
        "Calendar month button: disabled" to WAITS,
        "Calendar month button at its limit: disabled" to WAITS,
        "DateRangePicker month button at its limit: disabled" to WAITS
    )

    /** What of a row is drawn another way here, each with why. */
    private val otherwiseHere = mapOf(
        "LocationPin featured: disabled (mark)" to "the tile holds the place's logo, a picture, drawn at half: an icon in its place is at half too"
    )

    @Test fun everyRowOfTheTableIsHeld() {
        val parts = controlTableParts.map { it.name }
        assertEquals("parts drawn here twice", parts.distinct(), parts)
        assertEquals("rows no part is held to", emptyList<String>(), table.keys.filter { it.substringBeforeLast(": ") !in parts && it !in notDrawnHere })
        assertEquals("parts here that the table does not have", emptyList<String>(), parts.filter { part -> table.keys.none { it.substringBeforeLast(": ") == part } })
        assertEquals("reasons for rows the table does not have", emptyList<String>(), (notDrawnHere.keys + otherwiseHere.keys).filter { it.substringBefore(" (") !in table })
    }

    @Test fun everyControlIsTheTablesInLight() = held(dark = false)

    @Test fun everyControlIsTheTablesInDark() = held(dark = true)

    @Test fun everyControlTakesItsColoursFromTheTablesRoles() = RoleColours.painted {
        val (light, dark) = palette(dark = false) to palette(dark = true)
        assertEquals("tokens told apart", light.size, light.values.toSet().size)
        assertEquals("the light palette alone is painted", true, light != dark)
        held(dark = false)
    }

    @Test fun aSplitButtonsDisabledItemIsTheTables() = RoleColours.painted {
        val roles = palette(dark = false)
        for ((enabled, row) in listOf(true to "Menu item: rest", false to "Menu item: disabled")) {
            val drawing = paparazzi.drawPart(frames, zoom = 1f) {
                Column { KozmosSplitButtonMenuRows(listOf(KozmosSplitContextMenuItem("Save draft", { KozmosIcon("marker-pin-01") }, enabled) {}), close = {}) }
            }
            val words = drawing.boxOf(drawing.tree.unmerged.first { "Save draft" in it.texts })
            val want = roles.getValue(checkNotNull(table.getValue(row).words))
            assertEquals("$row: words", DrawnPixels.hex(want), DrawnPixels.hex(drawing.farthest(words, drawing.page)))
            if (!enabled) assertEquals("$row: icon", DrawnPixels.hex(want), DrawnPixels.hex(drawing.farthest(Rect(0f, words.top - 8, words.left - 4, words.bottom + 8), drawing.page)))
        }
    }

    private fun held(dark: Boolean) {
        val roles = palette(dark)
        val wrong = mutableListOf<String>()
        for (part in controlTableParts) for ((row, look) in table) {
            if (row.substringBeforeLast(": ") != part.name || row in notDrawnHere) continue
            val state = ControlState(row.substringAfterLast(": "))
            val drawing = ControlDrawing(paparazzi.drawPart(frames, dark, part.zoom) { part.draw(state) }, state) { roles.getValue(it) }
            wrong += unlike(drawing, part, look, roles).filter { "$row (${it.substringBefore(' ')})" !in otherwiseHere }.map { "$row: $it" }
        }
        assertEquals("${wrong.size} things of ${table.size} rows", "", wrong.joinToString("\n"))
    }

    /** What of [look] is not drawn, in words. */
    private fun unlike(at: ControlDrawing, part: ControlPart, look: ControlLook, roles: Map<String, Int>): List<String> {
        val drawing = at.drawing
        val wrong = mutableListOf<String>()
        fun colour(what: String, got: Int, role: String) {
            if (!DrawnPixels.matches(got, roles.getValue(role), 4)) {
                val named = roles.entries.filter { DrawnPixels.matches(got, it.value, 1) }.map { it.key }
                wrong += "$what ${DrawnPixels.hex(got)}${if (named.isEmpty() || named.size > 6) "" else " $named"}, not ${DrawnPixels.hex(roles.getValue(role))} $role"
            }
        }
        val ring = if (part.ringed && at.state.error) 1f else 0f
        val box = part.box(at)?.deflate(ring) ?: return listOf("box not found in ${drawing.extent()}")
        fun near(what: String, got: Float, want: Float, by: Float) {
            if (abs(got - want) > by) wrong += "$what ${(got * 10).toInt() / 10f}, not $want"
        }
        look.height?.let { near("height", box.height, it, 0.7f) }
        val fill = drawing.commonest(box.deflate(minOf(3.5f, box.height / 4)))
        look.fill?.let { colour("fill", fill, it) }
        look.edge?.takeIf { it.width > 0 }?.let { edge ->
            // The line at the part's start, half way down, from the outside in.
            val line = drawing.along(box.left - 1f - ring, box.left + 6f, box.center.y)
            val inked = line.dropWhile { DrawnPixels.matches(it, drawing.at(box.left - 1.5f - ring, box.center.y), 6) }
            val role = edge.role
            if (role != null) colour("edge", drawing.ink(Rect(box.left, box.center.y - 0.5f, box.left + edge.width, box.center.y + 0.5f), roles.getValue(role)), role)
            val drawn = role?.let { roles.getValue(it) } ?: inked.first()
            // Half way from the line's colour to the fill's is the line's end.
            val like = (listOf(16, 8, 0).maxOf { abs((drawn shr it and 0xFF) - (fill shr it and 0xFF)) } / 2).coerceIn(2, 40)
            if (role == null || !DrawnPixels.matches(drawn, fill, 2)) near("edge", inked.takeWhile { DrawnPixels.matches(it, drawn, like) }.size * STEP - ring, edge.width, 0.5f)
        }
        // Words or a mark beside the part stand on the page, not on its fill.
        fun ground(of: Rect) = if (box.overlaps(of)) fill else drawing.page
        val radius = if (look.round) box.height / 2 else look.corner
        if (radius != null) drawing.radius(box.inflate(ring), part.cornerAtTheRight)?.let { near("corner", it - ring, radius, if (radius < 8) 2f else 2.4f) }
        look.words?.let { role ->
            val words = part.words(at, box)
            if (words == null) wrong += "words not found" else colour("words", drawing.farthest(words, ground(words)), role)
        }
        look.mark?.let { role ->
            val mark = part.mark(at, box)
            if (mark == null) wrong += "mark not found" else colour("mark", drawing.farthest(mark, ground(mark)), role)
        }
        look.apart?.let { want ->
            val yellow = roles.getValue(checkNotNull(look.mark))
            val stars = drawing.columns { DrawnPixels.matches(it, yellow, 6) }
            near("apart", if (stars.size < 2) 0f else stars[1] - stars[0], want, 0.7f)
        }
        return wrong
    }

    /** The colours of the points from [from] to [to], [STEP] apart. */
    private fun PartDrawing.along(from: Float, to: Float, y: Float): List<Int> =
        generateSequence(from) { it + STEP }.takeWhile { it < to }.map { at(it, y) }.toList()

    private fun PartDrawing.each(within: Rect, see: (Int) -> Unit) {
        val box = within.intersect(sheet)
        var y = box.top + STEP
        while (y < box.bottom) {
            var x = box.left + STEP
            while (x < box.right) {
                see(at(x, y))
                x += 2 * STEP
            }
            y += 2 * STEP
        }
    }

    /** The colour most of [box] is in: what a part is filled with, whatever is drawn on it. */
    private fun PartDrawing.commonest(box: Rect): Int {
        val seen = HashMap<Int, Int>()
        each(box) { seen.merge(it, 1, Int::plus) }
        return seen.maxByOrNull { it.value }?.key ?: page
    }

    /** The colour in [box] least like [fill]: the ink itself, where a letter's edges are mixed with what is under them. */
    private fun PartDrawing.farthest(box: Rect, fill: Int): Int {
        var far = fill
        each(box) { if (apart(it, fill) > apart(far, fill)) far = it }
        return far
    }

    /** The colour in [box] most like [wanted]. */
    private fun PartDrawing.ink(box: Rect, wanted: Int): Int {
        var near: Int? = null
        each(box) { if (near == null || apart(it, wanted) < apart(near!!, wanted)) near = it }
        return near ?: page
    }

    private fun apart(a: Int, b: Int): Int = listOf(16, 8, 0).sumOf { abs((a shr it and 0xFF) - (b shr it and 0xFF)) }

    /**
     * The radius of [box]'s corner, from how far down its diagonal the part
     * begins; null where nothing is seen to begin: a part in its page's own
     * colour, with no line, has no corner to see.
     */
    private fun PartDrawing.radius(box: Rect, atTheRight: Boolean): Float? {
        fun down(by: Float) = at(if (atTheRight) box.right - by else box.left + by, box.top + by)
        val outside = down(0.4f)
        val begins = generateSequence(0.4f) { it + STEP / 2 }.takeWhile { it < box.height * 0.3f }
            .firstOrNull { apart(down(it), outside) > 24 } ?: return null
        return begins / (1 - 1 / sqrt(2f))
    }

    /** The middle of each run of columns that has [counts] in it. */
    private fun PartDrawing.columns(counts: (Int) -> Boolean): List<Float> {
        val all = extent(counts = counts) ?: return emptyList()
        val runs = mutableListOf<Pair<Float, Float>>()
        var x = all.left + STEP
        var start: Float? = null
        while (x < all.right + 2) {
            val drawn = x < all.right && generateSequence(all.top) { it + STEP }.takeWhile { it < all.bottom }.any { counts(at(x, it)) }
            if (drawn && start == null) start = x
            if (!drawn && start != null) {
                runs += start!! to x
                start = null
            }
            x += STEP
        }
        return runs.map { (it.first + it.second) / 2 }
    }

    /** What each token the table names is in this theme. */
    private fun palette(dark: Boolean): Map<String, Int> {
        val read = mutableMapOf<String, Int>()
        paparazzi.drawPart(frames, dark) { roleReaders.forEach { (role, colour) -> read[role] = colour().toArgb() } }
        return read
    }

    private companion object {
        const val STEP = 0.125f
        const val WAITS = "the month's arrows wait for a ruling of their own"
    }
}

private val roleReaders: Map<String, @Composable () -> Color> = mapOf(
    "primitives-colors-background-0" to { KozmosThemeTokens.primitivesColorsBackground0 },
    "primitives-colors-background-50" to { KozmosThemeTokens.primitivesColorsBackground50 },
    "primitives-colors-background-100" to { KozmosThemeTokens.primitivesColorsBackground100 },
    "primitives-colors-background-200" to { KozmosThemeTokens.primitivesColorsBackground200 },
    "primitives-colors-foreground-0" to { KozmosThemeTokens.primitivesColorsForeground0 },
    "primitives-colors-foreground-400" to { KozmosThemeTokens.primitivesColorsForeground400 },
    "primitives-colors-foreground-500" to { KozmosThemeTokens.primitivesColorsForeground500 },
    "primitives-colors-theme-600" to { KozmosThemeTokens.primitivesColorsTheme600 },
    "primitives-colors-emotional-danger-600" to { KozmosThemeTokens.primitivesColorsEmotionalDanger600 },
    "semantics-border-input" to { KozmosThemeTokens.semanticsBorderInput },
    "semantics-border-subtle" to { KozmosThemeTokens.semanticsBorderSubtle },
    "semantics-data-yellow" to { KozmosThemeTokens.semanticsDataYellow },
    "semantics-disabled-fill" to { KozmosThemeTokens.semanticsDisabledFill },
    "semantics-disabled-foreground" to { KozmosThemeTokens.semanticsDisabledForeground },
    "semantics-emotion-danger-text" to { KozmosThemeTokens.semanticsEmotionDangerText }
)
