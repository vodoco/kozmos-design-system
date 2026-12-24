package com.kozmos.components.checkbox

import androidx.compose.runtime.Composable
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.drawPart
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.radio.KozmosRadioGroup
import com.kozmos.components.radio.KozmosRadioGroupItem
import com.kozmos.components.switch.KozmosSwitch
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * A checkbox, a radio and a switch start where the fields above and below them
 * start, as React's and SwiftUI's do. Each stood in from its own edge: 6 for
 * the checkbox, 2 for the radio and 4 for the switch. Its words follow 8 after
 * it, and the row stays 44 tall.
 */
class KozmosControlStartEdgeTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private class Control(val name: String, val width: Float, val draw: @Composable (String?, String?) -> Unit)

    private val controls = listOf(
        Control("Checkbox", 20f) { label, words -> KozmosCheckbox(checked = true, onCheckedChange = {}, label = label, description = words) },
        Control("Radio", 20f) { label, words ->
            KozmosRadioGroup { KozmosRadioGroupItem(value = "a", selectedValue = "a", onOptionSelected = {}, label = label, description = words) }
        },
        Control("Switch", 44f) { label, words -> KozmosSwitch(checked = true, onCheckedChange = {}, label = label, description = words) }
    )

    @Test fun eachStartsAtItsOwnEdge() {
        val wrong = mutableListOf<String>()
        for (control in controls) for ((label, words) in listOf(null to null, "Lifts" to null, "Lifts" to "Step-free routes only")) {
            val drawn = paparazzi.drawPart(frames) { control.draw(label, words) }
            val box = checkNotNull(drawn.extent()) { "${control.name} drew nothing" }
            val where = "${control.name}, ${listOfNotNull(label, words).size} lines of words"
            if (!PartDrawing.near(box.left, 0f)) wrong += "$where: starts ${box.left} in"
            if (label != null) {
                val text = drawn.boxOf(drawn.tree.unmerged.first { it.texts == listOf(label) })
                if (!PartDrawing.near(text.left, control.width + 8)) wrong += "$where: its words start at ${text.left}, not ${control.width + 8}"
            } else if (!PartDrawing.near(box.right, control.width)) {
                wrong += "$where: ${box.right} wide, not ${control.width}"
            }
        }
        assertEquals(emptyList<String>(), wrong)
    }

    @Test fun eachRowIsStill44Tall() {
        for (control in controls) {
            val drawn = paparazzi.drawPart(frames) { control.draw("Lifts", null) }
            val row = drawn.tree.merged.first { it.click != null }
            assertTrue("${control.name}: ${drawn.boxOf(row).height} tall", drawn.boxOf(row).height >= 44f)
        }
    }
}
