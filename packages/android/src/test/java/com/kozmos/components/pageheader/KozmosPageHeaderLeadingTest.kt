package com.kozmos.components.pageheader

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.requiredWidth
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.ReadSemantics
import com.kozmos.components.live
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.traversalOrder
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * GAP-327: a page's mark before its title, a client's logo or its initials.
 * Its middle is on the middle of the title's first line, 12 before it; that
 * line grows to hold it, and the actions stand on it; it is no part of the
 * heading, and a header without one is what it was.
 */
class KozmosPageHeaderLeadingTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    private var density = 1f

    private fun read(width: Int = 800, rtl: Boolean = false, fontScale: Float = 1f, content: @Composable () -> Unit): ReadSemantics =
        paparazzi.readSemantics {
            val base = LocalDensity.current
            CompositionLocalProvider(
                LocalDensity provides Density(base.density, fontScale),
                LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr
            ) {
                density = LocalDensity.current.density
                KozmosMaterialTheme { Column(Modifier.requiredWidth(width.dp)) { content() } }
            }
        }

    private fun ReadSemantics.frame(words: String): Rect =
        unmerged.first { it.texts.contains(words) || it.description == words }.frame.let {
            Rect(it.left / density, it.top / density, it.right / density, it.bottom / density)
        }

    @Composable private fun Box(name: String, width: Int, height: Int = width) =
        Box(Modifier.size(width.dp, height.dp).semantics { contentDescription = name })

    @Composable private fun Header(mark: Int, title: String = "Northgate Health", size: KozmosPageHeaderSize = KozmosPageHeaderSize.Md) =
        KozmosPageHeader(
            title = title,
            description = "Three sites, forty buildings.",
            size = size,
            info = { Box("About", 28) },
            leading = { Box("Logo", mark) },
            actions = { Box("Save", 90, 44) }
        )

    @Test fun itStandsTwelveBeforeTheTitleOnItsFirstLinesMiddle() {
        for ((size, line) in listOf(KozmosPageHeaderSize.Md to 32f, KozmosPageHeaderSize.Lg to 36f)) for (mark in listOf(16, 48)) {
            val tree = read { Header(mark, size = size) }
            val logo = tree.frame("Logo")
            val title = tree.frame("Northgate Health")
            val on = "$size, a mark of $mark"
            assertEquals("$on: 12 before the title", 12f, title.left - logo.right, 0.5f)
            assertEquals("$on: at the page's start, as the description", tree.frame("Three sites, forty buildings.").left, logo.left, 0.5f)
            assertEquals("$on: on the title's line", title.top + line / 2, logo.center.y, 0.5f)
            assertEquals("$on: the actions are on it too", logo.center.y, tree.frame("Save").center.y, 0.5f)
            assertEquals("$on: and the info button", logo.center.y, tree.frame("About").center.y, 0.5f)
            assertEquals("$on: the header starts at the taller", 32f, minOf(title.top, logo.top), 0.5f)
            assertEquals("$on: the description is 4 under the taller", 4f, tree.frame("Three sites, forty buildings.").top - maxOf(title.bottom, logo.bottom), 0.5f)
        }
    }

    @Test fun aTitleOfSeveralLinesKeepsItOnTheFirst() {
        val title = "The Northgate and Eastgate Health Partnership"
        val tree = read(width = 320) { Header(24, title) }
        val words = tree.frame(title)
        assertTrue("the title wraps: ${words.height}", words.height > 60f)
        assertEquals(words.top + 16f, tree.frame("Logo").center.y, 0.5f)
        assertTrue("on the page: ${words.right}", words.right <= 320f - 16f)
        assertTrue("the actions go under the text", tree.frame("Save").top > tree.frame("Three sites, forty buildings.").bottom)
    }

    @Test fun itIsHeldToHalfTheWidth() {
        val tree = read(width = 332) { KozmosPageHeader(title = "Northgate", leading = { Box("Logo", 400, 20) }) }
        val content = 332f - 2 * tree.frame("Logo").left
        assertEquals(content / 2, tree.frame("Logo").width, 0.5f)
        assertEquals(12f, tree.frame("Northgate").left - tree.frame("Logo").right, 0.5f)
    }

    @Test fun rightToLeftItIsAtTheRight() {
        val tree = read(rtl = true) { Header(48) }
        assertEquals(12f, tree.frame("Logo").left - tree.frame("Northgate Health").right, 0.5f)
        assertEquals(tree.frame("Three sites, forty buildings.").right, tree.frame("Logo").right, 0.5f)
        assertTrue(tree.frame("Save").right < tree.frame("Northgate Health").left)
    }

    @Test fun atTheLargestTextItIsStillOnTheFirstLine() {
        val tree = read(width = 360, fontScale = 2f) { Header(40) }
        // Its line is 48 there.
        for (on in listOf("Logo", "About")) assertEquals(on, tree.frame("Northgate Health").top + 24f, tree.frame(on).center.y, 0.5f)
    }

    @Test fun anAddonWithNoRoomGoesUnderTheTitleNotTheMark() {
        val tree = read(width = 332) {
            KozmosPageHeader(title = "Northgate Health", leading = { Box("Logo", 40) }, titleAddon = { Box("Awaiting", 180, 24) })
        }
        assertTrue(tree.frame("Awaiting").top >= tree.frame("Northgate Health").bottom)
        assertEquals(tree.frame("Northgate Health").left, tree.frame("Awaiting").left, 0.5f)
        assertEquals("the title is past the mark", 12f, tree.frame("Northgate Health").left - tree.frame("Logo").right, 0.5f)
    }

    @Test fun oneThatDrawsNothingTakesNoRoom() {
        val without = read { KozmosPageHeader(title = "Northgate Health", description = "Three sites.") }
        for (with in listOf(
            read { KozmosPageHeader(title = "Northgate Health", description = "Three sites.", leading = null) },
            read { KozmosPageHeader(title = "Northgate Health", description = "Three sites.", leading = { }) }
        )) for (words in listOf("Northgate Health", "Three sites.")) assertEquals(words, without.frame(words), with.frame(words))
    }

    @Test fun theHeadingIsTheTitleAloneAndTheMarkIsReadBeforeIt() {
        val headings = read { Header(48) }.unmerged.filter { it.heading }
        assertEquals(listOf(listOf("Northgate Health")), headings.map { it.texts })
        var order = emptyList<String>()
        paparazzi.live(content = { KozmosMaterialTheme { Column(Modifier.requiredWidth(400.dp)) { Header(48) } } }) {
            order = view.traversalOrder()
        }
        assertEquals(listOf("Logo", "Northgate Health", "About", "Save", "Three sites, forty buildings."), order)
    }
}
