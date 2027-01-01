// MapChartLegend.mdx's Compose snippet ("The chart and its legend"), word for word below the package line: compiled
// here, so a renamed or removed parameter fails in this target rather than in
// a reader's project. Change the two together.
package com.kozmos.docsnippets

import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import com.kozmos.components.charts.KozmosMapChart
import com.kozmos.components.charts.KozmosMapChartColours
import com.kozmos.components.charts.KozmosMapChartLegend
import com.kozmos.components.charts.KozmosMapChartValue

// The map colours its spaces and the legend says what the colours mean.
// `show` puts the chart on the app's map: see "Adding it to your map".
@Composable
fun VisitsBySpace(spaces: List<KozmosMapChartValue>, show: (KozmosMapChart) -> Unit) {
    val colours = KozmosMapChartColours.current
    val chart = remember(spaces, colours) {
        KozmosMapChart.spacesByValue(
            id = "visits",
            source = "map",
            sourceLayer = "spaces",
            idProperty = "fid",
            spaces = spaces,
            colours = colours
        )
    }
    // A map keeps the colours it is given: again when the theme changes.
    LaunchedEffect(chart) { show(chart) }
    KozmosMapChartLegend(chart = chart, label = "Visits by space", stepLabel = "Space", valueLabel = "Visits")
}
