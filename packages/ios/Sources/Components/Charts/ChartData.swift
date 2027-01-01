import Foundation

/// Something a chart draws at every step: its values are the points' own, by
/// this id. Mirrors React's `ChartSeries`.
public struct KozmosChartSeries: Identifiable, Equatable {
    public var id: String
    /// Its name, in the legend, the table and what a step says.
    public var label: String
    /// A state's colour, in place of one from the order. Its name and its
    /// glyph go with it. `.themed` is the client's own colour, and no state.
    public var tone: KozmosEmotion?
    /// Its own place in the order of colours, 1 to 6, for an app that shows
    /// some of its series at a time: without it a series takes the next free
    /// place, so leaving one out would repaint those after it.
    public var place: Int?

    public init(id: String, label: String, tone: KozmosEmotion? = nil, place: Int? = nil) {
        self.id = id
        self.label = label
        self.tone = tone
        self.place = place
    }

    var coloured: ChartColoured { ChartColoured(tone: tone, place: place) }
}

/// One step of a bar or a line chart: a day, a floor, a month.
public struct KozmosChartPoint: Identifiable, Equatable {
    public var id: String
    public var label: String
    /// Each series's value by its id. A missing one, or nil, was not measured:
    /// it is not zero.
    public var values: [String: Double?]

    public init(id: String, label: String, values: [String: Double?]) {
        self.id = id
        self.label = label
        self.values = values
    }

    /// A series's value, or nil where it was not measured.
    func value(_ id: String) -> Double? { (values[id] ?? nil).measured }
}

/// A part of a donut's whole, as React's `DonutPart`: its name, how much it is
/// and its colour.
public struct KozmosDonutPart: Identifiable, Equatable {
    public var id: String
    public var label: String
    public var value: Double
    /// A state's colour, as a series's.
    public var tone: KozmosEmotion?
    /// Its own place in the order of colours, as a series's.
    public var place: Int?

    public init(id: String, label: String, value: Double, tone: KozmosEmotion? = nil, place: Int? = nil) {
        self.id = id
        self.label = label
        self.value = value
        self.tone = tone
        self.place = place
    }

    var coloured: ChartColoured { ChartColoured(tone: tone, place: place) }

    /// At most `most` parts, the smallest folded into one last part, `other`,
    /// whose own value is not read. The others keep the order they came in. Six
    /// colours can be told apart, so a donut of more parts than that has to be
    /// folded first.
    public static func foldSmall(_ parts: [KozmosDonutPart], into other: KozmosDonutPart, most: Int = 6) -> [KozmosDonutPart] {
        guard parts.count > most else { return parts }
        // The first of two alike is the larger.
        let largest = parts.enumerated().sorted { ($1.element.value, $0.offset) < ($0.element.value, $1.offset) }
        let kept = Set(largest.prefix(max(0, most - 1)).map(\.offset))
        var rest = other
        rest.value = parts.enumerated().reduce(0) { kept.contains($1.offset) ? $0 : $0 + $1.element.value }
        return parts.enumerated().filter { kept.contains($0.offset) }.map(\.element) + [rest]
    }
}

/// The drawing, or the same numbers as a table.
public enum KozmosChartView: Sendable {
    case chart, table
}

/// Which way bars grow: up from a baseline at the foot, or along from the start
/// of the line, one row a step, for names too long to stand side by side.
public enum KozmosBarDirection: Sendable {
    case up, along
}

/// Several series in one bar, one part after the other, or in bars side by side.
public enum KozmosBarLayout: Sendable {
    case parts, beside
}

/// A donut's width: 144, or 192.
public enum KozmosDonutSize: Sendable {
    case md, lg

    var across: Double { self == .md ? 144 : 192 }
    var thickness: Double { self == .md ? 20 : 24 }
}

extension Optional where Wrapped == Double {
    /// The value, or nil where there is none to draw.
    var measured: Double? { self.flatMap { $0.isFinite ? $0 : nil } }
}
