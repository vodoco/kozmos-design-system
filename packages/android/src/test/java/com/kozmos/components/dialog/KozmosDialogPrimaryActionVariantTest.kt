package com.kozmos.components.dialog

import androidx.compose.ui.graphics.toArgb
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.drawPart
import com.kozmos.components.drawn
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * A dialog's first button in red, for what cannot be undone (GAP-531), as the
 * web's `variant="destructive"` in a dialog's footer: the app says it, and a
 * tone alone never does.
 */
class KozmosDialogPrimaryActionVariantTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** The colour each button is filled with, between its edge and its words, and the two fills there are. */
    private class Drawn(val first: String, val other: String, val themed: String, val danger: String)

    private fun draw(tone: KozmosDialogTone, dark: Boolean, variant: KozmosButtonVariant? = null): Drawn {
        val plain = KozmosDialogContent("Delete this building?", primaryActionText = "Delete", secondaryActionText = "Keep", tone = tone)
        var themed = 0
        var danger = 0
        val drawing = paparazzi.drawPart(frames, dark, zoom = 1f) {
            themed = KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle.toArgb()
            danger = KozmosThemeTokens.componentsPrimaryButtonsDangerButtonBackgroundIdle.toArgb()
            KozmosDialogPanel({}, if (variant == null) plain else plain.copy(primaryActionVariant = variant), onPrimaryAction = {}, onSecondaryAction = {})
        }
        fun fill(words: String) = drawing.boxOf(drawing.tree.merged.single { words in it.texts && it.click != null })
            .let { DrawnPixels.hex(drawing.at(it.left + 7f, it.center.y)) }
        return Drawn(fill("Delete"), fill("Keep"), DrawnPixels.hex(themed), DrawnPixels.hex(danger))
    }

    @Test fun theFirstButtonIsRedWhereTheAppSaysSoWhateverTheTone() {
        for (tone in KozmosDialogTone.entries) for (dark in listOf(false, true)) {
            val red = draw(tone, dark, KozmosButtonVariant.Destructive)
            assertEquals("$tone, dark $dark: the first button", red.danger, red.first)
            assertEquals("$tone, dark $dark: the other is as it was", draw(tone, dark).other, red.other)
        }
    }

    /** Critical too: what a dialog is about is its title's, and what a button does is the app's to say. */
    @Test fun aToneAloneLeavesTheFirstButtonAsItWas() {
        for (tone in KozmosDialogTone.entries) for (dark in listOf(false, true)) {
            val plain = draw(tone, dark)
            assertEquals("$tone, dark $dark", plain.themed, plain.first)
        }
    }

    /** The form with a title hands it on: its own window, drawn. */
    @Test fun theFormWithATitleTakesItToo() {
        fun red(variant: KozmosButtonVariant): Int {
            var danger = 0
            val window = paparazzi.drawn(frames) {
                KozmosMaterialTheme {
                    danger = KozmosThemeTokens.componentsPrimaryButtonsDangerButtonBackgroundIdle.toArgb()
                    KozmosDialog({}, "Delete this building?", primaryActionText = "Delete", onPrimaryAction = {}, tone = KozmosDialogTone.Critical, primaryActionVariant = variant)
                }
            }
            return (0 until window.width step 2).sumOf { x -> (0 until window.height step 2).count { y -> DrawnPixels.matches(window.argb(x, y), danger) } }
        }
        val drawn = red(KozmosButtonVariant.Destructive)
        assertTrue("a red button: $drawn", drawn > 200)
        assertTrue("and none unless asked", red(KozmosButtonVariant.Default) < drawn / 10)
    }
}
