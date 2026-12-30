package com.kozmos.components.splitbutton

import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kozmos.components.Press
import com.kozmos.components.live
import com.kozmos.components.press
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * The two halves of a split button meet and are one height, whatever the
 * reader's font size and however long the words: they were 1dp apart, with the
 * page between them, and each kept its own height. The caret grows with the
 * words and its half with it, and both halves keep Android's 48 for a finger.
 */
class KozmosSplitButtonHalvesTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    /** The two halves in dp, main first, at a font [scale], in a room 320 wide. */
    private fun halves(scale: Float, label: String = "Publish"): List<Rect> {
        var found = emptyList<Rect>()
        paparazzi.live(content = {
            CompositionLocalProvider(LocalDensity provides Density(1f, scale)) {
                KozmosMaterialTheme {
                    Box(Modifier.fillMaxSize()) {
                        Box(Modifier.width(320.dp)) { KozmosSplitButton(label, {}, listOf(KozmosSplitContextMenuItem("Save draft") {})) }
                    }
                }
            }
        }) {
            frames(3)
            found = read().merged.filter { it.click != null }.map { it.bounds }.sortedBy { it.left }
        }
        assertEquals("a half is missing", 2, found.size)
        return found
    }

    @Test fun theHalvesMeetAtOneHeightAtEveryFontSizeAndLength() {
        for (scale in listOf(1f, 1.5f, 2f)) for (label in listOf("Publish", "Publish the changes to every venue in this account")) {
            val (main, menu) = halves(scale, label)
            val where = "at $scale, \"${label.take(12)}\""
            assertEquals("$where: the halves are apart", main.right, menu.left, 0f)
            assertEquals("$where: the halves' tops", main.top, menu.top, 0f)
            assertEquals("$where: the halves' feet", main.bottom, menu.bottom, 0f)
            assertTrue("$where: the menu's half is ${menu.width} wide", menu.width >= 44f)
            assertTrue("$where: the menu's half ends at ${menu.right}, past the room", menu.right <= 320f)
        }
    }

    @Test fun theCaretsHalfGrowsWithTheWords() {
        assertEquals("44 square", listOf(44f, 44f), halves(1f)[1].let { listOf(it.width, it.height) })
        val large = halves(2f)[1]
        // Android's own step for 16 at twice the size, which is not 32.
        val caret = with(Density(1f, 2f)) { 16.sp.toPx() }
        assertTrue("the caret does not grow: $caret", caret > 24f)
        assertEquals("its caret as large as the words", 28f + caret, large.width, 1f)
        assertTrue("as tall as the words need: ${large.height}", large.height > 50f)
    }

    @Test fun aRowThatScrollsSidewaysGivesTheWordsTheirOwnWidth() {
        val roomy = halves(1f)
        var scrolled = emptyList<Rect>()
        paparazzi.live(content = {
            CompositionLocalProvider(LocalDensity provides Density(1f, 1f)) {
                KozmosMaterialTheme {
                    Box(Modifier.fillMaxSize()) {
                        Row(Modifier.width(320.dp).horizontalScroll(rememberScrollState())) {
                            KozmosSplitButton("Publish", {}, listOf(KozmosSplitContextMenuItem("Save draft") {}))
                        }
                    }
                }
            }
        }) {
            frames(3)
            scrolled = read().merged.filter { it.click != null }.map { it.bounds }.sortedBy { it.left }
        }
        assertEquals("both halves, as wide and as tall as in a room", roomy, scrolled)
    }

    @Test fun rightToLeftTheMenuIsOnTheLeft() {
        var found = emptyList<Rect>()
        paparazzi.live(content = {
            CompositionLocalProvider(LocalDensity provides Density(1f, 1f), LocalLayoutDirection provides LayoutDirection.Rtl) {
                KozmosMaterialTheme {
                    Box(Modifier.fillMaxSize()) { KozmosSplitButton("Publish", {}, listOf(KozmosSplitContextMenuItem("Save draft") {})) }
                }
            }
        }) {
            frames(3)
            found = read().merged.filter { it.click != null }.map { it.bounds }.sortedBy { it.left }
        }
        val (menu, main) = found
        assertEquals("the menu's half is 44, on the left", 44f, menu.width, 0f)
        assertEquals("the halves meet", menu.right, main.left, 0f)
        assertTrue("the words' half is ${main.width} wide", main.width > 60f)
    }

    @Test fun aFingerFindsEitherHalfTwoAboveIt() {
        var main = 0
        paparazzi.live(content = {
            CompositionLocalProvider(LocalDensity provides Density(1f, 1f)) {
                KozmosMaterialTheme {
                    Box(Modifier.fillMaxSize()) { KozmosSplitButton("Publish", { main++ }, listOf(KozmosSplitContextMenuItem("Save draft") {})) }
                }
            }
        }) {
            frames(3)
            val (left, right) = read().merged.filter { it.click != null }.map { it.bounds }.sortedBy { it.left }
            assertEquals("the part keeps 48", 2f, left.top, 0.5f)
            press(Offset(left.center.x, left.top - 1.5f), Press.Finger)
            assertEquals("the main half", 1, main)
            press(Offset(right.center.x, right.bottom + 1.5f), Press.Finger)
            frames(5)
            assertEquals("the menu's half ran the main one", 1, main)
        }
    }
}
