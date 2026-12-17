package com.kozmos.components.actioncard

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import com.kozmos.components.aimessagelist.LocalKozmosActionCardTitles
import com.kozmos.components.surface.kozmosMutedForeground
import com.kozmos.components.themeprovider.KozmosMaterialTheme
import com.kozmos.tokens.KozmosDimensions
import com.kozmos.tokens.KozmosThemeTokens

/**
 * Rich content inside an assistant turn, React's `ActionCard` (decision 70,
 * GAP-141): a result list, a result card, a hand-off, passed as
 * KozmosAIMessage's `actionCard`. It holds them and nothing more, so results
 * here open the same details and start the same wayfinding as Agentic Search
 * (Story 5 AC3); it draws no surface of its own.
 *
 * A column the turn's width, its parts 8 apart; [title], when given, first,
 * in the extra-small text, semibold, muted ("2 results"): words, not a
 * heading, as React's `<p>`. In a KozmosAIMessage in a thread, TalkBack hears
 * the title after the reply's words as the reply arrives and as it completes.
 */
@Composable
fun KozmosActionCard(
    modifier: Modifier = Modifier,
    title: String? = null,
    content: @Composable ColumnScope.() -> Unit
) {
    // In a KozmosAIMessage, the turn says the title with its reply.
    val titles = LocalKozmosActionCardTitles.current
    if (titles != null && !title.isNullOrEmpty()) {
        DisposableEffect(titles, title) {
            titles.add(title)
            onDispose { titles.remove(title) }
        }
    }
    Column(
        modifier = modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(KozmosDimensions.primitivesLayoutSpacing100)
    ) {
        if (!title.isNullOrEmpty()) {
            Text(
                text = title,
                style = MaterialTheme.typography.bodySmall.copy(fontWeight = FontWeight.SemiBold),
                color = kozmosMutedForeground()
            )
        }
        content()
    }
}

@Preview(name = "Titled")
@Composable
private fun KozmosActionCardPreview() = KozmosMaterialTheme {
    Box(Modifier.background(KozmosThemeTokens.primitivesColorsBackground0).padding(16.dp)) {
        KozmosActionCard(title = "2 results") {
            Text("Boots Pharmacy, Level 1", style = MaterialTheme.typography.bodyMedium)
            Text("Superdrug, Level 2", style = MaterialTheme.typography.bodyMedium)
        }
    }
}
