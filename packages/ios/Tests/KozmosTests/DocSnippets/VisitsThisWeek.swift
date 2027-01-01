// BarChart.mdx's SwiftUI snippet, word for word below this comment: compiled here,
// so a renamed or removed parameter fails in this target rather than in a
// reader's project. Change the two together.
import SwiftUI
import Kozmos

// The numbers are the product's. A day that was not measured has nil, not 0.
struct VisitsThisWeek: View {
    private let week: [KozmosChartPoint] = [
        KozmosChartPoint(id: "mon", label: "Mon", values: ["visits": 820]),
        KozmosChartPoint(id: "tue", label: "Tue", values: ["visits": 940]),
        KozmosChartPoint(id: "wed", label: "Wed", values: ["visits": 1010]),
        KozmosChartPoint(id: "thu", label: "Thu", values: ["visits": 980]),
        KozmosChartPoint(id: "fri", label: "Fri", values: ["visits": 1260])
    ]

    var body: some View {
        KozmosBarChart(
            data: week,
            series: [KozmosChartSeries(id: "visits", label: "Visits")],
            label: "Visits a day",
            stepLabel: "Day"
        )
    }
}
