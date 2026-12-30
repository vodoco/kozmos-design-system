package com.kozmos.components.looks

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawPart
import kotlin.math.abs
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * Lists, notices and navigation as `scripts/component-looks/lists.json` says
 * they look: the one table the web, the iPhone and Android are held to, as
 * [KozmosControlTableTest] holds the controls to theirs. Each part is drawn
 * and read back in light, in dark and right to left, and once more with every
 * token in a colour of its own.
 */
class KozmosListTableTest {
    private val frames = KeptFrames()

    /** A window 360 by 400, a phone's width: a frame is made 1000 tall at most, so a taller one is read more coarsely. */
    @get:Rule val paparazzi = Paparazzi(deviceConfig = DeviceConfig.NEXUS_5.copy(screenHeight = 1200), snapshotHandler = frames.handler)

    private val table = KozmosListTable.rows

    @Test fun everyListIsTheTablesInLight() = held(dark = false, rtl = false)

    @Test fun everyListIsTheTablesInDarkAndRightToLeft() = held(dark = true, rtl = true)

    @Test fun everyListTakesItsColoursFromTheTablesRoles() = RoleColours.painted {
        val roles = paparazzi.rolesDrawn(frames, dark = false)
        assertEquals("tokens told apart", roles.size, roles.values.toSet().size)
        held(dark = false, rtl = false)
    }

    /** Every row of the table is drawn here: a part added to it is not passed over. */
    @Test fun everyRowOfTheTableIsHeld() {
        val drawn = listTableParts.map { it.name }
        assertEquals("rows no part here draws", emptyList<String>(), table.keys.filter { it.substringBeforeLast(": ") !in drawn })
        assertEquals("parts the table does not have", emptyList<String>(), drawn.filter { name -> table.keys.none { it.substringBeforeLast(": ") == name } })
        assertEquals("parts drawn twice", drawn.toSet().size, drawn.size)
    }

    private fun held(dark: Boolean, rtl: Boolean) {
        val roles = paparazzi.rolesDrawn(frames, dark)
        val wrong = mutableListOf<String>()
        for (part in listTableParts) for ((row, look) in table) {
            if (row.substringBeforeLast(": ") != part.name) continue
            val state = row.substringAfterLast(": ")
            val drawing = paparazzi.drawPart(frames, dark, zoom = 1f) {
                CompositionLocalProvider(LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr) {
                    Box(Modifier.fillMaxWidth().testTag(Whole)) { part.draw(state) }
                }
            }
            val found = runCatching { unlike(ListDrawing(drawing, state, rtl) { roles.getValue(it) }, part, look, roles) }
            wrong += found.getOrElse { listOf(it.toString()) }.map { "$row: $it" }
        }
        assertEquals("${wrong.size} things of ${table.size} rows", "", wrong.joinToString("\n"))
    }

    /** What of [look] is not drawn, in words. */
    private fun unlike(at: ListDrawing, part: ListPart, look: ListLook, roles: Map<String, Int>): List<String> {
        val drawing = at.drawing
        val state = at.state
        val wrong = mutableListOf<String>()
        fun compare(what: String, got: Any?, want: Any?) {
            if (got != want) wrong += "$what $got, not $want"
        }
        fun near(what: String, got: Float, want: Float, by: Float = 0.6f) {
            // Not `>`, which NaN never is.
            if (!(abs(got - want) <= by)) wrong += "$what ${(got * 10).toInt() / 10f}, not $want"
        }
        fun colour(what: String, got: Int, role: String) {
            if (DrawnPixels.matches(got, roles.getValue(role), 4)) return
            val named = roles.entries.filter { DrawnPixels.matches(got, it.value, 1) }.map { it.key }
            wrong += "$what ${DrawnPixels.hex(got)}${if (named.isEmpty() || named.size > 6) "" else " $named"}, not ${DrawnPixels.hex(roles.getValue(role))} $role"
        }

        val box = part.box(at)
        if (box == null && (look.width ?: look.height ?: look.corner ?: look.fill ?: look.edge) != null) wrong += "its box is not found"
        val fill = box?.let { drawing.commonest(it.deflate(minOf(3.5f, it.height / 4, it.width / 4))) } ?: drawing.page
        if (box != null) {
            look.width?.let { near("width", box.width, if (it == Room) at.room.width else it) }
            look.height?.let { near("height", box.height, it) }
            look.fill?.let { colour("fill", fill, it) }
            look.corner?.let { corner -> drawing.radius(box, atTheRight = false)?.let { near("corner", it, corner, 2.4f) } }
            if (look.round) compare("round", at.endsRound(box), true)
            look.edge?.let { edge ->
                colour("edge", drawing.ink(Rect(box.left, box.center.y - 6f, box.left + edge.width, box.center.y + 6f), roles.getValue(checkNotNull(edge.role))), edge.role)
                near("fill inside its edge", apart(drawing.at(box.left + edge.width + 0.7f, box.center.y), fill).toFloat(), 0f, 12f)
            }
        }

        if (look.words != null || look.type != null) {
            val (place, node) = part.words(state)?.let(at::wordsOf) ?: return wrong + "words not found"
            look.words?.let { colour("words", drawing.farthest(place, drawing.commonest(place)), it) }
            look.type?.let { type ->
                val style = node.textLayout!!.layoutInput.style
                compare("size", style.fontSize.value, type.size)
                compare("line height", style.lineHeight.value, type.line)
                compare("weight", style.fontWeight?.weight, type.weight)
                compare("spacing", style.letterSpacing.value, 0f)
                near("a line's own height", place.height, type.line)
            }
        }
        if (look.mark != null || look.markSize != null) {
            val mark = part.mark(at)
            if (mark == null) wrong += "mark not found" else {
                look.mark?.let { colour("mark", drawing.farthest(mark, drawing.at(mark.left - 1f, mark.top - 1f)), it) }
                look.markSize?.let { near("mark's size", mark.width, part.icon?.let { icon -> drawnWidth(icon, it) } ?: it) }
            }
        }
        if (look.measures.isNotEmpty()) {
            val got = part.measures(at)
            compare("measures read", got.keys, look.measures.keys)
            look.measures.forEach { (name, want) -> near(name, got[name] ?: Float.NaN, want) }
        }
        return wrong
    }

    /**
     * Whether [box]'s first end is round: there its side is much fainter than
     * its middle is, and half way along it no fainter. Read as shares of ink,
     * since the frame's own pixels cut a line 2 thick anywhere.
     */
    private fun ListDrawing.endsRound(box: Rect): Boolean {
        val tall = box.height > box.width
        fun ink(along: Float, across: Float) =
            apart(if (tall) drawing.at(box.left + across, box.top + along) else drawing.at(box.left + along, box.top + across), drawing.page).toFloat()
        val (half, middle) = maxOf(box.width, box.height) / 2 to minOf(box.width, box.height) / 2
        // The first pixel of the frame each way: a point is read to its nearest.
        val first = 0.05f
        return ink(first, first) / ink(half, first) < 0.6f * ink(first, middle) / ink(half, middle)
    }

    private val icons = mutableMapOf<Pair<ImageVector, Float>, Float>()

    /** How wide [icon] draws in a box [size] wide: an icon leaves some of its box empty. */
    private fun drawnWidth(icon: ImageVector, size: Float): Float = icons.getOrPut(icon to size) {
        checkNotNull(paparazzi.drawPart(frames, zoom = 1f) { Icon(icon, contentDescription = null, Modifier.size(size.dp)) }.extent()).width
    }
}
