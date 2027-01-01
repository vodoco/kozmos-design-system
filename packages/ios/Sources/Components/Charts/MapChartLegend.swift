import SwiftUI

/// What the colours or the sizes of a chart on a map stand for, and its places
/// as a table. Give it to a person beside or over the map: to VoiceOver it is
/// one value that goes up and down a place at a time and says what each one has,
/// and an audio graph.
public struct KozmosMapChartLegend: View {
    private let chart: KozmosMapChart
    private let label: String
    private let summary: String?
    private let view: KozmosChartView
    private let stepLabel: String?
    private let valueLabel: String
    private let lessLabel: String
    private let moreLabel: String
    private let emptyLabel: String
    private let locale: Locale?
    private let format: ((Double) -> String)?

    @State private var step = 0
    @Environment(\.locale) private var appLocale

    /// - Parameters:
    ///   - chart: What one of ``KozmosMapChart``'s four answered.
    ///   - label: What the map shows, for VoiceOver. A title over it is the
    ///     app's own.
    ///   - summary: The map in a sentence or two, said with its name. Written in
    ///     English when it is left out, from the highest and the lowest.
    ///   - view: The colours or the sizes, or the places as a table.
    ///   - stepLabel: What a place is, such as "Space": the table's first column.
    ///   - valueLabel: The table's column of values.
    ///   - lessLabel: The cool end of a heatmap's colours.
    ///   - moreLabel: The warm end.
    ///   - emptyLabel: A space with nothing measured, and said in place of a
    ///     legend with nothing in it.
    ///   - locale: The language numbers are written in, the app's own by default.
    ///   - formatValue: Writes a value everywhere the legend shows one.
    public init(
        chart: KozmosMapChart, label: String, summary: String? = nil, view: KozmosChartView = .chart, stepLabel: String? = nil,
        valueLabel: String = "Value", lessLabel: String = "Less", moreLabel: String = "More", emptyLabel: String = "No data",
        locale: Locale? = nil, formatValue: ((Double) -> String)? = nil
    ) {
        self.chart = chart
        self.label = label
        self.summary = summary
        self.view = view
        self.stepLabel = stepLabel
        self.valueLabel = valueLabel
        self.lessLabel = lessLabel
        self.moreLabel = moreLabel
        self.emptyLabel = emptyLabel
        self.locale = locale
        self.format = formatValue
    }

    public var body: some View {
        let format = format ?? ChartWords.numbers(in: locale ?? appLocale)
        let rows = chart.rows
        let known = rows.compactMap { $0.value.measured }
        if rows.isEmpty || view == .chart && known.isEmpty {
            ChartEmpty(label: label, words: emptyLabel)
        } else if view == .table {
            ChartTable(label: label, stepLabel: stepLabel, columns: [valueLabel], rows: rows.map {
                ChartRow(name: $0.label, values: [ChartWords.written($0.value, format)])
            })
        } else {
            let at = min(step, rows.count - 1)
            let said = summary ?? ChartWords.places(rows, format)
            keys(known, format)
                .frame(maxWidth: .infinity, alignment: .leading)
                .modifier(ChartVoice(
                    said: chartSaid(label, said), value: "\(rows[at].label): \(ChartWords.written(rows[at].value, format))", steps: rows.count > 1,
                    sound: ChartSound(
                        title: label, summary: said, stepLabel: stepLabel ?? "", steps: rows.map(\.label),
                        lines: [ChartSound.Line(name: valueLabel, values: rows.map { $0.value.measured })], continuous: false, format: format
                    )
                ) { on in step = on ? min(rows.count - 1, at + 1) : max(0, at - 1) })
        }
    }

    @ViewBuilder
    private func keys(_ known: [Double], _ format: @escaping ChartFormat) -> some View {
        switch chart.keys {
        case let .ramp(colours): MapChartWarmth(colours: colours, less: lessLabel, more: moreLabel)
        case let .sizes(sizes, circle, colour): MapChartSizes(sizes: sizes, isCircle: circle, colour: colour, format: format)
        case let .steps(steps, empty):
            MapChartSteps(colours: steps.map(\.colour), ranges: ranges(steps, known, format), empty: empty, emptyLabel: emptyLabel)
        }
    }

    private func ranges(_ steps: [MapChartKeys.Step], _ known: [Double], _ format: ChartFormat) -> [String] {
        guard steps.count > 1 else {
            // One colour: all there is.
            let least = known.min() ?? 0, most = known.max() ?? 0
            return [least == most ? format(least) : "\(format(least))–\(format(most))"]
        }
        let isWhole = (known + steps.compactMap(\.from)).allSatisfy { $0 == $0.rounded() }
        return steps.map { ChartWords.range(from: $0.from, to: $0.to, format, whole: isWhole) }
    }
}

