package com.kozmos.components.looks

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.drawPart
import com.kozmos.components.elevation.TokenShadow
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.tokens.KozmosThemeTokens
import kotlin.math.abs
import kotlin.math.sqrt
import org.junit.Assert.assertEquals

/** Draws the parts of a table and reads each back against its rows: what [KozmosPlaceTableTest] and [KozmosRouteTableTest] share. */
internal class TableHold(private val paparazzi: Paparazzi, private val frames: KeptFrames) {
    /** Holds what [parts] draw to the [table]'s rows, in one theme and one reading direction; with [only] colours, not to its sizes. */
    fun held(parts: List<PlacePart>, table: Map<String, PlaceLook>, dark: Boolean, rtl: Boolean, only: String? = null) {
        val roles = paparazzi.rolesDrawn(frames, dark)
        val darkRoles = paparazzi.rolesDrawn(frames, dark = true)
        val wrong = mutableListOf<String>()
        val rows = parts.flatMap { part -> table.entries.filter { it.key.substringBeforeLast(": ") == part.name }.map { part to it } }
        // Those drawn by a window that lives on come last: a drawing of one
        // frame after one, in the same test, leaves Compose's own dispatcher
        // waiting for a frame, and the next class in the run gets none.
        for ((part, entry) in rows.sortedBy { (part, entry) -> entry.key.substringAfterLast(": ").let { part.press(it) != null || part.later(it) } }) {
            val (row, look) = entry
            val state = row.substringAfterLast(": ")
            val found = runCatching { (if (part.alwaysDark) darkRoles else roles).let { unlike(drawn(part, state, dark, rtl, it), part, look, it, only) } }
            wrong += found.getOrElse { listOf((it.cause ?: it).toString()) }.map { "$row: $it" }
        }
        assertEquals("${wrong.size} things of ${table.size} rows", "", wrong.joinToString("\n"))
    }

    private fun drawn(part: PlacePart, state: String, dark: Boolean, rtl: Boolean, roles: Map<String, Int>): ListDrawing {
        val words = part.press(state)
        if (words != null || part.later(state)) {
            // What a press opens, and what comes to rest, is drawn by a window that lives on.
            val read = paparazzi.drawOverlay(frames, dark, rtl, roles, open = {
                if (words != null) read().merged.first { it.click != null && it.texts.any { text -> text.startsWith(words) } }.click!!()
            }) { part.draw(state) }
            return ListDrawing(read.drawing, state, rtl) { roleIn(roles, it) }
        }
        val drawing = paparazzi.drawPart(frames, dark, zoom = part.zoom, ground = { part.ground ?: KozmosThemeTokens.primitivesColorsBackground0 }) {
            CompositionLocalProvider(
                LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr,
                // What moves for ever is still: a marker's pulse, a spinner.
                LocalKozmosAnimatorScale provides 0f
            ) { Box(Modifier.fillMaxWidth().testTag(Whole)) { part.draw(state) } }
        }
        return ListDrawing(drawing, state, rtl) { roleIn(roles, it) }
    }

    private val typesHeldInWords = rowsOf("text.json") { _, row -> ListType(row["size"] as Float, row["line"] as Float, (row["weight"] as Float).toInt()) }

