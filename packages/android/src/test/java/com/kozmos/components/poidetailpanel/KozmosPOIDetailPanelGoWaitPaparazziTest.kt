package com.kozmos.components.poidetailpanel

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.Paparazzi
import com.kozmos.components.CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.contracts.KozmosPOIAction
import com.kozmos.contracts.KozmosPOIDetailsPresentation
import com.kozmos.contracts.KozmosPOIPresentation
import com.kozmos.contracts.KozmosTravelEstimatePresentation
import org.junit.Rule
import org.junit.Test

/**
 * Go while Pointr's SDK waits after a tap (decision 248, GAP-370), as the
 * web's stories draw it: the spinner in the arrow's place, the product's
 * words in the estimate's line under "Go", Go two lines tall and in its own
 * colours (decision 197). Then the hybrid failure: Go ready again, its error
 * message under the strip. An arrow beside the spinner, the estimate beside
 * the words, a one-line Go or a dimmed fill changes the goldens.
 *
 * Held to [CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE], as the loading Button's
 * golden is: the spinner is an antialiased arc beside text.
 */
class KozmosPOIDetailPanelGoWaitPaparazziTest {
    @get:Rule
    val paparazzi = Paparazzi(maxPercentDifference = CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE)

    @Composable
    private fun Card(go: KozmosPOIActionState) {
        KozmosMaterialTheme {
            Box(modifier = Modifier.padding(24.dp).width(320.dp)) {
                KozmosPOIDetailPanel(
                    poi = KozmosPOIPresentation(
                        id = "harbour-coffee",
                        name = "Harbour Coffee Co.",
                        floorId = "2",
                        floorLabel = "Level 2",
                        buildingLabel = "Terminal 1",
                        actions = listOf(KozmosPOIAction.Navigate, KozmosPOIAction.Share)
                    ),
                    actionLabels = mapOf(KozmosPOIAction.Navigate to "Go", KozmosPOIAction.Share to "Share"),
                    onAction = { _, _ -> },
                    actionStates = mapOf(KozmosPOIAction.Navigate to go),
                    details = KozmosPOIDetailsPresentation(
                        travelEstimate = KozmosTravelEstimatePresentation(
                            durationSeconds = 240.0,
                            durationLabel = "4 min",
                            distanceLabel = "300 m"
                        )
                    ),
                    onClose = {}
                )
            }
        }
    }

    @Test
    fun goFindingYourLocation() {
        paparazzi.snapshot { Card(KozmosPOIActionState(loading = true, loadingLabel = "Finding your location…")) }
    }

    @Test
    fun goFindingYourRoute() {
        paparazzi.snapshot { Card(KozmosPOIActionState(loading = true, loadingLabel = "Finding your route…")) }
    }

    /** Placeholder copy: the product writes its own. */
    @Test
    fun goWithNoIndoorPosition() {
        paparazzi.snapshot {
            Card(
                KozmosPOIActionState(
                    message = "We couldn't find your location indoors. Try again.",
                    messageTone = KozmosPOIActionState.MessageTone.Error
                )
            )
        }
    }
}
