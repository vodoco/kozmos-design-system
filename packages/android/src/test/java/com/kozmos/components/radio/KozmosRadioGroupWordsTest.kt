package com.kozmos.components.radio

import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.drawPart
import com.kozmos.components.heardNodes
import com.kozmos.components.live
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.readSemantics
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** GAP-446: the label and the error React's RadioGroup takes and Compose's did not. */
class KozmosRadioGroupWordsTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    @Composable private fun Options() {
        for (floor in listOf("Ground", "First")) KozmosRadioGroupItem(floor, "Ground", {}, label = floor)
    }

    private fun PartDrawing.words(text: String) = boxOf(tree.unmerged.first { it.texts == listOf(text) })

    @Test fun theLabelIsOverTheOptionsAndTheErrorUnderThem() {
        for (dark in listOf(false, true)) {
            var danger = 0
            var ink = 0
            fun group(errorMessage: String?, error: Boolean) = paparazzi.drawPart(frames, dark, zoom = 1f) {
                danger = KozmosThemeTokens.semanticsEmotionDangerText.toArgb()
                ink = KozmosThemeTokens.primitivesColorsForeground0.toArgb()
                KozmosRadioGroup(label = "Floor", error = error, errorMessage = errorMessage) { Options() }
            }
            val label = Rect(0f, 0f, 60f, 20f)
            val plain = group(null, false)
            assertTrue("dark $dark", plain.count(ink, label, tolerance = 3) > 10)
            assertEquals("the options 6 under it", 26f, plain.boxOf(plain.tree.merged.first { "Ground" in it.texts }).top, 0.5f)
            for (wrong in listOf(group(null, true), group("Choose the floor.", false))) {
                assertTrue("in error, dark $dark", wrong.count(danger, label, tolerance = 3) > 10)
                assertEquals(0, wrong.count(ink, label, tolerance = 3))
            }
            val words = group("Choose the floor.", false).words("Choose the floor.")
            assertEquals("6 under the last option", 26f + 2 * 44f + 8f + 6f, words.top, 0.5f)
            assertTrue(group("Choose the floor.", false).count(danger, words, tolerance = 3) > 10)
        }
    }

    /** As the web's order: the group's name, its options, then what is wrong. */
    @Test fun talkBackHearsTheNameOnceThenTheOptionsThenTheError() {
        val heard = paparazzi.heardNodes({ KozmosMaterialTheme { KozmosRadioGroup(label = "Floor", errorMessage = "Choose the floor.") { Options() } } })
        assertEquals(listOf("Floor", "Ground", "First", "Choose the floor."), heard.mapNotNull { node -> node.said?.takeIf { it.isNotEmpty() } })
    }

    @Test fun theGroupKeepsItsPlaceAsItsWordsComeAndGo() {
        var wrong by mutableStateOf<String?>(null)
        paparazzi.live(content = { KozmosMaterialTheme { KozmosRadioGroup(errorMessage = wrong) { Options() } } }) {
            fun first() = read().merged.single { "First" in it.texts }
            first().requestFocus!!()
            frames(3)
            assertEquals(true, first().focused)
            wrong = "Choose the floor."
            frames(3)
            assertTrue(read().unmerged.any { "Choose the floor." in it.texts })
            assertEquals("the option keeps its focus", true, first().focused)
        }
    }

    @Test fun aRequiredGroupDrawsItsMarkAndEachOptionSaysIt() {
        fun end(required: Boolean) = paparazzi.drawPart(frames, zoom = 1f) { KozmosRadioGroup(label = "Floor", required = required) { Options() } }
            .extent(Rect(0f, 0f, 200f, 20f))!!.right
        assertTrue("a mark after the label", end(true) > end(false) + 4f)
        val said = paparazzi.readSemantics { KozmosMaterialTheme { KozmosRadioGroup(label = "Floor", required = true) { Options() } } }
        assertEquals(2, said.unmerged.count { "Required" in it.texts })
    }

    /** With no words of its own it is what it was: a column of its options, the caller's modifier's size, and no name. */
    @Test fun withoutWordsItIsTheColumnItWas() {
        val read = paparazzi.readSemantics {
            KozmosMaterialTheme { KozmosRadioGroup(Modifier.width(200.dp).testTag("group")) { Options() } }
        }
        val group = read.unmerged.single { it.tag == "group" }
        assertEquals("Ground and First, 8 apart", 600f to (2 * 44f + 8f) * 3f, group.frame.width to group.frame.height)
        assertEquals("its two options", 2, group.selectableGroup?.size)
        assertEquals(null, group.description)
        assertEquals("the group first, and nothing over it", 0f, group.frame.top, 0.5f)
    }
}
