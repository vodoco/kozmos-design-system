package com.kozmos.components.datepicker

import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.toArgb
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.drawPart
import com.kozmos.components.heardNodes
import com.kozmos.components.input.KozmosInputStatus
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.components.timepicker.KozmosTimePicker
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/** GAP-420 and GAP-463: DatePicker's and TimePicker's description, as React's FieldWrapper draws it. */
class KozmosPickerDescriptionTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val pickers: List<Pair<String, @Composable (String?, KozmosInputStatus) -> Unit>> = listOf(
        "DatePicker" to { words, status -> KozmosDatePicker(null, {}, label = "Visit", status = status, helperText = "Ask first.", description = words) },
        "TimePicker" to { words, status -> KozmosTimePicker(null, {}, label = "Visit", status = status, helperText = "Ask first.", description = words) }
    )

    private fun PartDrawing.top(text: String) = boxOf(tree.unmerged.first { it.texts == listOf(text) }).top
    private fun PartDrawing.field() = boxOf(tree.merged.single { it.description == "Visit" })

    @Test fun aDescriptionIsBetweenTheLabelAndTheField() {
        for (dark in listOf(false, true)) for ((name, draw) in pickers) {
            var grey = 0
            val drawn = paparazzi.drawPart(frames, dark, zoom = 1f) {
                grey = KozmosThemeTokens.primitivesColorsForeground400.toArgb()
                draw("The site is shut on Mondays.", KozmosInputStatus.Error)
            }
            assertEquals("$name: 6 under a label of 20", 26f, drawn.top("The site is shut on Mondays."), 0.5f)
            assertEquals("$name: the field 6 under it", 52f, drawn.field().top, 0.5f)
            assertEquals("$name: the message where it goes", 102f, drawn.top("Ask first."), 0.5f)
            val words = drawn.boxOf(drawn.tree.unmerged.first { it.texts == listOf("The site is shut on Mondays.") })
            assertTrue("$name: grey in an error too, dark $dark", drawn.count(grey, words, tolerance = 3) > 20)
        }
    }

    @Test fun itIsReadOnceAndTheFieldKeepsItsName() {
        for ((name, draw) in pickers) {
            val heard = paparazzi.heardNodes({ KozmosMaterialTheme { draw("Shut on Mondays.", KozmosInputStatus.Default) } }).mapNotNull { it.said }
            assertEquals(name, 1, heard.count { "Mondays" in it })
            assertEquals(name, 1, heard.count { it == "Visit" })
        }
    }

    @Test fun withNoneTheFieldIsWhereItWas() {
        for ((name, draw) in pickers) for (none in listOf(null, " ")) {
            val drawn = paparazzi.drawPart(frames, zoom = 1f) { draw(none, KozmosInputStatus.Default) }
            assertEquals("$name, \"$none\"", 26f, drawn.field().top, 0.5f)
            assertEquals("$name, \"$none\"", 76f, drawn.top("Ask first."), 0.5f)
        }
    }
}
