package com.kozmos.components.iconbutton

import com.kozmos.components.KeptFrames
import com.kozmos.components.drawPart
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/** Where a glass icon button's line is drawn. */
class KozmosIconButtonGlassEdgeTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** Every variant is the one 44 circle: Glass's line ran round Material's 48 target, clear of its fill. */
    @Test fun aGlassButtonsLineIsOnItsFillsEdge() {
        for (dark in listOf(false, true)) {
            // On a colour, as over a map: on the page, glass is the page's own.
            val drawn = paparazzi.drawPart(frames, dark, ground = { KozmosThemeTokens.primitivesColorsTheme600 }) {
                KozmosIconButton(KozmosPointrIcons.XClose, onClick = {}, contentDescription = "Close", variant = KozmosIconButtonVariant.Glass)
            }
            val box = checkNotNull(drawn.extent()) { "nothing was drawn" }
            assertEquals("${if (dark) "dark" else "light"}: the circle's width", 44f, box.width, 1f)
            assertEquals("${if (dark) "dark" else "light"}: the circle's height", 44f, box.height, 1f)
        }
    }
}
