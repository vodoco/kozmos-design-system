package com.kozmos.components.button

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.painter.ColorPainter
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.path
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.KozmosAIColors
import com.kozmos.components.PartDrawing
import com.kozmos.components.drawPart
import com.kozmos.components.iconbutton.KozmosIconButton
import com.kozmos.components.iconbutton.KozmosIconButtonVariant
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.splitbutton.KozmosSplitButton
import com.kozmos.components.surface.KozmosInk
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** Button's `Ai` variant (GAP-532), and the same look on IconButton and SplitButton: the web's AIColors.spec.tsx, drawn by Compose. */
class KozmosButtonAiTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** An app's icon that fills its box, so that a colour can be read anywhere in it. */
    private val block = ImageVector.Builder("Block", 24.dp, 24.dp, 24f, 24f)
        .apply { path(fill = SolidColor(Color.Black)) { moveTo(0f, 0f); lineTo(24f, 0f); lineTo(24f, 24f); lineTo(0f, 24f); close() } }.build()

    private val icon = Modifier.size(20.dp).testTag("icon")

    private class Colours(val mark: List<Int>, val ring: List<Int>, val ink: Int, val rest: Int)

    private lateinit var colours: Colours

    private fun draw(dark: Boolean = false, rtl: Boolean = false, fontScale: Float = 1f, content: @Composable () -> Unit) = paparazzi.drawPart(frames, dark) {
        colours = Colours(
            KozmosAIColors.mark.map { it.toArgb() }, KozmosAIColors.ring.map { it.toArgb() },
            KozmosInk.Default.toArgb(), KozmosThemeTokens.semanticsDisabledForeground.toArgb()
        )
        CompositionLocalProvider(
            LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr,
            LocalDensity provides Density(LocalDensity.current.density, fontScale)
        ) { content() }
    }

    private fun PartDrawing.tagged(tag: String): Rect = boxOf(tree.unmerged.single { it.tag == tag })

    /** The button as it is drawn, not the 48 it takes a touch in. */
    private fun PartDrawing.button(): Rect = boxOf(tree.merged.first { it.click != null }).let {
        if (it.height > 46f && it.height < 48.5f) Rect(it.left + if (it.width < 48.5f) 2f else 0f, it.top + 2f, it.right - if (it.width < 48.5f) 2f else 0f, it.bottom - 2f) else it
    }

    private fun near(got: Int, want: Int, by: Int = 16) = DrawnPixels.matches(got, want, by)

    private fun assertColour(what: String, want: Int, got: Int, by: Int = 16) =
        assertTrue("$what: ${DrawnPixels.hex(got)}, not ${DrawnPixels.hex(want)}", near(got, want, by))

    /** An icon that fills [box]: red an eighth in from its bottom left corner, purple as far from its top right, green to teal between. */
    private fun PartDrawing.assertPainted(what: String, box: Rect) {
        val (w, h) = box.width to box.height
        for ((i, at) in listOf(0.125f, 0.275f, 0.425f, 0.575f, 0.725f, 0.875f).withIndex()) {
            assertColour("$what, colour $i of its icon", colours.mark[i], at(box.left + at * w, box.bottom - at * h))
        }
    }

    @Test fun anIconTakesTheSixColoursAcrossItAndTheWordsAreTheInk() {
        for (dark in listOf(false, true)) for (rtl in listOf(false, true)) {
            val drawing = draw(dark, rtl) {
                KozmosButton({}, variant = KozmosButtonVariant.Ai) { Icon(block, null, icon); Text("Summarise", Modifier.testTag("words")) }
            }
            val at = "dark $dark, rtl $rtl"
            drawing.assertPainted(at, drawing.tagged("icon"))
            val words = drawing.tagged("words")
            assertTrue("$at: the words in the ink", drawing.count(colours.ink, words) > 60)
            for ((i, colour) in colours.mark.withIndex()) assertEquals("$at: colour $i in the words", 0, drawing.count(colour, words, 12))
        }
    }

    /** Whatever an app draws its icon with; what stands in it unpainted is a colour no page has. */
    @Test fun itPaintsWhateverTheAppDrawsInTheContentsColourAndNothingElse() {
        val magenta = 0xFFFF00FF.toInt()
        val cases: Map<String, @Composable RowScope.() -> Unit> = mapOf(
            "a canvas" to { val ink = LocalContentColor.current; Canvas(icon) { drawRect(ink) } },
            "one tinted by hand" to { Icon(block, null, icon, tint = LocalContentColor.current) },
            "one in a row of its own" to { Row { Icon(block, null, icon) } }
        )
        for ((name, content) in cases) {
            val drawing = draw { KozmosButton({}, variant = KozmosButtonVariant.Ai) { content(); Text("Ask") } }
            drawing.assertPainted(name, drawing.tagged("icon"))
            assertEquals("$name: left unpainted", 0, drawing.count(magenta, drawing.button(), 40))
        }
        val own = 0xFF123456.toInt()
        for ((name, content) in mapOf<String, @Composable RowScope.() -> Unit>(
            "an icon with a colour of its own" to { Icon(block, null, icon, tint = Color(own)) },
            "an image" to { Image(ColorPainter(Color(own)), null, icon) }
        )) {
            val drawing = draw { KozmosButton({}, variant = KozmosButtonVariant.Ai) { content(); Text("Ask") } }
            assertColour("$name keeps it", own, drawing.at(drawing.tagged("icon").center.x, drawing.tagged("icon").center.y), 2)
        }
    }

    /** Words with a type of their own have no colour in it, and words beside an icon in a row the app made are words. */
    @Test fun wordsAreTheInkHoweverTheyAreWritten() {
        for ((name, content) in mapOf<String, @Composable RowScope.() -> Unit>(
            "a type of their own" to { Text("Summarise", Modifier.testTag("words"), style = MaterialTheme.typography.bodySmall) },
            "two lines" to { Column { Text("Summarise", Modifier.testTag("words"), style = MaterialTheme.typography.bodySmall); Text("this page") } }
        )) {
            val drawing = draw { KozmosButton({}, variant = KozmosButtonVariant.Ai) { Icon(block, null, icon); content() } }
            assertTrue(name, drawing.count(colours.ink, drawing.tagged("words")) > 40)
            for (colour in colours.mark) assertEquals(name, 0, drawing.count(colour, drawing.tagged("words"), 12))
            drawing.assertPainted(name, drawing.tagged("icon"))
        }
    }

    @Test fun itsEdgeIsTheRingsColoursTwoWideOnNoFill() {
        for (dark in listOf(false, true)) {
            val drawing = draw(dark) { KozmosButton({}, variant = KozmosButtonVariant.Ai, emotion = KozmosButtonEmotion.Danger) { Text("Summarise") } }
            val box = drawing.button()
            assertColour("dark $dark, red at the right", colours.ring[0], drawing.at(box.right - 1f, box.center.y))
            assertColour("dark $dark, teal at the left", colours.ring[3], drawing.at(box.left + 1f, box.center.y))
            for ((side, deep) in mapOf<String, (Float) -> Int>(
                "top" to { drawing.at(box.left + box.width / 3, box.top + it) },
                "right" to { drawing.at(box.right - it, box.center.y) },
                "bottom" to { drawing.at(box.left + box.width / 3, box.bottom - it) },
                "left" to { drawing.at(box.left + it, box.center.y) }
            )) {
                val drawn = listOf(0.6f, 1.5f, 2.6f, 3.5f).map { !near(deep(it), drawing.page, 20) }
                assertEquals("dark $dark, $side", listOf(true, true, false, false), drawn)
            }
            assertTrue("dark $dark, the ordinary ink, whatever the emotion", drawing.count(colours.ink, box.deflate(8f)) > 60)
        }
    }

    @Test fun itIsAGhostsSizeAndItsContentStandsWhereAGhostsDoes() {
        val contents: Map<String, @Composable RowScope.() -> Unit> = mapOf(
            "an icon and words" to { Icon(block, null, icon); Text("Summarise", Modifier.testTag("words")) },
            "words that take what is left" to { Text("Summarise", Modifier.weight(1f).testTag("words")); Icon(block, null, icon) },
            "words that need not take it" to { Text("Summarise", Modifier.weight(1f, fill = false).testTag("words")); Icon(block, null, icon) },
            "too many words for the room" to { Icon(block, null, icon); Text("Summarise what is on this page for me, and say what to do next", Modifier.testTag("words")) },
            "two types on one line" to {
                Text("Summarise", Modifier.alignByBaseline().testTag("words"), style = MaterialTheme.typography.titleLarge)
                Text("1", Modifier.alignByBaseline().testTag("icon"), style = MaterialTheme.typography.labelSmall)
            },
            "one at the top" to { Icon(block, null, icon.align(Alignment.Top)); Text("Summarise", Modifier.testTag("words"), style = MaterialTheme.typography.headlineMedium) }
        )
        for ((name, content) in contents) for (rtl in listOf(false, true)) for (fontScale in listOf(1f, 2f)) for (loading in listOf(false, true)) {
            for (size in if (name == "an icon and words") KozmosButtonSize.entries - KozmosButtonSize.Icon else listOf(KozmosButtonSize.Default)) {
                fun boxes(variant: KozmosButtonVariant) = draw(rtl = rtl, fontScale = fontScale) {
                    KozmosButton({}, Modifier.width(150.dp), variant = variant, size = size, isLoading = loading, content = content)
                }.let { listOf(it.button(), it.tagged("icon"), it.tagged("words")) }
                assertEquals("$name, rtl $rtl, text at $fontScale, loading $loading, $size", boxes(KozmosButtonVariant.Ghost), boxes(KozmosButtonVariant.Ai))
            }
        }
        // Asked how large it would be, as a row as tall as its tallest asks it.
        for ((name, content) in contents) for (least in listOf(true, false)) {
            fun boxes(variant: KozmosButtonVariant) = draw {
                Row(Modifier.width(150.dp).height(IntrinsicSize.Min)) {
                    KozmosButton({}, Modifier.width(if (least) IntrinsicSize.Min else IntrinsicSize.Max), variant = variant, content = content)
                }
            }.let { listOf(it.button(), it.tagged("icon"), it.tagged("words")) }
            assertEquals("$name, asked its ${if (least) "least" else "most"}", boxes(KozmosButtonVariant.Ghost), boxes(KozmosButtonVariant.Ai))
        }
        for (variant in listOf(KozmosButtonVariant.Ghost, KozmosButtonVariant.Ai)) {
            val drawing = draw { KozmosButton({}, variant = variant, size = KozmosButtonSize.Icon) { Icon(block, "Ask", icon) } }
            assertEquals("$variant, the icon size", listOf(44f, 44f, 20f), drawing.button().let { listOf(it.width, it.height, drawing.tagged("icon").width) })
        }
    }

    private fun assertSame(what: String, a: PartDrawing, b: PartDrawing) {
        var apart = 0
        for (y in 0..110) for (x in 0..320) if (a.at(x / 2f - 4, y / 2f - 4) != b.at(x / 2f - 4, y / 2f - 4)) apart++
        assertEquals("$what: points that differ", 0, apart)
    }

    @Test fun disabledItIsADisabledGhostAllOver() {
        for (dark in listOf(false, true)) for (loading in listOf(false, true)) {
            fun drawn(variant: KozmosButtonVariant) = draw(dark) {
                KozmosButton({}, variant = variant, enabled = false, isLoading = loading) { Icon(block, null, icon); Text("Summarise") }
            }
            assertSame("dark $dark, loading $loading", drawn(KozmosButtonVariant.Ghost), drawn(KozmosButtonVariant.Ai))
        }
        assertSame(
            "an icon button",
            draw { KozmosIconButton(block, {}, "Ask", variant = KozmosIconButtonVariant.Ghost, enabled = false) },
            draw { KozmosIconButton(block, {}, "Ask", variant = KozmosIconButtonVariant.Ai, enabled = false) }
        )
        assertSame(
            "a split button",
            draw { KozmosSplitButton("Ask", {}, emptyList(), variant = KozmosButtonVariant.Ghost, enabled = false) },
            draw { KozmosSplitButton("Ask", {}, emptyList(), variant = KozmosButtonVariant.Ai, enabled = false) }
        )
    }

    @Test fun loadingItKeepsItsColoursAndTurnsEveryButtonsSpinnerInTheInk() {
        val drawing = draw { KozmosButton({}, variant = KozmosButtonVariant.Ai, isLoading = true) { Icon(block, null, icon); Text("Summarise") } }
        val box = drawing.button()
        assertColour("red at the right still", colours.ring[0], drawing.at(box.right - 1f, box.center.y))
        drawing.assertPainted("loading", drawing.tagged("icon"))
        // 16 of edge and padding, then the arc, 8 before the icon.
        val spinner = Rect(box.left + 12, box.top + 8, drawing.tagged("icon").left - 6, box.bottom - 8)
        assertTrue("the arc in the ink", drawing.count(colours.ink, spinner, 24) > 10)
        for (colour in colours.mark) assertEquals("and none of the colours in it", 0, drawing.count(colour, spinner, 12))
        val alone = draw { KozmosIconButton(block, {}, "Ask", variant = KozmosIconButtonVariant.Ai, isLoading = true) }
        assertTrue("an icon button's too", alone.count(colours.ink, alone.button().deflate(8f), 24) > 10)
    }

    @Test fun anIconButtonIsAButtonOfIt() {
        for (dark in listOf(false, true)) {
            val drawing = draw(dark) { KozmosIconButton(block, {}, "Ask", variant = KozmosIconButtonVariant.Ai, emotion = KozmosButtonEmotion.Danger) }
            val box = drawing.button()
            assertColour("dark $dark, red at the right", colours.ring[0], drawing.at(box.right - 1f, box.center.y))
            assertColour("dark $dark, teal at the left", colours.ring[3], drawing.at(box.left + 1f, box.center.y))
            assertColour("dark $dark, no fill", drawing.page, drawing.at(box.left + 6f, box.center.y), 2)
            drawing.assertPainted("dark $dark", Rect(box.center.x - 8, box.center.y - 8, box.center.x + 8, box.center.y + 8))
        }
    }

    @Test fun aSplitButtonHasOneEdgeRoundItsHalvesAndItsArrowInTheColours() {
        for (rtl in listOf(false, true)) {
            val drawing = draw(rtl = rtl) { KozmosSplitButton("Ask", {}, emptyList(), variant = KozmosButtonVariant.Ai) }
            val (words, menu) = drawing.tree.merged.filter { it.click != null }.map(drawing::boxOf)
            val pair = Rect(minOf(words.left, menu.left), words.top, maxOf(words.right, menu.right), words.bottom)
            assertColour("rtl $rtl, red at the right", colours.ring[0], drawing.at(pair.right - 1f, pair.center.y))
            assertColour("rtl $rtl, teal at the left", colours.ring[3], drawing.at(pair.left + 1f, pair.center.y))
            // Where the halves meet, past the line of the words' own ink.
            assertColour("rtl $rtl, none in the middle", drawing.page, drawing.at(if (rtl) menu.right - 1.5f else menu.left + 1.5f, pair.center.y), 2)
            val arrow = menu.deflate(12f)
            assertEquals("rtl $rtl, no arrow in the ink", 0, drawing.count(colours.ink, arrow, 24))
            assertTrue("rtl $rtl, an arrow", drawing.extent(arrow) != null)
            assertTrue("rtl $rtl, the words in the ink", drawing.count(colours.ink, words.deflate(8f)) > 20)
        }
    }

    @Test fun aPressIsStillAPress() {
        var pressed = 0
        val drawing = draw { KozmosButton({ pressed++ }, variant = KozmosButtonVariant.Ai, interactionSource = MutableInteractionSource()) { Icon(block, null, icon); Text("Summarise") } }
        val button = drawing.tree.merged.single { it.click != null }
        assertEquals(listOf("Summarise"), button.texts)
        button.click!!()
        assertEquals(1, pressed)
    }
}
