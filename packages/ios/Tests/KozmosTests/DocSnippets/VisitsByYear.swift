// LineChart.mdx's SwiftUI snippet, word for word below this comment: compiled here,
// so a renamed or removed parameter fails in this target rather than in a
// reader's project. Change the two together.
import SwiftUI
import Kozmos

// Two years, a line each. March was not measured last year: the line breaks.
struct VisitsByYear: View {
    private let months: [KozmosChartPoint] = [
        KozmosChartPoint(id: "jan", label: "January", values: ["this": 32_000, "last": 28_000]),
        KozmosChartPoint(id: "feb", label: "February", values: ["this": 38_000, "last": 27_000]),
        KozmosChartPoint(id: "mar", label: "March", values: ["this": 41_000, "last": nil]),
        KozmosChartPoint(id: "apr", label: "April", values: ["this": 37_000, "last": 34_000])
    ]

    var body: some View {
        KozmosLineChart(
            data: months,
            series: [
                KozmosChartSeries(id: "this", label: "This year"),
                KozmosChartSeries(id: "last", label: "Last year")
            ],
            label: "Visits a month",
            stepLabel: "Month"
        )
    }
}
