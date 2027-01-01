package com.kozmos.components.looks

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.breadcrumb.KozmosBreadcrumb
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.descriptionlist.KozmosDescriptionList
import com.kozmos.components.descriptionlist.KozmosDescriptionListItem
import com.kozmos.components.descriptionlist.KozmosDescriptionListLayout
import com.kozmos.components.dialog.KozmosDialog
import com.kozmos.components.dialog.KozmosDialogContent
import com.kozmos.components.dialog.KozmosDialogPanel
import com.kozmos.components.dialogWindows
import com.kozmos.components.drawPart
import com.kozmos.components.drawer.KozmosDrawerContent
import com.kozmos.components.drawer.KozmosDrawerSide
import com.kozmos.components.drawer.KozmosDrawerWords
import com.kozmos.components.drawer.KozmosFixedDrawerLayer
import com.kozmos.components.list.KozmosList
import com.kozmos.components.list.KozmosListItem
import com.kozmos.components.live
import com.kozmos.components.notice.KozmosNotice
import com.kozmos.components.readSemanticsOf
import com.kozmos.components.tabs.KozmosTabs
import com.kozmos.components.tabs.KozmosTabsList
import com.kozmos.components.tabs.KozmosTabsTrigger
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.tree.KozmosTree
import com.kozmos.components.tree.KozmosTreeDensity
import com.kozmos.components.tree.KozmosTreeDisclosurePosition
import com.kozmos.components.tree.KozmosTreeNode
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import kotlin.math.roundToInt

/**
 * What the lists, the notices and the navigation look like where the table of
 * [KozmosListTableTest] says nothing: each measured against what the web
 * draws, left to right and right to left.
 */
class KozmosListLooksTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = Paparazzi(deviceConfig = DeviceConfig.NEXUS_5.copy(screenHeight = 1200), snapshotHandler = frames.handler)

    /** Draws [content] in 328 of width, and reads it in both directions. */
    private fun eachWay(state: String = "rest", dark: Boolean = false, content: @Composable () -> Unit, read: ListDrawing.(String) -> Unit) {
        val roles = paparazzi.rolesDrawn(frames, dark)
        for (rtl in listOf(false, true)) {
            val drawing = paparazzi.drawPart(frames, dark, zoom = 1f) {
                CompositionLocalProvider(LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr) {
                    Box(Modifier.fillMaxWidth().testTag(Whole)) { content() }
                }
            }
            ListDrawing(drawing, state, rtl) { roles.getValue(it) }.read(if (rtl) "right to left" else "left to right")
        }
    }

    /** One line that ran off the end cut the page the visitor is on; the trail began 4 in, and a chevron stood 6 from its words. */
    @Test fun aTrailStartsAtTheEdgeAndGoesOnToAnotherLine() = eachWay(content = { KozmosBreadcrumb(listOf("Boston Logan Airport", "Terminal B", "Level 2 Departures", "Settings"), {}) }) { way ->
        val (airport, terminal, level, settings) = listOf("Boston Logan Airport", "Terminal B", "Level 2 Departures", "Settings").map(::words)
        fun start(box: Rect) = start(if (rtl) box.right else box.left)
        assertEquals("$way: the trail's start", 0f, start(airport), 0.6f)
        assertEquals("$way: the second line's start", 0f, start(level), 0.6f)
        assertEquals("$way: from one line to the next", 8f, level.top - airport.bottom, 0.6f)
        assertEquals("$way: the page the visitor is on is on it", level.center.y, settings.center.y, 0.6f)
        // 8, the chevron's box of 14, and 8.
        assertEquals("$way: from name to name", 30f, between(airport, terminal), 0.6f)
        assertEquals("$way: every name whole", listOf(20f, 20f, 20f, 20f), listOf(airport, terminal, level, settings).map { it.height })
    }

    /** A drawer at a side leaves 48 of a phone's page beside it (decision 334), its line on the edge that faces the page alone, and 16 between its words. */
    @Test fun aDrawerHasOneEdgeAndSixteenBetweenItsWords() {
        for (side in KozmosDrawerSide.values()) eachWay(content = {
            Box(Modifier.height(400.dp)) {
                KozmosFixedDrawerLayer(side, false, "Layers", "Close drawer", {}) {
                    KozmosDrawerWords(KozmosDrawerContent("Layers", "Nine of them", "Every one is drawn", side, showCloseButton = false)) {}
                }
            }
        }) { way ->
            val what = "$side, $way"
            val upright = side == KozmosDrawerSide.Left || side == KozmosDrawerSide.Right
            // The panel's box: across the room, but for the strip a side one leaves, and as tall as its words or the room.
            val atTheLeft = (side == KozmosDrawerSide.Left) != rtl
            val left = if (upright && !atTheLeft) room.right - minOf(384f, room.width - 48f) else room.left
            val right = if (upright && atTheLeft) room.left + minOf(384f, room.width - 48f) else room.right
            if (upright) assertEquals("$what: its words, from its start", 16f + if (rtl) room.right - right else left - room.left, start(words("Layers").let { if (rtl) it.right else it.left }), 1.1f)
            assertEquals("$what: under the description", 16f, words("Every one").top - words("Nine of").bottom, 0.6f)
            val top = if (side == KozmosDrawerSide.Bottom) words("Layers").top - 19f else room.top
            val bottom = if (side == KozmosDrawerSide.Top) words("Every one").bottom + 17f else room.bottom
            val line = role("semantics-border-subtle")
            fun lined(x: Float, y: Float) = DrawnPixels.matches(drawing.at(x, y), line, 6)
            val edges = mapOf(
                "left" to lined(left + 0.5f, (top + bottom) / 2),
                "right" to lined(right - 0.5f, (top + bottom) / 2),
                "top" to lined(room.center.x, top + 0.5f),
                "bottom" to lined(room.center.x, bottom - 0.5f)
            )
            val facing = when (side) {
                KozmosDrawerSide.Left -> if (rtl) "left" else "right"
                KozmosDrawerSide.Right -> if (rtl) "right" else "left"
                KozmosDrawerSide.Top -> "bottom"
                KozmosDrawerSide.Bottom -> "top"
            }
            assertEquals("$what: where its line is", listOf(facing), edges.filterValues { it }.keys.toList())
        }
    }

    /** They touched; and with more than there is room for, the newest was the one with none. */
    @Test fun toastsAreEightApartAndTheNewestIsInView() {
        eachWay(content = { Toasts("Link copied", "Location saved") }) { way ->
            val (above, below) = toastsShown()
            assertEquals("$way: between them", 8f, below.top - above.bottom, 0.6f)
            assertTrue("$way: the newest is the lowest", words("Location saved").center.y > below.top)
        }
        eachWay(content = { Toasts("Link copied", "Location saved", "Route shared", height = 150) }) { way ->
            assertEquals("$way: the newest, whole and 16 from the bottom", 150f - 16f, toastsShown().last().bottom, 0.6f)
            assertEquals("$way: all three as tall", 1, toastsShown().map { it.height.roundToInt() }.distinct().size)
        }
    }

    /** The dialog a product fills itself was as narrow as what it held, or as the system's own width. */
    @Test fun aDialogWithItsOwnContentIsAsWideAsTheOther() {
        var box = Rect.Zero
        var density = 1f
        paparazzi.live(content = {
            density = LocalDensity.current.density
            KozmosMaterialTheme { KozmosDialog({}, Modifier.testTag("dialog")) { Text("Nine layers") } }
        }) {
            frames(4)
            box = readSemanticsOf(dialogWindows(view.rootView).single()).unmerged.first { it.tag == "dialog" }.frame
        }
        assertEquals("the window's 360 less 16 each side", 328f, box.width / density, 1f)
    }

    /** The main action was the large Button, 32 at its words' sides where the other's, and React's, are 16. */
    @Test fun aDialogsMainActionIsTheOrdinaryButton() {
        for ((keep, delete, rows) in listOf(Triple("Keep it", "Delete", 1), Triple("Keep it and go back to the list", "Delete it and every pin on it", 2))) eachWay(content = {
            Column {
                KozmosDialogPanel({}, KozmosDialogContent("Delete this map?", primaryActionText = delete, secondaryActionText = keep), Modifier, {}, {})
                KozmosButton({}, Modifier.testTag("main")) { Text(delete) }
                KozmosButton({}, Modifier.testTag("other")) { Text(keep) }
            }
        }) { way ->
            val (other, main) = button(keep) to button(delete)
            assertEquals("$way: rows of actions", rows, if (other.center.y == main.center.y) 1 else 2)
            assertEquals("$way, $rows: the main action's width", tagged("main")!!.width, main.width, 0.6f)
            assertEquals("$way, $rows: the other's", tagged("other")!!.width, other.width, 0.6f)
            assertEquals("$way, $rows: as tall as each other", other.height, main.height, 0.6f)
        }
    }

    /** A list is a frame round its rows: rows 48 from line to line, and no line of the last one's over the frame's. */
    @Test fun aListIsFramedAndItsLastRowHasNoLine() {
        for (dark in listOf(false, true)) for (last in listOf(true, false)) eachWay(dark = dark, content = {
            KozmosList(Modifier.testTag("list")) {
                KozmosListItem("Reception")
                KozmosListItem("Atrium", selected = true)
                KozmosListItem("Gate A12", showDivider = last)
            }
        }) { drawn ->
            val way = "$drawn, dark $dark, the last row's line $last"
            val list = tagged("list")!!
            val subtle = "semantics-border-subtle"
            assertEquals("$way: its width", room.width, list.width, 0.6f)
            assertEquals("$way: its corner", 16f, drawing.radius(list, atTheRight = false)!!, 2.4f)
            isRole("$way: its edge", drawing.ink(Rect(list.left, list.center.y - 6f, list.left + 1f, list.center.y + 6f), role(subtle)), subtle)
            isRole("$way: its fill", drawing.at(list.center.x, list.top + 5f), "primitives-colors-background-0")
            isRole("$way: the chosen row's", drawing.at(list.left + 4f, list.center.y), "primitives-colors-theme-0")
            val rows = listOf("Reception", "Atrium", "Gate A12").map(::words)
            assertEquals("$way: from row to row", listOf(48f, 48f), rows.zipWithNext { a, b -> (b.center.y - a.center.y).roundToInt().toFloat() })
            assertEquals("$way: its height", 1f + 48f * 3 + 1f, list.height, 1.1f)
            assertEquals("$way: words 16 in", 17f, start(if (rtl) rows[0].right else rows[0].left), 0.6f)
            // Down the end of the rows, past their words: the frame's line, one under each of two rows, and the frame's.
            val x = if (rtl) list.left + 30f else list.right - 30f
            val lines = generateSequence(list.top - 1f) { it + TableStep }.takeWhile { it < list.bottom + 1f }
                .map { DrawnPixels.matches(drawing.at(x, it), role(subtle), 6) }.toList()
            assertEquals("$way: lines", 4, lines.zipWithNext().count { (before, here) -> here && !before })
        }
    }

    /** What is under a row's words stands as far from them as the web's does: 2, then 4. */
    @Test fun aRowsLastLineIsFourUnderTheOneOverIt() = eachWay(content = { KozmosListItem("Draw a room", description = "Step by step", meta = "5 min") }) { way ->
        val (title, words, meta) = listOf("Draw a room", "Step by step", "5 min").map(::words)
        assertEquals("$way: under the title", 2f, words.top - title.bottom, 0.6f)
        assertEquals("$way: under the description", 4f, meta.top - words.bottom, 0.6f)
    }

    /** In a row the action stood right after a short value, wherever that ended. */
    @Test fun aRecordsActionIsAtItsItemsEnd() = eachWay(content = {
        KozmosDescriptionList(layout = KozmosDescriptionListLayout.Row) {
            KozmosDescriptionListItem("Id", "f-1042", Modifier.testTag("item"), action = { Box(Modifier.size(20.dp).testTag("copy")) })
        }
    }) { way ->
        val (item, copy) = listOf("item", "copy").map { tagged(it)!! }
        assertEquals("$way: the item's width", 160f, item.width, 0.6f)
        assertEquals("$way: from the action to the item's end", 0f, if (rtl) copy.left - item.left else item.right - copy.right, 0.6f)
        assertEquals("$way: level with the value", words("f-1042").center.y, copy.center.y, 0.6f)
    }

    /** Its edge was drawn over its padding, so it stood 2 shorter than the web's and its words 1 further out. */
    @Test fun aNoticesContentsAreInsideItsEdge() = eachWay(content = { KozmosNotice("Step-free routes only", Modifier.testTag("notice")) }) { way ->
        assertEquals("$way: its height", 37.25f, tagged("notice")!!.height, 0.6f)
        val words = words("Step-free routes only")
        assertEquals("$way: its words", 1f + 12f + 16f + 8f, start(if (rtl) words.right else words.left), 0.6f)
    }

    private val floors = listOf(
        KozmosTreeNode("g", "Ground", listOf(KozmosTreeNode("a", "Gate", icon = WholeIcon), KozmosTreeNode("b", "Store", disabled = true, icon = WholeIcon)), count = 12, icon = WholeIcon),
        KozmosTreeNode("l", "Level", meta = "Draft", icon = WholeIcon)
    )

    /** A tree's icons, its chevron's room and its levels' step, as Figma, the web and the iPhone have them. */
    @Test fun aTreesRowsHaveIconsAndAStepOfTwenty() {
        for (dark in listOf(false, true)) for (density in KozmosTreeDensity.values()) eachWay(dark = dark, content = {
            Box(Modifier.height(200.dp)) { KozmosTree(floors, density = density, initiallyExpandedIds = setOf("g")) }
        }) { drawn ->
            val way = "$drawn, dark $dark, $density"
            fun edges(box: Rect) = if (rtl) start(box.right) to start(box.left) else start(box.left) to start(box.right)
            /** What is drawn in [from] to [to] of the row [words] is in, from its start. */
            fun drawnAt(words: String, from: Float, to: Float): Rect? = words(words).let { row ->
                drawnIn(if (rtl) Rect(room.right - to, row.top, room.right - from, row.bottom) else Rect(room.left + from, row.top, room.left + to, row.bottom))
            }
            // 8, the chevron's 16, 8, the icon's 16, 8: then the name.
            assertEquals("$way: the names' starts", listOf(56f, 76f, 76f, 56f), listOf("Ground", "Gate", "Store", "Level").map { edges(words(it)).first.roundToInt().toFloat() })
            for ((name, at) in listOf("Ground" to 32f, "Gate" to 52f, "Store" to 52f, "Level" to 32f)) {
                val icon = checkNotNull(drawnAt(name, at - 2f, at + 18f)) { "$way: $name has no icon" }
                assertEquals("$way: ${name}'s icon starts", at, edges(icon).first, 0.6f)
                assertEquals("$way: ${name}'s icon", 16f, icon.width, 0.6f)
                isRole("$way: ${name}'s icon", drawing.at(icon.center.x, icon.center.y), if (name == "Store") "semantics-disabled-foreground" else "primitives-colors-foreground-400")
            }
            val chevron = checkNotNull(drawnAt("Ground", 6f, 26f)) { "$way: no chevron" }
            assertEquals("$way: the chevron's middle", 16f, start(chevron.center.x), 1f)
            isRole("$way: the chevron", drawing.ink(chevron, role("primitives-colors-foreground-400")), "primitives-colors-foreground-400")
            assertTrue("$way: the chevron is darker than its grey", apart(drawing.farthest(chevron, drawing.page), drawing.page) <= apart(role("primitives-colors-foreground-400"), drawing.page) + 12)
            // The count is beside its name, and a note at the row's end.
            val (name, count) = words("Ground") to words("12")
            assertTrue("$way: from the name to its count's pill", between(name, count) in 6f..20f)
            assertEquals("$way: level with it", name.center.y, count.center.y, 0.6f)
            assertEquals("$way: the count's weight", 500, wordsOf("12")!!.second.textLayout!!.layoutInput.style.fontWeight?.weight)
            isRole("$way: the count", drawing.farthest(count, drawing.commonest(count)), "primitives-colors-foreground-0")
            assertEquals("$way: a note ends 8 before the row's end", 8f, room.width - edges(words("Draft")).second, 0.6f)
        }
    }

    /** With no icon of its own an item has a folder or a file, as the web's and the iPhone's do, and null is none. */
    @Test fun aTreesItemHasAnIconUnlessItSaysNone() = eachWay(content = {
        Box(Modifier.height(180.dp)) {
            KozmosTree(listOf(KozmosTreeNode("g", "Ground", listOf(KozmosTreeNode("a", "Gate"))), KozmosTreeNode("p", "Plain", icon = null)), initiallyExpandedIds = setOf("g"))
        }
    }) { way ->
        fun start(name: String) = words(name).let { start(if (rtl) it.right else it.left) }
        assertEquals("$way: a parent's name", 56f, start("Ground"), 0.6f)
        assertEquals("$way: a leaf's name", 76f, start("Gate"), 0.6f)
        assertEquals("$way: a name with no icon", 32f, start("Plain"), 0.6f)
        for (name in listOf("Ground", "Gate")) {
            val row = words(name)
            val end = start(name) - 8f
            val icon = checkNotNull(drawnIn(if (rtl) Rect(room.right - end, row.top - 2f, room.right - end + 16f, row.bottom + 2f) else Rect(room.left + end - 16f, row.top - 2f, room.left + end, row.bottom + 2f))) { "$way: $name has no icon" }
            assertTrue("$way: ${name}'s icon is ${icon.height} tall", icon.height in 11f..16f)
        }
    }

    /** With one long name every tab was as wide as its words, and the rest of the track was empty. */
    @Test fun aLongTabKeepsItsWordsAndTheOthersShareTheRest() = eachWay(content = {
        KozmosTabs { KozmosTabsList(Modifier.testTag("list")) { for (name in listOf("All", "Lifts", "Accessible places near")) KozmosTabsTrigger(name, name, "All", {}, Modifier.testTag(name)) } }
    }) { way ->
        val (all, lifts, long) = listOf("All", "Lifts", "Accessible places near").map { tagged(it)!! }
        assertEquals("$way: the long one is its words and 12 each side", words("Accessible places near").width + 24f, long.width, 1.1f)
        assertEquals("$way: the others are one width", all.width, lifts.width, 1.1f)
        assertEquals("$way: they fill the track, 4 from its ends", tagged("list")!!.width - 8f, all.width + lifts.width + long.width, 1.1f)
    }

    /** A tree whose chevrons are at the end starts at its rows' padding, as the web's: its names stood 8 further in. */
    @Test fun aTreeWithItsChevronsAtTheEndStartsAtItsPadding() = eachWay(content = {
        Box(Modifier.height(120.dp)) { KozmosTree(listOf(KozmosTreeNode("g", "Ground", listOf(KozmosTreeNode("a", "Gate")), icon = null)), disclosurePosition = KozmosTreeDisclosurePosition.End) }
    }) { way -> assertEquals("$way: the name's start", 8f, words("Ground").let { start(if (rtl) it.right else it.left) }, 0.6f) }

    /** Figma's and the web's icon over a tab's words is 20 whatever the icon asks for. */
    @Test fun aTabsIconIsTwenty() = eachWay(content = {
        KozmosTabs { KozmosTabsList { KozmosTabsTrigger("a", "Map", "a", {}, icon = { Icon(WholeIcon, contentDescription = null, Modifier.size(16.dp)) }) } }
    }) { way ->
        val words = words("Map")
        val icon = checkNotNull(drawnIn(Rect(words.center.x - 14f, words.top - 26f, words.center.x + 14f, words.top - 2f), drawing.at(words.left - 6f, words.center.y))) { "$way: no icon" }
        assertEquals("$way: the icon", listOf(20f, 20f), listOf(icon.width, icon.height).map { it.roundToInt().toFloat() })
        assertEquals("$way: over the words", 4f, words.top - icon.bottom, 0.8f)
    }

    private fun ListDrawing.isRole(what: String, got: Int, role: String) =
        assertTrue("$what is ${DrawnPixels.hex(got)}, not ${DrawnPixels.hex(role(role))}, $role", DrawnPixels.matches(got, role(role), 5))
}
