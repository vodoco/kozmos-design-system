// BarChart.mdx's Compose snippet, word for word below the package line: compiled
// here, so a renamed or removed parameter fails in this target rather than in
// a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import com.kozmos.components.charts.KozmosBarChart
import com.kozmos.components.charts.KozmosChartPoint
import com.kozmos.components.charts.KozmosChartSeries

// The numbers are the product's. A day that was not measured has null, not 0.
private val week = listOf(
    KozmosChartPoint("mon", "Mon", mapOf("visits" to 820)),
    KozmosChartPoint("tue", "Tue", mapOf("visits" to 940)),
    KozmosChartPoint("wed", "Wed", mapOf("visits" to 1010)),
    KozmosChartPoint("thu", "Thu", mapOf("visits" to 980)),
    KozmosChartPoint("fri", "Fri", mapOf("visits" to 1260))
)

@Composable
fun VisitsThisWeek() {
    KozmosBarChart(
        data = week,
        series = listOf(KozmosChartSeries("visits", "Visits")),
        label = "Visits a day",
        stepLabel = "Day"
    )
}
