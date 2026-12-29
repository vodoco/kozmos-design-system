package com.kozmos.components.poiresultcard

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.kozmos.components.DrawnPixels
import com.kozmos.components.KeptFrames
import com.kozmos.components.drawn
import com.kozmos.components.pixelsPaparazzi
import com.kozmos.components.readSemantics
import com.kozmos.components.routesummary.KozmosRoutePresentation
import com.kozmos.components.routesummary.KozmosRouteSummary
import com.kozmos.components.surface.KozmosInk
import com.kozmos.components.surface.KozmosSurfaceStyle
import com.kozmos.components.surface.LocalKozmosSurfaceStyle
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosLiveStatusPresentation
import com.kozmos.contracts.KozmosLiveStatusState
import com.kozmos.contracts.KozmosPOIAvailability
import com.kozmos.contracts.KozmosPOIPresentation
import com.kozmos.contracts.KozmosPOIResultPresentation
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test

/**
 * Decision 241 (the owner's ruling of 9 Dec 2026, GAP-348 with GAP-349): a
 * place's live status is drawn in words with its emotion, Available green,
 * Busy red, Status unknown orange, and grey with its time when out of date,
 * on a result and under KozmosRouteSummary's destination. Expired, the
 * product leaves it out and nothing is drawn.
 */
class KozmosLiveStatusPartsTest {
    private val frames = KeptFrames()

    @get:Rule
    val paparazzi = pixelsPaparazzi(frames)

    private val available = KozmosLiveStatusPresentation(KozmosLiveStatusState.Available, "Available")
    private val busy = KozmosLiveStatusPresentation(KozmosLiveStatusState.Busy, "Busy")
    private val unknown = KozmosLiveStatusPresentation(KozmosLiveStatusState.Unknown, "Status unknown")
    private val stale = KozmosLiveStatusPresentation(KozmosLiveStatusState.Busy, "Busy", "As of 09:36")

    private fun room(status: KozmosLiveStatusPresentation? = null) = KozmosPOIPresentation(
        id = "room-3b",
        name = "Meeting Room 3B",
        floorLabel = "Level 3",
        availability = KozmosPOIAvailability.Open,
        availabilityLabel = "Open",
        liveStatus = status
    )

    private fun result(status: KozmosLiveStatusPresentation?) =
        KozmosPOIResultPresentation(poiId = "room-3b", resultIndex = 1, liveStatus = status)

    /** What TalkBack is given for the card's row. */
    private fun said(place: KozmosLiveStatusPresentation?, own: KozmosLiveStatusPresentation?): String =
        paparazzi.readSemantics {
            KozmosMaterialTheme { KozmosPOIResultCard(poi = room(place), result = result(own), onSelect = {}) }
        }.merged.mapNotNull { it.words }.first { "Meeting Room 3B" in it }

    // region the result card

    @Test
    fun theCardSaysTheStatusAfterTheOpeningHoursAndOutOfDateItsTime() {
        for ((status, words) in listOf(
            available to "Available", busy to "Busy", unknown to "Status unknown", stale to "Busy · As of 09:36"
        )) {
            val name = said(null, status)
            assertTrue(name, "Open, $words" in name)
        }
    }

    @Test
    fun theCardTakesThePlacesStatusUnlessTheResultCarriesItsOwn() {
        assertTrue("Open, Available" in said(available, null))
        val both = said(available, busy)
        assertTrue(both, "Open, Busy" in both && "Available" !in both)
        val none = said(null, null)
        assertTrue(none, "Busy" !in none && "Available" !in none)
    }

    // region the result card, drawn

