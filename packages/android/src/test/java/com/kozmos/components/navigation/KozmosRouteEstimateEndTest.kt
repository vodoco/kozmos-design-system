package com.kozmos.components.navigation

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.drawPart
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.readSemantics
import com.kozmos.components.routesummary.KozmosRouteSummary
import com.kozmos.components.routesummary.KozmosRouteSummaryState
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * The estimate's End (decision 314): there only when a product passes what it
 * does, and then in the middle of the card's height, as far from the top, the
 * foot and the end, so its corner runs along the card's. Read from what is
 * drawn, from inside the card's line.
 */
class KozmosRouteEstimateEndTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val mark: @Composable () -> Unit = {
        Icon(KozmosPointrIcons.NavigationPointer01, contentDescription = "Walking", modifier = Modifier.size(24.dp))
    }

    private fun draw(rtl: Boolean = false, fontScale: Float = 1f, content: @Composable () -> Unit) =
        paparazzi.drawPart(frames, zoom = 1f, ground = { Color(0xFFFFC0FF) }) {
            CompositionLocalProvider(
                LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr,
                LocalDensity provides Density(LocalDensity.current.density, fontScale)
            ) { content() }
        }

    private fun PartDrawing.card(): Rect = boxOf(tree.unmerged.first { it.tag == "card" })
    private fun PartDrawing.words(text: String): Rect = boxOf(tree.unmerged.first { it.texts == listOf(text) })

    /** End's fill, by its red: what of it is drawn, not its target. */
    private fun PartDrawing.end(): Rect? = extent(card()) { it.red() > 150 && it.green() < 110 && it.blue() < 110 }

    private fun Int.red() = this shr 16 and 0xFF
    private fun Int.green() = this shr 8 and 0xFF
    private fun Int.blue() = this and 0xFF

    @Composable private fun Estimate(icon: (@Composable () -> Unit)? = mark) = KozmosRouteSummary(
        etaText = "4 min", distanceText = "201 m", onEndRoute = {}, modifier = Modifier.fillMaxWidth().testTag("card"), transportModeIcon = icon
    )

    @Test fun theEndIsEightFromTheTopTheFootAndTheSide() {
        for (rtl in listOf(false, true)) {
            val drawn = draw(rtl) { Estimate() }
            val card = drawn.card()
            val end = checkNotNull(drawn.end()) { "no End" }
            val name = if (rtl) "right to left: " else ""
            assertEquals("${name}the card's height", 66f, card.height, 0.5f)
            assertEquals("${name}over End", 9f, end.top - card.top, 0.75f)
            assertEquals("${name}under End", 9f, card.bottom - end.bottom, 0.75f)
            assertEquals("${name}beside End", 9f, if (rtl) end.left - card.left else card.right - end.right, 0.75f)
            assertEquals("${name}its width", 48f, end.width, 0.75f)
        }
    }

    /** Sixteen round: 3 in from its corner it is filled, where a 48 circle's fill starts 7 along the diagonal. */
    @Test fun theEndsCornerIsAButtonsAndNotACircle() {
        val drawn = draw { Estimate() }
        val end = checkNotNull(drawn.end())
        // The diagonal leaves a corner of 16 at 16 - 16/√2, 4.7, and a circle of 48 at 7.
        val fill = drawn.at(end.center.x, end.top + 4f)
        val filled = { by: Float -> DrawnPixels.matches(drawn.at(end.left + by, end.top + by), fill, 24) }
        assertTrue("filled 6 in from its corner", filled(6f))
        assertTrue("and not at 3", !filled(3f))
    }

    /** The symbol's box is 12 in and keeps 4 round it, so the symbol starts where the words do with none (decision 315). */
    @Test fun theWordsStartSixteenInAndSoDoesTheSymbol() {
        val bare = draw { Estimate(icon = null) }
        assertEquals("the time", 17f, bare.words("4 min").left - bare.card().left, 0.75f)
        val marked = draw { Estimate() }
        val glyph = marked.boxOf(marked.tree.unmerged.first { it.description == "Walking" })
        assertEquals("the symbol's middle", 17f + 12f, glyph.center.x - marked.card().left, 0.75f)
        assertEquals("the time beside it", 13f + 32f + 12f, marked.words("4 min").left - marked.card().left, 0.75f)
        assertEquals("the symbol in the middle of the height", marked.card().center.y, glyph.center.y, 0.75f)
    }

    /** With nothing to do End is not drawn, and the card is 16 in all round. */
    @Test fun withNothingToDoThereIsNoEnd() {
        val drawn = draw {
            KozmosRouteSummary(etaText = "4 min", distanceText = "201 m", modifier = Modifier.fillMaxWidth().testTag("card"), transportModeIcon = mark)
        }
        assertNull("End's fill", drawn.end())
        assertTrue("a button", drawn.tree.merged.none { it.click != null })
        assertEquals("the card's height", 82f, drawn.card().height, 0.5f)
        assertEquals("the time beside the symbol", 17f + 32f + 12f, drawn.words("4 min").left - drawn.card().left, 0.75f)
        assertEquals("the time from the top", 17f, drawn.words("4 min").top - drawn.card().top, 0.75f)
    }

    /** While it is previewed the route has Start and no End, whatever is passed. */
    @Test fun aPreviewHasStartAndNoEnd() {
        val drawn = draw {
            KozmosRouteSummary(
                etaText = "4 min", distanceText = "201 m", onEndRoute = {}, modifier = Modifier.fillMaxWidth().testTag("card"),
                state = KozmosRouteSummaryState.Preview, onStartNavigation = {}
            )
        }
        assertNull("End's fill", drawn.end())
        val start = drawn.boxOf(drawn.tree.merged.single { it.click != null })
        assertEquals("Start, as drawn, over the foot", 17f, drawn.card().bottom - (start.center.y + 22f), 0.75f)
        assertEquals("the card's height", 82f + 16f + 44f, drawn.card().height, 0.75f)
    }

    /** Taller words make a taller card: End keeps its size, its side and the middle. */
    @Test fun atTheLargestTextTheEndStaysInTheMiddle() {
        val drawn = draw(fontScale = 2f) { Estimate() }
        val card = drawn.card()
        val end = checkNotNull(drawn.end())
        assertTrue("the card grows: ${card.height}", card.height > 100f)
        assertEquals("its middle", card.center.y, end.center.y, 0.75f)
        assertEquals("its height", 48f, end.height, 0.75f)
        assertEquals("beside End", 9f, card.right - end.right, 0.75f)
        assertEquals("over the words as under them", 9f, drawn.words("4 min").top - card.top, 0.75f)
    }
}

