import Charts
import SwiftUI

/// Bars, for amounts side by side: one series, several as parts of one bar, or
/// several bars at each step. Its axis always starts at zero.
///
/// A person reads a step with a finger on it or drawn across, with a pointer
/// over it, or with the arrows. To VoiceOver the chart is one value that goes up
/// and down a step at a time and says each step's words, and an audio graph.
public struct KozmosBarChart: View {
    private let model: PlotModel
    private let words: PlotChart.Words

    /// - Parameters:
    ///   - data: The steps, in order: a day, a floor, a month.
    ///   - series: What is measured at each step, in the order it is drawn.
    ///   - label: What the chart is of, for VoiceOver. A title over it is the
    ///     app's own.
    ///   - direction: `.up` from a baseline at the foot, or `.along`, a row a
    ///     step, for long names.
    ///   - layout: Several series as parts of one bar, or bars side by side.
    ///   - totalLabel: What a bar's parts come to, in what a step says and in
    ///     the table.
    ///   - height: The plot's height, its axis's names not counted.
    ///   - summary: The chart in a sentence or two, said with its name. Written
    ///     in English when it is left out, from the highest and the lowest of
    ///     each series.
    ///   - view: The drawing, or the same numbers as a table.
    ///   - stepLabel: What a step is, such as "Day": the table's first column.
    ///   - emptyLabel: Said in place of a chart with nothing measured.
    ///   - locale: The language numbers are written in, the app's own by default.
    ///   - formatValue: Writes a value everywhere the chart shows one.
    public init(
        data: [KozmosChartPoint], series: [KozmosChartSeries], label: String,
        direction: KozmosBarDirection = .up, layout: KozmosBarLayout = .parts, totalLabel: String = "Total",
        height: CGFloat? = nil, summary: String? = nil, view: KozmosChartView = .chart, stepLabel: String? = nil,
        emptyLabel: String = "No data", locale: Locale? = nil, formatValue: ((Double) -> String)? = nil
    ) {
        let adds = layout == .parts && series.count > 1
        model = PlotModel(
            kind: direction == .up ? .up : .along, data: data, series: series, height: height,
            layout: layout, total: adds ? totalLabel : nil
        )
        words = PlotChart.Words(
            label: label, summary: summary, view: view, stepLabel: stepLabel, emptyLabel: emptyLabel, locale: locale, format: formatValue
        )
    }

    public var body: some View { PlotChart(model: model, words: words) }
}

/// Lines, for what changes over time. A value that is missing breaks its line.
/// It is read as ``KozmosBarChart`` is.
public struct KozmosLineChart: View {
    private let model: PlotModel
    private let words: PlotChart.Words

    /// - Parameters:
    ///   - data: The steps, in order: a day, a floor, a month.
    ///   - series: What is measured at each step, in the order it is drawn.
    ///   - label: What the chart is of, for VoiceOver. A title over it is the
    ///     app's own.
    ///   - area: Tints the room between each line and its baseline.
    ///   - domain: Where the axis starts and ends, in place of zero and a round
    ///     number.
    ///   - height: The plot's height, its axis's names not counted.
    ///   - summary: The chart in a sentence or two, said with its name. Written
    ///     in English when it is left out, from the highest and the lowest of
    ///     each series.
    ///   - view: The drawing, or the same numbers as a table.
    ///   - stepLabel: What a step is, such as "Day": the table's first column.
    ///   - emptyLabel: Said in place of a chart with nothing measured.
    ///   - locale: The language numbers are written in, the app's own by default.
    ///   - formatValue: Writes a value everywhere the chart shows one.
    public init(
        data: [KozmosChartPoint], series: [KozmosChartSeries], label: String,
        area: Bool = false, domain: ClosedRange<Double>? = nil,
        height: CGFloat? = nil, summary: String? = nil, view: KozmosChartView = .chart, stepLabel: String? = nil,
        emptyLabel: String = "No data", locale: Locale? = nil, formatValue: ((Double) -> String)? = nil
    ) {
        model = PlotModel(kind: .line, data: data, series: series, height: height, area: area, domain: domain)
        words = PlotChart.Words(
            label: label, summary: summary, view: view, stepLabel: stepLabel, emptyLabel: emptyLabel, locale: locale, format: formatValue
        )
    }

