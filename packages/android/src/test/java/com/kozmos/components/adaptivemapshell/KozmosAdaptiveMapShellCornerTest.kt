package com.kozmos.components.adaptivemapshell

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.requiredHeight
import androidx.compose.foundation.layout.requiredWidth
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInRoot
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.LiveSemantics
import com.kozmos.components.Press
import com.kozmos.components.ReadNode
import com.kozmos.components.ReadSemantics
import com.kozmos.components.edgesOfSquare
import com.kozmos.components.live
import com.kozmos.components.poidetailpanel.KozmosPOIActionState
import com.kozmos.components.poidetailpanel.KozmosPOIDetailPanel
import com.kozmos.components.poidetailpanel.KozmosPOIDetailPanelPresentation
import com.kozmos.components.press
import com.kozmos.components.readSemantics
import com.kozmos.components.routesetuppanel.KozmosRouteSetupPanel
import com.kozmos.components.routesummary.KozmosRouteSummary
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosPOIAction
import com.kozmos.contracts.KozmosPOIPresentation
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * A place, a route's setup and a route's summary at the very top of the
 * shell's panel (decision 316): the button is 8 from the panel's top and its
 * side, beside the handle, and each keeps the whole of its press. And the two
 * things a sheet does about its height: it is as tall as what it holds from
 * its first frame, and it may grow to the largest (GAP-545).
 */
class KozmosAdaptiveMapShellCornerTest {
    @get:Rule
    val paparazzi = semanticsPaparazzi()

    private var density = 1f
    private val pressed = mutableListOf<String>()

    private val longName = "Quay Bakery and Reading Room by the harbour"
    private val quick = listOf(KozmosPOIAction.Favourite to "Favourite", KozmosPOIAction.Bookmark to "Bookmark")

    @Composable
    private fun Place(name: String = "Quay Bakery", buttons: Int = 3) = KozmosPOIDetailPanel(
        poi = KozmosPOIPresentation(id = "quay", name = name, floorId = "1", floorLabel = "Level 1", actions = quick.take(buttons - 1).map { it.first }),
        actionLabels = quick.toMap(),
        onAction = { action, _ -> pressed += quick.toMap().getValue(action) },
        actionStates = emptyMap<KozmosPOIAction, KozmosPOIActionState>(),
        onClose = { pressed += "Close" },
        closeLabel = "Close",
        presentation = KozmosPOIDetailPanelPresentation.Sheet
    )

    @Composable
    private fun Setup() = KozmosRouteSetupPanel(true, {}, { pressed += "Close" }, Modifier.padding(horizontal = 16.dp), closeLabel = "Close") { Text("Lobby") }

    @Composable
    private fun Summary(end: String = "Close", name: String = "Gate 12") = KozmosRouteSummary(
        destination = name, durationText = "6 min", distanceText = "420 m", onEndRoute = { pressed += "Close" }, endLabel = end,
        modifier = Modifier.padding(horizontal = 16.dp)
    )

    @Composable
    private fun Shell(
        width: Int = 360,
        rtl: Boolean = false,
        fontScale: Float = 1f,
        detents: List<KozmosMapPanelDetent> = listOf(KozmosMapPanelDetent.Content, KozmosMapPanelDetent.Large),
        header: (@Composable () -> Unit)? = null,
        attribution: (@Composable () -> Unit)? = null,
        status: (@Composable () -> Unit)? = null,
        content: @Composable () -> Unit
    ) {
        density = LocalDensity.current.density
        CompositionLocalProvider(
            LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr,
            LocalDensity provides Density(density, fontScale)
        ) {
            KozmosMaterialTheme {
                Box(Modifier.requiredWidth(width.dp).requiredHeight(560.dp).testTag("shell")) {
                    KozmosAdaptiveMapShell(
                        map = { Box(Modifier.fillMaxSize().clickable { pressed += "map" }) },
                        panel = content, panelHeader = header, panelLabel = "Panel", attribution = attribution, status = status,
                        panelDetents = detents, panelDetent = KozmosMapPanelDetent.Content, onPanelDetentChange = { pressed += "handle" }
                    )
                }
            }
        }
    }

    private val ReadSemantics.sheet: Rect get() = named("Panel").bounds

    /** Inside the sheet's own line, where what it holds is measured from. */
    private val ReadSemantics.panel: Rect get() = sheet.deflate(density)
    private fun ReadSemantics.button(name: String = "Close"): ReadNode = merged.first { it.click != null && (it.description == name || name in it.texts) }

    /** 44 about its middle, or as large as its words make it: as it is drawn. */
    private fun ReadNode.drawn(): Rect = bounds.center.let {
        fun half(side: Float) = if (side < 48.5f * density) 22f * density else side / 2
        val half = Offset(half(bounds.width), half(bounds.height))
        Rect(it - half, it + half)
    }

    private data class Placed(val top: Float, val end: Float)

    private fun ReadSemantics.placed(rtl: Boolean = false): Placed = button().drawn().let {
        Placed((it.top - panel.top) / density, (if (rtl) it.left - panel.left else panel.right - it.right) / density)
    }

