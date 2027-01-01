package com.kozmos.components.looks

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.accordion.KozmosAccordion
import com.kozmos.components.accordion.KozmosAccordionContent
import com.kozmos.components.accordion.KozmosAccordionItem
import com.kozmos.components.accordion.KozmosAccordionTrigger
import com.kozmos.components.dialog.KozmosDialogContent
import com.kozmos.components.dialog.KozmosDialogPanel
import com.kozmos.components.drawPart
import com.kozmos.components.drawer.KozmosDrawerContent
import com.kozmos.components.drawer.KozmosDrawerSide
import com.kozmos.components.drawer.KozmosDrawerWords
import com.kozmos.components.drawer.KozmosFixedDrawerLayer
import com.kozmos.components.menu.KozmosMenuContent
import com.kozmos.components.menu.KozmosMenuContentType
import com.kozmos.components.menu.KozmosMenuItem
import com.kozmos.components.menu.KozmosMenuItems
import com.kozmos.components.navigationitem.KozmosNavigationItem
import com.kozmos.components.navigationitem.KozmosNavigationItemContent
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.sidebar.KozmosSidebar
import com.kozmos.components.sidebar.KozmosSidebarVariant
import com.kozmos.components.stepper.KozmosStepper
import com.kozmos.components.tree.KozmosTree
import com.kozmos.components.tree.KozmosTreeDensity
import com.kozmos.components.tree.KozmosTreeNode
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** The page parts' faults, each measured against what React draws. */
class KozmosContentLooksTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private fun PartDrawing.words(text: String): Rect = boxOf(tree.unmerged.first { it.texts == listOf(text) })

    /** An open answer: from its title's edge, 14 on 20, 16 over the line, and the line under both. */
    @Test fun anAnswerIsUnderItsTitleAndOverTheLine() {
        var line = 0
        val drawn = paparazzi.drawPart(frames, zoom = 1f) {
            line = KozmosThemeTokens.semanticsBorderSubtle.toArgb()
            KozmosAccordion(Modifier.width(300.dp)) {
                KozmosAccordionItem {
                    KozmosAccordionTrigger("a", "a", {}, "Where are the lifts?")
                    KozmosAccordionContent("a", "a") { Text("By the entrance.") }
                }
            }
        }
        val title = drawn.words("Where are the lifts?")
        val answer = drawn.words("By the entrance.")
        assertEquals("the title's start", 0f, title.left, 0.5f)
        assertEquals("the answer's start", title.left, answer.left, 0.5f)
        assertEquals("the answer's line", 20f, answer.height, 0.6f)
        // Under the answer: the edges of its grey letters are the line's grey too.
        val lines = checkNotNull(drawn.extent(Rect(0f, answer.bottom, 300f, answer.bottom + 40f)) { DrawnPixels.matches(it, line, 3) })
        assertEquals("the line's place", answer.bottom + 16f, lines.top, 1f)
        assertTrue("a second line: $lines", lines.height < 2f)
    }

    /** 16 from the window at each side, and its own width where there is more room. */
    @Test fun aDialogKeepsSixteenFromTheWindow() {
        fun width(room: Int) = paparazzi.drawPart(frames, zoom = 0.5f) {
            Box(Modifier.width(room.dp)) { KozmosDialogPanel({}, KozmosDialogContent("Delete this level?", "Its places and its routes go with it, for every visitor, once you publish the map."), Modifier.testTag("dialog")) }
        }.let { drawn -> drawn.boxOf(drawn.tree.unmerged.first { it.tag == "dialog" }).width }
        assertEquals("in a phone's 400", 368f, width(400), 1f)
        assertEquals("in a tablet's 640", 512f, width(640), 1f)
    }

    /** Every side's close is in the panel's corner, 8 from its top and end inside its line where it has one, and its words stop 12 before it. */
    @Test fun aDrawersCloseIsAtItsTitlesEnd() {
        val wrong = mutableListOf<String>()
        for (side in KozmosDrawerSide.values()) {
            val drawn = paparazzi.drawPart(frames, zoom = 1f) {
                Box(Modifier.height(500.dp)) {
                    KozmosFixedDrawerLayer(side, true, "Layers", "Close drawer", {}) {
                        KozmosDrawerWords(KozmosDrawerContent("Layers", "Review visibility, routing and publishing for every one of the layers of this map.", side = side)) {}
                    }
                }
            }
            val window = drawn.boxOf(drawn.tree.merged.first { it.description == "Close drawer" && it.bounds.width > 300f })
            val close = drawn.boxOf(drawn.tree.merged.first { it.description == "Close drawer" && it.click != null && it.bounds.width < 200f })
            val words = drawn.boxOf(drawn.tree.unmerged.first { node -> node.texts.any { it.startsWith("Review") } })
            // The panel starts 18 over its title, its 16 and the title's own
            // 2, and its line, on the edge that faces the page, is one more.
            val top = drawn.words("Layers").top - if (side == KozmosDrawerSide.Bottom) 19f else 18f
            val end = window.left + if (side == KozmosDrawerSide.Left) minOf(window.width - 48f, 384f) else window.width
            val off = listOf(end - close.center.x, close.center.y - top).map { Math.round(it) }
            if (off != listOf(if (side == KozmosDrawerSide.Left) 31 else 30, if (side == KozmosDrawerSide.Bottom) 31 else 30)) wrong += "$side: the close's centre is $off from the panel's end and top"
            // Its 44 as drawn starts 2 inside its 48 target.
            if (words.right > close.left + 2f - 12f + 0.6f) wrong += "$side: the words end at ${words.right}, not 12 before the close at ${close.left + 2f}"
        }
        assertEquals(emptyList<String>(), wrong)
    }

    /** Only a checkbox or a radio menu keeps a column for its marks. */
    @Test fun aPlainMenusWordsStartAtItsEdge() {
        fun start(type: KozmosMenuContentType) = paparazzi.drawPart(frames, zoom = 1f) {
            Column(Modifier.width(200.dp)) { KozmosMenuItems(KozmosMenuContent(items = listOf(KozmosMenuItem("Rename")), contentType = type), {}, {}) }
        }.words("Rename").left
        val marked = listOf(KozmosMenuContentType.Checkbox, KozmosMenuContentType.Radio)
        assertEquals(KozmosMenuContentType.values().associateWith { if (it in marked) 32f else 8f }, KozmosMenuContentType.values().associateWith { Math.round(start(it)).toFloat() })
    }

    /** A count in the badge is 12 on the item's own 20 line, as React's. */
    @Test fun anItemsBadgeIsSmallType() {
        val drawn = paparazzi.drawPart(frames, zoom = 1f) { KozmosNavigationItem(label = "Alerts", content = KozmosNavigationItemContent.Badge, badge = { Text("3") }) }
        assertEquals("the count's line", 20f, drawn.words("3").height, 0.6f)
    }

    /** The edge that faces the page has its line, expanded as on the rail. */
    @Test fun aSidebarHasAnEdge() {
        for (variant in KozmosSidebarVariant.values()) for (dark in listOf(false, true)) {
            var line = 0
            val drawn = paparazzi.drawPart(frames, dark) {
                line = KozmosThemeTokens.semanticsBorderSubtle.toArgb()
                Box(Modifier.height(200.dp)) { KozmosSidebar(Modifier.testTag("sidebar"), variant, navigation = {}) }
            }
            val box = drawn.boxOf(drawn.tree.unmerged.first { it.tag == "sidebar" })
            assertTrue("$variant, dark $dark: no line at its edge", DrawnPixels.matches(drawn.at(box.right - 0.5f, 100f), line, 6))
        }
    }

    /** The line runs through the circles' middles, which stay level beside a name on two lines. */
    @Test fun aSteppersLineIsLevelWithItsCircles() {
        var theme = 0
        val drawn = paparazzi.drawPart(frames, zoom = 1f) {
            theme = KozmosThemeTokens.primitivesColorsTheme600.toArgb()
            KozmosStepper(listOf("Choose", "Go"), 1, Modifier.width(300.dp))
        }
        val names = listOf("Choose", "Go").map { drawn.words(it) }
        val line = checkNotNull(drawn.extent(Rect(names[0].right + 20f, 0f, names[1].left - 40f, 60f)) { DrawnPixels.matches(it, theme, 6) })
        // The circle is 32, at the step's top.
        assertEquals("the line's middle", 16f, line.center.y, 0.6f)
    }

    /** A row is 44, for a finger, at either density. */
    @Test fun aTreesRowsAreFortyFour() {
        fun apart(density: KozmosTreeDensity) = paparazzi.drawPart(frames, zoom = 1f) {
            Box(Modifier.height(200.dp).width(200.dp)) { KozmosTree(listOf(KozmosTreeNode("a", "Atrium"), KozmosTreeNode("b", "Baggage")), density = density) }
        }.let { it.words("Baggage").top - it.words("Atrium").top }
        assertEquals("by default", 44f, apart(KozmosTreeDensity.Default), 0.6f)
        assertEquals("compact", 44f, apart(KozmosTreeDensity.Compact), 0.6f)
    }
}
