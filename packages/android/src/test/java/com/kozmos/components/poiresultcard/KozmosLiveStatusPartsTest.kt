package com.kozmos.components.poiresultcard

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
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
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosLiveStatusPresentation
import com.kozmos.contracts.KozmosLiveStatusState
import com.kozmos.contracts.KozmosPOIAvailability
import com.kozmos.contracts.KozmosPOIPresentation
import com.kozmos.contracts.KozmosPOIResultPresentation
import com.kozmos.tokens.KozmosThemeTokens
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

    // region the route summary, drawn

    private fun summary(status: KozmosLiveStatusPresentation?): DrawnPixels = paparazzi.drawn(frames) {
        KozmosMaterialTheme {
            Box(Modifier.fillMaxSize().background(KozmosThemeTokens.primitivesColorsBackground0)) {
                Box(Modifier.padding(16.dp).width(320.dp)) {
                    KozmosRouteSummary(
                        destination = "Meeting Room 3B",
                        durationText = "2 min",
                        distanceText = "120 m",
                        // No End: its danger outline would be the red this reads for.
                        presentation = KozmosRoutePresentation.Hosted,
                        destinationStatus = status
                    )
                }
            }
        }
    }

    private fun swatch(colour: @Composable () -> Color): Int {
        val drawn = paparazzi.drawn(frames) { Box(Modifier.fillMaxSize().background(colour())) }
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
            val ink = swatch(colour)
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
