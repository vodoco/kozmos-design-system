package com.kozmos.components.heading

import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.surface.KozmosSurfaceStyle
import com.kozmos.components.surface.LocalKozmosSurfaceStyle
import com.kozmos.components.text.KozmosTextTone
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * React's Heading takes Text's `color`: default, muted, primary,
 * destructive and white. Compose's KozmosHeading drew foreground/100 alone
 * (decision 269, the owner's ruling of 20 Dec 2026; GAP-428). It takes a
 * `tone`, mapped as SwiftUI's KozmosText `tone` is: Muted is muted, Brand
 * primary (theme 600), Danger destructive (the danger text role) and
 * OnEmphasis white. Muted reads the surface it sits on, as every muted line
 * does: on glass the foreground colour (decision 48). Each is KozmosText's
 * colour for the tone, React's for muted, primary, destructive and white;
 * Default is foreground/100, where React's default Text is foreground/0
 * (GAP-520, older than this ruling). Read off each heading's
 * laid-out words, light and dark, at a level's size and at the display size.
 */
class KozmosHeadingToneTest {
    @get:Rule val paparazzi = semanticsPaparazzi()

    @Test fun eachToneIsKozmosTextsColourInBothAppearances() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) {
            val expected = mutableMapOf<String, Color>()
            val tree = paparazzi.readSemantics {
                CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark) {
                    KozmosMaterialTheme {
                        expected["Default"] = KozmosThemeTokens.primitivesColorsForeground100
                        expected["Muted"] = KozmosThemeTokens.primitivesColorsForeground400
                        expected["Brand"] = KozmosThemeTokens.primitivesColorsTheme600
                        expected["Danger"] = KozmosThemeTokens.semanticsEmotionDangerText
                        expected["OnEmphasis"] = KozmosThemeTokens.componentsPrimaryButtonsThemedButtonForegroundContentIdle
                        expected["Muted on glass"] = KozmosThemeTokens.primitivesColorsForeground100
                        Column {
                            for (tone in listOf(KozmosTextTone.Default, KozmosTextTone.Muted, KozmosTextTone.Brand,
                                KozmosTextTone.Danger, KozmosTextTone.OnEmphasis)) {
                                KozmosHeading("Level 2", Modifier.testTag("$tone"), level = KozmosHeadingLevel.H2, tone = tone)
                                KozmosHeading("Level 2", Modifier.testTag("$tone display"), size = KozmosHeadingSize.Display, tone = tone)
                            }
                            CompositionLocalProvider(LocalKozmosSurfaceStyle provides KozmosSurfaceStyle.Glass) {
                                KozmosHeading("Level 2", Modifier.testTag("Muted on glass"), tone = KozmosTextTone.Muted)
                            }
                        }
                    }
                }
            }
            val drawn = tree.unmerged.filter { it.tag != null }
                .associate { it.tag!! to it.textLayout?.layoutInput?.style?.color }
            for ((name, colour) in expected) {
                val tags = if (name == "Muted on glass") listOf(name) else listOf(name, "$name display")
                for (tag in tags) {
                    if (drawn[tag] != colour) wrong += "${if (dark) "dark" else "light"} $tag: ${drawn[tag]}, not $colour"
                }
            }
        }
        assertEquals("a heading tone that is not its KozmosText colour", emptyList<String>(), wrong)
    }
}
