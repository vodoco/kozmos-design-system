package com.kozmos.components.looks

import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.compositeOver
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawPart
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.routesummary.KozmosRouteSummary
import com.kozmos.components.savelocationcard.KozmosSaveLocationCard
import com.kozmos.components.surface.KozmosSurfaceDefaults
import com.kozmos.components.surface.KozmosSurfaceStyle
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** A glass part's shadow, which is round it and not seen through it. */
class KozmosGlassShadowTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** Glass shows what is under it, and nothing of its own shadow. */
    @Test fun aGlassCardsShadowIsRoundItAndNotUnderIt() {
        val map = Color(0xFF7FA0C0)
        for ((name, draw) in listOf<Pair<String, @Composable () -> Unit>>(
            "RouteSummary" to { KozmosRouteSummary("6 min", "420 m", {}, Modifier.width(300.dp).testTag("card"), surface = KozmosSurfaceStyle.Glass) },
            "SaveLocationCard" to { KozmosSaveLocationCard(Modifier.width(300.dp).testTag("card"), KozmosSurfaceStyle.Glass, title = "", description = "") }
        )) {
            var glass = 0
            val drawn = paparazzi.drawPart(frames, zoom = 1f, ground = { map }) {
                glass = KozmosSurfaceDefaults.tint(KozmosSurfaceStyle.Glass).compositeOver(map).toArgb()
                draw()
            }
            val card = drawn.boxOf(drawn.tree.unmerged.first { it.tag == "card" })
            // Beside the content, near each edge and in the middle of the padding.
            for ((x, y) in listOf(card.left + 4f to card.center.y, card.center.x to card.top + 6f, card.center.x to card.bottom - 6f)) {
                assertTrue("$name at $x, $y is #${Integer.toHexString(drawn.at(x, y))}, not #${Integer.toHexString(glass)}", DrawnPixels.matches(drawn.at(x, y), glass, 4))
            }
            assertNotEquals("$name casts no shadow", drawn.page, drawn.at(card.center.x, card.bottom + 4f))
        }
    }
}
