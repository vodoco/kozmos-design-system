package com.kozmos.components.looks

import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawPart
import org.junit.Assert.assertEquals
import org.junit.Before
import org.junit.Rule
import org.junit.Test

/**
 * Places and the map as `scripts/component-looks/places.json` says they look:
 * the one table the web, the iPhone and Android are held to, as
 * [KozmosListTableTest] holds the lists to theirs. Each part is drawn and read
 * back in light, in dark and right to left, and once more with every token in
 * a colour of its own.
 */
class KozmosPlaceTableTest {
    private val frames = KeptFrames()

    /** A window 360 by 400, a phone's width: a frame is made 1000 tall at most, so a taller one is read more coarsely. */
    @get:Rule val paparazzi = Paparazzi(deviceConfig = DeviceConfig.NEXUS_5.copy(screenHeight = 1200), snapshotHandler = frames.handler)

    private val table = KozmosPlaceTable.rows

    @Before fun readAPlainName() {
        val drawing = paparazzi.drawPart(frames, zoom = 1f, ground = { Color.White }) { PlainName() }
        val ink = drawing.extent { apart(it, Color.Black.toArgb()) < 383 }!!
        val bare = generateSequence(ink.left) { it + TableStep }.takeWhile { it < ink.right }.map { x ->
            generateSequence(ink.top) { it + TableStep }.takeWhile { it < ink.bottom }.none { apart(drawing.at(x, it), Color.White.toArgb()) > 24 }
        }.toList()
        fun letter(from: Float, to: Float) = drawing.extent(Rect(from, ink.top - 1f, to, ink.bottom + 1f)) { apart(it, Color.Black.toArgb()) < 383 }!!
        // The first run of columns with nothing in them that is wider than between two letters.
        val from = bare.windowed(24).indexOfFirst { run -> run.all { it } }
        val to = bare.withIndex().first { it.index > from && !it.value }.index
        NamesLead = NameLead(ink, letter(ink.left, ink.left + 5f), letter(ink.right - 5f, ink.right), (from + to) / 2f * TableStep)
    }

    @Test fun everyPlaceIsTheTablesInLight() = held(dark = false, rtl = false)

    @Test fun everyPlaceIsTheTablesInDarkAndRightToLeft() = held(dark = true, rtl = true)

    @Test fun everyPlaceTakesItsColoursFromTheTablesRoles() = RoleColours.painted {
        val roles = paparazzi.rolesDrawn(frames, dark = false)
        assertEquals("tokens told apart", roles.size, roles.values.toSet().size)
        held(dark = false, rtl = false, only = "colours")
    }

    /** Every row of the table is drawn here: a part added to it is not passed over. */
    @Test fun everyRowOfTheTableIsHeld() {
        val drawn = placeTableParts.map { it.name }
        assertEquals("rows no part here draws", emptyList<String>(), table.keys.filter { it.substringBeforeLast(": ") !in drawn })
        assertEquals("parts the table does not have", emptyList<String>(), drawn.filter { name -> table.keys.none { it.substringBeforeLast(": ") == name } })
        assertEquals("parts drawn twice", drawn.toSet().size, drawn.size)
    }

    private fun held(dark: Boolean, rtl: Boolean, only: String? = null) = TableHold(paparazzi, frames).held(placeTableParts, table, dark, rtl, only)
}
