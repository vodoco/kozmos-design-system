package com.kozmos.components.routinginputgroup

import androidx.compose.foundation.layout.width
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.drawPart
import com.kozmos.components.looks.apart
import kotlin.math.abs
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

/**
 * Decision 320: each mark of the rail stands in the middle of its own field,
 * whatever the row's height, and the line between two marks fills what is left,
 * 8 clear of both. The rail was a column of its own, 12 down, whose lines were
 * 36 each: its pin stood 13 below its field's middle, and further with every
 * stop, and a card with stops was as tall as its rail.
 *
 * Read off what is drawn, two pixels to a dp: the rail from the top of the
 * card to its foot, one run of ink to each mark and each line.
 */
class KozmosRoutingInputGroupMarksTest {
    private val frames = KeptFrames()

    @get:Rule val paparazzi = Paparazzi(
        deviceConfig = DeviceConfig.NEXUS_5.copy(screenWidth = 1000, screenHeight = 1000, density = com.android.resources.Density.XHIGH, xdpi = 320, ydpi = 320),
        snapshotHandler = frames.handler
    )

    private class Drawn(val drawing: PartDrawing, val card: Rect, val fields: List<Rect>, val rail: List<Rect>)

    private fun draw(points: Int, scale: Float, direction: LayoutDirection): Drawn {
        val drawing = paparazzi.drawPart(frames, zoom = 1f) {
            CompositionLocalProvider(LocalDensity provides Density(LocalDensity.current.density, scale), LocalLayoutDirection provides direction) {
                KozmosRoutingInputGroup(List(points) { KozmosRoutePoint("$it", "Gate $it") }, { _, _ -> }, Modifier.width(320.dp).testTag("card"), onRemovePoint = {})
            }
        }
        val card = drawing.boxOf(drawing.tree.unmerged.single { it.tag == "card" })
        val fields = drawing.tree.merged.filter { it.setText != null }.map(drawing::boxOf).sortedBy { it.top }
        val strip = if (direction == LayoutDirection.Ltr) Rect(card.left + 17f, card.top + 3f, card.left + 33f, card.bottom - 3f)
        else Rect(card.right - 33f, card.top + 3f, card.right - 17f, card.bottom - 3f)
        // The rows of the rail that have ink, as runs.
        val rows = generateSequence(strip.top) { it + 0.5f }.takeWhile { it < strip.bottom }.mapNotNull { drawing.extent(Rect(strip.left, it, strip.right, it + 0.5f)) }
        val rail = rows.fold(mutableListOf<Rect>()) { runs, row ->
            val last = runs.lastOrNull()
            if (last != null && row.top - last.bottom < 1f) runs[runs.lastIndex] = Rect(minOf(last.left, row.left), last.top, maxOf(last.right, row.right), row.bottom) else runs += row
            runs
        }
        return Drawn(drawing, card, fields, rail)
    }

    @Test fun everyMarkIsInTheMiddleOfItsOwnFieldAndTheLinesFillWhatIsBetween() {
        val faults = mutableListOf<String>()
        for (points in 2..4) for (scale in listOf(1f, 2f)) for (direction in LayoutDirection.values()) with(draw(points, scale, direction)) {
            val at = "$points points, words $scale times as large, $direction"
            fun hold(what: String, got: Float, want: Float, by: Float = 0.75f) { if (abs(got - want) > by) faults += "$at: $what is $got, not $want" }
            if (rail.size != 2 * points - 1) { faults += "$at: the rail is ${rail.size} things: $rail"; return@with }
            fields.forEachIndexed { index, field -> hold("mark $index over its field's middle", field.center.y - rail[2 * index].center.y, 0f) }
            for (line in 0 until points - 1) {
                val (above, drawn, below) = rail.subList(2 * line, 2 * line + 3)
                hold("line $line under the mark above it", drawn.top - above.bottom, 8f)
                // The pin is 16 in its box, and its ink begins a little inside it.
                hold("line $line over the mark below it", below.top - drawn.bottom, if (line == points - 2) 8.7f else 8f)
                hold("line $line's width", drawn.width, 2f)
                // The corner's own pixel, in the first row and in the last, beside the same column half way down.
                for ((end, y) in listOf("top" to drawn.top, "foot" to drawn.bottom - 0.5f)) {
                    val (corner, along) = drawing.at(drawn.left, y) to drawing.at(drawn.left, drawn.center.y)
                    if (apart(corner, drawing.page) * 3 > apart(along, drawing.page) * 2) faults += "$at: line $line's $end is not round"
                }
                hold("line $line off its marks' middle", drawn.center.x - above.center.x, 0f)
            }
            hold("the card's height past its fields'", card.height - (fields.last().bottom - fields.first().top), 34f)
        }
        assertEquals("", faults.joinToString("\n"))
    }

    /** A stop with a remove is 44 tall, 12 from its neighbours: the fields stand where they stood. */
    @Test fun theFieldsKeepTheirPlaces() {
        val fields = draw(3, 1f, LayoutDirection.Ltr).let { drawn -> drawn.fields.map { it.translate(-drawn.card.left, -drawn.card.top) } }
        assertEquals(listOf(17f, 71f, 125f), fields.map { it.top })
        assertEquals(listOf(45f, 45f, 45f), fields.map { it.left })
        assertEquals(listOf(40f, 40f, 40f), fields.map { it.height })
    }
}
