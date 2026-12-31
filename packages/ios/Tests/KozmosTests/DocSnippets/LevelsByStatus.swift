// DonutChart.mdx's SwiftUI snippet, word for word below this comment: compiled here,
// so a renamed or removed parameter fails in this target rather than in a
// reader's project. Change the two together.
import SwiftUI
import Kozmos

// A state has its tone: its colour, and its sign beside its name.
struct LevelsByStatus: View {
    private let parts: [KozmosDonutPart] = [
        KozmosDonutPart(id: "published", label: "Published", value: 11, tone: .success),
        KozmosDonutPart(id: "review", label: "In review", value: 4, tone: .alert),
        KozmosDonutPart(id: "failed", label: "Failed", value: 2, tone: .danger),
        KozmosDonutPart(id: "none", label: "Not started", value: 3, tone: .neutral)
    ]

    var body: some View {
        KozmosDonutChart(
            parts: parts,
            label: "Levels by status",
            totalLabel: "levels",
            stepLabel: "Status"
        )
    }
}
