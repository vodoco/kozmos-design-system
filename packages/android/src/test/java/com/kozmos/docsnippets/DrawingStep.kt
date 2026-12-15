// TourStep.mdx's Compose snippet ("An anchor apart from the target"), word for word below
// the package line:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.kozmos.components.text.KozmosText
import com.kozmos.components.tourstep.KozmosTourStep
import com.kozmos.components.tourstep.KozmosTourStepSide
import com.kozmos.components.tourstep.kozmosTourTarget
import com.kozmos.components.tourstep.rememberKozmosTourTarget

// Lights the map, and sits beside the editor laid over it: anchor places
// the card while target stays lit (GAP-220).
@Composable
fun DrawingStep(onNext: () -> Unit) {
    val map = rememberKozmosTourTarget()
    val editor = rememberKozmosTourTarget()
    Box(Modifier.fillMaxSize().kozmosTourTarget(map)) {
        KozmosText("Level editor", modifier = Modifier.padding(16.dp).kozmosTourTarget(editor))
        KozmosTourStep(
            title = "Draw the outline",
            target = map,
            anchor = editor,
            side = KozmosTourStepSide.Right,
            tourLabel = "Draw a level",
            step = 5,
            stepCount = 7,
            body = "Click each corner of the level on the map.",
            onNext = onNext
        )
    }
}
