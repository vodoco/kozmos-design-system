// POIDetailPanel.mdx's Compose snippet ("While Go waits"), word for word
// below the package line: compiled here, so a renamed or removed parameter
// fails in this target rather than in a reader's project. Change the two
// together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import com.kozmos.components.poidetailpanel.KozmosPOIActionState
import com.kozmos.components.poidetailpanel.KozmosPOIDetailPanel
import com.kozmos.contracts.KozmosPOIAction
import com.kozmos.contracts.KozmosPOIDetailsPresentation
import com.kozmos.contracts.KozmosPOIPresentation

// What the SDK is waiting for after a tap on Go: a position, then the route.
enum class GoWait { Location, Route }

@Composable
fun DetailsWhileGoWaits(
    poi: KozmosPOIPresentation,
    details: KozmosPOIDetailsPresentation,
    actionLabels: Map<KozmosPOIAction, String>,
    // Null when the SDK waits for nothing.
    wait: GoWait?,
    // "Finding your location…" and "Finding your route…", in the visitor's language.
    waitLabels: Map<GoWait, String>,
    onAction: (KozmosPOIAction, String) -> Unit
) {
    KozmosPOIDetailPanel(
        poi = poi,
        actionLabels = actionLabels,
        onAction = onAction,
        // Go draws the words under its label, in its estimate's place.
        actionStates = if (wait == null) {
            emptyMap()
        } else {
            mapOf(KozmosPOIAction.Navigate to KozmosPOIActionState(loading = true, loadingLabel = waitLabels[wait]))
        },
        details = details
    )
}
