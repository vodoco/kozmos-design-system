package com.kozmos.components.locationpin

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.size
import androidx.compose.material3.LocalContentColor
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
import com.kozmos.components.icon.KozmosIcon
import com.kozmos.components.icon.KozmosIconSize
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.surface.KozmosDisabled
import com.kozmos.providers.KozmosAnalyticsEvent
import com.kozmos.providers.LocalKozmosAnalytics
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * A pin that isn't a search result but a thing with a state (GAP-240, decision
 * 280), read off what is drawn on a grey map, and off what TalkBack is given.
 * The sizes and the colours are the web's (`recipes/location-pin.ts`).
 */
class KozmosLocationPinStatusTest {
    private val frames = KeptFrames()
    @get:Rule val paparazzi = pixelsPaparazzi(frames)

    private val map = Color(0xFF808080)
    private var disabledInk = 0
    private var disabledEdge = 0

    /** The pin's box is 48, its disc's ring 32 in the middle of it. */
    private val ring = Rect(8f, 8f, 40f, 40f)
    private val glyph = Rect(16f, 16f, 32f, 32f)

    private fun draw(dark: Boolean = false, rtl: Boolean = false, pin: @Composable () -> Unit): PartDrawing =
        paparazzi.drawPart(frames, dark, ground = { map }) {
            disabledInk = KozmosDisabled.Ink.toArgb()
            disabledEdge = KozmosDisabled.Edge.toArgb()
            CompositionLocalProvider(LocalLayoutDirection provides if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr) { pin() }
        }

    /** Each state's disc and its glyph's ink, as the tokens write them, in light and in dark. */
    private val looks = mapOf(
        KozmosLocationPinStatus.Neutral to listOf(0xFFC7CAD1, 0xFF000000, 0xFF2E3138, 0xFFFFFFFF),
        KozmosLocationPinStatus.Success to listOf(0xFFCBF5E0, 0xFF14653D, 0xFF14653D, 0xFF4BDC93),
        KozmosLocationPinStatus.Alert to listOf(0xFFFEEED0, 0xFF744D03, 0xFF744D03, 0xFFFEEED0),
        KozmosLocationPinStatus.Danger to listOf(0xFFF8C6D0, 0xFFB01736, 0xFF670E20, 0xFFEE7E95)
    )

    private fun near(a: Rect, b: Rect, by: Float = 0.75f) =
        PartDrawing.near(a.left, b.left, by) && PartDrawing.near(a.top, b.top, by) && PartDrawing.near(a.right, b.right, by) && PartDrawing.near(a.bottom, b.bottom, by)

    /** How many points of the two drawings differ, every half dp over the pin and what is round it. */
    private fun differ(one: PartDrawing, other: PartDrawing): Int {
        var found = 0
        for (x in -8..120) for (y in -8..120) if (!DrawnPixels.matches(one.at(x / 2f, y / 2f), other.at(x / 2f, y / 2f), 6)) found++
        return found
    }

    @Test fun aStateIsADiscOf28InARingOf2WithItsGlyphAndNoShadow() {
        val wrong = mutableListOf<String>()
        for (dark in listOf(false, true)) for ((status, colours) in looks) {
            val on = "$status, ${if (dark) "dark" else "light"}"
            val (disc, ink) = colours.drop(if (dark) 2 else 0).map { it.toInt() }
            val surface = (if (dark) 0xFF000000 else 0xFFFFFFFF).toInt()
            val drawn = draw(dark) { KozmosLocationPin("Beacon 12", status) }
            // A shadow would reach past the ring.
            val all = drawn.extent()
            if (all == null || !near(all, ring)) wrong += "$on: it reaches $all, not $ring"
            if (!DrawnPixels.matches(drawn.at(9f, 24f), surface, 3)) wrong += "$on: the ring is ${DrawnPixels.hex(drawn.at(9f, 24f))}"
            for (x in listOf(11f, 37f)) if (!DrawnPixels.matches(drawn.at(x, 24f), disc, 3)) wrong += "$on: the disc is ${DrawnPixels.hex(drawn.at(x, 24f))} at $x"
            val inked = drawn.count(ink, glyph, 24)
            if (inked < 60) wrong += "$on: its glyph is not ${DrawnPixels.hex(ink)} ($inked pixels)"
            val mark = drawn.extent(Rect(14.5f, 14.5f, 33.5f, 33.5f)) { !DrawnPixels.matches(it, disc, 10) && !DrawnPixels.matches(it, surface, 10) }
            if (mark == null || mark.width > 16.5f || mark.height > 16.5f) wrong += "$on: its glyph is $mark, not inside 16"
        }
        assertEquals("", wrong.joinToString("\n"))
    }

