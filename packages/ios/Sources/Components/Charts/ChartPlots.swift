import Foundation

/// Something a plot draws, for the series it belongs to.
struct ChartPlotMark {
    enum Shape {
        case bar(CGRect, ChartBarEnd)
        /// Each unbroken run of two points or more.
        case line([[CGPoint]])
        /// The wash between a line and its baseline.
        case area([[CGPoint]], baseline: Double)
        /// The points with none measured beside them.
        case dots([CGPoint])
    }

    let id: String
    let ink: ChartInk
    let shape: Shape
}

/// A round number of the axis, and its place along it.
struct ChartTick {
    let value: Double
    let at: Double
}

/// A bar's number.
struct ChartTotal {
    let key: String
    /// Nil where nothing was measured.
    let value: Double?
    /// The middle of its bar, along the steps.
    let centre: Double
    /// The bar's end, along the value axis.
    let end: Double
    /// The side of zero it is on.
    let under: Bool
}

/// A chart's plot, reckoned.
struct ChartPlot {
    /// A dot's reach from its point: 4 of colour and a ring of 2.
    static let dotReach: Double = 6

    let axis: ChartAxis
    let ticks: [ChartTick]
    /// Where zero, or the axis's start when zero is not on it, stands.
    let baseline: Double
    /// The middle of each step, from the start or the top.
    let centres: [Double]
    let slot: Double
    /// How wide the band behind the step being read is. A line has none.
    let band: Double
    let marks: [ChartPlotMark]
    /// The numbers written on the bars.
    var totals: [ChartTotal] = []
    /// Each line's points, step by step.
    var points: [[CGPoint?]] = []

    /// Bars in a plot `width` by `height`. Their totals are the highest bar's
    /// alone when they stand up, beside an axis, and every bar's when they lie,
    /// where they take the axis's place.
    static func bars(
        _ data: [KozmosChartPoint], _ series: [KozmosChartSeries], width: Double, height: Double,
        direction: KozmosBarDirection = .up, layout: KozmosBarLayout = .parts
    ) -> ChartPlot {
        let up = direction == .up, apart = layout == .beside
        let inks = chartInks(series.map(\.coloured))
        let beside = apart ? max(1, series.count) : 1
        let steps = ChartBands(
            steps: data.count, length: up ? width : height, beside: beside,
            thickest: up ? ChartBands.thickestBar : ChartBands.thickestRow
        )
        // Each step's bars: one of every series, or one bar a series.
        let bars: [[[ChartStackPart]]] = data.map { point in
            apart ? series.map { chartStack([$0.id], point.value) } : [chartStack(series.map(\.id), point.value)]
        }
        let reach = bars.joined().flatMap { parts -> [Double] in
            let ends = chartStackEnds(parts)
            return [ends.low, ends.high]
        }
        let axis = up ? chartAxis(reach) : tight(reach)
        func place(_ value: Double) -> Double {
            up ? axis.place(value, from: height, to: 0) : axis.place(value, from: 0, to: width)
        }

        var marks: [ChartPlotMark] = []
        var totals: [ChartTotal] = []
        for (stepAt, step) in bars.enumerated() {
            for (barAt, parts) in step.enumerated() {
                let across = steps.centres[stepAt] + steps.offsets[barAt]
                for drawn in ChartDrawnPart.parts(parts, place) {
                    guard let one = series.firstIndex(where: { $0.id == drawn.part.id }) else { continue }
                    let rect = up
                        ? CGRect(x: across, y: drawn.start, width: steps.thickness, height: drawn.length)
                        : CGRect(x: drawn.start, y: across, width: drawn.length, height: steps.thickness)
                    marks.append(ChartPlotMark(id: drawn.part.id, ink: inks[one], shape: .bar(rect, end(of: drawn.part, up: up))))
                }
                let value = chartStepTotal(data[stepAt], apart ? [series[barAt]] : series)
                let ends = chartStackEnds(parts)
                // The far end on the value's side of zero.
                let under = (value ?? 0) < 0
                totals.append(ChartTotal(
                    key: "\(data[stepAt].id)-\(barAt)", value: value, centre: across + steps.thickness / 2,
                    end: place(under ? ends.low : ends.high), under: under
                ))
            }
        }
        // Rows too low for a line of words show none.
        let shown = up ? highest(totals) : steps.slot / Double(beside) < 16 ? [] : totals
        return ChartPlot(
            axis: axis, ticks: axis.ticks.map { ChartTick(value: $0, at: place($0)) }, baseline: place(0),
            centres: steps.centres, slot: steps.slot, band: up ? min(steps.slot, steps.group + 16) : steps.slot,
            marks: marks, totals: shown
        )
    }

    private static func end(of part: ChartStackPart, up: Bool) -> ChartBarEnd {
        guard part.end else { return .none }
        let over = part.to > part.from
        return up ? (over ? .top : .bottom) : (over ? .right : .left)
    }

