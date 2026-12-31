package com.kozmos.components.tag

import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawPart
import com.kozmos.components.pixelsPaparazzi
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * A Tag's words stand 11 from its ends, the web's and Figma's line of 1 and 10
 * of padding; it was 8. A remove keeps its 4 (decision 238).
 */
class KozmosTagSidesTest {
    private val frames = KeptFrames()

    @get:Rule
    val paparazzi = pixelsPaparazzi(frames)

    @Test
    fun aTagsWordsStandElevenFromItsEnds() {
        for (variant in listOf(KozmosTagVariant.Default, KozmosTagVariant.Outline)) for (removes in listOf(false, true)) {
            val drawing = paparazzi.drawPart(frames, zoom = 1f) {
                KozmosTag("Vegan", variant = variant, onRemove = if (removes) ({}) else null, modifier = Modifier.testTag("tag"))
            }
            val tag = drawing.boxOf(drawing.tree.unmerged.single { it.tag == "tag" })
            val words = drawing.boxOf(drawing.tree.unmerged.single { "Vegan" in it.texts })
            assertEquals("$variant, removes $removes: start", 11f, words.left - tag.left, 0.75f)
            assertEquals("$variant, removes $removes: end", if (removes) 4f + 16f + 4f else 11f, tag.right - words.right, 0.75f)
        }
    }
}
