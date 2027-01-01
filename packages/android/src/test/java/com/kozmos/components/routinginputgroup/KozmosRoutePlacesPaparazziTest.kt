package com.kozmos.components.routinginputgroup

import androidx.compose.ui.unit.dp
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.snapshotPart
import org.junit.Rule
import org.junit.Test

/**
 * Decision 345: a route's points as places, in the panel that holds them, as
 * the web's `PlacesWithStops` and `Stops` stories are: two points, a stop
 * being looked for, one stop, a narrow phone with a long name, right to left,
 * and text at twice its size.
 */
class KozmosRoutePlacesPaparazziTest {
    @get:Rule val paparazzi = Paparazzi(maxPercentDifference = 0.0)

    private fun sheet(route: HeldRoute, width: Int = 393, dark: Boolean = false, arabic: Boolean = false, scale: Float = 1f, status: String? = null) =
        paparazzi.snapshotPart(dark = dark) { RouteSheet(route, width.dp, dark, arabic, scale, status = status) }

    @Test fun twoPoints() = sheet(HeldRoute())
    @Test fun twoPointsInDark() = sheet(HeldRoute(), dark = true)
    @Test fun aStopBeingLookedFor() = sheet(HeldRoute().apply { add() })
    @Test fun aStopBeingLookedForInDark() = sheet(HeldRoute().apply { add() }, dark = true)
    @Test fun nothingFound() = sheet(HeldRoute("coffee").apply { edit("stop-1"); type("zz") }, status = "No places found")
    @Test fun oneStop() = sheet(HeldRoute("coffee"))
    @Test fun twoStopsInDark() = sheet(HeldRoute("coffee", "pharmacy"), dark = true)
    @Test fun aLongNameOnANarrowPhone() = sheet(HeldRoute("coffee").apply { points = points.map { if (it.id == "from") it.copy(value = LongPlace) else it } }, width = 320)
    @Test fun rightToLeft() = sheet(HeldRoute("coffee", "pharmacy"), arabic = true)
    @Test fun rightToLeftBeingLookedFor() = sheet(HeldRoute().apply { add() }, arabic = true)
    @Test fun textAtTwiceItsSize() = sheet(HeldRoute("coffee"), scale = 2f)
    @Test fun twoPointsAtTwiceTheSizeOnANarrowPhone() = sheet(HeldRoute(), width = 320, scale = 2f)
}