    private fun near(what: String, expected: Float, actual: Float) = assertEquals("$what is $actual, not $expected", expected, actual, 0.6f)

    /** The middle of the first line of the words [text], under the panel's top. */
    private fun ReadSemantics.firstLine(text: String): Float = unmerged.first { it.texts == listOf(text) }.let {
        val lines = it.textLayout!!
        (it.bounds.top - panel.top + (lines.getLineTop(0) + lines.getLineBottom(0)) / 2) / density
    }

    private val hosted: Map<String, @Composable () -> Unit> = mapOf(
        "one" to { Place(buttons = 1) }, "two" to { Place(buttons = 2) }, "three" to { Place() },
        "setup" to { Setup() }, "summary" to { Summary() }
    )

    private suspend fun LiveSemantics.whatTakes(at: Offset): String? {
        pressed.clear()
        press(at, Press.Finger)
        return pressed.singleOrNull() ?: pressed.takeIf { it.isNotEmpty() }?.toString()
    }

    /** Beside the handle: 8 and 8, level with the words, and a finger anywhere in 48 of either gets that one. */
    @Test
    fun besideASheetsHandleTheButtonAndTheHandleEachKeepTheirWholeTarget() {
        for ((case, content) in hosted) for (rtl in listOf(false, true)) {
            paparazzi.live(durationMillis = 6000, content = { Shell(rtl = rtl, content = content) }) {
                frames(4)
                val tree = read()
                val at = tree.placed(rtl)
                near("$case, rtl $rtl: the button from the top", 8f, at.top)
                near("$case, rtl $rtl: the button from the side", 8f, at.end)
                val words = when (case) { "setup" -> "Set up a route"; "summary" -> "Gate 12"; else -> "Quay Bakery" }
                near("$case: the words' first line", 30f, tree.firstLine(words))
                val names = when (case) { "two" -> listOf("Favourite", "Close"); "three" -> listOf("Favourite", "Bookmark", "Close"); else -> listOf("Close") }
                // Side by side they share what is between them: only an end one's far edge is its own.
                for (name in names) for ((edge, point) in edgesOfSquare(tree.button(name).bounds, 48f, density)) {
                    if (names.size > 1 && edge in listOf("left", "right")) continue
                    assertEquals("$case, rtl $rtl: $name's $edge edge", name, whatTakes(point))
                }
                val first = tree.button(names.first()).bounds
                val inward = Offset(if (rtl) first.right - density else first.left + density, first.center.y)
                assertEquals("$case, rtl $rtl: the first button's inner edge", names.first(), whatTakes(inward))
                val handle = Rect(tree.sheet.center.x - 24 * density, tree.sheet.top - 29 * density, tree.sheet.center.x + 24 * density, tree.sheet.top + 19 * density)
                for ((edge, point) in edgesOfSquare(handle, 48f, density)) assertEquals("$case, rtl $rtl: the handle's $edge edge", "handle", whatTakes(point))
            }
        }
    }

    /** A long name wraps beside the buttons and under the handle's bar, and an End too long for its place there is whole under the name. */
    @Test
    fun longWordsStayClearOfTheHandleAndTheButtons() {
        for (fontScale in listOf(1f, 2f)) {
            paparazzi.live(content = { Shell(fontScale = fontScale) { Place(longName) } }) {
                frames(4)
                val tree = read()
                val name = tree.unmerged.first { it.texts == listOf(longName) }
                assertTrue("at $fontScale the name keeps to one line", name.textLayout!!.lineCount > 1)
                assertTrue("at $fontScale the name is under the bar", name.bounds.top >= tree.panel.top + 10 * density)
                assertTrue("at $fontScale the name runs under the buttons", name.bounds.right <= tree.button("Favourite").drawn().left)
                near("at $fontScale the button from the top", 8f, tree.placed().top)
            }
            paparazzi.live(content = { Shell(fontScale = fontScale) { Summary("Stop showing me the way") } }) {
                frames(4)
                val tree = read()
                val end = tree.button("Stop showing me the way").bounds
                val name = tree.unmerged.first { it.texts == listOf("Gate 12") }.bounds
                near("at $fontScale End from the start", 16f, (end.left - tree.panel.left) / density)
                near("at $fontScale End under the name", 12f, (tree.button("Stop showing me the way").drawn().top - name.bottom) / density)
                assertEquals("at $fontScale End's lines", 1, tree.unmerged.first { it.texts == listOf("Stop showing me the way") }.textLayout!!.lineCount)
            }
        }
    }

    /** Where the buttons and the handle would share a press the buttons are under it: 20 down, 16 in, the name level. */
    @Test
    fun aNarrowSheetHasItsButtonsUnderTheHandle() {
        for ((buttons, turns) in listOf(1 to 158, 2 to 258, 3 to 358)) for (width in listOf(turns - 1, turns)) {
            paparazzi.live(content = { Shell(width = width) { Place("Quay", buttons) } }) {
                frames(4)
                val tree = read()
                val at = tree.placed()
                val beside = width == turns
                near("$buttons on $width: the button from the top", if (beside) 8f else 20f, at.top)
                near("$buttons on $width: the button from the side", if (beside) 8f else 16f, at.end)
                near("$buttons on $width: the name's first line", if (beside) 30f else 42f, tree.firstLine("Quay"))
                val target = Rect(tree.button(if (buttons == 1) "Close" else "Favourite").bounds.center, 24 * density)
                assertTrue("$buttons on $width: the first button's target is under the handle's", !target.deflate(1f).overlaps(tree.named("Panel height").bounds))
            }
        }
    }

