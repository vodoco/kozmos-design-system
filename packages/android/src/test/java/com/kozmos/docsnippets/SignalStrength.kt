// SignalMeter.mdx's Compose snippet, word for word below the package line:
// compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import com.kozmos.components.KozmosEmotion
import com.kozmos.components.heading.KozmosHeading
import com.kozmos.components.heading.KozmosHeadingLevel
import com.kozmos.components.signalmeter.KozmosSignalMeter

@Composable
fun SignalStrength() {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        KozmosHeading("Signal strength", level = KozmosHeadingLevel.H3)
        KozmosSignalMeter(
            label = "Signal strength",
            value = 78f,
            tone = KozmosEmotion.Success,
            reading = "−58 dBm",
            description = "Strong · about 2 m away",
            valueText = "strong, about 2 metres"
        )
    }
}
