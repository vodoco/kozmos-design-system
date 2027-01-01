import Foundation

/// Writes a value wherever a chart shows one.
typealias ChartFormat = (Double) -> String

enum ChartWords {
    /// What stands for a value that was not measured.
    static let noValue = "–"

    /// A number as the app's language writes it: 1,260 in en-US, 1.260 in de-DE.
    static func numbers(in locale: Locale) -> ChartFormat {
        let format = NumberFormatter()
        format.locale = locale
        format.numberStyle = .decimal
        format.maximumFractionDigits = 3
        format.roundingMode = .halfUp
        return { format.string(from: $0 as NSNumber) ?? "\($0)" }
    }

    /// A share of the whole as a whole per cent, and never 0 % or 100 % for a part that is neither.
    static func shares(in locale: Locale) -> ChartFormat {
        let format = NumberFormatter()
        format.locale = locale
        format.numberStyle = .percent
        format.maximumFractionDigits = 0
        format.roundingMode = .halfUp
        return { share in
            let shown = share > 0 && share < 1 ? min(0.99, max(0.01, share)) : share
            return format.string(from: shown as NSNumber) ?? "\(shown)"
        }
    }

    static func written(_ value: Double?, _ format: ChartFormat) -> String { value.measured.map(format) ?? noValue }

    /// A step in words, as the chart says it: "August: This year 61K, Last year 39K".
    static func step(_ point: KozmosChartPoint, _ series: [KozmosChartSeries], _ format: ChartFormat, total: String? = nil) -> String {
        var values = series.map { ($0.label, written(point.value($0.id), format)) }
        if let total { values.append((total, written(chartStepTotal(point, series), format))) }
        guard values.count > 1 else { return "\(point.label): " + values.map(\.1).joined() }
        return "\(point.label): " + values.map { "\($0.0) \($0.1)" }.joined(separator: ", ")
    }

    /// The highest and the lowest of what was measured, in English: the first of two alike.
    private static func extremes(_ known: [(label: String, value: Double)], _ format: ChartFormat) -> String {
        guard var high = known.first, var low = known.first else { return "" }
        for one in known.dropFirst() {
            if one.value > high.value { high = one }
            if one.value < low.value { low = one }
        }
        if high.value == low.value { return "\(format(high.value)) throughout." }
        return "Highest \(format(high.value)), \(high.label); lowest \(format(low.value)), \(low.label)."
    }

    /// The chart in a sentence, in English: its ends and, for each series, its
    /// highest and lowest. An app in another language gives its own `summary`.
    static func summary(_ data: [KozmosChartPoint], _ series: [KozmosChartSeries], _ format: ChartFormat) -> String {
        guard let first = data.first, let last = data.last else { return "" }
        var words = [data.count == 1 ? "\(first.label) only." : "\(first.label) to \(last.label)."]
        for one in series {
            let known = data.compactMap { point in point.value(one.id).map { (label: point.label, value: $0) } }
            guard !known.isEmpty else { continue }
            let said = extremes(known, format)
            words.append(series.count > 1 ? "\(one.label): \(said.prefix(1).lowercased() + said.dropFirst())" : said)
        }
        return words.joined(separator: " ")
    }

    /// What a map's places have, in the same words: they stand in no order.
    static func places(_ rows: [KozmosMapChartValue], _ format: ChartFormat) -> String {
        extremes(rows.compactMap { row in row.value.measured.map { (label: row.label, value: $0) } }, format)
    }

    /// One step of a map's colours, as its legend writes it: 0–49, 50–99, 400+
    /// when everything counted is whole; <0.5, 0.5–1, 1+ when it is not.
    static func range(from: Double?, to: Double?, _ format: ChartFormat, whole: Bool) -> String {
        guard let to else { return from.map { "\(format($0))+" } ?? "" }
        let last = whole ? to - 1 : to
        guard let from else {
            guard whole, to > 0 else { return "<\(format(to))" }
            return last == 0 ? format(0) : "\(format(0))–\(format(last))"
        }
        return last <= from ? format(from) : "\(format(from))–\(format(last))"
    }
}
