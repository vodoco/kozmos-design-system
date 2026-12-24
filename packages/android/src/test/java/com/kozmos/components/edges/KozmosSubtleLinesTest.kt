package com.kozmos.components.edges

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.accordion.KozmosAccordion
import com.kozmos.components.accordion.KozmosAccordionItem
import com.kozmos.components.accordion.KozmosAccordionTrigger
import com.kozmos.components.drawPart
import com.kozmos.components.list.KozmosListItem
import com.kozmos.components.navbar.KozmosNavbar
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.separator.KozmosSeparator
import com.kozmos.components.separator.KozmosSeparatorOrientation
import com.kozmos.components.table.KozmosTable
import com.kozmos.components.timeline.KozmosTimelineItem
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * A line that divides is the subtle border (`docs/style-playbook.md`: "a
 * divider is a border"), as React's and Figma's are. These drew background/300,
 * a step darker.
 */
class KozmosSubtleLinesTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val lines: List<Pair<String, @Composable () -> Unit>> = listOf(
        "Accordion" to {
            KozmosAccordion {
                KozmosAccordionItem { KozmosAccordionTrigger(value = "a", selectedValue = null, onValueChange = {}, title = "") }
            }
        },
        "List" to { KozmosListItem("") },
        "Navbar" to { KozmosNavbar() },
        "Separator" to { KozmosSeparator() },
        "Separator, vertical" to { Box(Modifier.height(80.dp)) { KozmosSeparator(orientation = KozmosSeparatorOrientation.Vertical) } },
        "Table's frame" to { KozmosTable { Box(Modifier.height(60.dp).width(1.dp)) } },
        "Timeline" to { KozmosTimelineItem { Text("") ; Box(Modifier.height(60.dp)) } }
    )

    @Test fun aDividingLineIsTheSubtleBorder() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) for ((name, line) in lines) {
            var subtle = 0
            var darker = 0
            val drawn = paparazzi.drawPart(frames, dark) {
                subtle = KozmosThemeTokens.semanticsBorderSubtle.toArgb()
                darker = KozmosThemeTokens.primitivesColorsBackground300.toArgb()
                line()
            }
            val all = checkNotNull(drawn.extent { DrawnPixels.matches(it, subtle, 4) || DrawnPixels.matches(it, darker, 4) }) {
                "$name drew no line"
            }
            val right = drawn.count(subtle, all, tolerance = 4)
            val old = drawn.count(darker, all, tolerance = 4)
            if (right == 0 || old > right / 10) {
                wrong += "${if (dark) "dark" else "light"}, $name: $old pixels of background/300, $right of the subtle border"
            }
        }
        assertEquals(emptyList<String>(), wrong)
    }
}
