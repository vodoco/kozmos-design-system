package com.kozmos.components.routinginputgroup

import android.os.SystemClock
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.ReadNode
import com.kozmos.components.drawPart
import com.kozmos.components.live
import com.kozmos.components.routesummary.KozmosRoutePresentation
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosThemeTokens
import kotlin.math.abs
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * Decision 345: a route's points as places, read off what is drawn, two pixels
 * to a dp, against React's recipe (`recipes/route-points.ts`): the marks and
 * their line, the fields, the buttons in them, and where each goes when the
 * text is large.
 */
class KozmosRoutePointFieldsLooksTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = Paparazzi(
        deviceConfig = DeviceConfig.NEXUS_5.copy(screenWidth = 1000, screenHeight = 1000, density = com.android.resources.Density.XHIGH, xdpi = 320, ydpi = 320),
        snapshotHandler = frames.handler
    )

    private class Colours(val theme: Int, val grey: Int, val line: Int, val edge: Int, val ink: Int)
    private class Drawn(val drawing: PartDrawing, val group: Rect, val colours: Colours, val rtl: Boolean) {
        fun box(node: ReadNode) = drawing.boxOf(node).translate(-group.left, -group.top)
        fun named(start: String) = drawing.tree.merged.filter { it.description?.startsWith(start) == true }.map { box(it) }
        val places = drawing.tree.merged.filter { it.collectionItem != null }.map { box(it) }
        /** What is drawn in [within], in the group's own dp; from its start, either way it is read. */
        fun ink(within: Rect, counts: ((Int) -> Boolean)? = null): Rect? {
            val at = within.translate(group.left, group.top)
            val found = if (counts == null) drawing.extent(at) else drawing.extent(at, counts)
            return found?.translate(-group.left, -group.top)
        }
        fun fromStart(box: Rect): Rect = if (rtl) Rect(group.width - box.right, box.top, group.width - box.left, box.bottom) else box
        fun at(x: Float, y: Float) = drawing.at(group.left + x, group.top + y)
    }

    private fun draw(
        route: HeldRoute, width: Int = 362, scale: Float = 1f, rtl: Boolean = false, dark: Boolean = false,
        content: @Composable (Modifier) -> Unit = { HeldRouteGroup(route, it, arabic = rtl) }
    ): Drawn {
        var colours: Colours? = null
        val drawing = paparazzi.drawPart(frames, dark, zoom = 1f) {
            colours = Colours(
                KozmosThemeTokens.primitivesColorsTheme600.toArgb(), KozmosThemeTokens.primitivesColorsForeground400.toArgb(),
                KozmosThemeTokens.semanticsBorderSubtle.toArgb(), KozmosThemeTokens.semanticsBorderInput.toArgb(), KozmosInk.Default.toArgb()
            )
            CompositionLocalProvider(
                LocalDensity provides Density(LocalDensity.current.density, scale),
                LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr
            ) { Box(Modifier.wrapContentHeight(Alignment.Top, unbounded = true).width(width.dp)) { content(Modifier.testTag("group")) } }
        }
        return Drawn(drawing, drawing.boxOf(drawing.tree.unmerged.single { it.tag == "group" }), checkNotNull(colours), rtl)
    }

    private val faults = mutableListOf<String>()
    private fun hold(what: String, want: Float, got: Float?, by: Float = 0.6f) { if (got == null || abs(got - want) > by) faults += "$what is $got, not $want" }
    private fun done() = assertEquals("", faults.joinToString("\n"))
    private fun like(colour: Int): (Int) -> Boolean = { com.kozmos.components.DrawnPixels.matches(it, colour, 24) }

    /** A circle of 14 for the start, one of 12 for a stop and a pin of 20 for the end, in a column of 24, on their own rows' middles. */
    @Test fun theMarksAreTheRecipes() {
        for (dark in listOf(false, true)) for (rtl in listOf(false, true)) with(draw(HeldRoute("coffee", "pharmacy"), dark = dark, rtl = rtl)) {
            val how = "${if (dark) "dark" else "light"} ${if (rtl) "rtl" else "ltr"}"
            hold("$how: the fields", 4f, places.size.toFloat())
            places.forEachIndexed { index, place ->
                val column = if (rtl) Rect(group.width - 24f, place.top + 13f, group.width, place.bottom - 13f) else Rect(0f, place.top + 13f, 24f, place.bottom - 13f)
                val mark = ink(column)?.let { fromStart(it) }
                val side = listOf(14f, 12f, 12f)
                if (index < 3) {
                    hold("$how: mark $index wide", side[index], mark?.width)
                    hold("$how: mark $index tall", side[index], mark?.height)
                    val ring = if (index == 0) colours.theme else colours.grey
                    hold("$how: mark $index from the start", 12f - side[index] / 2, mark?.left)
                    val x = if (rtl) group.width - 12f else 12f
                    if (!like(ring)(at(x, place.center.y - side[index] / 2 + 1.5f))) faults += "$how: mark $index's ring is not its colour"
                    if (!com.kozmos.components.DrawnPixels.matches(at(x, place.center.y), drawing.page, 6)) faults += "$how: mark $index is not hollow"
                    // 3 thick.
                    val thick = ink(Rect(x - 0.5f, place.center.y - 8f, x + 0.5f, place.center.y))?.height
                    hold("$how: mark $index's ring", 3f, thick)
                } else {
                    // The pin is 16 by 20 of its 24 in the 20 it is drawn at, and its line half outside them.
                    hold("$how: the pin tall", 18.3f, mark?.height, 1f)
                    hold("$how: the pin wide", 15f, mark?.width, 1f)
                    hold("$how: the pin's middle", 12f, mark?.center?.x)
                    hold("$how: the pin over its row's middle", 0f, mark?.let { it.center.y - place.center.y })
                    if (ink(column, like(colours.theme)) == null) faults += "$how: the pin is not the theme's"
                }
                hold("$how: field $index from the start", 37f, fromStart(place).left)
            }
        }
        done()
    }

    /** 2 wide, from 16 under one mark's middle to 16 over the next's, with no gap where the two rows meet. */
    @Test fun aLineJoinsOneMarkToTheNext() {
        for (scale in listOf(1f, 2f)) with(draw(HeldRoute("coffee"), scale = scale, width = 400)) {
            for (index in 0..1) {
                val (from, to) = places[index].center.y + 16f to places[index + 1].center.y - 16f
                val line = ink(Rect(6f, from - 3f, 18f, to + 3f))
                hold("line $index's top at $scale", from, line?.top)
                hold("line $index's foot at $scale", to, line?.bottom)
                hold("line $index's width at $scale", 2f, line?.width)
                hold("line $index's middle at $scale", 12f, line?.center?.x)
                var y = from + 2f
                while (y < to - 2f) { if (!like(colours.line)(at(12f, y))) { faults += "line $index at $scale is broken at $y"; break }; y += 1f }
            }
        }
        done()
    }

    /** 56 tall and 8 apart, 1 of the input's edge round the page's colour, its words 12 in from that. */
    @Test fun theFieldsAreTheRecipes() {
        for (dark in listOf(false, true)) with(draw(HeldRoute("coffee"), dark = dark)) {
            val boxes = places.map { Rect(36f, it.top - 1f, group.width, it.bottom + 1f) }
            boxes.forEachIndexed { index, box ->
                hold("field $index tall", 56f, box.height)
                hold("field $index under the one before", if (index == 0) 0f else boxes[index - 1].bottom + 8f, box.top)
                val y = box.center.y
                for ((side, x) in listOf("start" to box.left + 0.25f, "end" to box.right - 0.75f)) if (!like(colours.edge)(at(x, y))) faults += "field $index has no edge at its $side in dark $dark"
                // The corner, 16: where the edge leaves the top, and not at the corner itself.
                if (!com.kozmos.components.DrawnPixels.matches(at(box.left + 2f, box.top + 2f), drawing.page, 6)) faults += "field $index is square"
                if (!like(colours.edge)(at(box.left + 17f, box.top + 0.25f))) faults += "field $index's corner is more than 16"
            }
            hold("the group over the add", boxes.last().bottom + 4f, named("").firstOrNull()?.let { drawing.tree.merged.single { it.texts == listOf("Add a stop") }.let { add -> box(add) } }?.top)
        }
        done()
    }

    /** The add: 44, 4 under the points, its mark in the marks' column and its words in line with the fields; long ones take their lines. */
    @Test fun theAddIsInLineWithTheFields() {
        for (rtl in listOf(false, true)) for (scale in listOf(1f, 2f)) with(draw(HeldRoute("coffee"), rtl = rtl, scale = scale, width = 400)) {
            val how = "rtl $rtl, text $scale"
            val add = box(drawing.tree.merged.single { it.texts == listOf(if (rtl) "إضافة محطة" else "Add a stop") })
            hold("$how: the add under the points", places.last().bottom + 1f + 4f, add.top)
            if (scale == 1f) hold("$how: the add tall", 44f, add.height)
            val row = add.top + 4f to add.bottom - 4f
            val mark = ink(if (rtl) Rect(group.width - 30f, row.first, group.width, row.second) else Rect(0f, row.first, 30f, row.second))?.let { fromStart(it) }
            hold("$how: its mark's middle", 12f, mark?.center?.x)
            hold("$how: its mark", 13.3f, mark?.width, 1f)
            val words = ink(if (rtl) Rect(0f, row.first, group.width - 30f, row.second) else Rect(30f, row.first, group.width, row.second))?.let { fromStart(it) }
            // A letter begins a little inside its own box.
            if (words == null || words.left !in 35.5f..38f + scale) faults += "$how: its words begin at ${words?.left}, not 36"
        }
        val long = KozmosRoutePlaceLabels(addPoint = "Einen weiteren Zwischenstopp zur Route hinzufügen")
        with(draw(HeldRoute(), width = 280, scale = 2f, content = { at ->
            KozmosRoutingInputGroup(listOf(KozmosRoutePoint("a", "Door 6"), KozmosRoutePoint("b", "Coffee")), { _, _ -> }, {}, at, long, presentation = KozmosRoutePresentation.Hosted, onAddPoint = {})
        })) {
            val add = drawing.tree.merged.single { it.texts == listOf(long.addPoint) }
            if (box(add).right > group.width + 0.6f) faults += "a long add goes past the group"
            val lines = checkNotNull(words(long.addPoint).textLayout)
            if (lines.hasVisualOverflow || lines.lineCount < 2) faults += "a long add is cut: ${lines.lineCount} lines"
        }
        done()
    }

    private fun Drawn.words(text: String) = drawing.tree.unmerged.first { it.texts == listOf(text) }

    /** Two points: the swap is 44, 12 after the fields, half way down them, in the pale edge with a black mark of 20. */
    @Test fun theSwapIsBesideTheTwo() {
        with(draw(HeldRoute())) {
            val swap = named("Swap route points").single().let { Rect(it.center, 22f) }
            hold("the swap's end", group.width, swap.right)
            hold("the swap's middle", 60f, swap.center.y)
            hold("the fields' end", swap.left - 12f, places[0].right + 1f)
            if (!like(colours.line)(at(swap.left + 0.25f, swap.center.y))) faults += "the swap has no pale edge"
            val inside = swap.deflate(8f)
            val mark = ink(inside)
            // 20 of a 24 mark that is 18 across and its line.
            hold("its mark", 16.7f, mark?.width, 1f)
            if (ink(inside, like(colours.ink)) == null) faults += "its mark is not black"
        }
        done()
    }

    /** At a field's end, side by side, each 44 and 4 in from its edge; the X 18 and the six dots 16. */
    @Test fun aStopsButtonsAreAtItsEnd() {
        for (rtl in listOf(false, true)) with(draw(HeldRoute("coffee"), rtl = rtl)) {
            val place = fromStart(places[1])
            val buttons = drawing.tree.merged.filter { it.description != null && it.collectionItem == null && it.click != null }.map { fromStart(box(it)) }.filter { it.center.y in place.top..place.bottom }.sortedBy { it.left }
            hold("the buttons", 2f, buttons.size.toFloat())
            val (out, handle) = buttons
            hold("the handle from the edge", group.width - 5f - 22f, handle.center.x)
            hold("the two apart", 44f, handle.center.x - out.center.x)
            hold("the place up to them", out.center.x - 22f, place.right)
            hold("a press on one", 48f, out.width)
            hold("a press on the other", 48f, handle.height)
            fun mark(of: Rect) = ink(Rect(if (rtl) group.width - of.center.x - 11f else of.center.x - 11f, of.center.y - 11f, if (rtl) group.width - of.center.x + 11f else of.center.x + 11f, of.center.y + 11f))
            hold("the X", 10.5f, mark(out)?.width, 1f)
            // Dots of 2.5, their middles 5 and 9 apart.
            hold("the dots wide", 7.5f, mark(handle)?.width)
            hold("the dots tall", 11.5f, mark(handle)?.height)
        }
        done()
    }

    /** 12 on 16 over 16 on 24, the place semibold; what is looked for is neither black nor bold. */
    @Test fun theWordsAreTheRecipes() {
        val route = HeldRoute("coffee").apply { points = points.map { if (it.id == "to") it.copy(value = "") else it } }
        with(draw(route, content = { HeldRouteGroup(route, it) })) {
            val layouts = mutableMapOf<String, androidx.compose.ui.text.TextLayoutInput>()
            for (node in drawing.tree.unmerged) node.textLayout?.let { layouts[it.layoutInput.text.text] = it.layoutInput }
            assertEquals("the words in a field are heard as the field's name alone", emptyList<String>(), layouts.keys.filter { "Coffee" in it || "·" in it })
            val first = places[0]
            // Lines of 16 and 24 in the middle of 54, 12 in.
            val label = ink(Rect(first.left + 8f, first.top + 7f, first.right - 50f, first.top + 23f), like(colours.grey))
            val name = ink(Rect(first.left + 8f, first.top + 23f, first.right - 50f, first.top + 47f), like(colours.ink))
            assertTrue("the small line is grey, 12 in: $label", label != null && label.left - first.left in 12f..14f)
            assertTrue("the place is black, 12 in: $name", name != null && name.left - first.left in 12f..14f)
            assertTrue("no place is grey", ink(Rect(places[2].left + 8f, places[2].top + 23f, places[2].right - 50f, places[2].top + 47f), like(colours.ink)) == null)
        }
    }

    /** The search: its field as tall, its Cancel where a stop's last button is, the places 12 under the points. */
    @Test fun theSearchStandsWhereTheFieldStood() {
        val route = HeldRoute().apply { add() }
        with(draw(route, content = { HeldRouteGroup(route, it, status = "3 places on your way") })) {
            val field = box(drawing.tree.merged.single { it.setText != null })
            hold("the field tall", 54f, field.height)
            hold("the field from the start", 37f, field.left)
            val cancel = named("Cancel Stop").single()
            hold("Cancel from the edge", group.width - 27f, cancel.center.x)
            hold("Cancel in the middle", field.center.y, cancel.center.y)
            hold("the points as far apart", 64f, places[1].top - places[0].top - 64f)
            val heading = box(words("On your way"))
            hold("the places under the points", places[1].bottom + 1f + 12f, heading.top)
            val status = box(words("3 places on your way"))
            val last = drawing.tree.merged.filter { it.selected != null }.map { box(it) }.last()
            hold("what is said under the places", last.bottom + 8f, status.top)
            hold("a line of 20", 20f, status.height)
            val hint = ink(Rect(field.left + 2f, field.top + 10f, field.right, field.bottom - 10f), like(colours.grey))
            assertTrue("what to look for is grey, 12 in: $hint", hint != null && hint.left - field.left in 12f..14f)
        }
        done()
    }

    /** On its own it is a card, 16 in from its edge; hosted it is nothing but its points. */
    @Test fun onItsOwnItIsACard() {
        val route = HeldRoute()
        with(draw(route, content = { HeldRouteGroup(route, it, presentation = KozmosRoutePresentation.Standalone) })) {
            hold("the marks' column", 17f + 37f, places[0].left)
            hold("over the first field", 17f, places[0].top - 1f)
            if (!like(colours.line)(at(0.25f, group.height / 2))) faults += "the card has no edge"
        }
        with(draw(route)) {
            hold("hosted, the first field is at the top", 0f, places[0].top - 1f)
            hold("hosted, the group is its points and the add", 120f + 4f + 44f, group.height)
        }
        done()
    }

    /** Nothing past the group at any size: a name takes its lines, and a stop's buttons and the swap go under where they leave words no room. */
    @Test fun largeTextAndLongNamesStayInside() {
        for (width in listOf(280, 320)) for (scale in listOf(1f, 1.3f, 2f)) for (rtl in listOf(false, true)) for (stops in listOf(emptyArray(), arrayOf("coffee"), arrayOf("coffee", "pharmacy"))) {
            val route = HeldRoute(*stops).apply { points = points.map { if (it.id == "from") it.copy(value = LongPlace) else it } }
            with(draw(route, width, scale, rtl)) {
                val how = "$width wide, text $scale, ${stops.size} stops, rtl $rtl"
                for (node in drawing.tree.merged.filter { it.click != null }) {
                    val box = box(node)
                    // A 48 target reaches 2 past what is drawn.
                    if (box.left < -2.5f || box.right > group.width + 2.5f) faults += "$how: ${node.words} is $box in ${group.width}"
                    if (box.width < 44f || box.height < 44f) faults += "$how: ${node.words} is ${box.width} by ${box.height}"
                }
                for (place in places) if (place.width < 96f * scale - 1f) faults += "$how: a place has ${place.width} for its words"
                val buttons = named("Move") + named("Remove") + named("نقل") + named("إزالة")
                for (button in buttons) for (place in places) {
                    val over = button.deflate(2f).intersect(place)
                    if (over.width > 0.6f && over.height > 0.6f) faults += "$how: a button is over a place: $button $place"
                }
            }
        }
        done()
    }

    /** With large text a stop's two buttons go under its words together, at the end, and the swap under the fields. */
    @Test fun largeTextPutsTheButtonsUnderTheWords() {
        with(draw(HeldRoute("coffee"), width = 280, scale = 2f)) {
            val (out, handle) = named("Remove Coffee").single() to named("Move Coffee").single()
            hold("side by side", out.center.y, handle.center.y)
            hold("under the words", places[1].bottom + 22f, out.center.y)
            hold("at the end", group.width - 27f, handle.center.x)
        }
        with(draw(HeldRoute(), width = 360, scale = 2f)) {
            val swap = named("Swap route points").single()
            if (swap.center.y < places[1].bottom) faults += "the swap is beside the fields with no room for their words"
            hold("the swap at the end", group.width - 22f, swap.center.x)
            hold("12 under them", places[1].bottom + 1f + 12f + 22f, swap.center.y)
        }
        done()
    }

    /** A point lifted is on a surface of its own: 8 past its row at the sides and 4 over and under it, over the others. */
    @Test fun aLiftedPointIsOnItsOwnSurface() {
        val route = HeldRoute("coffee", "pharmacy")
        var colour = 0
        var page = 0
        var where = Rect.Zero
        paparazzi.live(durationMillis = 2000, content = {
            page = KozmosThemeTokens.primitivesColorsBackground0.toArgb()
            colour = KozmosThemeTokens.semanticsBorderInput.toArgb()
            RouteSheet(route, width = 402.dp)
        }) {
            val from = read().merged.single { it.description == "Move Coffee" }.frame.center
            view.setLayerType(android.view.View.LAYER_TYPE_SOFTWARE, null)
            val down = SystemClock.uptimeMillis()
            for ((step, action) in listOf(android.view.MotionEvent.ACTION_DOWN, android.view.MotionEvent.ACTION_MOVE, android.view.MotionEvent.ACTION_MOVE).withIndex()) {
                view.dispatchTouchEvent(android.view.MotionEvent.obtain(down, down + step * 16L, action, from.x, from.y + step * 16f, 0))
                frames(2)
            }
            frames(6)
            where = read().merged.single { it.description == "Stop 1, Coffee, Ground floor" }.frame
        }
        val drawn = com.kozmos.components.DrawnPixels(checkNotNull(frames.last))
        // The field's line where it was under it is covered: 2 over the lifted field, its own surface.
        val x = where.center.x.toInt()
        assertTrue("the field's edge is drawn", com.kozmos.components.DrawnPixels.matches(drawn.argb(x, where.top.toInt() - 2), colour, 24))
        assertTrue("its surface is over it", com.kozmos.components.DrawnPixels.matches(drawn.argb(x, where.top.toInt() - 6), page, 6))
        // Past the surface, 4 over the field's edge, there is its shadow.
        val shade = drawn.argb(x, where.top.toInt() - 2 - 8 - 4)
        assertTrue("and its shadow past that: ${com.kozmos.components.DrawnPixels.hex(shade)}", !com.kozmos.components.DrawnPixels.matches(shade, page, 1))
    }

    /** The keyboard's focus: 2 inside a place's field, and round the field a place is looked for in. */
    @Test fun theFocusIsDrawn() {
        fun after(script: suspend com.kozmos.components.LiveSemantics.() -> Rect): Pair<com.kozmos.components.DrawnPixels, Rect> {
            var where = Rect.Zero
            paparazzi.live(durationMillis = 2000, content = { RouteSheet(HeldRoute("coffee"), width = 402.dp) }) { view.requestFocus(); where = script(); frames(2) }
            return com.kozmos.components.DrawnPixels(checkNotNull(frames.last)) to where
        }
        var theme = 0
        draw(HeldRoute()).let { theme = it.colours.theme }
        val (place, at) = after {
            read().merged.single { it.description == "Stop, Coffee, Ground floor" }.requestFocus!!()
            frames(3)
            read().merged.single { it.description == "Stop, Coffee, Ground floor" }.frame
        }
        assertTrue("2 inside the place: $at ${(-4..8).map { com.kozmos.components.DrawnPixels.hex(place.argb(at.center.x.toInt(), at.top.toInt() + it)) }}", com.kozmos.components.DrawnPixels.matches(place.argb(at.center.x.toInt(), at.top.toInt() + 2), theme, 24))
        val (search, field) = after {
            read().merged.single { it.description == "Stop, Coffee, Ground floor" }.click!!()
            frames(4)
            read().merged.single { it.setText != null }.frame
        }
        // Past the field's line: 2 of the page, then 2 of the ring.
        assertTrue("2 off the field", com.kozmos.components.DrawnPixels.matches(search.argb(field.center.x.toInt(), field.top.toInt() - 2 - 6), theme, 24))
    }
}
