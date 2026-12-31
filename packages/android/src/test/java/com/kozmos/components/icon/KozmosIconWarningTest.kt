package com.kozmos.components.icon

import androidx.compose.ui.graphics.toArgb
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.KozmosEmotion
import com.kozmos.components.drawPart
import com.kozmos.components.pixelsPaparazzi
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** An icon in the warning's ink (GAP-531), as React's `color="warning"`. */
class KozmosIconWarningTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    @Test fun aWarningIconIsInTheWarningsInk() {
        for (dark in listOf(false, true)) {
            var ink = 0
            val drawing = paparazzi.drawPart(frames, dark) {
                ink = KozmosEmotion.Alert.text.toArgb()
                KozmosIcon("alert-triangle", size = KozmosIconSize.Xl, color = KozmosIconColor.Warning)
            }
            val glyph = checkNotNull(drawing.extent()) { "nothing was drawn" }
            assertTrue("dark $dark: ${drawing.count(ink, glyph)} pixels of ${DrawnPixels.hex(ink)}", drawing.count(ink, glyph) > 200)
        }
    }

    /** An app may keep a colour by its place: the new one is after those that were there. */
    @Test fun theColoursThatWereThereKeepTheirPlaces() =
        assertEquals(listOf("Default", "Muted", "Primary", "Destructive"), KozmosIconColor.entries.take(4).map { it.name })
}
