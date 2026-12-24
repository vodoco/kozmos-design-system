package com.kozmos.components.looks

import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawPart
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.routepreviewpanel.KozmosRoutePreviewPanel
import com.kozmos.components.routeprogressrail.KozmosRouteProgressRail
import com.kozmos.components.wayfindingcard.KozmosWayfindingCard
import com.kozmos.contracts.KozmosDirectionKind
import com.kozmos.contracts.KozmosRouteReadiness
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** The route parts' faults, each measured against what React draws. */
class KozmosRouteLooksTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** 14 on 20, 8 over and under and 12 beside: it was body text with 12 all round. */
    @Test fun aRoutesNoticeIsSmallType() {
        var fill = 0
        val drawn = paparazzi.drawPart(frames) {
            fill = KozmosThemeTokens.semanticsEmotionAlertSurface.toArgb()
            KozmosRoutePreviewPanel("Gate 12", emptyList(), KozmosRouteReadiness.Ready, "Back", "Start", {}, {}, {}, alert = { Text("Lift closed") })
        }
        val box = checkNotNull(drawn.extent { it == fill })
        val words = drawn.boxOf(drawn.tree.unmerged.first { it.texts == listOf("Lift closed") })
        assertEquals("over the words", 8f, words.top - box.top, 0.8f)
        assertEquals("under them", 8f, box.bottom - words.bottom, 0.8f)
        assertEquals("beside them", 12f, words.left - box.left, 0.8f)
        assertTrue("the words are ${words.height} tall, not a line of 14", words.height < 20.5f)
    }

    /** The arrow in the disc is 16, not 24: its strokes stand well inside the 34. */
    @Test fun theRailsArrowIsSixteen() {
        fun arrow(kind: KozmosDirectionKind): Rect {
            var theme = 0
            val drawn = paparazzi.drawPart(frames) {
                theme = KozmosThemeTokens.primitivesColorsTheme600.toArgb()
                KozmosRouteProgressRail(0.4f, kind, "Route", Modifier.width(140.dp))
            }
            // The top of the disc, over the rail, whose fill is the disc's colour.
            val disc = checkNotNull(drawn.extent(Rect(0f, 1f, 140f, 5f)) { DrawnPixels.matches(it, theme, 6) }).center.x
            return checkNotNull(drawn.extent(Rect(disc - 11f, 6f, disc + 11f, 28f)) { !DrawnPixels.matches(it, theme, 40) })
        }
        val size = arrow(KozmosDirectionKind.Straight)
        assertTrue("the arrow is $size", size.height in 8f..13f)
    }

    /** The card has its edge: a dark one had none on a dark page. */
    @Test fun aWayfindingCardHasAnEdge() {
        for (dark in listOf(false, true)) {
            var edge = 0
            val drawn = paparazzi.drawPart(frames, dark) {
                edge = KozmosThemeTokens.semanticsBorderSubtle.toArgb()
                KozmosWayfindingCard(Modifier.testTag("card"), title = "Plan") { Text("From here") }
            }
            val card = drawn.boxOf(drawn.tree.unmerged.first { it.tag == "card" })
            assertTrue("no edge, dark $dark", DrawnPixels.matches(drawn.at(0.5f, card.center.y), edge, 6))
        }
    }
}