    public var body: some View { PlotChart(model: model, words: words) }
}

/// What a plot is of, whatever its width.
struct PlotModel: Equatable {
    /// Bars that stand, bars that lie, or lines.
    enum Kind {
        case up, along, line
    }

    /// The plot's height, unless the app says.
    static let standing: Double = 160
    /// A lying bar's row, with one bar in it.
    static let row: Double = 34

    let kind: Kind
    let data: [KozmosChartPoint]
    let series: [KozmosChartSeries]
    let height: CGFloat?
    var layout = KozmosBarLayout.parts
    var area = false
    var domain: ClosedRange<Double>?
    /// What a bar's parts come to, or nil where nothing is added up.
    var total: String?

    var lies: Bool { kind == .along }
    var barsAStep: Int { layout == .beside ? max(1, series.count) : 1 }

    func plot(width: Double, height: Double) -> ChartPlot {
        switch kind {
        case .line: return .lines(data, series, width: width, height: height, area: area, domain: domain)
        case .up: return .bars(data, series, width: width, height: height, direction: .up, layout: layout)
        case .along: return .bars(data, series, width: width, height: height, direction: .along, layout: layout)
        }
    }

    /// The plot's height. A row holds words, so it grows with them.
    func height(grown: Double) -> Double {
        if let height { return Double(height) }
        guard lies else { return Self.standing }
        let row = layout == .beside && series.count > 1 ? Double(series.count) * 18 + 12 : Self.row
        return Double(data.count) * row * max(1, grown)
    }

    /// What is written at each step: its series's values, then what they come to.
    func values(_ step: Int, _ format: ChartFormat) -> [String] {
        let each = series.map { ChartWords.written(data[step].value($0.id), format) }
        return total == nil ? each : each + [ChartWords.written(chartStepTotal(data[step], series), format)]
    }
}

struct PlotChart: View {
    struct Words {
        let label: String
        let summary: String?
        let view: KozmosChartView
        let stepLabel: String?
        let emptyLabel: String
        let locale: Locale?
        let format: ChartFormat?
    }

    let model: PlotModel
    let words: Words

    @State private var reading: ChartReading
    @State private var focused = false
    @State private var placed = PlotPlaces()
    @ChartGrown private var grown
    @Environment(\.locale) private var appLocale
    @Environment(\.layoutDirection) private var layoutDirection
    @Environment(\.displayScale) private var displayScale

    init(model: PlotModel, words: Words, reading: ChartReading = ChartReading()) {
        self.model = model
        self.words = words
        _reading = State(initialValue: reading)
    }

    var body: some View {
        let format = words.format ?? ChartWords.numbers(in: words.locale ?? appLocale)
        if words.view == .table {
            table(format)
        } else if model.data.allSatisfy({ chartStepTotal($0, model.series) == nil }) {
            ChartEmpty(label: words.label, words: words.emptyLabel, height: max(model.height(grown: grown), PlotModel.row))
        } else {
            drawing(format)
        }
    }

    @ViewBuilder
    private func table(_ format: @escaping ChartFormat) -> some View {
        if model.data.isEmpty {
            ChartEmpty(label: words.label, words: words.emptyLabel)
        } else {
            ChartTable(
                label: words.label, stepLabel: words.stepLabel,
                columns: model.series.map(\.label) + (model.total.map { [$0] } ?? []),
                rows: model.data.indices.map { ChartRow(name: model.data[$0].label, values: model.values($0, format)) }
            )
        }
    }

