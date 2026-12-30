package com.kozmos.components.looks

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.dialog.KozmosDialogContent
import com.kozmos.components.dialog.KozmosDialogMedia
import com.kozmos.components.dialog.KozmosDialogPanel
import com.kozmos.components.dialog.KozmosDialogTone
import com.kozmos.components.drawPart
import com.kozmos.components.drawer.KozmosDrawerContent
import com.kozmos.components.drawer.KozmosDrawerHeader
import com.kozmos.components.drawer.KozmosDrawerSide
import com.kozmos.components.drawer.KozmosDrawerWords
import com.kozmos.components.drawer.KozmosFixedDrawerLayer
import com.kozmos.components.mapinfopanel.KozmosMapInfoContent
import com.kozmos.components.mapinfopanel.KozmosMapInfoPanel
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.routeoptioncard.KozmosRouteOptionCard
import com.kozmos.components.toast.KozmosToast
import com.kozmos.components.tourstep.KozmosTourStep
import com.kozmos.components.wayfindingcard.KozmosWayfindingCard
import com.kozmos.contracts.KozmosRouteOptionPresentation
import com.kozmos.contracts.KozmosRoutePreference
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * Where a part's words, its close and its action stand, read off what is
 * drawn: a title is level with the close in its row, a toast has the web's
 * room and its outlined action, and a route option keeps its name at the top
 * and its time at the foot.
 */
class KozmosTitleAndCloseTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private fun PartDrawing.words(text: String): Rect = boxOf(tree.unmerged.first { it.texts == listOf(text) })
    private fun PartDrawing.tagged(tag: String): Rect = boxOf(tree.unmerged.first { it.tag == tag })
    private fun PartDrawing.button(says: String): Rect = boxOf(tree.merged.first { it.click != null && (it.description == says || says in it.texts) && it.bounds.width < 700f })

    /** The middle of a text's first line. */
    private fun PartDrawing.firstLine(text: String): Float {
        val node = tree.unmerged.first { it.texts == listOf(text) }
        val layout = node.textLayout!!
        return words(text).top + words(text).height * ((layout.getLineTop(0) + layout.getLineBottom(0)) / 2 / layout.size.height)
    }

    /** The cross's own ink, inside the edges its button may have. */
    private fun PartDrawing.cross(name: String): Rect {
        val target = button(name)
        val inside = Rect(target.center.x - 12f, target.center.y - 12f, target.center.x + 12f, target.center.y + 12f)
        return checkNotNull(extent(inside)) { "no cross in $target" }
    }

    private fun draw(rtl: Boolean = false, fontScale: Float = 1f, zoom: Float = 1f, content: @Composable () -> Unit) = paparazzi.drawPart(frames, zoom = zoom) {
        CompositionLocalProvider(
            LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr,
            LocalDensity provides Density(LocalDensity.current.density, fontScale)
        ) { content() }
    }

    private class Header(val name: String, val title: String, val close: String, val draw: @Composable () -> Unit)

    private val headers = listOf(
        Header("Dialog", "Delete this level?", "Close dialog") { Dialog() },
        Header("WayfindingCard", "Plan a route", "Close wayfinding") { KozmosWayfindingCard(title = "Plan a route", onClose = {}, closeLabel = "Close wayfinding") {} },
        Header("TourStep", "Open a site", "Close tour") { KozmosTourStep("Open a site", body = "Each is listed here.", onClose = {}, closeLabel = "Close tour") },
        Header("MapInfoPanel", "About this map", "Close information") { KozmosMapInfoPanel(KozmosMapInfoContent("About this map", "Explore the venue."), {}) }
    )

    @Composable private fun Dialog(close: Boolean = true, media: KozmosDialogMedia? = null, title: String = "Delete this level?") = KozmosDialogPanel(
        {}, KozmosDialogContent(title, "Its places go with it.", showCloseButton = close), Modifier.testTag("part"), media = media
    )

    @Test fun aTitleIsLevelWithItsClose() {
        val off = headers.map { header ->
            val drawn = draw { header.draw() }
            header.name to drawn.cross(header.close).center.y - drawn.firstLine(header.title)
        }
        assertEquals(emptyList<String>(), off.filter { (_, by) -> Math.abs(by) > 1.5f }.map { (name, by) -> "$name: the cross is %.1f under the title's line".format(by) })
    }

    /** React's: its line and 16, 2 over the title, 28 at least with it, and 8 to the description; the same with no close. */
    @Test fun aDialogsWordsStandWhereTheWebsDo() {
        for ((name, close) in listOf("with a close" to true, "without one" to false)) {
            val drawn = draw { Dialog(close) }
            val top = drawn.tagged("part").top
            assertEquals("$name: the title's first line", 17f + 2f + 12f, drawn.firstLine("Delete this level?") - top, 0.75f)
            assertEquals("$name: the description's top", 53f, drawn.words("Its places go with it.").top - top, 0.75f)
        }
        val long = draw { Dialog(title = "Delete this level and every one of the places on it?") }
        val lines = long.tree.unmerged.first { it.texts == listOf("Delete this level and every one of the places on it?") }.textLayout!!.lineCount
        assertTrue("the title wraps", lines > 1)
        assertEquals("$lines lines and the description 8 under them", 17f + 2f + 24f * lines + 8f, long.words("Its places go with it.").top - long.tagged("part").top, 0.75f)
    }

    private val drawnToast = @Composable { KozmosToast("Location saved", Modifier.testTag("part").fillMaxWidth(), "Find it in your saved places.", "Undo", onAction = {}, onDismiss = {}) }

    /** 24 over the words and under them, whatever is in the row, and the close in its middle. */
    @Test fun aToastHasTheWebsRoom() {
        for (rtl in listOf(false, true)) {
            val drawn = draw(rtl) { drawnToast() }
            val toast = drawn.tagged("part")
            assertEquals("over the title", 24f, drawn.words("Location saved").top - toast.top, 0.75f)
            assertEquals("under the description", 24f, toast.bottom - drawn.words("Find it in your saved places.").bottom, 0.75f)
            assertEquals("the close's middle", toast.center.y, drawn.cross("Dismiss notification").center.y, 0.75f)
            assertEquals("the action's middle", toast.center.y, drawn.button("Undo").center.y, 0.75f)
            val cross = drawn.cross("Dismiss notification")
            assertEquals("the cross's 16, 24 from the end as the words are from the start", 24f + 8f,
                if (rtl) cross.center.x - toast.left else toast.right - cross.center.x, 0.75f)
        }
        val alone = draw { KozmosToast("Location saved", Modifier.testTag("part"), onDismiss = {}) }
        assertEquals("a title alone: 24, its 20, 24", 68f, alone.tagged("part").height, 0.75f)
    }

    /** The action: ink words in a pale edge, 32 tall as drawn, its target 48. */
    @Test fun aToastsActionIsASmallOutlinedButton() {
        var edge = 0
        var blue = 0
        val drawn = draw(zoom = 1f) {
            edge = KozmosThemeTokens.semanticsBorderSubtle.toArgb()
            blue = KozmosThemeTokens.primitivesColorsTheme600.toArgb()
            drawnToast()
        }
        val target = drawn.button("Undo")
        assertEquals("its target", 48f, target.height, 0.75f)
        val outline = checkNotNull(drawn.extent(target) { DrawnPixels.matches(it, edge, 3) }) { "no pale edge" }
        assertEquals("as tall as drawn", 32f, outline.height, 1f)
        val words = drawn.words("Undo")
        assertEquals("12 beside its words, inside the edge", 13f, words.left - outline.left, 1f)
        assertTrue("16 from the words at least", outline.left - drawn.words("Find it in your saved places.").right >= 15.5f)
        assertEquals("16 before the close's mark", 16f, drawn.button("Dismiss notification").center.x - 8f - outline.right, 1f)
        assertEquals("no blue in it", 0, drawn.count(blue, target, 40))
    }

    @Test fun aToastIsWholeAtTheLargestTextSize() {
        val drawn = draw(fontScale = 2f) { Box(Modifier.width(320.dp)) { drawnToast() } }
        for (text in listOf("Location saved", "Find it in your saved places.", "Undo")) {
            assertTrue("\"$text\" is cut", !drawn.tree.unmerged.first { it.texts == listOf(text) }.textLayout!!.hasVisualOverflow)
        }
        val toast = drawn.tagged("part")
        assertTrue("the action is in the toast", drawn.button("Undo").let { it.top >= toast.top && it.bottom <= toast.bottom })
    }

    private fun route(warning: String? = null) = KozmosRouteOptionPresentation(
        "q", "Quickest", 360.0, "6 min", 420.0, "420 m", KozmosRoutePreference.Quickest, true, true, warning
    )

    /** The time's 20 line: its words' node keeps the room of the font round it. */
    private fun PartDrawing.time(): Rect = words("6 min").let { Rect(it.left, it.center.y - 10f, it.right, it.center.y + 10f) }

    @Test fun aRouteOptionsNameIsAtItsTopAndItsTimeAtItsFoot() {
        for (height in listOf(null, 140)) {
            val drawn = draw { KozmosRouteOptionCard(route(), {}, Modifier.testTag("part").then(if (height == null) Modifier else Modifier.height(height.dp))) }
            val card = drawn.tagged("part")
            assertEquals("the card", (height ?: 96).toFloat(), card.height, 0.75f)
            assertEquals("over the name, 12 and the line", 13f, drawn.words("Quickest").top - card.top, 0.75f)
            assertEquals("under the time, 12 and the line", 13f, card.bottom - drawn.time().bottom, 0.75f)
        }
    }

    /** However large the words and narrow the card, 12 is left between the time and the distance, as React's gap. */
    @Test fun aRouteOptionsDistanceStaysTwelveFromItsTime() {
        val drawn = draw(fontScale = 2f) { KozmosRouteOptionCard(route(), {}, Modifier.width(180.dp)) }
        val between = drawn.words("420 m").left - drawn.words("6 min").right
        assertTrue("$between between them", between >= 11.5f)
    }

    /** With a warning the card is as tall as its words: 12 to the time, the warning 8 under it, and its line of 1. */
    @Test fun aRouteOptionsWarningIsEightUnderItsTime() {
        val drawn = draw { KozmosRouteOptionCard(route("The north lift is closed"), {}, Modifier.testTag("part")) }
        val card = drawn.tagged("part")
        val time = drawn.time()
        val warning = drawn.words("The north lift is closed")
        assertEquals("over the time", 12f, time.top - drawn.words("Quickest").bottom, 0.75f)
        assertEquals("under the time", 8f, warning.top - time.bottom, 0.75f)
        assertEquals("under the warning, 12 and the line", 13f, card.bottom - warning.bottom, 0.75f)
        assertEquals("the card", 102f, card.height, 0.75f)
    }

    /** A dialog's and a drawer's title is a heading, as the web's are: TalkBack's headings navigation stops on it. Neither was. */
    @Test fun aDialogsAndADrawersTitleAreHeadings() {
        val parts = listOf<Pair<String, @Composable () -> Unit>>(
            "a dialog" to { KozmosDialogPanel({}, KozmosDialogContent(title = "Layers", description = "What to show.")) },
            "a dialog with a status" to { KozmosDialogPanel({}, KozmosDialogContent(title = "Layers", tone = KozmosDialogTone.Critical)) },
            "a drawer" to { KozmosDrawerHeader("Layers", "What to show.", onDismissRequest = {}) }
        )
        for ((name, part) in parts) {
            val headings = draw { part() }.tree.merged.filter { it.heading }
            assertEquals("$name's headings", listOf(listOf("Layers")), headings.map { it.texts })
        }
    }

    /** Under a title alone a drawer's content starts 16 below its line, 58 from the drawer's top, as the web's and the iPhone's. */
    @Test fun aDrawersContentStartsUnderItsTitleNotUnderItsClose() {
        val drawn = draw {
            Box(Modifier.height(400.dp)) {
                KozmosFixedDrawerLayer(KozmosDrawerSide.Right, true, "Layers", "Close drawer", {}) {
                    KozmosDrawerWords(KozmosDrawerContent("Layers")) {}
                    Box(Modifier.fillMaxWidth().height(40.dp).testTag("content"))
                }
            }
        }
        assertEquals(58f, drawn.tagged("content").top, 0.75f)
    }

    /** React's place for a drawer's close, on every side and in the header an app lays out itself: level with the title's line. */
    @Test fun aDrawersCloseIsWhereReactsIsBesideItsTitle() {
        val header = draw { KozmosDrawerHeader("Layers", "What to show.", onDismissRequest = {}) }
        assertEquals("the header's own", 0f, header.cross("Close drawer").center.y - header.firstLine("Layers"), 0.75f)
        val drawn = draw {
            Box(Modifier.height(400.dp)) {
                KozmosFixedDrawerLayer(KozmosDrawerSide.Right, true, "Layers", "Close drawer", {}) { KozmosDrawerWords(KozmosDrawerContent("Layers", "What to show.")) {} }
            }
        }
        val close = drawn.boxOf(drawn.tree.merged.first { it.description == "Close drawer" && it.click != null && it.bounds.width < 200f })
        assertEquals("a fixed drawer's", 0f, close.center.y - drawn.firstLine("Layers"), 0.75f)
    }
}
