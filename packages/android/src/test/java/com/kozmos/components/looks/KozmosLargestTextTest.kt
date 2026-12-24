package com.kozmos.components.looks

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInRoot
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.ReadNode
import com.kozmos.components.ReadSemantics
import com.kozmos.components.badge.KozmosBadge
import com.kozmos.components.badge.KozmosBadgeSize
import com.kozmos.components.categorytile.KozmosCategoryTile
import com.kozmos.components.counter.KozmosCounter
import com.kozmos.components.counter.KozmosCounterSize
import com.kozmos.components.drawPart
import com.kozmos.components.floorselector.KozmosFloorSelector
import com.kozmos.components.floorselector.KozmosFloorSelectorVariant
import com.kozmos.components.icon.kozmosIconVector
import com.kozmos.components.iconbutton.KozmosIconButton
import com.kozmos.components.iconbutton.KozmosIconButtonVariant
import com.kozmos.components.metastrip.KozmosMetaStrip
import com.kozmos.components.metastrip.KozmosMetaStripItem
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.readSemantics
import com.kozmos.components.stepper.KozmosStepper
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.tree.TreeCount
import com.kozmos.contracts.KozmosCategoryPresentation
import com.kozmos.contracts.KozmosFloorPresentation
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.kozmosLineToPx
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * A reader's font size twice the default, the largest Android offers: words
 * grow, so a shape of a fixed height that holds them has to grow too. These
 * cut their words, or ran them into what is beside them.
 */
class KozmosLargestTextTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private var pixelsPerDp = 1f

    private fun read(rtl: Boolean = false, fontScale: Float = 2f, content: @Composable () -> Unit): ReadSemantics = paparazzi.readSemantics {
        pixelsPerDp = LocalDensity.current.density
        CompositionLocalProvider(
            LocalDensity provides Density(pixelsPerDp, fontScale),
            LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr
        ) { KozmosMaterialTheme { content() } }
    }

    private fun ReadSemantics.text(words: String): ReadNode = unmerged.first { it.textLayout != null && words in it.texts }
    private fun ReadSemantics.tagged(tag: String): ReadNode = unmerged.first { it.tag == tag }
    private val ReadNode.high get() = frame.height / pixelsPerDp
    private val ReadNode.wide get() = frame.width / pixelsPerDp

    private val counts: List<Pair<String, @Composable () -> Unit>> = listOf(
        "Counter" to { KozmosCounter("3") },
        "small Counter" to { KozmosCounter("3", size = KozmosCounterSize.Sm) },
        "Tree's count" to { TreeCount(3) },
        "icon Badge" to { KozmosBadge("3", size = KozmosBadgeSize.Icon) }
    )

    @Test fun aCountIsWholeInItsPillAndOneFigureKeepsItsCircle() {
        for ((name, count) in counts) {
            val tree = read { Box(Modifier.testTag("pill")) { count() } }
            assertFalse("$name: its number is cut", tree.text("3").textLayout!!.hasVisualOverflow)
            val pill = tree.tagged("pill")
            assertEquals("$name: a circle", pill.high, pill.wide, 0.5f)
        }
    }

    /** The least heights are heights: at the default size the pills are what they were. */
    @Test fun atTheDefaultSizeAPillIsItsOwnSize() {
        for ((count, side) in counts zip listOf(20f, 18f, 20f, 32f)) {
            val pill = read(fontScale = 1f) { Box(Modifier.testTag("pill")) { count.second() } }.tagged("pill")
            assertEquals(count.first, side to side, pill.wide to pill.high)
        }
    }

    @Test fun aSmallBadgesWordsAreWhole() {
        val tree = read { KozmosBadge("New", size = KozmosBadgeSize.Sm, counter = "2", showCounter = true) }
        for (words in listOf("New", "2")) assertFalse("\"$words\" is cut", tree.text(words).textLayout!!.hasVisualOverflow)
    }

    @Test fun aFactsNameIsWholeInTheStrip() {
        val facts = @Composable { KozmosMetaStrip(listOf(KozmosMetaStripItem("Travel time", "12 min", true)), Modifier.testTag("strip")) }
        assertEquals("the board's 64 between its lines at the default size", 66f, read(fontScale = 1f) { facts() }.tagged("strip").high, 0.5f)
        assertFalse("the name is cut", read { facts() }.text("Travel time").textLayout!!.hasVisualOverflow)
    }

    /** The first step took its whole name, and the last had room for four letters: "Navi", "gate". */
    @Test fun aSteppersNamesShareTheRow() {
        for (rtl in listOf(false, true)) {
            val tree = read(rtl) { Box(Modifier.width(320.dp)) { KozmosStepper(listOf("Choose destination", "Review route", "Navigate"), 1) } }
            val names = listOf("Choose destination", "Review route", "Navigate").map { tree.text(it) }
            assertEquals("lines of each name, right to left: $rtl", listOf(2, 2, 1), names.map { it.textLayout!!.lineCount })
            val inOrder = if (rtl) names.reversed() else names
            assertTrue("names run into each other", inOrder.zipWithNext().all { (a, b) -> a.frame.right <= b.frame.left + 0.5f })
        }
    }

    /** The level stood on the way down's mark: the tile is taller by what the level's line grew. */
    @Test fun aCollapsedFloorsMarksAreClearOfItsLevel() {
        val floors = listOf("3", "2").map { KozmosFloorPresentation(it, "Level $it", it) }
        val selector = @Composable { KozmosFloorSelector(floors, "3", {}, variant = KozmosFloorSelectorVariant.Collapsible) }
        fun tile(fontScale: Float) = read(fontScale = fontScale) { selector() }.merged.first { it.click != null }
        assertEquals("at the default size", 48f to 48f, tile(1f).let { it.wide to it.high })
        val grown = with(Density(pixelsPerDp, 2f)) { kozmosLineToPx(14.sp, 16.sp) / pixelsPerDp } - 16f
        assertEquals("taller by what its level's line grew", 48f + grown, tile(2f).high, 0.5f)
    }

    /** The count hangs over the icon's corner, 4 clear of it at every size. */
    @Test fun aCategorysCountIsClearOfItsIcon() {
        fun gap(fontScale: Float): Float {
            var icon = 0f
            var tile = 0f
            val category = KozmosCategoryPresentation("a", "Shops", resultCount = 12)
            val tree = read(fontScale = fontScale) {
                Column {
                    Box(Modifier.testTag("count")) { KozmosCounter("12") }
                    Box(Modifier.onGloballyPositioned { tile = it.positionInRoot().y }) {
                        KozmosCategoryTile(category, {}, icon = { Box(Modifier.size(24.dp).onGloballyPositioned { icon = it.positionInRoot().y }) })
                    }
                }
            }
            // The count hangs from 4 above the square, where the tile starts.
            return (icon - tile) / pixelsPerDp - tree.tagged("count").high
        }
        assertEquals(gap(1f), gap(2f), 0.5f)
    }

    /** The count is drawn, not laid out: its pill is found by its colour. */
    @Test fun anIconButtonsCountIsWhole() {
        var fill = 0
        val part = paparazzi.drawPart(frames, zoom = 2f) {
            fill = KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle.toArgb()
            CompositionLocalProvider(LocalDensity provides Density(LocalDensity.current.density, 2f)) {
                Box(Modifier.size(80.dp)) {
                    KozmosIconButton(kozmosIconVector("bell-01")!!, {}, modifier = Modifier.align(Alignment.Center), variant = KozmosIconButtonVariant.Ghost, counter = 88)
                }
            }
        }
        val pill = part.extent { DrawnPixels.matches(it, fill, 6) }!!
        val line = Density(1f, 2f).kozmosLineToPx(11.sp)
        assertEquals("as tall as its number's line", line, pill.height, 1.5f)
    }
}
