package com.kozmos.components.looks

import androidx.compose.material3.Icon
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.foundation.layout.size
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.android.resources.Density
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawPart
import org.junit.Assert.assertEquals
import org.junit.Before
import org.junit.Rule
import org.junit.Test

/**
 * The routes and the assistant as `scripts/component-looks/routes.json` says
 * they look: the one table the web, the iPhone and Android are held to, as
 * [KozmosPlaceTableTest] holds places to theirs. Each part is drawn and read
 * back in light, in dark and right to left, and once more with every token in
 * a colour of its own.
 */
class KozmosRouteTableTest {
    private val frames = KeptFrames()

    /** A window 500 by 500, two pixels to a dp: a frame of more than 1000 is made smaller, and its lines are then no longer whole. */
    @get:Rule val paparazzi = Paparazzi(
        deviceConfig = DeviceConfig.NEXUS_5.copy(screenWidth = 1000, screenHeight = 1000, density = Density.XHIGH, xdpi = 320, ydpi = 320), snapshotHandler = frames.handler
    )

    private val table = KozmosRouteTable.rows

    /** Where in its own box each symbol is drawn, as parts of the box: a distance is to the box, and only the symbol is seen. */
    @Before fun readTheSymbols() {
        for (icon in routeSymbols - RouteSymbols.keys) {
            val drawn = checkNotNull(paparazzi.drawPart(frames, zoom = 1f) { Icon(icon, contentDescription = null, Modifier.size(200.dp)) }.extent())
            RouteSymbols[icon] = Rect(drawn.left / 200, drawn.top / 200, drawn.right / 200, drawn.bottom / 200)
        }
    }

    @Test fun everyRouteIsTheTablesInLight() = held(dark = false, rtl = false)

    @Test fun everyRouteIsTheTablesInDarkAndRightToLeft() = held(dark = true, rtl = true)

    @Test fun everyRouteTakesItsColoursFromTheTablesRoles() = RoleColours.painted {
        val roles = paparazzi.rolesDrawn(frames, dark = false)
        assertEquals("tokens told apart", roles.size, roles.values.toSet().size)
        held(dark = false, rtl = false, only = "colours")
    }

    /** Every row of the table is drawn here: a part added to it is not passed over. */
    @Test fun everyRowOfTheTableIsHeld() {
        val drawn = routeTableParts.map { it.name }
        assertEquals("rows no part here draws", emptyList<String>(), table.keys.filter { it.substringBeforeLast(": ") !in drawn })
        assertEquals("parts the table does not have", emptyList<String>(), drawn.filter { name -> table.keys.none { it.substringBeforeLast(": ") == name } })
        assertEquals("parts drawn twice", drawn.toSet().size, drawn.size)
        val named = routeTableParts.flatMap { part -> part.unseen.keys.map { part.name to it } }
        assertEquals("things not read here that the table does not say", emptyList<Pair<String, String>>(), named.filter { (part, key) -> table.none { (row, look) -> row.substringBeforeLast(": ") == part && look.says(key) } })
    }

    private fun PlaceLook.says(key: String) = when (key) {
        "corner" -> corner != null || round
        "shadow" -> shadow != null
        else -> key in measures
    }

    private fun held(dark: Boolean, rtl: Boolean, only: String? = null) = TableHold(paparazzi, frames).held(routeTableParts, table, dark, rtl, only)
}
