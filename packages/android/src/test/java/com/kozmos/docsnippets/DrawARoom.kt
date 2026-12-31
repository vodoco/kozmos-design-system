// Hotspot.mdx's Compose snippet ("Accessibility"), word for word below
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
import com.kozmos.components.hotspot.kozmosHotspot
import com.kozmos.components.tourstep.KozmosTourStep
import com.kozmos.components.tourstep.kozmosTourTarget
import com.kozmos.components.tourstep.rememberKozmosTourTarget

// The dot is a modifier on the control itself. The step says what to press.
@Composable
fun DrawARoom() {
    val room = rememberKozmosTourTarget()
    var open by remember { mutableStateOf(true) }
    Box(Modifier.fillMaxSize()) {
        KozmosButton(
            onClick = { open = false },
            modifier = Modifier
                .padding(16.dp)
                .kozmosTourTarget(room)
                .kozmosHotspot(visible = open)
        ) { Text("Draw a room") }
        KozmosTourStep(
            title = "Draw a room",
            open = open,
            target = room,
            body = "Press each corner of the room, then press the first again.",
            onNext = { open = false }
        )
    }
}