/**
 * Which layout each way of calling KozmosRouteSummary takes. The estimate's
 * handler is optional now, and two words alone are still a destination and
 * its time: a call that compiled before draws what it drew.
 */
class KozmosRouteSummaryCallsTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    /** By the first words: the navigation layout's name is semibold, and the estimate's time bold. */
    private fun layoutOf(content: @Composable () -> Unit): String {
        val tree = paparazzi.readSemantics { KozmosMaterialTheme { Column { content() } } }
        val first = checkNotNull(tree.unmerged.first { it.texts.isNotEmpty() }.textLayout).layoutInput.style.fontWeight
        val names = tree.names()
        val end = names.contains("End route") || tree.merged.any { it.click != null && it.texts == listOf("End") }
        return (if (first == FontWeight.Bold) "estimate" else "navigation") +
            (if (end) ", End" else "") + (if (names.contains("Walking")) ", its lambda" else "")
    }

    private val words: @Composable () -> Unit = {
        Icon(KozmosPointrIcons.NavigationPointer01, contentDescription = "Walking")
    }

    @Test fun aCallThatCompiledBeforeDrawsWhatItDrew() {
        val none: (() -> Unit)? = null
        val some: (() -> Unit)? = {}
        val read = linkedMapOf<String, String>()
        fun call(name: String, content: @Composable () -> Unit) { read[name] = layoutOf(content) }
        call("two words") { KozmosRouteSummary("Gate 12", "6 min") }
        call("two words and a modifier") { KozmosRouteSummary("Gate 12", "6 min", modifier = Modifier) }
        call("a word and a distance") { KozmosRouteSummary("Gate 12", distanceText = "420 m") }
        call("two words and a lambda") { KozmosRouteSummary("Gate 12", "6 min") { words() } }
        call("two words and null") { KozmosRouteSummary("Gate 12", "6 min", null) }
        call("two words and no End") { KozmosRouteSummary("Gate 12", "6 min", onEndRoute = null) }
        call("two words and an End that may be null") { KozmosRouteSummary("Gate 12", "6 min", onEndRoute = some) }
        call("three words and an End") { KozmosRouteSummary("Gate 12", "6 min", "420 m", {}) }
        call("two words and an End") { KozmosRouteSummary("4 min", "201 m", {}) }
        call("two words, a named End") { KozmosRouteSummary("4 min", "201 m", onEndRoute = {}) }
        call("two words, an End, a modifier, a lambda") { KozmosRouteSummary("4 min", "201 m", {}, Modifier) { words() } }
        call("named, an End") { KozmosRouteSummary(etaText = "4 min", distanceText = "201 m", onEndRoute = {}) }
        // What is new, by name.
        call("named") { KozmosRouteSummary(etaText = "4 min", distanceText = "201 m") }
        call("named, a lambda") { KozmosRouteSummary(etaText = "4 min", distanceText = "201 m") { words() } }
        call("named, null") { KozmosRouteSummary(etaText = "4 min", distanceText = "201 m", onEndRoute = null) }
        call("named, no End today") { KozmosRouteSummary(etaText = "4 min", distanceText = "201 m", onEndRoute = none) }
        call("named, an End today") { KozmosRouteSummary(etaText = "4 min", distanceText = "201 m", onEndRoute = some) }
        assertEquals(
            linkedMapOf(
                "two words" to "navigation",
                "two words and a modifier" to "navigation",
                "a word and a distance" to "navigation",
                "two words and a lambda" to "navigation, its lambda",
                "two words and null" to "navigation",
                "two words and no End" to "navigation",
                "two words and an End that may be null" to "navigation, End",
                "three words and an End" to "navigation, End",
                "two words and an End" to "estimate, End",
                "two words, a named End" to "estimate, End",
                "two words, an End, a modifier, a lambda" to "estimate, End, its lambda",
                "named, an End" to "estimate, End",
                "named" to "estimate",
                "named, a lambda" to "estimate, its lambda",
                "named, null" to "estimate",
                "named, no End today" to "estimate",
                "named, an End today" to "estimate, End"
            ).entries.joinToString("\n"),
            read.entries.joinToString("\n")
        )
    }
}
