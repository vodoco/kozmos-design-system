package com.kozmos.components.splitbutton

import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.compositeOver
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.button.KozmosButtonSize
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.drawPart
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** GAP-455: React's SplitButton `variant` and `size`, Button's own looks on both halves. */
class KozmosSplitButtonVariantTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private class Look(val fill: Color, val ink: Color, val edge: Color?)

    @Composable
    private fun look(variant: KozmosButtonVariant, enabled: Boolean): Look {
        val page = KozmosThemeTokens.primitivesColorsBackground0
        val bare = KozmosThemeTokens.componentsSecondaryButtonsThemedButtonForegroundContentIdle
        val grey = KozmosThemeTokens.semanticsDisabledForeground
        val greyFill = KozmosThemeTokens.semanticsDisabledFill
        return when (variant) {
            KozmosButtonVariant.Outline -> if (enabled) Look(page, bare, bare) else Look(page, grey, grey)
            // No fill: one thin pale edge round the pair, but for a disabled
            // ghost, which has the disabled fill (decision 327).
            KozmosButtonVariant.Link -> Look(page, if (enabled) bare else grey, KozmosThemeTokens.semanticsBorderSubtle)
            KozmosButtonVariant.Ghost -> if (enabled) Look(page, bare, KozmosThemeTokens.semanticsBorderSubtle) else Look(greyFill, grey, null)
            else -> if (!enabled) Look(greyFill, grey, null) else when (variant) {
                KozmosButtonVariant.Destructive -> Look(KozmosThemeTokens.componentsPrimaryButtonsDangerButtonBackgroundIdle, KozmosThemeTokens.componentsPrimaryButtonsDangerButtonForegroundContentIdle, null)
                KozmosButtonVariant.Secondary -> Look(KozmosThemeTokens.componentsPrimaryButtonsNeutralButtonBackgroundIdle, KozmosThemeTokens.componentsPrimaryButtonsNeutralButtonForegroundContentIdle, null)
                KozmosButtonVariant.Subtle -> Look(KozmosThemeTokens.componentsSubtleButtonsThemedButtonBackgroundIdle, KozmosThemeTokens.componentsSubtleButtonsThemedButtonForegroundContentIdle, null)
                else -> Look(KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle, KozmosThemeTokens.componentsPrimaryButtonsThemedButtonForegroundContentIdle, null)
            }
        }
    }

    /** The two halves' boxes, the words' first. */
    private fun PartDrawing.halves(): List<Rect> = tree.merged.filter { it.click != null }.map(::boxOf)

    private fun assertColour(what: String, got: Int, want: Color) =
        assertTrue("$what: ${DrawnPixels.hex(got)}, not ${DrawnPixels.hex(want.toArgb())}", DrawnPixels.matches(got, want.toArgb(), 8))

    @Test fun bothHalvesAreInTheVariantsOwnLook() {
        for (variant in KozmosButtonVariant.entries - KozmosButtonVariant.Glass) for (dark in listOf(false, true)) for (enabled in listOf(true, false)) for (rtl in listOf(false, true)) {
            // Its edge and its arrow are of six colours: KozmosButtonAiTest reads them.
            if (variant == KozmosButtonVariant.Ai && enabled) continue
            var want = Look(Color.Unspecified, Color.Unspecified, null)
            val drawn = paparazzi.drawPart(frames, dark) {
                want = look(variant, enabled)
                CompositionLocalProvider(LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr) {
                    KozmosSplitButton("Save", {}, listOf(KozmosSplitContextMenuItem("Save as") {}), enabled = enabled, variant = variant)
                }
            }
            val at = "$variant dark $dark enabled $enabled right to left $rtl"
            val (words, menu) = drawn.halves()
            assertEquals("$at: 44 tall", listOf(44f, 44f), listOf(words.height, menu.height).map { Math.round(it).toFloat() })
            assertEquals("$at: the menu's is 44 wide", 44f, menu.width, 0.6f)
            // Clear of the words, of the caret and of the edge.
            val inWords = if (rtl) words.right - 8 else words.left + 8
            val inMenu = if (rtl) menu.left + 6 else menu.right - 6
            assertColour("$at: the words' half", drawn.at(inWords, words.center.y), want.fill)
            assertColour("$at: the menu's half", drawn.at(inMenu, menu.center.y), want.fill)
            assertTrue("$at: the words", drawn.count(want.ink.toArgb(), words.deflate(8f), 24) > 10)
            assertTrue("$at: the caret", drawn.count(want.ink.toArgb(), menu.deflate(12f), 24) > 4)
            // The line between them, the words' colour at .32 on the fill.
            val line = if (rtl) words.left + 0.5f else words.right - 0.5f
            assertColour("$at: the line", drawn.at(line, words.center.y - 12), want.ink.copy(alpha = 0.32f).compositeOver(want.fill))
            // One edge round the pair, and none where the menu's half starts.
            val edge = want.edge ?: want.fill
            assertColour("$at: the top edge", drawn.at(words.center.x, words.top + 0.4f), edge)
            assertColour("$at: under the words", drawn.at(words.center.x, words.bottom - 0.4f), edge)
            assertColour("$at: over the caret", drawn.at(menu.center.x, menu.top + 0.4f), edge)
            assertColour("$at: under the caret", drawn.at(menu.center.x, menu.bottom - 0.4f), edge)
            assertColour("$at: the near edge", drawn.at(if (rtl) words.right - 0.4f else words.left + 0.4f, words.center.y), edge)
            assertColour("$at: the far edge", drawn.at(if (rtl) menu.left + 0.4f else menu.right - 0.4f, menu.center.y), edge)
            assertColour("$at: no second line", drawn.at(if (rtl) menu.right - 0.6f else menu.left + 0.6f, menu.center.y), want.fill)
        }
    }

    @Test fun theSizeIsTheRoomBesideTheWords() {
        for ((size, room) in listOf(KozmosButtonSize.Sm to 12f, KozmosButtonSize.Default to 16f, KozmosButtonSize.Lg to 32f, KozmosButtonSize.Icon to 16f)) {
            val drawn = paparazzi.drawPart(frames) { KozmosSplitButton("Save", {}, emptyList(), size = size) }
            val (half, menu) = drawn.halves()
            val words = drawn.boxOf(drawn.tree.unmerged.last { it.texts == listOf("Save") })
            assertEquals("$size: before them", room, words.left - half.left, 0.6f)
            assertEquals("$size: after them, and the line", room + 1, half.right - words.right, 0.6f)
            assertEquals("$size: 44 tall", 44f, half.height, 0.6f)
            assertEquals("$size: the menu's half", 44f, menu.width, 0.6f)
        }
    }

    /** Glass is an effect, and keeps its own ground: its words are the ink. */
    @Test fun onGlassTheWordsAreTheInk() {
        for (dark in listOf(false, true)) {
            var ink = 0
            val drawn = paparazzi.drawPart(frames, dark) {
                ink = KozmosThemeTokens.primitivesColorsForeground0.toArgb()
                KozmosSplitButton("Save", {}, emptyList(), variant = KozmosButtonVariant.Glass)
            }
            assertTrue("dark $dark", drawn.count(ink, drawn.halves()[0].deflate(8f), 24) > 10)
        }
    }

    @Test fun eachHalfStillDoesItsOwn() {
        var pressed = 0
        val drawn = paparazzi.drawPart(frames) { KozmosSplitButton("Save", { pressed++ }, emptyList(), variant = KozmosButtonVariant.Outline) }
        val halves = drawn.tree.merged.filter { it.click != null }
        assertEquals(listOf("Save"), halves[0].texts)
        assertEquals("More options", halves[1].description)
        halves[0].click!!()
        assertEquals(1, pressed)
    }
}
