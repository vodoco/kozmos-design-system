package com.kozmos.components.looks

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.categoryfield.KozmosCategoryField
import com.kozmos.components.drawPart
import com.kozmos.components.emptystate.KozmosEmptyState
import com.kozmos.components.emptystate.KozmosEmptyStateSize
import com.kozmos.components.mapinfopanel.KozmosMapInfoContent
import com.kozmos.components.mapinfopanel.KozmosMapInfoEntry
import com.kozmos.components.mapinfopanel.KozmosMapInfoPanel
import com.kozmos.components.metastrip.KozmosMetaStrip
import com.kozmos.components.metastrip.KozmosMetaStripItem
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.poicard.KozmosPOICard
import com.kozmos.components.poiresultlist.KozmosPOIResultList
import com.kozmos.components.poiresultlist.KozmosPOIResultListItem
import com.kozmos.components.savelocationcard.KozmosSaveLocationCard
import com.kozmos.contracts.KozmosPOIPresentation
import com.kozmos.contracts.KozmosPOIResultPresentation
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** The place and map parts' faults, each measured against what React draws. */
class KozmosPlaceLooksTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** The icon fills its 28 box whatever size it came in. */
    @Test fun aCategoryFieldsIconFillsItsBox() {
        for (size in listOf(20, 24)) {
            val drawn = paparazzi.drawPart(frames, zoom = 1f) { KozmosCategoryField("Food", {}, icon = { Box(Modifier.size(size.dp).background(Color.Red)) }) }
            val icon = checkNotNull(drawn.extent { it == Color.Red.toArgb() })
            assertEquals("how wide an icon of $size is", 28f, icon.width, 0.7f)
            assertEquals("how tall an icon of $size is", 28f, icon.height, 0.7f)
        }
    }

    /** The links stand side by side, in the theme's colour, medium and underlined. */
    @Test fun theInformationsLinksAreARow() {
        val content = KozmosMapInfoContent("About", links = listOf(KozmosMapInfoEntry("t", "Terms", "https://kozmos.test/t"), KozmosMapInfoEntry("p", "Privacy", "https://kozmos.test/p")))
        var theme = 0
        val drawn = paparazzi.drawPart(frames, zoom = 1f) {
            theme = KozmosThemeTokens.primitivesColorsTheme600.toArgb()
            KozmosMapInfoPanel(content, {}, Modifier.height(300.dp))
        }
        val links = listOf("Terms", "Privacy").map { name -> drawn.tree.unmerged.first { it.texts == listOf(name) } }
        val (terms, privacy) = links.map { drawn.boxOf(it) }
        assertEquals("the two links' tops", terms.top, privacy.top, 0.5f)
        assertEquals("between the two", 16f, privacy.left - terms.right, 1f)
        assertEquals(listOf(500, 500), links.map { it.fontWeight?.weight ?: it.textLayout?.layoutInput?.style?.fontWeight?.weight })
        assertTrue("not the theme's colour", listOf(terms, privacy).all { drawn.count(theme, it, tolerance = 3) > 10 })
    }

    /** Lines over and under the facts. */
    @Test fun aMetaStripHasItsTwoLines() {
        var line = 0
        val drawn = paparazzi.drawPart(frames) {
            line = KozmosThemeTokens.semanticsBorderSubtle.toArgb()
            KozmosMetaStrip(listOf(KozmosMetaStripItem("Time", "12 min"), KozmosMetaStripItem("Distance", "210 m")), Modifier.width(140.dp).testTag("strip"))
        }
        val box = drawn.boxOf(drawn.tree.unmerged.first { it.tag == "strip" })
        for ((name, y) in listOf("over" to box.top + 0.5f, "under" to box.bottom - 0.5f)) {
            assertTrue("no line $name the facts", DrawnPixels.matches(drawn.at(30f, y), line, 6))
        }
    }

    /** The card fills its room, with the container's edge. */
    @Test fun aPlacesCardFillsItsRoomAndHasAnEdge() {
        val wide = paparazzi.drawPart(frames, zoom = 1f) { Box(Modifier.width(320.dp)) { KozmosPOICard("Harbour Coffee", Modifier.testTag("card")) } }
        assertEquals("the card's width", 320f, wide.boxOf(wide.tree.unmerged.first { it.tag == "card" }).width, 0.6f)
        for (dark in listOf(false, true)) {
            var edge = 0
            val drawn = paparazzi.drawPart(frames, dark) {
                edge = KozmosThemeTokens.semanticsBorderSubtle.toArgb()
                KozmosPOICard("Harbour Coffee", Modifier.testTag("card"))
            }
            val card = drawn.boxOf(drawn.tree.unmerged.first { it.tag == "card" })
            assertTrue("no edge, dark $dark", DrawnPixels.matches(drawn.at(0.5f, card.center.y), edge, 6))
        }
    }

    private val places = listOf("a", "b").map { KozmosPOIResultListItem(KozmosPOIPresentation(it, "Place $it", floorLabel = "Level 1"), KozmosPOIResultPresentation(it, 1)) }

    /** The announced count takes no room: every first result stood 13 lower for it. */
    @Test fun aListsFirstResultIsAtItsTop() {
        val drawn = paparazzi.drawPart(frames, zoom = 1f) { KozmosPOIResultList(places, "2 places", {}, Modifier.testTag("list")) }
        val list = drawn.boxOf(drawn.tree.unmerged.first { it.tag == "list" })
        val rows = drawn.tree.merged.filter { it.click != null }.map { drawn.boxOf(it) }
        assertEquals("over the first result", 0f, rows[0].top - list.top, 0.5f)
        assertEquals("between two results", 12f, rows[1].top - rows[0].bottom, 0.6f)
        val said = drawn.tree.merged.mapNotNull { it.words }
        assertTrue("the count is said first: $said", said.indexOf("2 places") in 0 until said.indexOfFirst { it.startsWith("Place a") })
    }

    /** An empty state pads itself; the slot adds nothing to it, and pads words. */
    @Test fun anEmptyListIsAsTallAsItsEmptyState() {
        fun height(empty: @Composable () -> Unit) = paparazzi.drawPart(frames, zoom = 1f) { KozmosPOIResultList(emptyList(), "No places", {}, Modifier.testTag("list"), emptyState = empty) }
            .let { drawn -> drawn.boxOf(drawn.tree.unmerged.first { it.tag == "list" }).height }
        val compact = paparazzi.drawPart(frames, zoom = 1f) { KozmosEmptyState("No places found", "Try another word.", size = KozmosEmptyStateSize.Compact, modifier = Modifier.testTag("empty")) }
            .let { drawn -> drawn.boxOf(drawn.tree.unmerged.first { it.tag == "empty" }).height }
        assertEquals("round an empty state", compact, height { KozmosEmptyState("No places found", "Try another word.") }, 1f)
        assertEquals("round words", 48f + 20f, height { Box(Modifier.size(40.dp, 20.dp)) }, 1f)
    }

    /** Two actions on one line, each on one line of its own. */
    @Test fun aSavedPlacesActionsAreAsWideAsTheirWords() {
        val drawn = paparazzi.drawPart(frames, zoom = 0.8f) { KozmosSaveLocationCard(Modifier.width(370.dp), isSaved = true, onSaveToggle = {}, onRouteToLocation = {}) }
        val buttons = drawn.tree.merged.filter { it.click != null && it.texts.isNotEmpty() }
        assertEquals(buttons.map { it.texts }.toString(), 2, buttons.size)
        for (words in listOf("Remove Location", "Guide Me")) {
            val text = drawn.tree.unmerged.first { it.texts == listOf(words) }
            assertEquals("lines of \"$words\"", 1, checkNotNull(text.textLayout).lineCount)
        }
        val (first, second) = buttons.map { drawn.boxOf(it) }
        assertEquals("one line of actions", first.center.y, second.center.y, 0.6f)
        assertEquals("they fill the card, 16 inside its line at each side", 336f, maxOf(first.right, second.right) - minOf(first.left, second.left), 1f)
    }
}