    @Test fun eachStateHasAGlyphOfItsOwnSoColourIsNotAlone() {
        // The same disc with two states' glyphs, told apart by where their ink is.
        fun inkOf(status: KozmosLocationPinStatus): Set<Pair<Int, Int>> {
            val colour = looks.getValue(status)[1].toInt()
            val drawn = draw { KozmosLocationPin("Beacon", status) }
            return buildSet { for (x in 32..63) for (y in 32..63) if (DrawnPixels.matches(drawn.at(x / 2f, y / 2f), colour, 60)) add(x to y) }
        }
        val glyphs = looks.keys.associateWith(::inkOf)
        for ((one, a) in glyphs) for ((other, b) in glyphs) if (one < other) {
            val apart = (a - b).size + (b - a).size
            assertTrue("$one and $other are drawn with one glyph ($apart points apart)", apart > 40)
        }
    }

    @Test fun anIconStandsInForTheGlyphAt16InItsColour() {
        val ink = looks.getValue(KozmosLocationPinStatus.Neutral)[1].toInt()
        val own = draw {
            KozmosLocationPin("Beacon", KozmosLocationPinStatus.Neutral, icon = { Box(Modifier.size(40.dp).background(LocalContentColor.current)) })
        }
        val square = checkNotNull(own.extent { DrawnPixels.matches(it, ink, 6) }) { "the icon is not in the glyph's colour" }
        assertTrue("an icon of 40 is $square, not 16", near(square, glyph, 0.6f))
        val large = draw { KozmosLocationPin("Beacon", KozmosLocationPinStatus.Neutral, icon = { KozmosIcon("clock", size = KozmosIconSize.Xl) }) }
        val plain = draw { KozmosLocationPin("Beacon", KozmosLocationPinStatus.Neutral, icon = { KozmosIcon("clock", size = KozmosIconSize.Sm) }) }
        assertEquals("a KozmosIcon of 32 and one of 16 are drawn alike", 0, differ(large, plain))
        assertTrue("the clock is drawn", large.count(ink, glyph, 24) > 40)
    }

    @Test fun chosenItIsTheNumberedPin() {
        for (number in listOf(12, null)) {
            val chosen = draw { KozmosLocationPin("Beacon 12", KozmosLocationPinStatus.Danger, number = number, selected = true) }
            val numbered = draw { KozmosLocationPin(label = "Beacon 12", number = number, selected = true) }
            assertEquals("number $number", 0, differ(chosen, numbered))
        }
        // At rest the disc shows no number.
        val rest = draw { KozmosLocationPin("Beacon 12", KozmosLocationPinStatus.Danger, number = 12) }
        assertEquals(0, differ(rest, draw { KozmosLocationPin("Beacon 12", KozmosLocationPinStatus.Danger) }))
    }

    @Test fun aPlaceWinsOverAStateAndNoStateIsThePinAsItWas() {
        val alone = draw { KozmosLocationPin("Beacon 12", KozmosLocationPinStatus.Alert) }
        val place = draw { KozmosLocationPin(label = "Beacon 12", place = true) }
        assertEquals(0, differ(place, draw { KozmosLocationPin("Beacon 12", KozmosLocationPinStatus.Alert, place = true) }))
        val none = draw { KozmosLocationPin(label = "Beacon 12", number = 3) }
        assertEquals("no state yet: the pin as it is", 0, differ(none, draw { KozmosLocationPin("Beacon 12", null, number = 3) }))
        assertTrue("and a state is not a place", differ(alone, place) > 100)
    }

