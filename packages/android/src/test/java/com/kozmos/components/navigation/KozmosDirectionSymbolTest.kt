package com.kozmos.components.navigation

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.directionstep.KozmosDirectionStep
import com.kozmos.components.drawPart
import com.kozmos.components.icon.KozmosIcon
import com.kozmos.components.icon.KozmosIconSize
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.routesummary.KozmosRouteSummary
import com.kozmos.contracts.KozmosDirectionKind
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * A direction's symbol stands on the card with no circle behind it (decision
 * 315): 24, in the theme's colour, in the middle of a box of 32, and the words
 * 12 after the box. In a route's estimate, with End and without, and in a step.
 */
class KozmosDirectionSymbolTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** @param inset the box from the card's start, its line's 1 with it where the card counts it. */
    private class Card(val name: String, val inset: Float, val height: Float, val words: String, val draw: @Composable () -> Unit)

    // Up, whose arrow is 16 wide and tall when it is 24.
    private val up: @Composable () -> Unit = { KozmosIcon("arrow-up", size = KozmosIconSize.Lg) }

    private val cards = listOf(
        Card("the estimate", 17f, 82f, "4 min") { Estimate(up) },
        Card("the estimate with End", 13f, 66f, "4 min") { Estimate(up) {} },
        Card("a step", 12f, 64f, "Go straight on") {
            KozmosDirectionStep(KozmosDirectionKind.Straight, "Go straight on", Modifier.testTag("card"), distance = "40 m")
        },
        // Its words are lower than the symbol's old circle was, which held it this tall.
        Card("a step of one line", 12f, 64f, "Go straight on") {
            KozmosDirectionStep(KozmosDirectionKind.Straight, "Go straight on", Modifier.testTag("card"))
        }
    )

    @Composable private fun Estimate(icon: @Composable () -> Unit, end: (() -> Unit)? = null) = KozmosRouteSummary(
        etaText = "4 min", distanceText = "201 m", onEndRoute = end, modifier = Modifier.fillMaxWidth().testTag("card"), transportModeIcon = icon
    )

    private fun PartDrawing.card(): Rect = boxOf(tree.unmerged.first { it.tag == "card" })
    private fun PartDrawing.words(text: String): Rect = boxOf(tree.unmerged.first { it.texts == listOf(text) })

    /** The room before [words], clear of the card's line and its corners. */
    private fun PartDrawing.before(words: String): Rect = card().let { Rect(it.left + 8f, it.top + 8f, words(words).left - 2f, it.bottom - 8f) }

    @Test fun theSymbolIsTwentyFourInABoxOfThirtyTwo() {
        val wrong = mutableListOf<String>()
        for (card in cards) {
            val drawn = paparazzi.drawPart(frames, zoom = 1f) { card.draw() }
            val outer = drawn.card()
            fun off(what: String, meant: Float, is_: Float) {
                if (!PartDrawing.near(meant, is_)) wrong += "${card.name}: $what is $is_, not $meant"
            }
            off("its height", card.height, outer.height)
            off("the words, from its start,", card.inset + 32f + 12f, drawn.words(card.words).left - outer.left)
            val fill = drawn.at(drawn.words(card.words).left - 4f, outer.center.y)
            val ink = checkNotNull(drawn.extent(drawn.before(card.words)) { !DrawnPixels.matches(it, fill, 60) }) { "${card.name}: no symbol" }
            off("the symbol's middle, from its start,", card.inset + 16f, ink.center.x - outer.left)
            off("the symbol's middle, from its top,", outer.height / 2, ink.center.y - outer.top)
            off("the arrow's width", 16f, ink.width)
        }
        assertEquals("", wrong.joinToString("\n"))
    }

    /** All there is before the words is the card's own surface, and the symbol in theme 600. */
    @Test fun nothingIsFilledBehindIt() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) for (card in cards) {
            var ink = 0
            val drawn = paparazzi.drawPart(frames, dark = dark, zoom = 1f) {
                ink = KozmosThemeTokens.primitivesColorsTheme600.toArgb()
                card.draw()
            }
            val name = card.name + if (dark) ", dark" else ""
            val before = drawn.before(card.words)
            val fill = drawn.at(drawn.words(card.words).left - 4f, drawn.card().center.y)
            // Under the arrow and beside it, where a circle of 40 or of 32 was.
            val behind = Rect(before.center.x - 14f, before.center.y + 9.5f, before.center.x + 14f, before.center.y + 15f)
            if (drawn.extent(behind) { !DrawnPixels.matches(it, fill, 2) } != null) wrong += "$name: something is filled behind its symbol"
            if (drawn.count(ink, before) < 40) wrong += "$name: its symbol is not in theme 600"
        }
        assertEquals("", wrong.joinToString("\n"))
    }

    /** Kozmos's icon is 24 there whatever size it names; what is not one keeps its own size, in the middle. */
    @Test fun aKozmosIconIsTwentyFourThereAndAnAppsOwnContentKeepsItsSize() {
        val contents = listOf<Triple<String, Float, @Composable () -> Unit>>(
            Triple("a KozmosIcon of 20", 24f) { KozmosIcon("arrow-up", size = KozmosIconSize.Md, contentDescription = "Mark") },
            Triple("a KozmosIcon of 32", 24f) { KozmosIcon("arrow-up", size = KozmosIconSize.Xl, contentDescription = "Mark") },
            Triple("an Icon with no size", 24f) { Icon(KozmosPointrIcons.ArrowUp, "Mark") },
            Triple("an Icon of 20", 20f) { Icon(KozmosPointrIcons.ArrowUp, "Mark", Modifier.size(20.dp)) },
            Triple("an app's own box", 28f) { Box(Modifier.size(28.dp).semantics { contentDescription = "Mark" }) },
            Triple("one too large", 32f) { Box(Modifier.size(48.dp).semantics { contentDescription = "Mark" }) }
        )
        val wrong = mutableListOf<String>()
        for ((name, size, content) in contents) {
            val drawn = paparazzi.drawPart(frames, zoom = 1f) { Estimate(content) }
            val mark = drawn.boxOf(drawn.tree.unmerged.first { it.description == "Mark" })
            if (!PartDrawing.near(size, mark.width)) wrong += "$name: ${mark.width} wide, not $size"
            if (!PartDrawing.near(17f + 16f, mark.center.x - drawn.card().left)) wrong += "$name: its middle is ${mark.center.x - drawn.card().left} in"
            if (!PartDrawing.near(drawn.card().center.y, mark.center.y)) wrong += "$name: it is not in the card's middle"
        }
        // A word stays in the middle too.
        val word = paparazzi.drawPart(frames, zoom = 1f) { Estimate({ Text("B7") }) }
        if (!PartDrawing.near(17f + 16f, word.words("B7").center.x - word.card().left)) wrong += "a word: it is not in the middle"
        assertEquals("", wrong.joinToString("\n"))
    }

    /** Only the icon passed is sized: one inside an app's own content is the size it names. */
    @Test fun anIconInsideAnAppsOwnContentKeepsItsSize() {
        val drawn = paparazzi.drawPart(frames) {
            Estimate({
                Box(Modifier.size(28.dp).semantics { contentDescription = "Badge" }, contentAlignment = Alignment.Center) {
                    KozmosIcon("arrow-up", size = KozmosIconSize.Sm, contentDescription = "Mark")
                }
            })
        }
        fun wide(name: String) = drawn.boxOf(drawn.tree.unmerged.first { it.description == name }).width
        assertEquals("the app's box", 28f, wide("Badge"), 0.75f)
        assertEquals("the icon in it", 16f, wide("Mark"), 0.75f)
    }

    /** Outside the card an icon is the size it names. */
    @Test fun aKozmosIconElsewhereKeepsItsSize() {
        val drawn = paparazzi.drawPart(frames, zoom = 1f) { KozmosIcon("arrow-up", size = KozmosIconSize.Md, contentDescription = "Mark") }
        val mark = drawn.tree.unmerged.first { it.description == "Mark" }
        assertTrue("${drawn.boxOf(mark).width}", PartDrawing.near(20f, drawn.boxOf(mark).width))
    }
}