/// A colour of the map's own as a small square, before what it stands for.
private struct MapChartKey: View {
    let colour: Color
    let words: String
    var amount = true
    @ChartGrown private var grown

    var body: some View {
        HStack(spacing: 6 * grown) {
            RoundedRectangle(cornerRadius: 3 * grown).fill(colour).frame(width: 10 * grown, height: 10 * grown)
            ChartText(words, amount: amount, lines: nil)
        }
    }
}

/// The steps side by side, each as wide as the others or as its words; or one
/// below another where the room is narrow, or their words are long.
private struct MapChartSteps: View {
    let colours: [Color]
    let ranges: [String]
    let empty: Color?
    let emptyLabel: String
    @ChartGrown private var grown

    var body: some View {
        VStack(alignment: .leading, spacing: 8 * grown) {
            ViewThatFits(in: .horizontal) {
                MapChartScale(gap: 2 * grown, over: 288 * grown) {
                    ForEach(colours.indices, id: \.self) { at in
                        VStack(alignment: .leading, spacing: 4 * grown) {
                            RoundedRectangle(cornerRadius: 2 * grown).fill(colours[at]).frame(minWidth: 0, maxWidth: .infinity).frame(height: 8 * grown)
                            ChartText(ranges[at], amount: true).fixedSize().padding(.trailing, 6 * grown)
                        }
                    }
                }
                VStack(alignment: .leading, spacing: 8 * grown) {
                    ForEach(colours.indices, id: \.self) { MapChartKey(colour: colours[$0], words: ranges[$0]) }
                }
            }
            // Not a step of the scale: a key of its own, under it.
            if let empty { MapChartKey(colour: empty, words: emptyLabel, amount: false) }
        }
    }
}

/// In equal parts of the room, but none less than its own words.
private struct MapChartScale: Layout {
    let gap: CGFloat
    /// The room a scale is drawn in more than: at this itself it is a list.
    let over: CGFloat

    private func gaps(_ subviews: Subviews) -> CGFloat { gap * CGFloat(max(0, subviews.count - 1)) }
    private func words(_ subviews: Subviews) -> [CGFloat] { subviews.map { $0.sizeThatFits(.zero).width } }

    private func widths(_ room: CGFloat, _ words: [CGFloat]) -> [CGFloat] {
        var fixed: Set<Int> = []
        while true {
            let rest = words.indices.filter { !fixed.contains($0) }
            let part = rest.isEmpty ? 0 : (room - fixed.reduce(0) { $0 + words[$1] }) / CGFloat(rest.count)
            let over = rest.filter { words[$0] > part }
            if over.isEmpty { return words.indices.map { fixed.contains($0) ? words[$0] : part } }
            fixed.formUnion(over)
        }
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let natural = max(over + 0.1, words(subviews).reduce(0, +) + gaps(subviews))
        return CGSize(width: max(natural, proposal.width ?? 0), height: subviews.map { $0.sizeThatFits(.unspecified).height }.max() ?? 0)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var start = bounds.minX
        for (view, width) in zip(subviews, widths(bounds.width - gaps(subviews), words(subviews))) {
            view.place(at: CGPoint(x: start, y: bounds.minY), proposal: ProposedViewSize(width: width, height: bounds.height))
            start += width + gap
        }
    }
}

private struct MapChartWarmth: View {
    let colours: [Color]
    let less: String
    let more: String
    @ChartGrown private var grown
    @Environment(\.layoutDirection) private var layoutDirection

    var body: some View {
        VStack(spacing: 4 * grown) {
            // Turned by hand: right to left, macOS 27 turns a gradient over and
            // iOS 26 does not.
            RoundedRectangle(cornerRadius: 2 * grown)
                .fill(LinearGradient(colors: layoutDirection == .rightToLeft ? colours.reversed() : colours, startPoint: .leading, endPoint: .trailing))
                .environment(\.layoutDirection, .leftToRight)
                .frame(height: 8 * grown)
            HStack {
                ChartText(less)
                Spacer()
                ChartText(more)
            }
        }
    }
}

/// Each as large as it is on the map, whatever size the words are.
private struct MapChartSizes: View {
    let sizes: [MapChartKeys.Size]
    let isCircle: Bool
    let colour: Color
    let format: ChartFormat
    @ChartGrown private var grown

    var body: some View {
        FlowLayout(spacing: 24 * grown, lineSpacing: 8 * grown, alignment: .center) {
            ForEach(sizes.indices, id: \.self) { at in
                let size = sizes[at]
                HStack(spacing: 8 * grown) {
                    if isCircle {
                        Circle().fill(colour.opacity(0.8)).frame(width: size.size, height: size.size)
                    } else {
                        Capsule().fill(colour).frame(width: 32 * grown, height: size.size)
                    }
                    ChartText(format(size.value), amount: true)
                }
            }
        }
    }
}
