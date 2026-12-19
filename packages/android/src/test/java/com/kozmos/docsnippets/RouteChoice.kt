// SegmentedControl.mdx's Compose snippet ("In error"), word for word below the package line:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import com.kozmos.components.segmentedcontrol.KozmosSegmentedControl

// The label is drawn over the track. Given words, it is in error: the track
// is edged in danger 600, the chosen option's words and the label are the
// danger text role, the words are drawn under the track, and TalkBack says
// them as each option's error.
@Composable
fun RouteChoice(route: Int, onRouteChange: (Int) -> Unit, problem: String?) {
    KozmosSegmentedControl(
        options = listOf("Walk", "Lift"),
        selectedIndex = route,
        onOptionSelected = onRouteChange,
        label = "Route",
        errorMessage = problem
    )
}
