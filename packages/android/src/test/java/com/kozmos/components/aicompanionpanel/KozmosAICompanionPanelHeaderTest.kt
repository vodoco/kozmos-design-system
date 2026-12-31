package com.kozmos.components.aicompanionpanel

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.requiredWidth
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.compositeOver
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.button.KozmosButtonEmotion
import com.kozmos.components.button.KozmosButtonSize
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.drawPart
import com.kozmos.components.icon.kozmosIconVector
import com.kozmos.components.iconbutton.KozmosIconButton
import com.kozmos.components.iconbutton.KozmosIconButtonVariant
import com.kozmos.components.live
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.traversalOrder
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * The header of the assistant's panel on a phone 320 wide: the app's `actions`
 * before the close (GAP-501), where they and the title stand, and what gives
 * way; and `headerVariant` Panel (GAP-506), without the mark or the line. The
 * measures are the web's.
 */
class KozmosAICompanionPanelHeaderTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val long = "Assistant for the northern campus"

    @Composable private fun Ask(name: String) =
        KozmosIconButton(kozmosIconVector("plus"), {}, name, variant = KozmosIconButtonVariant.Ghost)

    private fun draw(rtl: Boolean = false, fontScale: Float = 1f, content: @Composable () -> Unit): PartDrawing = paparazzi.drawPart(frames, zoom = 1f) {
        CompositionLocalProvider(
            LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr,
            LocalDensity provides Density(LocalDensity.current.density, fontScale)
        ) { Box(Modifier.requiredWidth(320.dp).height(320.dp)) { content() } }
    }

    private fun assertNear(what: String, expected: Float, actual: Float) =
        assertTrue("$what: $actual, not $expected", PartDrawing.near(actual, expected))

    /** A button as it is drawn, 44: its target is 2 larger on every side. */
    private fun PartDrawing.button(name: String): Rect {
        val box = boxOf(tree.named(name))
        return if (box.height > 46f) Rect(box.left + 2f, box.top + 2f, box.right - 2f, box.bottom - 2f) else box
    }

    private fun PartDrawing.origin(): Rect = boxOf(tree.unmerged.single { it.paneTitle != null })

    @Test fun anActionStandsBeforeTheCloseAndTheTitleGivesWay() {
        for (rtl in listOf(false, true)) {
            val drawing = draw(rtl) { KozmosAICompanionPanel(title = long, onClose = {}, actions = { Ask("New conversation") }) {} }
            val panel = drawing.origin()
            fun start(box: Rect) = if (rtl) panel.right - box.right else box.left - panel.left
            fun end(box: Rect) = if (rtl) panel.right - box.left else box.right - panel.left
            val close = drawing.button("Close assistant")
            val ask = drawing.button("New conversation")
            val title = drawing.boxOf(drawing.tree.saying(long))
            assertNear("rtl $rtl, the close, 16 from the end", 304f, end(close))
            assertNear("rtl $rtl, 8 before it", 252f, end(ask))
            assertNear("rtl $rtl, 44 wide", 208f, start(ask))
            assertNear("rtl $rtl, the title after the mark", 56f, start(title))
            assertTrue("rtl $rtl, the title ends 8 before the action: ${end(title)}", end(title) <= 200.75f)
            assertNear("rtl $rtl, level", close.center.y, ask.center.y)
            assertNear("rtl $rtl, 12 over them", 12f, close.top - panel.top)
        }
    }

    @Test fun moreThanFitWrapAtTheHeadersEndAndNoneLeavesIt() {
        val drawing = draw { KozmosAICompanionPanel(title = long, onClose = {}, actions = { for (n in 1..5) Ask("Action $n") }) {} }
        val panel = drawing.origin()
        val boxes = (1..5).map { drawing.button("Action $it") }
        val lefts = boxes.map { it.left - panel.left }
        // 188 between the mark and the close hold three.
        listOf(104f, 156f, 208f, 156f, 208f).forEachIndexed { i, left -> assertNear("action ${i + 1}", left, lefts[i]) }
        assertNear("8 under the first line", boxes[0].bottom + 8f, boxes[3].top)
        assertNear("the close keeps its place", 304f, drawing.button("Close assistant").right - panel.left)
    }

    /** Beside it, words that large leave the title nothing: under it, as the iPhone's, and the title is whole. */
    @Test fun atTheLargestTextTheActionsStandUnderTheTitle() {
        for (rtl in listOf(false, true)) for (variant in KozmosAICompanionPanelHeaderVariant.entries) {
            val drawing = draw(rtl, fontScale = 2f) {
                KozmosAICompanionPanel(title = long, onClose = {}, headerVariant = variant, actions = {
                    KozmosButton({}, variant = KozmosButtonVariant.Ghost, size = KozmosButtonSize.Sm) { Text("New conversation") }
                    Ask("History")
                }) {}
            }
            val at = "rtl $rtl, $variant"
            val panel = drawing.origin()
            fun start(box: Rect) = if (rtl) panel.right - box.right else box.left - panel.left
            fun end(box: Rect) = if (rtl) panel.right - box.left else box.right - panel.left
            val title = drawing.tree.saying(long)
            val close = drawing.button("Close assistant")
            val words = drawing.boxOf(drawing.tree.merged.single { "New conversation" in it.texts })
            val history = drawing.button("History")
            assertFalse("$at, the title is whole", title.textLayout!!.hasVisualOverflow)
            assertTrue("$at, in the lines it needs", title.textLayout!!.lineCount > 1)
            assertNear("$at, the close keeps its place", 304f, end(close))
            assertTrue("$at, the title ends before it", end(drawing.boxOf(title)) <= 252.75f)
            for ((name, box) in listOf("the words" to words, "the icon" to history)) {
                assertTrue("$at, $name under the title: ${box.top}", box.top >= drawing.boxOf(title).bottom + 5f)
                assertTrue("$at, $name in the header: ${start(box)} to ${end(box)}", start(box) >= 15f && end(box) <= 304.75f)
            }
            assertNear("$at, at its end", 304f, end(history))
        }
    }

    @Test fun actionsWithNothingInThemTakeNoRoom() {
        fun title(actions: (@Composable () -> Unit)?) =
            draw { KozmosAICompanionPanel(title = long, onClose = {}, actions = actions) {} }.let { it.boxOf(it.tree.saying(long)) }
        assertEquals(title(null), title { })
    }

    @Test fun anOutlineActionIsBlackAsTheCloseBesideItIs() {
        var ink = 0
        val drawing = draw {
            ink = KozmosThemeTokens.primitivesColorsForeground0.toArgb()
            KozmosAICompanionPanel(onClose = {}, actions = {
                KozmosButton({}, variant = KozmosButtonVariant.Outline, emotion = KozmosButtonEmotion.Neutral, size = KozmosButtonSize.Sm) { Text("New") }
            }) {}
        }
        assertTrue("black words", drawing.count(ink, drawing.boxOf(drawing.tree.merged.single { "New" in it.texts }), 40) > 10)
    }

    @Test fun aPanelsOwnHeaderHasNeitherTheMarkNorTheLine() {
        for (dark in listOf(false, true)) {
            // Of the subtle edge's colour the header draws the mark's ring and
            // the line; with no words and no buttons, nothing else is near it.
            fun ofTheRule(variant: KozmosAICompanionPanelHeaderVariant): Int {
                var rule = 0
                val drawing = paparazzi.drawPart(frames, dark, zoom = 1f) {
                    rule = KozmosThemeTokens.semanticsBorderSubtle.compositeOver(KozmosThemeTokens.primitivesColorsBackground0).toArgb()
                    Box(Modifier.requiredWidth(320.dp).height(320.dp)) { KozmosAICompanionPanel(title = " ", headerVariant = variant) {} }
                }
                return drawing.count(rule, drawing.origin(), 6)
            }
            val drawn = ofTheRule(KozmosAICompanionPanelHeaderVariant.Default)
            assertTrue("dark $dark, the assistant's: $drawn", drawn > 300)
            assertEquals("dark $dark, a panel's own", 0, ofTheRule(KozmosAICompanionPanelHeaderVariant.Panel))
        }
    }

    @Test fun aPanelsOwnTitleIsALevelFiveHeadingsSixteenFromItsTopAndSide() {
        for (rtl in listOf(false, true)) {
            val drawing = draw(rtl) {
                KozmosAICompanionPanel(actions = { Ask("New conversation") }, headerVariant = KozmosAICompanionPanelHeaderVariant.Panel) {}
            }
            val panel = drawing.origin()
            val title = drawing.tree.saying("Assistant")
            val box = drawing.boxOf(title)
            assertNear("rtl $rtl, 16 from the side", 16f, if (rtl) panel.right - box.right else box.left - panel.left)
            assertNear("rtl $rtl, 16 over the row, its action 44", 16f, drawing.button("New conversation").top - panel.top)
            assertNear("rtl $rtl, 28 tall", 28f, box.height)
            val type = title.textLayout!!.layoutInput.style
            assertEquals(18f, type.fontSize.value)
            assertEquals(FontWeight.Bold, type.fontWeight)
            assertTrue("a heading still", title.heading)
        }
    }

    @Test fun talkBackReachesTheActionsAfterTheTitleAndBeforeTheClose() {
        val names = listOf("Assistant", "New conversation", "Close assistant")
        for (fontScale in listOf(1f, 2f)) {
            var order = emptyList<String>()
            paparazzi.live(content = {
                CompositionLocalProvider(LocalDensity provides Density(LocalDensity.current.density, fontScale)) {
                    KozmosMaterialTheme { Box(Modifier.height(320.dp)) { KozmosAICompanionPanel(onClose = {}, actions = { Ask("New conversation") }) {} } }
                }
            }) {
                frames(3)
                order = view.traversalOrder()
            }
            assertEquals("text at $fontScale", names, order.filter { it in names }.distinct())
        }
    }

}
