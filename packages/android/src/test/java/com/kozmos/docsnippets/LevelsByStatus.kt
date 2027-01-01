// DonutChart.mdx's Compose snippet, word for word below the package line: compiled
// here, so a renamed or removed parameter fails in this target rather than in
// a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import com.kozmos.components.KozmosEmotion
import com.kozmos.components.charts.KozmosDonutChart
import com.kozmos.components.charts.KozmosDonutPart

// A state has its tone: its colour, and its sign beside its name.
private val parts = listOf(
    KozmosDonutPart("published", "Published", 11, KozmosEmotion.Success),
    KozmosDonutPart("review", "In review", 4, KozmosEmotion.Alert),
    KozmosDonutPart("failed", "Failed", 2, KozmosEmotion.Danger),
    KozmosDonutPart("none", "Not started", 3, KozmosEmotion.Neutral)
)

@Composable
fun LevelsByStatus() {
    KozmosDonutChart(
        parts = parts,
        label = "Levels by status",
        totalLabel = "levels",
        stepLabel = "Status"
    )
}
