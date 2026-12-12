package com.kozmos.components.poiresultcard

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.routesummary.KozmosRoutePresentation
import com.kozmos.components.routesummary.KozmosRouteSummary
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosLiveStatusPresentation
import com.kozmos.contracts.KozmosLiveStatusState
import com.kozmos.contracts.KozmosPOIPresentation
import com.kozmos.contracts.KozmosPOIResultPresentation
import com.kozmos.tokens.KozmosThemeTokens
import com.kozmos.tokens.LocalKozmosUseDarkTokens
import org.junit.Rule
import org.junit.Test

/**
 * Decision 241 (GAP-348, GAP-349): the four live statuses, Available, Busy,
 * Status unknown and out of date, on a result card and under the route
 * summary's destination, in Light and in Dark. The stories of the same
 * names (LiveStatusAvailable, LiveStatusBusy, LiveStatusUnknown,
 * LiveStatusStale) draw them on the web. The window Paparazzi draws on is
 * dark, so each theme brings its own host.
 */
class KozmosLiveStatusPaparazziTest {
    @get:Rule
    val paparazzi = Paparazzi(maxPercentDifference = 0.0)

    private val statuses = listOf(
        KozmosLiveStatusPresentation(KozmosLiveStatusState.Available, "Available"),
        KozmosLiveStatusPresentation(KozmosLiveStatusState.Busy, "Busy"),
        KozmosLiveStatusPresentation(KozmosLiveStatusState.Unknown, "Status unknown"),
        KozmosLiveStatusPresentation(KozmosLiveStatusState.Busy, "Busy", "As of 09:36")
    )

    private val room = KozmosPOIPresentation(
        id = "meeting-room-3b",
        name = "Meeting Room 3B",
        categoryLabel = "Meeting room",
        floorLabel = "Level 3"
    )

    /** The theme's own page under [content], 16 in: Paparazzi's window is dark. */
    @Composable
    private fun Host(dark: Boolean, content: @Composable () -> Unit) {
        CompositionLocalProvider(LocalKozmosUseDarkTokens provides dark) {
            KozmosMaterialTheme {
                Box(Modifier.background(KozmosThemeTokens.semanticsSurface0).padding(16.dp).width(360.dp)) {
                    content()
                }
            }
        }
    }

    private fun cards(dark: Boolean) = paparazzi.snapshot {
        Host(dark) {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                for (status in statuses) {
                    KozmosPOIResultCard(
                        poi = room,
                        result = KozmosPOIResultPresentation(poiId = room.id, resultIndex = 1, liveStatus = status),
                        onSelect = {}
                    )
                }
            }
        }
    }

    private fun summaries(dark: Boolean) = paparazzi.snapshot {
        Host(dark) {
            Column(verticalArrangement = Arrangement.spacedBy(24.dp)) {
                for (status in statuses) {
                    KozmosRouteSummary(
                        destination = "Meeting Room 3B",
                        durationText = "2 min",
                        distanceText = "120 m",
                        onEndRoute = {},
                        presentation = KozmosRoutePresentation.Hosted,
                        arrivalText = "Arrive 12:58",
                        // No place line while walking (decision 234): the
                        // status is the line under the name.
                        destinationStatus = status
                    )
                }
            }
        }
    }

    @Test fun theResultCardsLiveStatusesInLight() = cards(dark = false)

    @Test fun theResultCardsLiveStatusesInDark() = cards(dark = true)

    @Test fun theRouteSummarysDestinationStatusInLight() = summaries(dark = false)

    @Test fun theRouteSummarysDestinationStatusInDark() = summaries(dark = true)
}
