// TourStep.mdx's Compose snippet ("Implementation"), word for word below
// the package line:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.tourstep.KozmosTourStep
import com.kozmos.components.tourstep.kozmosTourTarget
import com.kozmos.components.tourstep.rememberKozmosTourTarget

// The step is drawn last in the Box it dims, and lights the control
// marked with its target. The host holds the step: null closes the tour.
@Composable
fun SitesTour() {
    val site = rememberKozmosTourTarget()
    var step by remember { mutableStateOf<Int?>(1) }
    Box(Modifier.fillMaxSize()) {
        KozmosButton(
            onClick = {},
            modifier = Modifier.padding(16.dp).kozmosTourTarget(site),
            variant = KozmosButtonVariant.Outline
        ) { Text("Healthcare Center") }
        KozmosTourStep(
            title = "Open a site",
            open = step != null,
            target = site,
            tourLabel = "How Pointr Cloud is organised",
            step = step ?: 1,
            stepCount = 5,
            body = "Each site in this client is listed here. Open one to see its buildings.",
            instruction = "Open a site, or select Next to open the first one.",
            onBack = if ((step ?: 1) > 1) ({ step = (step ?: 1) - 1 }) else null,
            onNext = { step = (step ?: 1) + 1 },
            onClose = { step = null }
        )
    }
}
