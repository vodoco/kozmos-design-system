package com.kozmos.components.looks

import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.avatar.KozmosAvatar
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.drawPart
import com.kozmos.components.icon.KozmosPointrIcons
import com.kozmos.components.label.KozmosLabel
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.togglebutton.KozmosToggleButton
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** Small faults of the small parts, each measured against what React draws. */
class KozmosSmallPartLooksTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** A button's label on two lines has both in the button's middle: the second hung from the first one's start. */
    @Test fun aWrappedLabelsLinesAreCentred() {
        val drawn = paparazzi.drawPart(frames) { KozmosButton({}, Modifier.width(130.dp)) { Text("Remove this location") } }
        val lines = checkNotNull(drawn.tree.unmerged.first { it.texts == listOf("Remove this location") }.textLayout)
        assertEquals("lines", 2, lines.lineCount)
        val middles = (0 until 2).map { (lines.getLineLeft(it) + lines.getLineRight(it)) / 2 }
        assertEquals("the two lines' middles, in pixels", middles[0], middles[1], 2f)
    }

    /** React's 16, beside a label or alone. */
    @Test fun aTogglesIconIsSixteen() {
        val drawn = paparazzi.drawPart(frames) {
            KozmosToggleButton(checked = false, onCheckedChange = {}, icon = KozmosPointrIcons.Plus, contentDescription = "Add")
        }
        // Plus is 16 across in the 24 it is drawn in: 10.7 at 16, 13.3 at 20.
        val inside = drawn.boxOf(drawn.tree.merged.first { it.description == "Add" }).deflate(12f)
        val fill = drawn.at(inside.left, inside.top)
        val glyph = checkNotNull(drawn.extent(inside) { !DrawnPixels.matches(it, fill, 24) })
        assertEquals("the glyph's width", 16f * 16 / 24, glyph.width, 0.8f)
    }

    /** "Optional" stands on the name's line, and the star 4 from the name. */
    @Test fun whatFollowsALabelStandsOnItsLine() {
        fun PartDrawing.node(words: String) = tree.unmerged.first { it.texts == listOf(words) }
        fun PartDrawing.lineOf(words: String): Float {
            val layout = checkNotNull(node(words).textLayout)
            return boxOf(node(words)).let { it.top + it.height * layout.firstBaseline / layout.size.height }
        }
        val optional = paparazzi.drawPart(frames) { KozmosLabel("Email", optionalText = "Optional") }
        assertEquals("Optional's line", optional.lineOf("Email"), optional.lineOf("Optional"), 0.6f)
        val required = paparazzi.drawPart(frames) { KozmosLabel("Email", required = true) }
        assertEquals("from the name to its star", 4f, required.boxOf(required.node("*")).left - required.boxOf(required.node("Email")).right, 0.5f)
    }

    /** The initials are the page's ink on background/200, as Figma's: they were grey on a darker grey. */
    @Test fun anAvatarsInitialsAreInkOnTheMutedFill() {
        for (dark in listOf(false, true)) {
            var fill = 0
            var ink = 0
            val drawn = paparazzi.drawPart(frames, dark) {
                fill = KozmosThemeTokens.primitivesColorsBackground200.toArgb()
                ink = KozmosInk.Default.toArgb()
                KozmosAvatar(imageUrl = null, fallbackText = "OK")
            }
            assertEquals("the fill, dark $dark", Integer.toHexString(fill), Integer.toHexString(drawn.at(5f, 20f)))
            assertTrue("no initials in ink, dark $dark", drawn.count(ink, Rect(8f, 8f, 32f, 32f), tolerance = 3) > 20)
        }
    }
}