    /// Lying bars name their own values, so they fill the length: no round numbers.
    private static func tight(_ reach: [Double]) -> ChartAxis {
        let low = min(0, reach.min() ?? 0), high = max(0, reach.max() ?? 0)
        return low == high ? ChartAxis(min: 0, max: 1, ticks: []) : ChartAxis(min: low, max: high, ticks: [])
    }

    /// The highest bar's number, or the lowest's with none over zero. The first of two alike.
    private static func highest(_ totals: [ChartTotal]) -> [ChartTotal] {
        var high: ChartTotal?, low: ChartTotal?
        for total in totals {
            guard let value = total.value, value != 0 else { continue }
            if value > (high?.value ?? -.infinity) { high = total }
            if value < (low?.value ?? .infinity) { low = total }
        }
        guard let high, let low else { return [] }
        return [(high.value ?? 0) < 0 ? low : high]
    }

    /// Lines in a plot `width` by `height`, a dot's reach in from both sides.
    static func lines(
        _ data: [KozmosChartPoint], _ series: [KozmosChartSeries], width: Double, height: Double,
        area: Bool = false, domain: ClosedRange<Double>? = nil
    ) -> ChartPlot {
        let inks = chartInks(series.map(\.coloured))
        let axis = chartAxis(data.flatMap { point in series.map { point.value($0.id) } }, domain: domain)
        let inside = max(0, width - dotReach * 2)
        let centres = chartPointPlaces(steps: data.count, length: inside).map { $0 + dotReach }
        func place(_ value: Double) -> Double { axis.place(value, from: height, to: 0) }
        let baseline = place(0)
        let points: [[CGPoint?]] = series.map { one in
            data.enumerated().map { step, point in point.value(one.id).map { CGPoint(x: centres[step], y: place($0)) } }
        }
        var areas: [ChartPlotMark] = [], lines: [ChartPlotMark] = [], dots: [ChartPlotMark] = []
        for (at, one) in series.enumerated() {
            let runs = runs(points[at])
            let long = runs.filter { $0.count > 1 }
            if !long.isEmpty {
                if area { areas.append(ChartPlotMark(id: one.id, ink: inks[at], shape: .area(long, baseline: baseline))) }
                lines.append(ChartPlotMark(id: one.id, ink: inks[at], shape: .line(long)))
            }
            // A value with none measured beside it has no line to stand on.
            let alone = runs.filter { $0.count == 1 }.map { $0[0] }
            if !alone.isEmpty { dots.append(ChartPlotMark(id: one.id, ink: inks[at], shape: .dots(alone))) }
        }
        return ChartPlot(
            axis: axis, ticks: axis.ticks.map { ChartTick(value: $0, at: place($0)) }, baseline: baseline,
            centres: centres, slot: data.count > 1 ? inside / Double(data.count - 1) : inside, band: 0,
            marks: areas + lines + dots, points: points
        )
    }

    /// The unbroken runs of a line: a missing value ends one.
    private static func runs(_ points: [CGPoint?]) -> [[CGPoint]] {
        var found: [[CGPoint]] = []
        var open = false
        for point in points {
            if let point {
                if open { found[found.count - 1].append(point) } else { found.append([point]) }
            }
            open = point != nil
        }
        return found
    }
}

/// A step's value: its parts together, or nil with none of them measured.
func chartStepTotal(_ point: KozmosChartPoint, _ series: [KozmosChartSeries]) -> Double? {
    let known = series.compactMap { point.value($0.id) }
    return known.isEmpty ? nil : known.reduce(0, +)
}

/// A part of a donut, as an arc to stroke.
struct ChartDonutSegment {
    let ring: ChartRingSegment
    let ink: ChartInk

    /// A donut `size` across, its ring `thickness` wide.
    static func all(_ parts: [KozmosDonutPart], size: Double, thickness: Double) -> [ChartDonutSegment] {
        let inks = chartInks(parts.map(\.coloured))
        let around = 2 * Double.pi * (size - thickness) / 2
        return chartRing(parts.map { ($0.id, $0.value) }, around: around).compactMap { ring in
            parts.firstIndex { $0.id == ring.id }.map { ChartDonutSegment(ring: ring, ink: inks[$0]) }
        }
    }
}

/// The part a point of the donut is on, or nil off the ring. `reach` widens the
/// ring for a finger.
func chartPart(at point: CGPoint, _ segments: [ChartRingSegment], size: Double, thickness: Double, reach: Double) -> String? {
    let across = point.x - size / 2, down = point.y - size / 2
    let away = hypot(across, down)
    guard away >= size / 2 - thickness - reach, away <= size / 2 + reach else { return nil }
    let turn = (atan2(across, -down) / (2 * .pi) + 1).truncatingRemainder(dividingBy: 1)
    // A gap belongs to the segment before it, and the last one's to the last.
    return (segments.last { turn >= $0.from } ?? segments.last)?.id
}