    /**
     * A card with no opening hours, so the one emotion it draws is its
     * status's, on the page's white, or inside a glass panel when [glass].
     */
    private fun card(status: KozmosLiveStatusPresentation?, glass: Boolean = false): DrawnPixels = paparazzi.drawn(frames) {
        KozmosMaterialTheme {
            CompositionLocalProvider(LocalKozmosSurfaceStyle provides if (glass) KozmosSurfaceStyle.Glass else null) {
                Box(Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground0)) {
                    Box(Modifier.padding(16.dp).width(320.dp)) {
                        KozmosPOIResultCard(
                            poi = KozmosPOIPresentation(id = "room-3b", name = "Meeting Room 3B", floorLabel = "Level 3"),
                            result = result(status),
                            onSelect = {}
                        )
                    }
                }
            }
        }
    }

    /**
     * Finding of 12 Dec: in a glass panel an out-of-date status read the
     * glass's ink, the foreground colour, darker than the card's own grey
     * lines. The card is a solid surface of its own, as React's is, and a
     * current status on it keeps its Text role.
     */
    @Test
    fun inAGlassPanelTheCardKeepsItsOwnGreyForAnOutOfDateStatus() {
        val ink = swatch { KozmosInk.Default }
        val grey = swatch { KozmosThemeTokens.primitivesColorsForeground400 }
        val without = card(null, glass = true)
        val drawn = card(stale, glass = true)
        // Rows, not pixels: the name's own pixels differ by a few where the
        // status moves it, and the status's would be rows under it.
        val inInk = drawn.rowsIn(ink) - without.rowsIn(ink)
        val inGrey = drawn.count(grey) - without.count(grey)
        assertTrue("the status adds $inInk rows in the glass's ink ${DrawnPixels.hex(ink)}", inInk < 3)
        assertTrue("the status adds $inGrey pixels in the card's grey ${DrawnPixels.hex(grey)}", inGrey > 10)
        val role = swatch { KozmosThemeTokens.semanticsEmotionDangerText }
        val busyOnGlass = card(busy, glass = true).count(role)
        assertTrue("Busy on the card in a glass panel draws $busyOnGlass pixels in its Text role", busyOnGlass > 10)
    }

    /** Finding of 12 Dec: a status with no words draws nothing, not an empty line. */
    @Test
    fun aStatusWithNoWordsDrawsNothing() {
        val empty = KozmosLiveStatusPresentation(KozmosLiveStatusState.Busy, "")
        assertTrue("an empty label changes the card", card(empty).sameAs(card(null)))
        assertTrue("an empty label changes the summary", summary(empty).sameAs(summary(null)))
        assertEquals("an empty label is said", said(null, null), said(null, empty))
    }

    // region the route summary, drawn

    private fun summary(
        status: KozmosLiveStatusPresentation?,
        locationText: String? = null,
        glass: Boolean = false,
        dark: Boolean = false
    ): DrawnPixels = paparazzi.drawn(frames) {
        KozmosMaterialTheme {
            CompositionLocalProvider(
                LocalKozmosSurfaceStyle provides if (glass) KozmosSurfaceStyle.Glass else null,
                LocalKozmosUseDarkTokens provides if (dark) true else null
            ) {
                Box(Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground0)) {
                    Box(Modifier.padding(16.dp).width(320.dp)) {
                        KozmosRouteSummary(
                            destination = "Meeting Room 3B",
                            durationText = "2 min",
                            distanceText = "120 m",
                            // No End: its danger outline would be the red this reads for.
                            presentation = KozmosRoutePresentation.Hosted,
                            locationText = locationText,
                            destinationStatus = status
                        )
                    }
                }
            }
        }
    }

    private fun DrawnPixels.sameAs(other: DrawnPixels): Boolean {
        if (width != other.width || height != other.height) return false
        for (y in 0 until height) for (x in 0 until width) if (argb(x, y) != other.argb(x, y)) return false
        return true
    }

    /** Runs of pixel rows holding anything drawn on the white, top to bottom: the lines of text. */
    private fun DrawnPixels.lines(): List<IntRange> {
        val white = argb(0, 0)
        val found = mutableListOf<IntRange>()
        var start = -1
        for (y in 0 until height) {
            var inked = false
            for (x in 0 until width) if (!DrawnPixels.matches(argb(x, y), white, 40)) { inked = true; break }
            if (inked && start < 0) start = y
            if (!inked && start >= 0) { found += start until y; start = -1 }
        }
        if (start >= 0) found += start until height
        return found
    }

    private fun DrawnPixels.rowsIn(ink: Int): Int = (0 until height).count { count(ink, it..it) > 0 }

    private fun DrawnPixels.count(ink: Int, rows: IntRange): Int {
        var found = 0
        for (y in rows) for (x in 0 until width) if (DrawnPixels.matches(argb(x, y), ink, 24)) found++
        return found
    }

    /** Finding of 12 Dec: the status comes first under the name, then the place's line, as React's and SwiftUI's. */
    @Test
    fun theSummaryDrawsTheStatusBeforeThePlacesLine() {
        val red = swatch { KozmosThemeTokens.semanticsEmotionDangerText }
        val drawn = summary(busy, locationText = "Meeting room · Level 3")
        val lines = drawn.lines()
        assertTrue("not the name, its two lines and the estimate: $lines", lines.size >= 3)
        assertTrue("the line under the name is not the status: $lines", drawn.count(red, lines[1]) > 10)
        assertEquals("the status is not first: $lines", 0, drawn.count(red, lines[2]))
    }

    /**
     * Finding of 12 Dec: on the glass itself a current status takes the step
     * of its emotion that reads at 4.5:1 over a saturated map, as the web
     * measured: success 1000 and danger 800. Alert's Text role reads there and
     * stays.
     */
    @Test
    fun onGlassTheSummaryDrawsTheStepThatReadsThere() {
        assertGlassStep(
            available,
            swatch { KozmosThemeTokens.primitivesColorsEmotionalSuccess1000 },
            swatch { KozmosThemeTokens.semanticsEmotionSuccessText }
        )
        assertGlassStep(
            busy,
            swatch { KozmosThemeTokens.primitivesColorsEmotionalDanger800 },
            swatch { KozmosThemeTokens.semanticsEmotionDangerText }
        )
        val alert = swatch { KozmosThemeTokens.semanticsEmotionAlertText }
        assertTrue("Status unknown on glass is not its Text role", summary(unknown, glass = true).count(alert) > 10)
    }

    /**
     * Decision 250 (the owner's ruling of 13 Dec 2026, GAP-373): in dark, on
     * the glass itself, Available takes its Text role, success 600, a green,
     * as the web's glass does: success 1000 read near-white there, like the
     * old Text roles beside Busy's pink. Status unknown is its Text role,
     * alert 500, an amber. Light keeps success 1000 (above).
     */
    @Test
    fun inDarkOnGlassTheSummaryDrawsTheTextRoles() {
        val without = summary(null, glass = true, dark = true)
        for ((status, step) in listOf(
            available to swatch(dark = true) { KozmosThemeTokens.primitivesColorsEmotionalSuccess600 },
            unknown to swatch(dark = true) { KozmosThemeTokens.primitivesColorsEmotionalAlert500 }
        )) {
            val added = summary(status, glass = true, dark = true).count(step) - without.count(step)
            assertTrue("${status.label} on glass in dark adds $added pixels in its Text role ${DrawnPixels.hex(step)}", added > 10)
        }
    }

    private fun assertGlassStep(status: KozmosLiveStatusPresentation, step: Int, role: Int) {
        val drawn = summary(status, glass = true)
        // Read close: a darker step's edges blend through the lighter one's
        // colour on the way to white.
        val inStep = drawn.closeCount(step)
        val inRole = drawn.closeCount(role)
        assertTrue("${status.label} on glass draws $inStep pixels in its step", inStep > 10)
        assertTrue("${status.label} on glass draws $inRole in its Text role to $inStep in its step", inRole < inStep / 2)
    }

    private fun DrawnPixels.closeCount(ink: Int): Int {
        var found = 0
        for (y in 0 until height) for (x in 0 until width) if (DrawnPixels.matches(argb(x, y), ink, 8)) found++
        return found
    }

    private fun swatch(dark: Boolean = false, colour: @Composable () -> Color): Int {
        val drawn = paparazzi.drawn(frames) {
            CompositionLocalProvider(LocalKozmosUseDarkTokens provides if (dark) true else null) {
                Box(Modifier.fillMaxSize().background(colour()))
            }
        }
        return drawn.argb(drawn.width / 2, drawn.height / 2)
    }

    private fun DrawnPixels.count(ink: Int): Int {
        var found = 0
        for (y in 0 until height) for (x in 0 until width) if (DrawnPixels.matches(argb(x, y), ink, 24)) found++
        return found
    }

    @Test
    fun theSummaryDrawsTheStatusUnderTheNameInItsTone() {
        for ((status, colour) in listOf<Pair<KozmosLiveStatusPresentation, @Composable () -> Color>>(
            available to { KozmosThemeTokens.semanticsEmotionSuccessText },
            busy to { KozmosThemeTokens.semanticsEmotionDangerText },
            unknown to { KozmosThemeTokens.semanticsEmotionAlertText }
        )) {
            val ink = swatch(colour = colour)
            val drawn = summary(status).count(ink)
            assertTrue("${status.label} draws $drawn pixels in ${DrawnPixels.hex(ink)}", drawn > 10)
        }
    }

    @Test
    fun outOfDateTheSummaryDrawsNoEmotionAndAnExpiredStatusNothing() {
        val danger = swatch { KozmosThemeTokens.semanticsEmotionDangerText }
        assertEquals("an out-of-date Busy is drawn red", 0, summary(stale).count(danger))
        assertEquals("no status draws red", 0, summary(null).count(danger))
    }
}
