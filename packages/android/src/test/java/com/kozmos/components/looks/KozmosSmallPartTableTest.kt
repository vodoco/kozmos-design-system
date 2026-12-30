package com.kozmos.components.looks

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.drawPart
import com.kozmos.components.elevation.TokenShadow
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.skeleton.SheenMillis
import com.kozmos.components.skeleton.sheen
import com.kozmos.tokens.KozmosThemeTokens
import kotlin.math.abs
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * Every small part as `scripts/component-looks/small-parts.json` says it
 * looks: the one table the web, the iPhone and Android are held to, as
 * [KozmosControlTableTest] holds the controls to theirs. Each part is drawn
 * and read back, in light, in dark, and once more with every token in a
 * colour of its own.
 */
class KozmosSmallPartTableTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val table = KozmosSmallPartTable.rows

    /** The rows Compose has no such part to draw for, each with why. */
    private val notDrawnHere = mapOf(
        "FloatingActionButton: large" to "Compose's floating button has two sizes, 56 and 48"
    )

    @Test fun everyRowOfTheTableIsHeld() {
        val parts = smallPartTableParts.map { it.name }
        assertEquals("parts drawn here twice", parts.distinct(), parts)
        assertEquals("rows no part is held to", emptyList<String>(), table.keys.filter { it.substringBeforeLast(": ") !in parts })
        assertEquals("parts here that the table does not have", emptyList<String>(), parts.filter { part -> table.keys.none { it.substringBeforeLast(": ") == part } })
        assertEquals("reasons for rows the table does not have", emptyList<String>(), notDrawnHere.keys.filter { it !in table })
    }

    @Test fun everySmallPartIsTheTablesInLight() = held(dark = false)

    @Test fun everySmallPartIsTheTablesInDark() = held(dark = true)

    @Test fun everySmallPartTakesItsColoursFromTheTablesRoles() = RoleColours.painted {
        val roles = paparazzi.rolesDrawn(frames, dark = false)
        assertEquals("tokens told apart", roles.size, roles.values.toSet().size)
        held(dark = false, shadows = false)
    }

    @Test fun aSkeletonsBandIsTheTables() {
        bands(dark = false)
        bands(dark = true)
        RoleColours.painted { bands(dark = false) }
        assertEquals("how long it takes to cross", table.values.firstNotNullOf { it.band }.seconds, SheenMillis / 1000f, 0f)
    }

    private fun held(dark: Boolean, shadows: Boolean = true) {
        val roles = paparazzi.rolesDrawn(frames, dark)
        val wrong = mutableListOf<String>()
        for (part in smallPartTableParts) for ((row, look) in table) {
            if (row.substringBeforeLast(": ") != part.name || row in notDrawnHere) continue
            val name = row.substringAfterLast(": ")
            val drawing = ControlDrawing(paparazzi.drawPart(frames, dark, part.zoom, { part.ground(name) }) { part.draw(name) }, ControlState(name)) { roles.getValue(it) }
            wrong += unlike(drawing, part, look, roles, dark, shadows).map { "$row: $it" }
        }
        assertEquals("${wrong.size} things of ${table.size} rows", "", wrong.joinToString("\n"))
    }

    /** What of [look] is not drawn, in words. */
    private fun unlike(at: ControlDrawing, part: SmallPart, look: SmallLook, roles: Map<String, Int>, dark: Boolean, shadows: Boolean): List<String> {
        val drawing = at.drawing
        val wrong = mutableListOf<String>()
        fun compare(what: String, got: Any?, want: Any?) {
            if (got != want) wrong += "$what $got, not $want"
        }
        fun near(what: String, got: Float, want: Float, by: Float = 0.6f) {
            if (abs(got - want) > by) wrong += "$what ${(got * 10).toInt() / 10f}, not $want"
        }
        fun colour(what: String, got: Int, role: String) = colour(what, got, roles.getValue(role), role, roles)?.let { wrong += it }

        if (look.rows != null) {
            val chips = drawing.tree.merged.filter { it.role == Role.Button }.map(drawing::boxOf)
            near("gap", chips[1].left - chips[0].right, checkNotNull(look.gap))
            val next = chips.firstOrNull { it.top > chips[0].top + 1 }
            if (next == null) wrong += "one row" else near("rows", next.top - chips[0].bottom, look.rows)
            return wrong
        }
        val box = part.box(at) ?: return listOf("box not found in ${drawing.extent()}")
        look.width?.let { near("width", box.width, if (it == Room) part.room.width else it) }
        look.height?.let { near("height", box.height, if (it == Room) part.room.height else it) }
        val fill = drawing.commonest(box.deflate(minOf(3.5f, box.height / 4, box.width / 4)))
        look.fill?.let { colour("fill", fill, it) }
        val radius = if (look.round) box.height / 2 else look.corner?.let { minOf(it, box.height / 2) }
        if (radius != null) drawing.radius(box, part.cornerAtTheRight)?.let { near("corner", it, radius, if (radius < 8) 2f else 2.4f) }
        val line = look.edge?.width ?: 0f
        look.edge?.let { edge ->
            val role = checkNotNull(edge.role)
            // Dashed or not: the colour most like the token's, all the way down its start.
            colour("edge", drawing.ink(Rect(box.left, box.center.y - 6f, box.left + edge.width, box.center.y + 6f), roles.getValue(role)), role)
            // Where it is drawn, it is as wide as the table says, and the fill begins there.
            colour("fill inside its edge", drawing.ink(Rect(box.left + edge.width + 0.25f, box.center.y - 6f, box.left + edge.width + 1f, box.center.y + 6f), fill), fill, "its fill", roles)?.let { wrong += it }
        }

        val words = part.words?.let(at::wordsOf)
        if (look.words != null || look.type != null) {
            if (words == null) return wrong + "words not found"
            val (place, node) = words
            look.words?.let { colour("words", drawing.farthest(place, fill), it) }
            look.type?.let { type ->
                val style = node.textLayout!!.layoutInput.style
                compare("size", style.fontSize.value, if (type.ofTheText) LinkTextSize else type.size)
                if (type.line != null || type.ofTheText) compare("line height", style.lineHeight.value, if (type.ofTheText) 28f else type.line)
                compare("weight", style.fontWeight?.weight, type.weight)
            }
            look.underline?.let { compare("underlined", drawing.underlined(place, fill), it) }
        }
        val mark = part.mark(at, box, fill)
        if (look.mark != null) {
            if (mark == null) wrong += "mark not found" else colour("mark", drawing.farthest(mark, fill), look.mark)
        }
        if (mark != null) look.markSize?.let { near("mark's size", mark.width, it) }
        look.side?.let { near("side", (if (look.mark != null) mark else words?.first)!!.left - box.left - line, it) }
        look.end?.let { near("end", box.right - line - words!!.first.right, it) }
        if (mark != null) look.gap?.let { near("gap", words!!.first.left - mark.right, it) }
        look.line?.let { seam ->
            val ink = roles.getValue(seam.role)
            colour("line", drawing.at(box.left - 0.5f, box.top + 10f), mixed(ink, fill, seam.strength), "${seam.role} at ${seam.strength}", roles)?.let { wrong += it }
            colour("fill before the line", drawing.at(box.left - 1.5f, box.top + 10f), fill, "the fill", roles)?.let { wrong += it }
        }
        if (look.shadow != null && shadows) wrong += shadow(drawing, box, look.shadow, dark)
        return wrong
    }

    private fun colour(what: String, got: Int, want: Int, name: String, roles: Map<String, Int>): String? {
        if (DrawnPixels.matches(got, want, 4)) return null
        val named = roles.entries.filter { DrawnPixels.matches(got, it.value, 1) }.map { it.key }
        return "$what ${DrawnPixels.hex(got)}${if (named.isEmpty() || named.size > 6) "" else " $named"}, not ${DrawnPixels.hex(want)} $name"
    }

    /** What of a shadow is drawn that should not be, or is not that should. On a light page: a black one shows none. */
    private fun shadow(drawing: PartDrawing, box: Rect, name: String, dark: Boolean): List<String> {
        // What it stands on, beside it: a chosen segment's is its track, which ends 3 below it.
        val ground = drawing.at(box.right + 3f, box.center.y)
        if (name == "none") {
            return listOf(1f, 2f).filter { !DrawnPixels.matches(drawing.at(box.center.x, box.bottom + it), ground, 1) }.map { "a shadow $it below it" }
        }
        if (dark) return emptyList()
        val token = TokenShadow.of(name.substringAfterLast('-').replaceFirstChar(Char::uppercase), dark)
        return listOf(2f, 6f, 12f).mapNotNull { below ->
            val got = DrawnPixels.lightness(drawing.at(box.center.x, box.bottom + below)) / 3
            val want = token.grey(box.width / 2, drawing.middle(box.bottom + below) - box.top, box.width, box.height, box.height / 2)
            if (abs(got - want) <= 3) null else "its shadow $below below it $got, not $want"
        }
    }

    /**
     * Whether one line runs under all of the words at [place], from the first
     * to the last and no further: not on through the gap before an icon.
     */
    private fun PartDrawing.underlined(place: Rect, fill: Int): Any {
        fun drawnAcross(y: Float, from: Float, to: Float) = generateSequence(from) { it + 0.5f }.takeWhile { it < to }.all { !DrawnPixels.matches(at(it, y), fill, 24) }
        val y = generateSequence(place.center.y) { it + TableStep }.takeWhile { it < place.bottom }.firstOrNull { drawnAcross(it, place.left + 0.5f, place.right - 0.5f) } ?: return false
        return if (DrawnPixels.matches(at(place.right + 1.5f, y), fill, 24)) true else "past its words"
    }

    /** [ink] at [strength] over [fill]. */
    private fun mixed(ink: Int, fill: Int, strength: Float): Int = listOf(16, 8, 0).fold(0xFF shl 24) { all, shift ->
        val (over, under) = (ink shr shift and 0xFF) to (fill shr shift and 0xFF)
        all or (Math.round(over * strength + under * (1 - strength)) shl shift)
    }

    /** A skeleton's band at the middle of its way, and early and late, in either reading direction. */
    private fun bands(dark: Boolean) {
        val roles = paparazzi.rolesDrawn(frames, dark)
        for ((row, look) in table) for (direction in LayoutDirection.entries) {
            val band = look.band ?: continue
            val (rest, light) = roles.getValue(checkNotNull(look.fill)) to roles.getValue(band.role)
            fun colours(phase: Float): List<Int> {
                val drawn = paparazzi.drawPart(frames, dark) {
                    CompositionLocalProvider(LocalLayoutDirection provides direction) {
                        Box(Modifier.size(100.dp, 16.dp).background(KozmosThemeTokens.primitivesColorsBackground200).sheen(phase))
                    }
                }
                return listOf(0.5f, 25f, 50f, 75f, 99.5f).map { drawn.at(it, 8f) }
            }
            fun shares(vararg share: Float) = share.map { mixed(light, rest, it) }
            for ((phase, want) in listOf(
                0f to shares(0f, 0f, 0f, 0f, 0f),
                0.25f to shares(1f, 0.5f, 0f, 0f, 0f),
                0.5f to shares(0f, 0.5f, 1f, 0.5f, 0f),
                0.75f to shares(0f, 0f, 0f, 0.5f, 1f),
                1f to shares(0f, 0f, 0f, 0f, 0f)
            )) {
                val got = colours(phase)
                val off = got.zip(want).any { (a, b) -> !DrawnPixels.matches(a, b, 5) }
                assertEquals("$row, dark $dark, $direction, at $phase", if (off) want.map(DrawnPixels::hex) else "", if (off) got.map(DrawnPixels::hex) else "")
            }
        }
    }
}