    /** Under a panel header, or a row of the product's own, the button keeps 16 and the handle its row. */
    @Test
    fun underAnythingElseTheButtonKeepsIts16() {
        val row: @Composable () -> Unit = { Box(Modifier.fillMaxWidth().height(40.dp).testTag("row")) }
        for ((case, content) in hosted) for (header in listOf(true, false)) {
            paparazzi.live(content = {
                if (header) Shell(header = row, content = content) else Shell { Column { row(); content() } }
            }) {
                frames(6)
                val tree = read()
                val above = tree.unmerged.first { it.tag == "row" }.bounds
                near("$case, header $header: the row under the panel's top", if (header) 20f else 16f, (above.top - tree.panel.top) / density)
                near("$case, header $header: the button from the side", 16f, tree.placed().end)
                val under = (tree.button().drawn().top - above.bottom) / density
                // A route's part has no space of its own: the product gives it one.
                near("$case, header $header: the button under the row", if (header || case in listOf("one", "two", "three")) 16f else 0f, under)
            }
        }
    }

    /** The handle takes a press in 48 round it: from 29 over the sheet, on the map, to where a button's own begins under it (GAP-543). */
    @Test
    fun theHandleTakesAPressOverTheMap() {
        paparazzi.live(durationMillis = 8000, content = { Shell { Box(Modifier.fillMaxWidth().height(200.dp)) } }) {
            frames(30)
            val panel = read().sheet
            for ((down, taker) in listOf(-31f to "map", -28f to "handle", -8f to "handle", 8f to "handle", 18f to "handle", 21f to null))
                assertEquals("a press $down under the sheet's edge", taker, whatTakes(Offset(panel.center.x, panel.top + down * density)))
            for ((aside, taker) in listOf(-26f to "map", -23f to "handle", 23f to "handle", 26f to "map"))
                assertEquals("a press $aside beside the handle's middle", taker, whatTakes(Offset(panel.center.x + aside * density, panel.top - 4 * density)))
        }
    }

    /** What stands on the sheet's edge keeps its own press there. */
    @Test
    fun aLinkAndAStatusOnTheSheetsEdgeKeepTheirPress() {
        val link: @Composable () -> Unit = {
            Box(Modifier.fillMaxWidth().height(32.dp), Alignment.Center) { Box(Modifier.size(20.dp, 32.dp).clickable { pressed += "link" }.testTag("link")) }
        }
        for ((case, shell) in mapOf<String, @Composable () -> Unit>(
            "a credit" to { Shell(attribution = link) { Place() } },
            "a status" to { Shell(status = link) { Place() } }
        )) paparazzi.live(content = shell) {
            frames(6)
            val tree = read()
            val at = tree.unmerged.first { it.tag == "link" }.bounds
            near("$case stands over the sheet", 16f, (tree.sheet.top - at.bottom) / density)
            assertEquals("$case's foot", "link", whatTakes(Offset(at.center.x, at.bottom - 2 * density)))
            assertEquals("the handle over the sheet, under $case", "handle", whatTakes(Offset(tree.panel.center.x, tree.panel.top - 8 * density)))
        }
    }

    /** Fitted, a sheet is as tall as its place in its first frame and in every one after. */
    @Test
    fun aFittedSheetIsAsTallAsItsPlaceFromItsFirstFrame() {
        for ((case, content) in hosted) {
            val heights = mutableListOf<Float>()
            // The sheet stands on the shell's foot, so where what it holds
            // begins says how tall it is, from the first layout on.
            val tops = mutableListOf<Float>()
            paparazzi.live(content = {
                Shell { Box(Modifier.testTag("content").onGloballyPositioned { tops += it.positionInRoot().y / density }) { content() } }
            }) {
                repeat(20) { heights += read().sheet.height / density; frames(1) }
            }
            assertEquals("$case: where the place begins, layout by layout, is $tops", 1, tops.map { Math.round(it) }.distinct().size)
            assertEquals("$case: the sheet's height, frame by frame, is $heights", 1, heights.map { Math.round(it) }.distinct().size)
        }
    }

    /** With no detent but its content's it grows past medium, up to the largest (GAP-545). */
    @Test
    fun aSheetWithOnlyItsContentsDetentGrowsToTheLargest() {
        for ((tall, expected) in listOf(200 to 234f, 400 to 434f, 900 to 560 * KozmosMapPanelDetent.LARGE_FRACTION)) {
            paparazzi.live(content = {
                Shell(detents = listOf(KozmosMapPanelDetent.Content)) { Box(Modifier.fillMaxWidth().height(tall.dp)) }
            }) {
                frames(30)
                near("a sheet with $tall in it", expected, read().sheet.height / density)
            }
        }
    }
}
