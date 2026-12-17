// ActionCard.mdx's Compose snippet ("Implementation"), word for word below
// the package line: compiled here, so a renamed or removed parameter fails in
// this target rather than in a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.runtime.Composable
import com.kozmos.components.actioncard.KozmosActionCard

// The results are the product's: a KozmosPOIResultList, as Agentic Search draws it.
@Composable
fun AssistantResults(results: @Composable ColumnScope.() -> Unit) {
    KozmosActionCard(title = "2 results", content = results)
}
