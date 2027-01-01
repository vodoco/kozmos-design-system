package com.kozmos.components.locationpin

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.PartDrawing
import com.kozmos.components.drawPart
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import com.kozmos.tokens.KozmosThemeTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * A route's points on the map (decision 350), marked as the list of them marks
 * them, read off what is drawn on a green map and off what TalkBack is given.
 * The sizes and the colours are the web's (`recipes/location-pin.ts`).
 */
class KozmosLocationPinRouteTest {
    private val frames = KeptFrames()
    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    /** A green no mark has: a shadow darkens it, and turns none of it into a mark's colour. */
    private val map = Color(0xFF00FF00)
    private var theme = 0
    private var grey = 0
    private var ground = 0
    private var edge = 0

    /** What each mark is across, the line of its ring, and how far its tip is below its top. */
    private data class Look(val across: Float, val line: Float, val colour: () -> Int, val tall: Float = across)

    private val looks = mapOf(
        KozmosLocationPinRoute.Start to Look(20f, 5f, { theme }),
        KozmosLocationPinRoute.Stop to Look(16f, 4f, { grey }),
        KozmosLocationPinRoute.End to Look(32f, 9.6f, { theme }, 38.63f)
    )

    private fun draw(dark: Boolean = false, rtl: Boolean = false, pin: @Composable () -> Unit): PartDrawing =
        paparazzi.drawPart(frames, dark, ground = { map }) {
            theme = KozmosThemeTokens.primitivesColorsTheme500.toArgb()
            grey = KozmosThemeTokens.primitivesColorsForeground400.toArgb()
            ground = KozmosThemeTokens.semanticsSurface0.toArgb()
            edge = KozmosDisabled.Edge.toArgb()
            CompositionLocalProvider(LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr) { pin() }
        }

    /** The mark of [route] with its anchor on 60, 70. */
    @Composable private fun OnThePoint(route: KozmosLocationPinRoute, enabled: Boolean = true) {
        Box(Modifier.fillMaxSize()) {
            KozmosLocationPin(
                "A point", route, Modifier.kozmosLocationPinAt { IntOffset(60.dp.roundToPx(), 70.dp.roundToPx()) }, enabled = enabled
            )
        }
    }

    private fun differ(one: PartDrawing, other: PartDrawing): Int {
        var found = 0
        for (x in -8..120) for (y in -8..120) if (!DrawnPixels.matches(one.at(x / 2f, y / 2f), other.at(x / 2f, y / 2f), 6)) found++
        return found
    }

