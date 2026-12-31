package com.kozmos.components.iconbutton

import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.button.KozmosButtonEmotion
import com.kozmos.components.drawPart
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** GAP-430: React's IconButton `emotion`, which decides the colour over the variant as Button's does. */
class KozmosIconButtonEmotionTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** [ink] is on the button somewhere, and [ground] is what the icon stands on. */
    private fun check(variant: KozmosIconButtonVariant, emotion: KozmosButtonEmotion?, enabled: Boolean, ground: @Composable () -> Color, ink: @Composable () -> Color) {
        for (dark in listOf(false, true)) {
            var under = 0
            var mark = 0
            val drawn = paparazzi.drawPart(frames, dark) {
                under = ground().toArgb()
                mark = ink().toArgb()
                KozmosIconButton(KozmosPointrIcons.Check, {}, "Done", variant = variant, emotion = emotion, enabled = enabled)
            }
            val box = drawn.boxOf(drawn.tree.named("Done")).let { it.copy(right = it.left + 44, bottom = it.top + 44) }
            val at = drawn.at(box.left + 8, box.center.y)
            assertTrue("$variant $emotion dark $dark: on ${DrawnPixels.hex(at)}, not ${DrawnPixels.hex(under)}", DrawnPixels.matches(at, under))
            assertTrue("$variant $emotion dark $dark: no ${DrawnPixels.hex(mark)} on it", drawn.count(mark, box.deflate(12f), 24) > 8)
        }
    }

    @Test fun aFilledOneTakesTheEmotionsFill() {
        for (variant in listOf(KozmosIconButtonVariant.Default, KozmosIconButtonVariant.Destructive, KozmosIconButtonVariant.Secondary)) check(
            variant, KozmosButtonEmotion.Success, true,
            { KozmosThemeTokens.componentsPrimaryButtonsSuccessButtonBackgroundIdle },
            { KozmosThemeTokens.componentsPrimaryButtonsSuccessButtonForegroundContentIdle }
        )
    }

    @Test fun anOutlineAGhostAndALinkTakeItsForeground() {
        for (variant in listOf(KozmosIconButtonVariant.Outline, KozmosIconButtonVariant.Ghost, KozmosIconButtonVariant.Link)) check(
            variant, KozmosButtonEmotion.Danger, true,
            { KozmosThemeTokens.primitivesColorsBackground0 },
            { KozmosThemeTokens.componentsSecondaryButtonsDangerButtonForegroundContentIdle }
        )
    }

    @Test fun disabledItIsTheOneGreyWhateverTheEmotion() = check(
        KozmosIconButtonVariant.Default, KozmosButtonEmotion.Danger, false,
        { KozmosThemeTokens.semanticsDisabledFill }, { KozmosThemeTokens.semanticsDisabledForeground }
    )

    @Test fun withNoneItIsItsVariants() {
        check(
            KozmosIconButtonVariant.Default, null, true,
            { KozmosThemeTokens.componentsPrimaryButtonsThemedButtonBackgroundIdle }, { KozmosThemeTokens.componentsPrimaryButtonsThemedButtonForegroundContentIdle }
        )
        check(
            KozmosIconButtonVariant.Ghost, null, true,
            { KozmosThemeTokens.primitivesColorsBackground0 }, { KozmosThemeTokens.componentsSecondaryButtonsThemedButtonForegroundContentIdle }
        )
    }
}