    /** What of [look] is not drawn, in words; with colours [only], the sizes are read where the colours are the theme's. */
    private fun unlike(at: ListDrawing, part: PlacePart, look: PlaceLook, roles: Map<String, Int>, only: String?): List<String> {
        val drawing = at.drawing
        val state = at.state
        val wrong = mutableListOf<String>()
        fun compare(what: String, got: Any?, want: Any?) {
            if (got != want) wrong += "$what $got, not $want"
        }
        fun near(what: String, got: Float, want: Float, by: Float = 0.6f) {
            // Not `>`, which NaN never is.
            if (only == null && !(abs(got - want) <= by)) wrong += "$what ${if (got.isNaN()) "unread" else (got * 10).toInt() / 10f}, not $want"
        }
        fun colour(what: String, got: Int, role: String) {
            val want = roleIn(roles, role)
            if (DrawnPixels.matches(got, want, 4)) return
            val named = roles.entries.filter { DrawnPixels.matches(got, it.value, 1) }.map { it.key }
            wrong += "$what ${DrawnPixels.hex(got)}${if (named.isEmpty() || named.size > 6) "" else " $named"}, not ${DrawnPixels.hex(want)} $role"
        }

        val box = part.box(at)
        if (box == null && (look.width ?: look.height ?: look.corner ?: look.fill ?: look.edge) != null) wrong += "its box is not found"
        if (box != null) {
            val seen = part.seen(at, box)
            val fill = drawing.commonest(part.fillAt?.invoke(at, box) ?: seen.deflate(minOf(3.5f, seen.height / 4, seen.width / 4)))
            val room = part.roomIn(at) ?: (at.tagged("shell") ?: at.room).width
            look.width?.let { near("width", box.width, if (it == Room) room else it) }
            look.share?.let { near("width", box.width, it * room) }
            look.height?.let { near("height", box.height, it) }
            look.fill?.let { colour("fill", fill, it) }
            // With no fill and no edge of its own, a corner is not seen.
            if ("corner" !in part.unseen && (look.fill != null || look.edge != null)) look.corner?.let { corner ->
                val line = look.edge?.let { roleIn(roles, it.role) } ?: fill
                near("corner", corner(drawing, box, line) ?: corner, corner, 2.4f)
            }
            // By its ring, where it has one: its fill may be the ground's own.
            if (look.round && "corner" !in part.unseen) compare("round", at.endsRound(box.inflate(look.measures["ring"] ?: 0f), atTheRight = rtlStart(at, part)), true)
            look.edge?.let { edge ->
                for ((side, line) in sidesOf(box, seen, edge.width).filterKeys { part.sideIn(state) == null || it == part.sideIn(state) }) {
                    // Past the end of the window there is nothing to read.
                    if (!drawing.sheet.contains(line.center)) continue
                    if (edge.sides == null || side in edge.sides) {
                        colour("$side edge", drawing.ink(line.inflate(0.3f), roleIn(roles, edge.role)), edge.role)
                        val past = edge.width / 2 + 0.9f + (look.measures["edgeInside"] ?: 0f)
                        val inside = line.center.let { c -> Offset(c.x + inward(side).x * past, c.y + inward(side).y * past) }
                        near("fill inside its $side edge", apart(drawing.at(inside.x, inside.y), fill).toFloat(), 0f, 40f)
                    } else {
                        near("$side edge", apart(drawing.commonest(line), fill).toFloat(), 0f, 12f)
                    }
                }
            }
            // Of a round side, the outermost pixel is half the ground's: read just inside it.
            val sides = if (look.round) sidesOf(box.deflate(0.5f), seen, 0.5f, along = 1.5f) else sidesOf(box, seen, 1f)
            if (look.edgeless) for ((side, line) in sides) near("$side edge", apart(drawing.commonest(line.deflate(0.1f)), fill).toFloat(), 0f, 12f)
            if (only == null && "shadow" !in part.unseen) look.shadow?.let { wrong += shadow(drawing, box, it, look.corner ?: (box.height / 2), part.clear) }
        }

        val (piece, place) = part.unheard ?: (null to null)
        if (piece != null && place != null) {
            val drawn = place(at) ?: return wrong + "words not found"
            look.words?.let { colour("words", drawing.ink(drawn, roleIn(roles, it)), it) }
            look.type?.let { compare("the type of $piece in text.json", typesHeldInWords[piece], it) }
        } else if (look.words != null || look.type != null) {
            val (words, node) = part.words(state)?.let(at::wordsOf) ?: return wrong + "words not found"
            look.words?.let { colour("words", drawing.farthest(words, drawing.commonest(words)), it) }
            look.type?.let { type ->
                val style = node.textLayout!!.layoutInput.style
                compare("size", style.fontSize.value, type.size)
                compare("line height", style.lineHeight.value, type.line)
                compare("weight", style.fontWeight?.weight ?: 400, type.weight)
                compare("spacing", style.letterSpacing.value.takeUnless { it.isNaN() } ?: 0f, 0f)
                near("a line's own height", node.textLayout!!.run { size.height / layoutInput.density.density / lineCount }, type.line)
            }
        }
        if (look.mark != null || look.markSize != null) {
            val mark = part.mark(at)
            if (mark == null) wrong += "mark not found" else {
                look.mark?.let { colour("mark", drawing.ink(mark, roleIn(roles, it)), it) }
                look.markSize?.let { near("mark's size", mark.width, part.iconIn(at.state)?.let { icon -> drawnWidth(icon, it) } ?: it, by = 0.6f / part.zoom) }
            }
        }
        if (only == null && look.measures.isNotEmpty()) {
            val got = part.measures(at)
            look.measures.filterKeys { it !in part.unseen }.forEach { (name, want) -> near(name, got[name] ?: Float.NaN, want) }
        }
        return wrong
    }