    private func drawing(_ format: @escaping ChartFormat) -> some View {
        let series = model.series, data = model.data
        let inks = chartInks(series.map(\.coloured))
        let shape: ChartMarkShape = model.kind == .line ? .line : .box
        let isNamed = series.count > 1 || series.contains { $0.tone != nil }
        let summary = words.summary ?? ChartWords.summary(data, series, format)
        let step = reading.shown(of: data.count)
        return VStack(alignment: .leading, spacing: 0) {
            PlotFrame(model: model, grown: grown, step: step, scale: displayScale, places: placed) {
                pieces(format, inks: inks, step: step, shape: shape, isNamed: isNamed)
            }
            .modifier(ChartReader(
                reading: $reading, count: data.count, along: model.lies ? .down : .across,
                said: chartSaid(words.label, summary),
                words: { ChartWords.step(data[$0], series, format, total: model.total) },
                across: !model.lies, under: under,
                sound: ChartSound(
                    title: words.label, summary: summary, stepLabel: words.stepLabel ?? "", steps: data.map(\.label),
                    lines: series.map { one in ChartSound.Line(name: one.label, values: data.map { $0.value(one.id) }) },
                    continuous: model.kind == .line, format: format
                ),
                onFocus: { focused = $0 }
            ))
            // Over the legend, which comes after it.
            .zIndex(1)
            if isNamed { ChartLegend(items: zip(series, inks).map { ($0.label, $1) }, shape: shape) }
        }
        // What a step says stands over what comes after the chart.
        .zIndex(reading.isOpen ? 1 : 0)
    }

    /// Everything in the frame: what is under the plot, the plot, its words and
    /// what is over it.
    @ViewBuilder
    private func pieces(_ format: @escaping ChartFormat, inks: [ChartInk], step: Int?, shape: ChartMarkShape, isNamed: Bool) -> some View {
        let any = model.plot(width: 1, height: model.height(grown: grown))
        if step != nil, model.kind != .line {
            RoundedRectangle(cornerRadius: 8 * grown).fill(KozmosColors.semanticsHoverFill).layoutValue(key: PlotPiece.self, value: .band)
        }
        if !model.lies {
            // A line is in two where a bar's number stands on it.
            ForEach(any.ticks.indices, id: \.self) { at in
                ForEach(0..<2, id: \.self) { run in
                    Rectangle()
                        .fill(KozmosColors.semanticsBorderSubtle)
                        .opacity(any.ticks[at].value == 0 ? 1 : 0.6)
                        .layoutValue(key: PlotPiece.self, value: .line(at, run))
                }
            }
        }
        PlotMarks(model: model, step: step, inks: inks).layoutValue(key: PlotPiece.self, value: .plot)
        ForEach(any.ticks.indices, id: \.self) { at in
            ChartText(format(any.ticks[at].value), amount: true).layoutValue(key: PlotPiece.self, value: .tick(at))
        }
        ForEach(model.data.indices, id: \.self) { at in
            ChartText(model.data[at].label).layoutValue(key: PlotPiece.self, value: .name(at))
        }
        if PlotFrame.writesTotals(model, any, grown) {
            ForEach(any.totals.indices, id: \.self) { at in
                ChartText(ChartWords.written(any.totals[at].value, format), .number, amount: true).layoutValue(key: PlotPiece.self, value: .total(at))
            }
        }
        if focused {
            // 2 wide, 4 clear of what it goes round.
            RoundedRectangle(cornerRadius: 9).stroke(KozmosColors.primitivesColorsTheme600, lineWidth: 2).padding(-5)
                .layoutValue(key: PlotPiece.self, value: .ring)
        }
        if let step {
            ChartTip(title: model.data[step].label, lines: tipLines(step, format, inks: inks, isNamed: isNamed), shape: shape)
                .layoutValue(key: PlotPiece.self, value: .tip)
        }
    }

    private func tipLines(_ step: Int, _ format: ChartFormat, inks: [ChartInk], isNamed: Bool) -> [ChartTipLine] {
        model.values(step, format).enumerated().map { at, value in
            if at < model.series.count { return ChartTipLine(value: value, name: model.series[at].label, ink: isNamed ? inks[at] : nil) }
            return ChartTipLine(value: value, name: model.total ?? "", ink: inks.first, isMarked: false)
        }
    }

