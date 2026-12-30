package com.kozmos.components.multiselect

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.chipinput.KozmosChipInput
import com.kozmos.components.drawPart
import com.kozmos.components.listbox.KozmosListboxOption
import com.kozmos.components.pixelsPaparazzi
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * The chips in MultiSelect's and ChipInput's field, measured as drawn: 8 from
 * the field's top, start and bottom, their rows and they 6 apart, so one row
 * is a field of 44, whatever else stands on it. They stood 5 from the top and
 * 8 from the side.
 */
class KozmosChipFieldInsetTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private class Case(
        val name: String,
        /** The rows of chips the field draws. */
        val rows: Int,
        /** The typing line on a row of its own under them. */
        val typedUnder: Boolean = false,
        val enabled: Boolean = true,
        val readOnly: Boolean = false,
        val width: Int = 320,
        val chips: List<String>
    )

    private val cases = listOf(
        Case("one chip", 1, chips = listOf("Gate 1")),
        Case("one row", 1, chips = listOf("Gate 1", "Gate 2")),
        Case("two rows", 2, width = 220, chips = listOf("Gate 1", "Gate 2", "Gate 3")),
        Case("the typing line alone on the last row", 1, typedUnder = true, width = 160, chips = listOf("The long gate 1")),
        Case("one chip, disabled", 1, enabled = false, chips = listOf("Gate 1")),
        Case("two rows, disabled", 2, enabled = false, width = 220, chips = listOf("Gate 1", "Gate 2", "Gate 3")),
        Case("one chip, read-only", 1, readOnly = true, chips = listOf("Gate 1")),
        Case("two rows, read-only", 2, readOnly = true, width = 220, chips = listOf("Gate 1", "Gate 2", "Gate 3")),
        // Nothing is typed in it, so nothing needs a row for it.
        Case("a chip as wide as the field, disabled", 1, enabled = false, width = 200, chips = listOf("Gate 1 by the north door of the hall"))
    )

    @Composable
    private fun Several(case: Case) = KozmosMultiSelect(
        case.chips, {}, "", {}, case.chips.map { KozmosListboxOption(it, it) },
        expanded = false, clearable = false, enabled = case.enabled, readOnly = case.readOnly
    )

    @Composable
    private fun Chips(case: Case) = KozmosChipInput(case.chips, {}, enabled = case.enabled, readOnly = case.readOnly)

    /** From [from] on, a quarter at a time, the first point that is not the field's fill. */
    private fun PartDrawing.edge(from: Float, to: Float, at: (Float) -> Int, fill: Int): Float {
        val step = if (to > from) 0.25f else -0.25f
        var here = from
        while (if (step > 0) here < to else here > to) {
            if (!DrawnPixels.matches(at(here), fill, 6)) return here
            here += step
        }
        return Float.NaN
    }

    private fun check(part: String, draw: @Composable (Case) -> Unit) {
        val wrong = mutableListOf<String>()
        val measured = mutableListOf<String>()
        for (case in cases) for (dark in listOf(false, true)) {
            val drawn = paparazzi.drawPart(frames, dark, zoom = 1f) { Box(Modifier.width(case.width.dp)) { draw(case) } }
            val field: Rect = checkNotNull(drawn.extent())
            val name = "$part, ${case.name}, ${if (dark) "dark" else "light"}"
            // Between the field's edge and its first chip, where only its fill is.
            val fill = drawn.at(4f, 22f)
            // Down through the first chip of each row, off the ends of its pill.
            val top = drawn.edge(2f, field.bottom, { drawn.at(30f, it) }, fill)
            val start = drawn.edge(2f, field.right, { drawn.at(it, top + 14f) }, fill)
            val rows = case.rows * 28f + (case.rows - 1) * 6f
            val height = 8f + rows + (if (case.typedUnder) 6f + 28f else 0f) + 8f
            val bottom = drawn.edge(field.bottom - 2f, 0f, { drawn.at(30f, it) }, fill)
            fun hold(what: String, expected: Float, actual: Float) {
                if (!PartDrawing.near(expected, actual, 0.9f)) wrong += "$name: $what is ${"%.1f".format(actual)}, not $expected"
            }
            measured += "$name: ${"%.1f".format(top)} over, ${"%.1f".format(start)} beside, ${"%.1f".format(field.bottom - bottom)} under, ${"%.1f".format(field.height)} tall"
            hold("the room over the first chip", 8f, top)
            hold("the room beside it", 8f, start)
            hold("the field's height", height, field.height)
            hold("the room under the last chip", height - 8f - rows, field.bottom - bottom)
            if (case.rows == 2 && case.enabled && !case.readOnly) {
                val under = drawn.edge(top + 30f, field.bottom, { drawn.at(30f, it) }, fill)
                hold("the second row's top", 8f + 28f + 6f, under)
            }
        }
        println(measured.joinToString("\n"))
        assertEquals("rooms round the chips that are not 8", "", wrong.joinToString("\n"))
    }

    @Test fun aMultiSelectsChipsStandEightFromItsEdges() = check("MultiSelect") { Several(it) }

    @Test fun aChipInputsChipsStandEightFromItsEdges() = check("ChipInput") { Chips(it) }
}
