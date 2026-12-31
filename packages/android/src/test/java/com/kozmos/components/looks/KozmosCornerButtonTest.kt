package com.kozmos.components.looks

import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.Press
import com.kozmos.components.ReadNode
import com.kozmos.components.UnpaintedIndication
import com.kozmos.components.dialog.KozmosDialogContent
import com.kozmos.components.dialog.KozmosDialogMedia
import com.kozmos.components.dialog.KozmosDialogPanel
import com.kozmos.components.drawPart
import com.kozmos.components.drawer.KozmosDrawer
import com.kozmos.components.drawer.KozmosDrawerContent
import com.kozmos.components.drawer.KozmosDrawerPlacement
import com.kozmos.components.drawer.KozmosDrawerSide
import com.kozmos.components.drawer.KozmosDrawerWords
import com.kozmos.components.drawer.KozmosFixedDrawerLayer
import com.kozmos.components.edgesOfSquare
import com.kozmos.components.live
import com.kozmos.components.motion.LocalKozmosAnimatorScale
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.poidetailpanel.KozmosPOIDetailPanel
import com.kozmos.components.poidetailpanel.KozmosPOIDetailPanelPresentation
import com.kozmos.components.press
import com.kozmos.components.routesetuppanel.KozmosRouteSetupPanel
import com.kozmos.components.routesummary.KozmosRoutePresentation
import com.kozmos.components.routesummary.KozmosRouteSummary
import com.kozmos.components.savelocationcard.KozmosSaveLocationCard
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.tourstep.KozmosTourStep
import com.kozmos.components.wayfindingcard.KozmosWayfindingCard
import com.kozmos.contracts.KozmosPOIPresentation
import kotlin.math.abs
import com.kozmos.components.surface.KozmosEdge
import kotlin.math.sqrt
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * A button in a card's corner follows the card's curve (decision 313), in
 * every part that has one: the card's corner is 24, the button is 8 from its
 * top and 8 from its end, the title's first line is level with it, and the
 * contents stand 16 in. Read from what is drawn, from inside the card's line,
 * so a target that reaches past its drawing does not count.
 */
class KozmosCornerButtonTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /**
     * @param first the words level with the button; [title] where it is null.
     * @param foot whether the card ends under its contents, and not at the
     *   window's edge.
     * @param line the one edge the card's line is on; null, all round it.
     */
    private class Card(
        val name: String,
        val title: String,
        val button: String,
        val first: String? = null,
        val foot: Boolean = true,
        val line: KozmosEdge? = null,
        val draw: @Composable (title: String, press: () -> Unit) -> Unit
    )

    private val place = KozmosPOIPresentation(id = "cafe", name = "Cafe", floorId = "2", floorLabel = "Level 2")

    private val cards = listOf(
        Card("Dialog", "Delete this level?", "Close dialog") { title, press ->
            KozmosDialogPanel(
                press, KozmosDialogContent(title, "Its places go with it.", primaryActionText = "Delete", secondaryActionText = "Keep"),
                Modifier.testTag("card"), {}, {}
            )
        }
    ) + KozmosDrawerSide.values().map { side ->
        val facing = when (side) {
            KozmosDrawerSide.Left -> KozmosEdge.End
            KozmosDrawerSide.Right -> KozmosEdge.Start
            KozmosDrawerSide.Top -> KozmosEdge.Bottom
            KozmosDrawerSide.Bottom -> KozmosEdge.Top
        }
        Card("Drawer, $side", "Layers", "Close drawer", foot = side == KozmosDrawerSide.Top || side == KozmosDrawerSide.Bottom, line = facing) { title, press ->
            Box(Modifier.height(400.dp)) {
                KozmosFixedDrawerLayer(side, true, "card", "Close drawer", press) {
                    KozmosDrawerWords(KozmosDrawerContent(title, "What to show.", side = side)) {}
                }
            }
        }
    } + listOf(
        Card("Drawer, inline", "Layers", "Close drawer") { title, press ->
            Box(Modifier.height(400.dp)) {
                KozmosDrawer(true, press, KozmosDrawerContent(title, "What to show.", placement = KozmosDrawerPlacement.Inline))
            }
        },
        Card("WayfindingCard", "Plan a route", "Close navigation") { title, press ->
            KozmosWayfindingCard(Modifier.testTag("card"), title, onClose = press) { Text("Lobby") }
        },
        Card("POIDetailPanel, inline", "Cafe", "Close details") { title, press -> Place(title, KozmosPOIDetailPanelPresentation.Inline, press) },
        Card("POIDetailPanel, panel", "Cafe", "Close details") { title, press -> Place(title, KozmosPOIDetailPanelPresentation.Panel, press) },
        Card("RouteSetupPanel", "Set up a route", "Close route setup") { title, press ->
            KozmosRouteSetupPanel(true, {}, press, Modifier.testTag("card"), title = title, presentation = KozmosRoutePresentation.Standalone) { Text("Lobby") }
        },
        Card("RouteSummary, navigation", "Gate 12", "End") { title, press ->
            KozmosRouteSummary(title, "6 min", "420 m", onEndRoute = press, presentation = KozmosRoutePresentation.Standalone, modifier = Modifier.testTag("card"))
        },
        Card("SaveLocationCard", "My car", "Edit location note") { title, press ->
            KozmosSaveLocationCard(Modifier.testTag("card"), title = title, description = "Level 2", isSaved = true, onEditNote = press)
        },
        Card("SaveLocationCard, its buttons one under the other", "My car", "Edit location note") { title, press ->
            Box(Modifier.width(260.dp)) {
                KozmosSaveLocationCard(Modifier.testTag("card"), title = title, description = "Level 2", isSaved = true, onEditNote = press, onRouteToLocation = {})
            }
        },
        Card("TourStep", "Open a site", "Close") { title, press -> KozmosTourStep(title, body = "Each is listed here.", onNext = {}, onClose = press) },
        Card("TourStep with a tour's name", "Open a site", "Close", first = "Map tour · 2 of 5") { title, press ->
            KozmosTourStep(title, tourLabel = "Map tour", step = 2, stepCount = 5, onNext = {}, onClose = press)
        }
    )

    @Composable private fun Place(name: String, presentation: KozmosPOIDetailPanelPresentation, press: () -> Unit) = KozmosPOIDetailPanel(
        place.copy(name = name), emptyMap(), { _, _ -> }, Modifier.testTag("card"), onClose = press, presentation = presentation
    )

    private fun draw(rtl: Boolean = false, fontScale: Float = 1f, content: @Composable () -> Unit) =
        paparazzi.drawPart(frames, zoom = 1f, ground = { Color(0xFFFFC0FF) }) {
            CompositionLocalProvider(
                LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr,
                LocalDensity provides Density(LocalDensity.current.density, fontScale),
                LocalKozmosAnimatorScale provides 0f
            ) { content() }
        }

    /** One drawn card, its distances from inside its own line. */
    private inner class Read(val card: Card, val rtl: Boolean, val drawn: PartDrawing, title: String = card.title) {
        val outer: Rect = drawn.boxOf(
            drawn.tree.unmerged.firstOrNull { it.tag == "card" }
                ?: drawn.tree.unmerged.first { it.paneTitle == "card" || it.paneTitle == title }
        )

        /** How thick its line is on an edge. */
        fun line(edge: KozmosEdge) = if (card.line == null || card.line == edge) 1f else 0f
        val inner = Rect(
            outer.left + line(if (rtl) KozmosEdge.End else KozmosEdge.Start), outer.top + line(KozmosEdge.Top),
            outer.right - line(if (rtl) KozmosEdge.Start else KozmosEdge.End), outer.bottom - line(KozmosEdge.Bottom)
        )
        val title: ReadNode = node(title)
        val first: ReadNode = node(card.first ?: title)

        // A scrim has its drawer's close's words.
        val button: ReadNode = drawn.tree.merged.first {
            it.click != null && (it.description == card.button || card.button in it.texts) && drawn.boxOf(it).width < 200f
        }

        /** The button as it is drawn, 44 about its node's middle: its node is its 48 target, or Material's 40. A word's is as wide as its node. */
        val shown: Rect = drawn.boxOf(button).let {
            val half = if (card.button in button.texts) it.width / 2 else 22f
            Rect(it.center.x - half, it.center.y - 22f, it.center.x + half, it.center.y + 22f)
        }

        fun node(text: String) = drawn.tree.unmerged.first { it.texts == listOf(text) }
        fun fromTop(at: Float) = at - inner.top
        fun fromEnd(box: Rect) = if (rtl) box.left - inner.left else inner.right - box.right
        fun fromStart(box: Rect) = if (rtl) inner.right - box.right else box.left - inner.left

        /** The middle of a text's first line, under the card's inner top. */
        fun firstLine(node: ReadNode): Float {
            val box = drawn.boxOf(node)
            val layout = node.textLayout!!
            return fromTop(box.top + box.height * ((layout.getLineTop(0) + layout.getLineBottom(0)) / 2 / layout.size.height))
        }

        /** The middle of what is drawn in the button: its edge where it has one, and else its mark. */
        fun ink(): Pair<Float, Float> {
            val target = drawn.boxOf(button).let { if (it.height > 46f) Rect(it.left, it.top + 1f, it.right, it.bottom - 1f) else it }
            val within = if (abs(target.width - 48f) < 0.5f) Rect(target.left + 1f, target.top, target.right - 1f, target.bottom) else target
            val fill = drawn.at(outer.center.x, inner.top + 3f)
            val ink = checkNotNull(drawn.extent(within) { !DrawnPixels.matches(it, fill, 24) }) { "${card.name}: nothing in its button" }
            return fromTop(ink.center.y) to fromEnd(ink) + ink.width / 2
        }

        /** The lowest of the card's words and buttons, over its inner foot. */
        fun foot(): Float = inner.bottom - drawn.tree.merged
            .filter { it.texts.isNotEmpty() || it.click != null }
            .map { node -> drawn.boxOf(node).let { if (node.click != null && abs(it.height - 48f) < 0.5f) it.bottom - 2f else it.bottom } }
            .filter { it < outer.bottom - 0.5f }
            .max()
    }

    private fun read(card: Card, rtl: Boolean = false, title: String = card.title, fontScale: Float = 1f) =
        Read(card, rtl, draw(rtl, fontScale) { card.draw(title) {} }, title)

    private fun off(name: String, what: String, expected: Float, actual: Float, by: Float = 0.75f) =
        if (abs(expected - actual) <= by) null else "$name: $what is %.1f, not %.1f".format(actual, expected)

    /** Eight over the button and eight beside it, right to left too, both as laid out and as drawn. */
    @Test fun theButtonIsAsFarFromTheTopAsFromTheSide() {
        val wrong = cards.flatMap { card ->
            listOf(false, true).flatMap { rtl ->
                val read = read(card, rtl)
                val name = card.name + if (rtl) ", right to left" else ""
                val (down, along) = read.ink()
                listOfNotNull(
                    off(name, "the gap over its button", 8f, read.fromTop(read.shown.top)),
                    off(name, "the gap beside it", 8f, read.fromEnd(read.shown)),
                    off(name, "the middle of what is drawn, from the top,", 30f, down, 1f),
                    off(name, "the middle of what is drawn, from the side,", 8f + read.shown.width / 2, along, 1f)
                )
            }
        }
        assertEquals(emptyList<String>(), wrong)
    }

    @Test fun theTitleIsLevelWithTheButton() {
        val wrong = cards.flatMap { card ->
            listOfNotNull(
                read(card).let { off(card.name, "its first line's middle", 30f, it.firstLine(it.first), 1f) }
            )
        }
        assertEquals(emptyList<String>(), wrong)
    }

    @Test fun theContentsStandSixteenIn() {
        val wrong = cards.flatMap { card ->
            val read = read(card)
            listOfNotNull(
                // A saved place's disc is before its title.
                if (card.name.startsWith("SaveLocationCard")) null else off(card.name, "the title's start", 16f, read.fromStart(read.drawn.boxOf(read.title))),
                if (card.foot) off(card.name, "the room at its foot", 16f, read.foot()) else null
            )
        }
        assertEquals(emptyList<String>(), wrong)
    }

    /**
     * Read a little under the card's line, where its surface starts at
     * r - √((r - 1)² - (r - y)²) along the row y under its top: 2.2 under it,
     * 16.7 in for 24, 13.4 for 20 and 10 for 16. A line on one of the corner's
     * two edges alone runs out along it, and leaves the other r its own.
     */
    @Test fun theCardsCornerIsThePanels() {
        fun start(radius: Float, y: Float, side: Float, over: Float) =
            radius - (radius - side) * sqrt(1 - (radius - y) * (radius - y) / ((radius - over) * (radius - over)))
        val wrong = cards.mapNotNull { card ->
            // A top drawer rounds its foot, and a left one its end.
            val atFoot = card.name == "Drawer, Top"
            val atEnd = card.name == "Drawer, Left"
            val read = read(card)
            val side = read.line(if (atEnd) KozmosEdge.End else KozmosEdge.Start)
            val over = read.line(if (atFoot) KozmosEdge.Bottom else KozmosEdge.Top)
            val fill = read.drawn.at(read.outer.center.x, if (atFoot) read.inner.bottom - 3f else read.inner.top + 3f)
            val y = if (atFoot) read.outer.bottom - 2.2f else read.outer.top + 2.2f
            val row = read.drawn.middle(y).let { if (atFoot) read.outer.bottom - it else it - read.outer.top }
            val along = generateSequence(0f) { it + 0.25f }.takeWhile { it < 60f }.map { if (atEnd) read.outer.right - it else read.outer.left + it }
                .first { DrawnPixels.matches(read.drawn.at(it, y), fill, 6) }
                .let { x -> read.drawn.middle(x).let { if (atEnd) read.outer.right - it else it - read.outer.left } }
            // The first pixel that is all surface: its outer corner is on the curve.
            val half = generateSequence(0f) { it + 0.05f }.map(read.drawn::middle).run { (first { it > first() } - first()) / 2 }
            off(card.name, "where its curve ends", start(24f, row - half, side, over) + half, along, 1.3f)
        }
        assertEquals(emptyList<String>(), wrong)
    }

    /** A long title wraps, twelve before the button or more, and its first line stays level. */
    @Test fun aLongTitleWrapsBeforeTheButton() {
        val long = "Everything there is to know about the north wing"
        val wrong = cards.flatMap { card ->
            val read = read(card, title = long)
            val words = read.drawn.boxOf(read.title)
            val before = if (read.rtl) words.left - read.shown.right else read.shown.left - words.right
            listOfNotNull(
                if (read.title.textLayout!!.lineCount > 1) null else "${card.name}: its title is on one line",
                if (before >= 11.25f) null else "${card.name}: its title ends %.1f before the button".format(before),
                off(card.name, "its first line's middle", 30f, read.firstLine(read.first), 1f)
            )
        }
        assertEquals(emptyList<String>(), wrong)
    }

    /** At the largest text the line is taller than the button's middle: the button keeps its corner. */
    @Test fun theButtonKeepsItsCornerAtTheLargestText() {
        val wrong = cards.filter { it.button != "End" }.flatMap { card ->
            val read = read(card, fontScale = 2f)
            listOfNotNull(
                off(card.name, "the gap over its button", 8f, read.fromTop(read.shown.top)),
                off(card.name, "the gap beside it", 8f, read.fromEnd(read.shown))
            )
        }
        assertEquals(emptyList<String>(), wrong)
    }

    /** With no button the title starts where it does beside one, in a dialog and a drawer. */
    @Test fun aTitleWithNoCloseStartsAtTheSamePlace() {
        val dialog = Card("Dialog", "Delete this level?", "Keep") { title, _ ->
            KozmosDialogPanel({}, KozmosDialogContent(title, secondaryActionText = "Keep", showCloseButton = false), Modifier.testTag("card"), {}, {})
        }
        val drawer = Card("Drawer", "Layers", "Hide") { title, _ ->
            Box(Modifier.height(400.dp)) {
                KozmosDrawer(true, {}, KozmosDrawerContent(title, showCloseButton = false, placement = KozmosDrawerPlacement.Inline))
            }
        }
        val levels = listOf(dialog, drawer).map { card ->
            val drawn = draw { card.draw(card.title) {} }
            val outer = drawn.boxOf(drawn.tree.unmerged.first { it.tag == "card" || it.paneTitle == card.title })
            drawn.boxOf(drawn.tree.unmerged.first { it.texts == listOf(card.title) }).top + 12f - outer.top - 1f
        }
        assertEquals("a dialog's", 30f, levels[0], 0.75f)
        assertEquals("a drawer's", 30f, levels[1], 0.75f)
    }

    /** Over a dialog's picture the close is in the same corner, on a square of the dialog's own surface. */
    @Test fun aCloseOverAPictureIsInTheSameCorner() {
        for (rtl in listOf(false, true)) {
            val card = Card("Dialog over a picture", "Meet the map", "Close dialog") { title, press ->
                KozmosDialogPanel(
                    press, KozmosDialogContent(title), Modifier.testTag("card"),
                    media = KozmosDialogMedia(bleed = true) { Box(Modifier.fillMaxWidth().height(120.dp).background(Color.Blue)) }
                )
            }
            val read = read(card, rtl)
            assertEquals("over it", 8f, read.fromTop(read.shown.top), 0.75f)
            assertEquals("beside it", 8f, read.fromEnd(read.shown), 0.75f)
            // Its ground, by what is not the picture's blue about it.
            val near = Rect(read.shown.left - 1f, read.shown.top - 1f, read.shown.right + 1f, read.shown.bottom + 1f)
            val ground = checkNotNull(read.drawn.extent(near) { !DrawnPixels.matches(it, 0xFF0000FF.toInt(), 60) })
            assertEquals("its ground, wide", 44f, ground.width, 1f)
            assertEquals("its ground, tall", 44f, ground.height, 1f)
            assertEquals("its ground, over it", 8f, read.fromTop(ground.top), 1f)
            // A corner of 16 leaves the picture 3 in on the diagonal, where a circle leaves it 5.
            val corner = read.drawn.at(ground.left + 5.5f, ground.top + 5.5f)
            assertTrue("its ground is no square of 16", !DrawnPixels.matches(corner, 0xFF0000FF.toInt(), 60))
        }
    }

    /**
     * The target stays Android's 48 where the button is drawn 44: a finger
     * finds it 1 inside each edge of a 48 square about its middle, past the
     * drawing, however near the card's corner that is.
     */
    @Test fun theTargetIsStillFortyEight() {
        val wrong = cards.flatMap { card ->
            var pressed = 0
            var density = 1f
            val missed = mutableListOf<String>()
            paparazzi.live(
                content = {
                    density = LocalDensity.current.density
                    CompositionLocalProvider(LocalKozmosAnimatorScale provides 0f, LocalIndication provides UnpaintedIndication) {
                        KozmosMaterialTheme { Box(Modifier.fillMaxSize().padding(16.dp)) { card.draw(card.title) { pressed++ } } }
                    }
                },
                script = {
                    fun target() = read().merged.first {
                        it.click != null && (it.description == card.button || card.button in it.texts) && it.bounds.width < 200f * density
                    }.frame
                    for ((edge, at) in edgesOfSquare(target(), 48f, density)) {
                        val before = pressed
                        press(at, Press.Finger)
                        if (pressed != before + 1) missed += "${card.name}: a finger inside the $edge of 48 pressed it ${pressed - before} times"
                    }
                }
            )
            missed
        }
        assertEquals(emptyList<String>(), wrong)
    }
}