    /// The step a point is on. A finger on a step's name, or past its bar, is on
    /// it too; a pointer has to be over the plot.
    private func under(_ point: CGPoint, touch: Bool) -> Int? {
        guard let room = placed.room else { return nil }
        let at = CGPoint(x: layoutDirection == .rightToLeft ? placed.width - point.x : point.x, y: point.y)
        guard touch || room.box.contains(at) else { return nil }
        return chartNearestStep(model.lies ? at.y - room.box.minY : at.x - room.box.minX, room.plot.centres)
    }
}

/// Where the frame last put its plot, for a finger or a pointer to be read by.
final class PlotPlaces {
    var room: PlotRoom?
    var width: CGFloat = 0
}

/// A plot at one width: what is reckoned, and where it stands in the chart.
struct PlotRoom {
    let plot: ChartPlot
    let box: CGRect
    /// A lying plot's names end here, from the start.
    var column: CGFloat = 0
}

/// What a view in the frame is.
enum PlotPiece: LayoutValueKey, Equatable {
    case band, line(Int, Int), plot, tick(Int), name(Int), total(Int), ring, tip

    static let defaultValue = PlotPiece.plot
}

/// A chart's plot, with its axis's numbers before it and its names under it; or,
/// lying, its names before it and its bars' numbers past them. Everything is
/// placed from the start of the line, which SwiftUI turns over right to left.
struct PlotFrame: Layout {
    let model: PlotModel
    /// How far words have grown.
    let grown: CGFloat
    /// The step being read.
    let step: Int?
    /// A pixel's share of a point.
    let scale: CGFloat
    let places: PlotPlaces

    /// Rows too low for a line of words show no numbers.
    static func writesTotals(_ model: PlotModel, _ plot: ChartPlot, _ grown: CGFloat) -> Bool {
        !model.lies || plot.slot / Double(model.barsAStep) >= 16 * grown
    }

    /// The words' own sizes, by what they are.
    private struct Measured {
        var ticks: [Int: CGSize] = [:]
        var names: [Int: CGSize] = [:]
        var totals: [Int: CGSize] = [:]

        init(_ subviews: Subviews) {
            for view in subviews {
                switch view[PlotPiece.self] {
                case let .tick(at): ticks[at] = view.sizeThatFits(.unspecified)
                case let .name(at): names[at] = view.sizeThatFits(.unspecified)
                case let .total(at): totals[at] = view.sizeThatFits(.unspecified)
                default: break
                }
            }
        }
    }

    private var tall: CGFloat { model.height(grown: grown) }

    private var over: CGFloat {
        switch model.kind {
        case .up: return 22 * grown
        case .line: return 8 * grown
        case .along: return 0
        }
    }

    /// Whether a bar on the far side of zero has its number under it.
    private func hangs(_ words: Measured) -> Bool {
        !words.totals.isEmpty && model.plot(width: 1, height: tall).totals.contains { $0.under }
    }

