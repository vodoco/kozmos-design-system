// MapChartLegend.mdx's SwiftUI snippet ("The chart and its legend"), word for word below this comment: compiled here,
// so a renamed or removed parameter fails in this target rather than in a
// reader's project. Change the two together.
import SwiftUI
import Kozmos

// The map colours its spaces and the legend says what the colours mean.
struct VisitsBySpace: View {
    let spaces: [KozmosMapChartValue]
    /// Puts the chart on the app's map: see "Adding it to your map".
    let show: (KozmosMapChart) -> Void
    @Environment(\.colorScheme) private var colorScheme

    private var chart: KozmosMapChart {
        .spacesByValue(
            id: "visits",
            source: "map",
            sourceLayer: "spaces",
            idProperty: "fid",
            spaces: spaces,
            colours: KozmosMapChartColours(in: colorScheme)
        )
    }

    var body: some View {
        KozmosMapChartLegend(chart: chart, label: "Visits by space", stepLabel: "Space", valueLabel: "Visits")
            .onAppear { show(chart) }
            // A map keeps the colours it is given.
            .onChange(of: colorScheme) { _ in show(chart) }
    }
}