    @Test fun disabledItIsInTheGreysAndKeepsItsGlyph() {
        val drawn = draw { KozmosLocationPin("Beacon 12", KozmosLocationPinStatus.Success, enabled = false, onClick = {}) }
        assertTrue("the ring", DrawnPixels.matches(drawn.at(9f, 24f), disabledEdge, 3))
        assertTrue("the disc is the page's", DrawnPixels.matches(drawn.at(12f, 24f), 0xFFFFFFFF.toInt(), 3))
        assertTrue("the check", drawn.count(disabledInk, glyph, 24) > 40)
        val node = drawn.tree.merged.single { it.description == "Beacon 12" }
        assertEquals(Role.Button, node.role)
        assertEquals(false, node.enabled)
        assertEquals(null, node.click)
    }

    @Test fun itsCentreIsThePointInEitherDirection() {
        for (rtl in listOf(false, true)) {
            val drawn = draw(rtl = rtl) {
                Box(Modifier.fillMaxSize()) {
                    KozmosLocationPin(
                        "Beacon 12", KozmosLocationPinStatus.Success,
                        Modifier.kozmosLocationPinAt { IntOffset(60.dp.roundToPx(), 70.dp.roundToPx()) }
                    )
                }
            }
            val all = checkNotNull(drawn.extent()) { "drew nothing" }
            assertTrue("rtl $rtl: its centre is ${all.center}", PartDrawing.near(all.center.x, 60f) && PartDrawing.near(all.center.y, 70f))
        }
    }

    @Test fun itsNameBesideItIsFourFromTheRingOnItsMiddle() {
        val drawn = draw {
            KozmosLocationPin("Beacon 14, not heard", KozmosLocationPinStatus.Danger, externalLabel = "HHHH", labelPlacement = KozmosLocationPinLabelPlacement.Right)
        }
        val words = checkNotNull(drawn.extent(Rect(41f, 8f, 100f, 40f)) { DrawnPixels.matches(it, 0xFF000000.toInt(), 60) }) { "no name" }
        // H stands a little inside its own room.
        assertTrue("from the ring: ${words.left - 40f}", words.left - 40f in 4f..6.5f)
        assertEquals("on the disc's middle", 24f, words.center.y, 1f)
    }

    @Test fun talkBackHearsTheLabelAloneAndThePinPressesAndOpensAsEveryPinDoes() {
        val events = mutableListOf<KozmosAnalyticsEvent>()
        var clicked = 0
        var opened = 0
        val drawn = draw {
            CompositionLocalProvider(LocalKozmosAnalytics provides { events += it }) {
                KozmosLocationPin(
                    "Beacon 12, installed", KozmosLocationPinStatus.Success, number = 12,
                    icon = { KozmosIcon("check", contentDescription = "Tick") }, onClick = { clicked++ }, onOpen = { opened++ }
                )
            }
        }
        assertEquals(listOf("Beacon 12, installed"), drawn.tree.merged.mapNotNull { it.description })
        val pin = drawn.tree.merged.single { it.description != null }
        assertEquals(Role.Button, pin.role)
        assertEquals(false, pin.selected)
        val box = drawn.boxOf(pin)
        assertTrue("its target is $box", near(box, Rect(0f, 0f, 48f, 48f), 0.1f))
        checkNotNull(pin.click)()
        assertNotNull(pin.customActions["Open details"]?.invoke())
        assertEquals(1 to 1, clicked to opened)
        assertEquals(listOf("location_pin_clicked", "location_pin_opened"), events.map { it.eventName })
        assertEquals(mapOf("kind" to "status", "number" to "12", "selected" to "false"), events[0].properties)
    }

    @Test fun itLooksTheSameWhenItCanBePressed() {
        val rest = draw { KozmosLocationPin("Beacon 12", KozmosLocationPinStatus.Alert) }
        assertEquals(0, differ(rest, draw { KozmosLocationPin("Beacon 12", KozmosLocationPinStatus.Alert, onClick = {}) }))
        assertEquals(Role.Image, rest.tree.merged.single { it.description == "Beacon 12" }.role)
    }
}