    /// A bar that hangs from the axis has its number between it and the names.
    private func gap(_ words: Measured) -> CGFloat { (hangs(words) ? 22 : 8) * grown }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        // As wide as it may be, and 320 where nothing says.
        let under = model.lies ? 0 : gap(Measured(subviews)) + 16 * grown
        return CGSize(width: proposal.width ?? 320, height: over + tall + under)
    }

    private func room(_ width: CGFloat, _ words: Measured) -> PlotRoom {
        // To whole points: from a part of one, an upright line is a blur.
        func widest(_ sizes: [Int: CGSize]) -> CGFloat { sizes.values.map(\.width).max() ?? 0 }
        guard model.lies else {
            let before = (widest(words.ticks) + 8 * grown).rounded(.up)
            let box = CGRect(x: before, y: over, width: max(1, width - before), height: tall)
            return PlotRoom(plot: model.plot(width: box.width, height: tall), box: box)
        }
        // Past twice the text's size, a name of six letters needs more than that.
        let column = min(width * (grown > 2 ? 0.5 : 0.4), widest(words.names) + 8 * grown).rounded(.up)
        let spare = words.totals.isEmpty ? 0 : (6 * grown + widest(words.totals)).rounded(.up)
        let start = column + (hangs(words) ? spare : 0)
        let box = CGRect(x: start, y: 0, width: max(1, width - spare - start), height: tall)
        return PlotRoom(plot: model.plot(width: box.width, height: tall), box: box, column: column)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let words = Measured(subviews)
        let room = room(bounds.width, words)
        places.room = room
        places.width = bounds.width
        let (plot, box) = (room.plot, room.box)
        var shown: [Int: CGFloat] = [:]
        if !model.lies {
            let widths = model.data.indices.map { Double(words.names[$0]?.width ?? 0) }
            for name in chartPlacedNames(widths: widths, centres: plot.centres, length: box.width, before: box.minX) { shown[name.step] = name.centre }
        }
        // One bar's number stands in the plot, and the lines stop beside it.
        let number = model.lies ? nil : plot.totals.first.flatMap { total in
            words.totals[0].map { size in
                chartStandingNumber(
                    centre: total.centre, end: total.end, under: total.under, size: size, length: box.width, gap: 4 * grown, before: box.minX
                )
            }
        }
        for view in subviews {
            /// Puts it at a corner from the start and the top.
            func put(_ x: CGFloat, _ y: CGFloat, _ size: CGSize) {
                view.place(at: CGPoint(x: bounds.minX + x, y: bounds.minY + y), proposal: ProposedViewSize(size))
            }
            switch view[PlotPiece.self] {
            case .plot, .ring: put(box.minX, box.minY, box.size)
            case .band:
                guard let step else { break }
                let centre = plot.centres[step]
                if model.lies {
                    // 8 past the row on both sides.
                    put(-8 * grown, box.minY + centre - plot.slot / 2, CGSize(width: bounds.width + 16 * grown, height: plot.slot))
                } else {
                    put(box.minX + centre - plot.band / 2, box.minY, CGSize(width: plot.band, height: box.height))
                }
            case let .line(at, run):
                let runs = chartLineRuns(at: plot.ticks[at].at, length: box.width, number: number, clear: 4 * grown)
                guard run < runs.count else { put(-1e5, 0, .zero); break }
                let (start, end) = (runs[run].lowerBound, runs[run].upperBound)
                put(box.minX + start, box.minY + chartHair(at: plot.ticks[at].at, scale: scale), CGSize(width: end - start, height: 1))
            case let .tick(at):
                let size = words.ticks[at] ?? .zero
                put(box.minX - 8 * grown - size.width, box.minY + plot.ticks[at].at - size.height / 2, size)
            case let .name(at):
                var size = words.names[at] ?? .zero
                if model.lies {
                    size.width = min(size.width, max(0, room.column - 8 * grown))
                    put(room.column - 8 * grown - size.width, plot.centres[at] - size.height / 2, size)
                } else if let centre = shown[at] {
                    size.width = min(size.width, box.width)
                    put(box.minX + centre - size.width / 2, box.maxY + gap(words), size)
                } else {
                    // A layout has to place every view: one with no room is out of sight.
                    put(-1e5, 0, size)
                }
            case let .total(at):
                let size = words.totals[at] ?? .zero, total = plot.totals[at]
                if model.lies {
                    let end = box.minX + total.end
                    put(total.under ? end - 6 - size.width : end + 6, total.centre - size.height / 2, size)
                } else if let number {
                    put(box.minX + number.minX, box.minY + number.minY, size)
                }
            case .tip:
                guard let step else { break }
                let most = tipRoom(bounds.width)
                let natural = view.sizeThatFits(.unspecified)
                let size = natural.width <= most ? natural : view.sizeThatFits(ProposedViewSize(width: most, height: nil))
                let at = tipPlace(step, size, room, bounds.width)
                put(at.x, at.y, size)
            }
        }
    }

    /// How wide what a step says may be: it may stand over the axis's numbers,
    /// and a little past a standing plot's end.
    private func tipRoom(_ width: CGFloat) -> CGFloat { model.lies ? width : width + 8 }

    /// Beside the step being read, on the side with more room; or under a lying
    /// bar's row, and over a lower one's.
    private func tipPlace(_ step: Int, _ tip: CGSize, _ room: PlotRoom, _ width: CGFloat) -> CGPoint {
        let (plot, box) = (room.plot, room.box)
        let centre = plot.centres[step]
        let most = tipRoom(width) - tip.width
        if model.lies {
            let reach = plot.slot / 2 + 4
            let top = step > 0 && centre > tall / 2 ? centre - reach - tip.height : centre + reach
            return CGPoint(x: max(0, min(width / 4, most)), y: top)
        }
        let clear = (plot.band > 0 ? plot.band / 2 : 4) + 8
        let at = box.minX + centre
        // As far off as it can stand: it gives way before it leaves the plot.
        let start = centre > box.width / 2 ? max(0, at - clear - tip.width) : min(at + clear, most)
        return CGPoint(x: max(0, start), y: box.minY)
    }
}

