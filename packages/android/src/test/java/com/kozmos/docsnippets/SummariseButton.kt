// Button.mdx's Compose snippet ("The assistant's colours"), word for word below the package
// line: compiled here, so a renamed or removed parameter fails in this target
// rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import com.kozmos.components.button.KozmosButton
import com.kozmos.components.button.KozmosButtonVariant
import com.kozmos.components.icon.KozmosIcon

@Composable
fun SummariseButton(onSummarise: () -> Unit) {
    KozmosButton(onClick = onSummarise, variant = KozmosButtonVariant.Ai) {
        KozmosIcon(name = "stars-01")
        Text("Summarise")
    }
}