    /**
     * The radius of [box]'s first corner, from how far down its diagonal its
     * [line] begins: what is before it is the shadow, or nothing. Null where
     * the line is not told from what is under it.
     */
    private fun corner(drawing: PartDrawing, box: Rect, line: Int): Float? {
        if (apart(line, drawing.page) < 24) return null
        val begins = generateSequence(0f) { it + TableStep / 2 }.takeWhile { it < box.height / 4 }
            .firstOrNull { by -> drawing.at(box.left + by, box.top + by).let { apart(it, line) < apart(it, drawing.page) } } ?: return null
        return begins / (1 - 1 / sqrt(2f))
    }

    /** The middle of each side of [box], as deep as its line and as far [along] it each way: of those the part of it that is [seen] reaches. */
    private fun sidesOf(box: Rect, seen: Rect, width: Float, along: Float = 6f): Map<String, Rect> {
        val (x, y) = minOf(along, seen.width / 6) to minOf(along, seen.height / 6)
        return mapOf(
            "left" to Rect(box.left, seen.center.y - y, box.left + width, seen.center.y + y),
            "right" to Rect(box.right - width, seen.center.y - y, box.right, seen.center.y + y),
            "top" to Rect(seen.center.x - x, box.top, seen.center.x + x, box.top + width),
            "bottom" to Rect(seen.center.x - x, box.bottom - width, seen.center.x + x, box.bottom)
        ).filterKeys { side ->
            when (side) {
                "left" -> seen.left <= box.left
                "right" -> seen.right >= box.right
                "top" -> seen.top <= box.top
                else -> seen.bottom >= box.bottom
            }
        }
    }

    private fun inward(side: String) = when (side) {
        "left" -> Offset(1f, 0f)
        "right" -> Offset(-1f, 0f)
        "top" -> Offset(0f, 1f)
        else -> Offset(0f, -1f)
    }

    /**
     * Whether [box]'s first end is round: there its side is much fainter than
     * its middle is, and half way along it no fainter. Read as shares of ink,
     * since the frame's own pixels cut a line 2 thick anywhere.
     */
    private fun ListDrawing.endsRound(box: Rect, atTheRight: Boolean): Boolean {
        fun at(along: Float, across: Float) = drawing.at(if (atTheRight) box.right - along else box.left + along, box.top + across)
        val outside = at(-1f, -1f)
        fun ink(along: Float, across: Float) = apart(at(along, across), outside).toFloat()
        // The first pixel of the frame each way: a point is read to its nearest.
        val first = if (atTheRight) 0.3f else 0.05f
        // A line in the colour of what is round it shows no shape.
        if (ink(first, box.height / 2) < 12f) return true
        return ink(first, first) / ink(box.width / 2, first) < 0.6f * ink(first, box.height / 2) / ink(box.width / 2, box.height / 2)
    }

    /** Where a part's start alone is seen, it is read there; any other is read at the left. */
    private fun rtlStart(at: ListDrawing, part: PlacePart) = part.atItsStart && at.rtl

    /**
     * What of a shadow is drawn that should not be, or is not that should: read
     * under [box], no further than [clear], where something else stands. On a
     * light page: a black one shows none.
     */
    private fun shadow(drawing: PartDrawing, box: Rect, name: String, corner: Float, clear: Float): List<String> {
        val ground = drawing.at(box.right + 3f, box.center.y)
        if (name == "none") return listOf(1f, 2f).filter { !DrawnPixels.matches(drawing.at(box.center.x, box.bottom + it), ground, 1) }.map { "a shadow $it below it" }
        if (DrawnPixels.lightness(drawing.page) < 383) return emptyList()
        val token = TokenShadow.of(name.substringAfterLast('-').replaceFirstChar(Char::uppercase), dark = false)
        return listOf(2f, 6f, 12f).filter { it < clear }.mapNotNull { below ->
            val got = DrawnPixels.lightness(drawing.at(box.center.x, box.bottom + below)) / 3
            val want = token.grey(box.width / 2, drawing.middle(box.bottom + below) - box.top, box.width, box.height, corner)
            if (abs(got - want) <= 3) null else "its shadow $below below it $got, not $want"
        }
    }

    private val icons = mutableMapOf<Pair<ImageVector, Float>, Float>()

    /** How wide [icon] draws in a box [size] wide: an icon leaves some of its box empty. */
    private fun drawnWidth(icon: ImageVector, size: Float): Float = icons.getOrPut(icon to size) {
        checkNotNull(paparazzi.drawPart(frames, zoom = 1f) { Icon(icon, contentDescription = null, Modifier.size(size.dp)) }.extent()).width
    }
}