/// Where a line 1 wide starts for a pixel to hold it, so none is two of half its
/// colour.
private func chartHair(at place: Double, scale: CGFloat) -> CGFloat { ((place - 0.5) * scale).rounded() / scale }

/// The plot's marks, in the room the frame gives them: its bars or its series's
/// lines, and what the step being read adds. It is drawn left to
/// right and turned over right to left.
private struct PlotMarks: View {
    let model: PlotModel
    let step: Int?
    let inks: [ChartInk]
    @Environment(\.layoutDirection) private var layoutDirection
    @Environment(\.displayScale) private var displayScale

    var body: some View {
        GeometryReader { room in
            let plot = model.plot(width: room.size.width, height: room.size.height)
            ZStack(alignment: .topLeading) {
                if let step, model.kind == .line {
                    hair(at: plot.centres[step], KozmosColors.primitivesColorsForeground500)
                }
                PlotDrawing(marks: plot.marks, size: room.size)
                // The line bars stand on lies over their square ends.
                if model.lies { hair(at: plot.baseline, KozmosColors.semanticsBorderSubtle) }
                if let step { dots(plot, step) }
            }
        }
        .environment(\.layoutDirection, .leftToRight)
        .scaleEffect(x: layoutDirection == .rightToLeft ? -1 : 1, y: 1)
    }

    private func hair(at place: Double, _ colour: Color) -> some View {
        Rectangle().fill(colour).frame(width: 1).offset(x: chartHair(at: place, scale: displayScale))
    }

    @ViewBuilder
    private func dots(_ plot: ChartPlot, _ step: Int) -> some View {
        ForEach(plot.points.indices, id: \.self) { one in
            if let point = plot.points[one][step] {
                Circle()
                    .fill(inks[one].color)
                    .padding(2)
                    .background(Circle().fill(KozmosColors.primitivesColorsBackground0))
                    .frame(width: ChartPlot.dotReach * 2, height: ChartPlot.dotReach * 2)
                    .position(point)
            }
        }
    }
}

/// The marks, by Swift Charts: its scales are the plot's own points, so each is
/// where the web's is.
private struct PlotDrawing: View {
    let marks: [ChartPlotMark]
    let size: CGSize

    /// One of Swift Charts's marks.
    private struct Piece: Identifiable {
        enum Shape {
            case bar(CGRect, ChartBarEnd)
            case point(CGPoint)
            case line(CGPoint, run: String)
            case wash(CGPoint, baseline: Double, run: String)
        }

        let id: Int
        let ink: ChartInk
        let shape: Shape
    }

