package com.kozmos.components.iconbutton

import com.kozmos.components.KeptFrames
import com.kozmos.components.drawPart
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.looks.radius
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import kotlin.math.abs

/**
 * An icon button is a rounded square of a button's own 16 (decision 302), in
 * every variant that draws a fill or a line and at every size. They were
 * circles, but for two in a card's corner.
 */
class KozmosIconButtonShapeTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** What shows its shape: a ghost only when disabled, a link never. */
    private val seen = KozmosIconButtonVariant.entries.filter { it != KozmosIconButtonVariant.Ghost && it != KozmosIconButtonVariant.Link }
        .map { it to true } + (KozmosIconButtonVariant.Ghost to false)

    @Test fun everyOneIsARoundedSquare() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) for (size in KozmosIconButtonSize.entries) for ((variant, enabled) in seen) {
            val drawn = paparazzi.drawPart(frames, dark, zoom = 3f, ground = { if (variant == KozmosIconButtonVariant.Glass) KozmosThemeTokens.primitivesColorsTheme600 else KozmosThemeTokens.primitivesColorsBackground0 }) {
                KozmosIconButton(KozmosPointrIcons.XClose, onClick = {}, contentDescription = "Close", variant = variant, size = size, enabled = enabled)
            }
            val where = "${if (dark) "dark" else "light"}, $variant, $size"
            val box = checkNotNull(drawn.extent()) { "$where drew nothing" }
            for (right in listOf(false, true)) {
                val corner = checkNotNull(drawn.radius(box, right)) { "$where: no corner to see" }
                // A circle's is 22, or 24 when large.
                if (abs(corner - 16f) > 2.4f) wrong += "$where: a corner of $corner, not 16"
            }
        }
        assertEquals("", wrong.joinToString("\n"))
    }
}