    @Test fun eachPointsMarkIsItsOwnInItsColourWithItsHoleAndRimOnThePoint() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) for (rtl in listOf(false, true)) for ((route, look) in looks) {
            val on = "$route, ${if (dark) "dark" else "light"}, ${if (rtl) "rtl" else "ltr"}"
            val drawn = draw(dark, rtl) { OnThePoint(route) }
            val colour = look.colour()
            val box = drawn.extent { DrawnPixels.matches(it, colour, 12) }
            if (box == null) {
                wrong += "$on: nothing in its colour"
                continue
            }
            val isPin = route == KozmosLocationPinRoute.End
            if (!PartDrawing.near(box.width, look.across, 0.75f)) wrong += "$on: it is ${box.width} wide, not ${look.across}"
            if (!PartDrawing.near(box.height, look.tall, 1f)) wrong += "$on: it is ${box.height} tall, not ${look.tall}"
            if (!PartDrawing.near(box.center.x, 60f, 0.5f)) wrong += "$on: its middle is ${box.center.x}, not the point's"
            // A point is thin at its very tip, so its last pixels are not its full colour.
            val anchor = if (isPin) box.bottom else box.center.y
            if (!PartDrawing.near(anchor, 70f, if (isPin) 0.9f else 0.5f)) wrong += "$on: its anchor is at $anchor, not the point's 70"
            val middle = box.top + look.across / 2
            fun read(what: String, x: Float, colour: Int) {
                val found = drawn.at(x, middle)
                if (!DrawnPixels.matches(found, colour, 8)) wrong += "$on: $what is ${DrawnPixels.hex(found)}, not ${DrawnPixels.hex(colour)}"
            }
            read("its line, ${look.line} in", box.left + look.line - 1f, colour)
            read("its hole's edge", box.left + look.line + 1f, ground)
            read("its hole", box.center.x, ground)
            read("its rim on the left", box.left - 1f, ground)
            read("its rim on the right", box.right + 1f, ground)
            if (DrawnPixels.matches(drawn.at(box.left - 3.5f, middle), ground, 8)) wrong += "$on: its rim is wider than 2"
        }
        assertEquals("", wrong.joinToString("\n"))
    }

    @Test fun eachCastsTheFloatingShadow() {
        for ((route, look) in looks) {
            val drawn = draw { OnThePoint(route) }
            val foot = if (route == KozmosLocationPinRoute.End) 70f else 70f + look.across / 2
            val under = drawn.at(60f, foot + 5f)
            assertTrue("$route: no shadow under it, ${DrawnPixels.hex(under)}", (under shr 8 and 0xFF) < 252)
        }
    }

    @Test fun itDrawsNoNumberAndChosenItIsTheNumberedPin() {
        val rest = draw { KozmosLocationPin("Stop 1, Florist", KozmosLocationPinRoute.Stop) }
        assertEquals(0, differ(rest, draw { KozmosLocationPin("Stop 1, Florist", KozmosLocationPinRoute.Stop, number = 4) }))
        for (number in listOf(4, null)) {
            val chosen = draw { KozmosLocationPin("Stop 1", KozmosLocationPinRoute.Stop, number = number, selected = true) }
            assertEquals("number $number", 0, differ(chosen, draw { KozmosLocationPin(label = "Stop 1", number = number, selected = true) }))
        }
        val place = draw { KozmosLocationPin(label = "End", place = true) }
        assertEquals("a place wins", 0, differ(place, draw { KozmosLocationPin("End", KozmosLocationPinRoute.End, place = true) }))
    }

    @Test fun disabledItIsInTheGreys() {
        for ((route, look) in looks) {
            val drawn = draw { OnThePoint(route, enabled = false) }
            val box = checkNotNull(drawn.extent { DrawnPixels.matches(it, edge, 6) }) { "$route: no grey" }
            assertEquals("$route", look.across, box.width, 0.9f)
            assertEquals("$route keeps its colour", 0, drawn.count(look.colour(), Rect(0f, 0f, 120f, 120f), 4))
        }
    }

    @Test fun itsNameAtItsSideIsFourFromItsRimOnItsRoundPart() {
        for ((route, look) in looks) {
            val drawn = draw {
                Box(Modifier.fillMaxSize()) {
                    KozmosLocationPin(
                        "A point", route, Modifier.kozmosLocationPinAt { IntOffset(60.dp.roundToPx(), 70.dp.roundToPx()) },
                        externalLabel = "HHHH", labelPlacement = KozmosLocationPinLabelPlacement.Right
                    )
                }
            }
            val rim = 60f + look.across / 2 + 2f
            val words = checkNotNull(drawn.extent(Rect(rim + 1f, 20f, rim + 60f, 100f)) { DrawnPixels.matches(it, 0xFF000000.toInt(), 60) }) { "$route: no name" }
            // H stands a little inside its own room.
            assertTrue("$route, from its rim: ${words.left - rim}", words.left - rim in 4f..6.5f)
            val middle = if (route == KozmosLocationPinRoute.End) 70f - look.tall + look.across / 2 else 70f
            assertEquals("$route, on its round part", middle, words.center.y, 1f)
        }
    }

    @Test fun talkBackHearsTheLabelAloneAndThePinPressesAndOpensAsEveryPinDoes() {
        val events = mutableListOf<KozmosAnalyticsEvent>()
        var clicked = 0
        var opened = 0
        val drawn = draw {
            CompositionLocalProvider(LocalKozmosAnalytics provides { events += it }) {
                KozmosLocationPin("Stop 1, Florist", KozmosLocationPinRoute.Stop, onClick = { clicked++ }, onOpen = { opened++ })
            }
        }
        assertEquals(listOf("Stop 1, Florist"), drawn.tree.merged.mapNotNull { it.description })
        val pin = drawn.tree.merged.single { it.description != null }
        assertEquals(Role.Button, pin.role)
        assertEquals(false, pin.selected)
        val box = drawn.boxOf(pin)
        assertTrue("its target is $box", PartDrawing.near(box.width, 48f, 0.1f) && PartDrawing.near(box.height, 48f, 0.1f))
        checkNotNull(pin.click)()
        assertNotNull(pin.customActions["Open details"]?.invoke())
        assertEquals(1 to 1, clicked to opened)
        assertEquals(listOf("location_pin_clicked", "location_pin_opened"), events.map { it.eventName })
        assertEquals(mapOf("kind" to "route", "selected" to "false"), events[0].properties)
        val still = draw { KozmosLocationPin("End, Dining Hall", KozmosLocationPinRoute.End) }
        assertEquals(Role.Image, still.tree.merged.single { it.description == "End, Dining Hall" }.role)
    }
}
