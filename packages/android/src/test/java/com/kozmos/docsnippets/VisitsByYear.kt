// LineChart.mdx's Compose snippet, word for word below the package line: compiled
// here, so a renamed or removed parameter fails in this target rather than in
// a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import com.kozmos.components.charts.KozmosChartPoint
import com.kozmos.components.charts.KozmosChartSeries
import com.kozmos.components.charts.KozmosLineChart

// Two years, a line each. March was not measured last year: the line breaks.
private val months = listOf(
    KozmosChartPoint("jan", "January", mapOf("this" to 32_000, "last" to 28_000)),
    KozmosChartPoint("feb", "February", mapOf("this" to 38_000, "last" to 27_000)),
    KozmosChartPoint("mar", "March", mapOf("this" to 41_000, "last" to null)),
    KozmosChartPoint("apr", "April", mapOf("this" to 37_000, "last" to 34_000))
)

@Composable
fun VisitsByYear() {
    KozmosLineChart(
        data = months,
        series = listOf(
            KozmosChartSeries("this", "This year"),
            KozmosChartSeries("last", "Last year")
        ),
        label = "Visits a month",
        stepLabel = "Month"
    )
}
