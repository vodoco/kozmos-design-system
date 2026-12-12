package com.kozmos.components.poidetailpanel

import androidx.compose.runtime.Composable
import com.figma.code.connect.Figma
import com.figma.code.connect.FigmaConnect
import com.figma.code.connect.FigmaProperty
import com.figma.code.connect.FigmaType
import com.kozmos.contracts.KozmosPOIAction
import com.kozmos.contracts.KozmosPOIDetailsPresentation
import com.kozmos.contracts.KozmosPOIPresentation
import com.kozmos.contracts.KozmosTravelEstimatePresentation

@FigmaConnect("https://figma.com/design/Yj4O8p6Y9h2Sa9zJVoAiVY?node-id=1351-8103")
class KozmosPOIDetailPanelConnect {
    @FigmaProperty(FigmaType.Text, "Title Text")
    val title: String = "Kozmos Cafe"

    @FigmaProperty(FigmaType.Enum, "Presentation")
    val presentation: KozmosPOIDetailPanelPresentation = Figma.mapping(
        "Inline" to KozmosPOIDetailPanelPresentation.Inline,
        "Sheet" to KozmosPOIDetailPanelPresentation.Sheet,
        "Panel" to KozmosPOIDetailPanelPresentation.Panel
    )

    // GoState is Go while the SDK waits after a tap (decision 248): loading,
    // with the product's words for the phase as its state's loadingLabel.
    @FigmaProperty(FigmaType.Enum, "GoState")
    val go: KozmosPOIActionState = Figma.mapping(
        "Ready" to KozmosPOIActionState(),
        "Finding location" to KozmosPOIActionState(loading = true, loadingLabel = "Finding your location…"),
        "Finding route" to KozmosPOIActionState(loading = true, loadingLabel = "Finding your route…")
    )

    // Show Estimate draws Go's travel estimate under its label, its words
    // Estimate Text: the time and the distance, which Kozmos joins with " · "
    // from durationLabel and distanceLabel (the example passes the line as
    // durationLabel). Go is 56 tall with it or without it (decision 249).
    @FigmaProperty(FigmaType.Boolean, "Show Estimate")
    val showsEstimate: Boolean = false

    @FigmaProperty(FigmaType.Text, "Estimate Text")
    val estimate: String = "4 min · 300 m"

    // Host Action is one of `details.hostActions` (GAP-130), which
    // `onHostAction` runs.
    @Composable
    fun ComponentExample() {
        KozmosPOIDetailPanel(
            poi = KozmosPOIPresentation(
                id = "cafe", name = title, floorId = "l2",
                floorLabel = "Level 2", actions = emptyList()
            ),
            actionLabels = emptyMap(),
            onAction = { _, _ -> },
            actionStates = mapOf(KozmosPOIAction.Navigate to go),
            onClose = {},
            presentation = presentation,
            details = KozmosPOIDetailsPresentation(
                travelEstimate = if (showsEstimate) {
                    KozmosTravelEstimatePresentation(durationSeconds = 240.0, durationLabel = estimate)
                } else {
                    null
                }
            ),
            onHostAction = { _, _ -> }
        )
    }
}
