package com.kozmos.components.card

import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.graphics.Color
import com.kozmos.components.color
import com.kozmos.components.readSemantics
import com.kozmos.components.semanticsPaparazzi
import com.kozmos.components.surface.KozmosSurfaceStyle
import com.kozmos.components.surface.LocalKozmosGuidanceForeground
import com.kozmos.components.surface.LocalKozmosSurfaceStyle
import com.kozmos.components.surface.kozmosMutedForeground
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosLiveStatusTone
import com.kozmos.tokens.KozmosColors
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * A KozmosCard is a solid surface of its own, as SwiftUI's Card is (it sets
 * `kozmosSurfaceStyle` to `.solid` and clears the guidance foreground) and
 * React's `.kozmos-card` resets the surface properties: what it holds reads
 * the card's colours, not those of the glass, or the themed guidance card,
 * round it. On glass a card's muted text read Foreground/100, glass's, and a
 * live status glass's steps (Busy, danger 800 where the card's is its Text
 * role, 700), on the card's own solid fill.
 */
class KozmosCardSurfaceTest {
    @get:Rule
    val paparazzi = semanticsPaparazzi()

    @Test
    fun aCardOnGlassIsASolidSurfaceOfItsOwn() {
        var surface: KozmosSurfaceStyle? = null
        var muted = Color.Unspecified
        var busy = Color.Unspecified
        paparazzi.readSemantics {
            KozmosMaterialTheme {
                CompositionLocalProvider(
                    LocalKozmosSurfaceStyle provides KozmosSurfaceStyle.Glass,
                    LocalKozmosGuidanceForeground provides Color.White
                ) {
                    KozmosCard {
                        surface = LocalKozmosSurfaceStyle.current
                        muted = kozmosMutedForeground()
                        busy = KozmosLiveStatusTone.Danger.color
                    }
                }
            }
        }
        assertEquals("a card on glass reads the glass round it", KozmosSurfaceStyle.Solid, surface)
        assertEquals(
            "muted text in a card on glass is not the card's Foreground/400",
            KozmosColors.primitivesColorsForeground400,
            muted
        )
        assertEquals(
            "Busy in a card on glass is not the card's danger Text role",
            KozmosColors.semanticsEmotionDangerText,
            busy
        )
    }
}