    private var pieces: [Piece] {
        var pieces: [Piece] = []
        func add(_ ink: ChartInk, _ shape: Piece.Shape) { pieces.append(Piece(id: pieces.count, ink: ink, shape: shape)) }
        for (at, mark) in marks.enumerated() {
            switch mark.shape {
            case let .bar(rect, end): add(mark.ink, .bar(rect, end))
            case let .dots(points): points.forEach { add(mark.ink, .point($0)) }
            case let .line(runs):
                for (run, points) in runs.enumerated() { points.forEach { add(mark.ink, .line($0, run: "\(at) \(run)")) } }
            case let .area(runs, baseline):
                for (run, points) in runs.enumerated() { points.forEach { add(mark.ink, .wash($0, baseline: baseline, run: "\(at) \(run)")) } }
            }
        }
        return pieces
    }

    var body: some View {
        Chart(pieces) { piece in
            switch piece.shape {
            case let .bar(rect, end): bar(rect, end, piece.ink)
            case let .point(point):
                PointMark(x: along(point.x), y: up(point.y))
                    .symbolSize(CGSize(width: 8, height: 8))
                    .foregroundStyle(piece.ink.color)
            case let .line(point, run):
                LineMark(x: along(point.x), y: up(point.y), series: .value("", run))
                    .lineStyle(StrokeStyle(lineWidth: 2, lineCap: .round, lineJoin: .round))
                    .foregroundStyle(piece.ink.color)
            case let .wash(point, baseline, run):
                AreaMark(x: along(point.x), yStart: up(baseline), yEnd: up(point.y), series: .value("", run))
                    .foregroundStyle(piece.ink.color.opacity(0.12))
            }
        }
        .chartXScale(domain: 0...Double(max(1, size.width)), range: .plotDimension(padding: 0))
        .chartYScale(domain: 0...Double(max(1, size.height)), range: .plotDimension(padding: 0))
        .chartXAxis(.hidden)
        .chartYAxis(.hidden)
        .chartLegend(.hidden)
        .frame(width: size.width, height: size.height)
    }

    private func along(_ x: Double) -> PlottableValue<Double> { .value("", x) }

    /// Swift Charts counts up from the foot.
    private func up(_ y: Double) -> PlottableValue<Double> { .value("", size.height - y) }

    private func bar(_ rect: CGRect, _ end: ChartBarEnd, _ ink: ChartInk) -> some ChartContent {
        RectangleMark(
            xStart: along(rect.minX), xEnd: along(rect.maxX),
            yStart: up(rect.maxY), yEnd: up(rect.minY)
        )
        .foregroundStyle(ink.color)
        .clipShape(ChartBarShape(end: end))
    }
}

/// A bar's outline: round on the side its value is on, and square on its
/// baseline.
struct ChartBarShape: Shape {
    let end: ChartBarEnd

    /// Its chart is drawn left to right, and turned over as a whole.
    @available(iOS 17.0, macOS 14.0, *)
    var layoutDirectionBehavior: LayoutDirectionBehavior { .fixed }

    func path(in rect: CGRect) -> Path {
        let corner = end.corner(of: rect.size)
        guard corner > 0 else { return Path(rect) }
        // The corners, clockwise from the start of the round side.
        let (a, b) = (CGPoint(x: rect.minX, y: rect.minY), CGPoint(x: rect.maxX, y: rect.minY))
        let (c, d) = (CGPoint(x: rect.maxX, y: rect.maxY), CGPoint(x: rect.minX, y: rect.maxY))
        let round: [CGPoint]
        switch end {
        case .top: round = [d, a, b, c]
        case .right: round = [a, b, c, d]
        case .bottom: round = [b, c, d, a]
        default: round = [c, d, a, b]
        }
        var path = Path()
        path.move(to: round[0])
        path.addArc(tangent1End: round[1], tangent2End: round[2], radius: corner)
        path.addArc(tangent1End: round[2], tangent2End: round[3], radius: corner)
        path.addLine(to: round[3])
        path.closeSubpath()
        return path
    }
}
