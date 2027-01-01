import Foundation

// What a chart is reckoned with, step for step the web's
// (`packages/charts/src/core`): lengths in points from the plot's start and
// top. `KozmosChartReckoningTests` holds both to
// `packages/charts/fixtures/charts.json`.

/// A value axis: where it starts and ends, and the round numbers named on it.
struct ChartAxis: Equatable {
    var min: Double
    var max: Double
    var ticks: [Double]

    /// Where a value stands on a length, `from` at the axis's start and `to` at its end.
    func place(_ value: Double, from: Double, to: Double) -> Double {
        let share = (value - min) / (max - min)
        return from + Swift.min(1, Swift.max(0, share)) * (to - from)
    }
}

/// 1, 2 or 5 of a power of ten.
private struct RoundStep {
    let times: Double
    let power: Int

    /// `count` steps, reckoned so that 3 × 0.1 is 0.3.
    func times(_ count: Double) -> Double {
        power < 0 ? count * times / pow(10, Double(-power)) : count * times * pow(10, Double(power))
    }

    /// The smallest that cuts `span` into no more than `parts`.
    static func cutting(_ span: Double, into parts: Int) -> RoundStep {
        let rough = span / Double(parts)
        let power = Int(floor(log10(rough)))
        let share = rough / pow(10, Double(power))
        // A hair over 1, 2 or 5 is a sum's rounding, not a wider step.
        for times in [1.0, 2, 5] where share <= times * (1 + 1e-9) { return RoundStep(times: times, power: power) }
        return RoundStep(times: 1, power: power + 1)
    }
}

/// The axis for these values, in about `parts` parts. Zero is on it unless
/// `domain` says otherwise, and values that are missing are passed over. With
/// nothing but zeros, or nothing at all, it runs from 0 to 1.
func chartAxis(_ values: [Double?], parts: Int = 4, domain: ClosedRange<Double>? = nil) -> ChartAxis {
    let known = values.compactMap(\.measured)
    let asked = domain.flatMap { $0.lowerBound.isFinite && $0.upperBound.isFinite && $0.lowerBound != $0.upperBound ? $0 : nil }
    let low = asked?.lowerBound ?? min(0, known.min() ?? 0)
    let high = asked?.upperBound ?? max(0, known.max() ?? 0)
    guard low != high else { return ChartAxis(min: 0, max: 1, ticks: [0, 1]) }

    let cuts = max(1, parts)
    var step = RoundStep.cutting(high - low, into: cuts)
    var first: Double, last: Double
    if asked != nil {
        first = ceil(low / step.times(1) - 1e-9)
        last = floor(high / step.times(1) + 1e-9)
    } else {
        first = floor(low / step.times(1) + 1e-9)
        last = ceil(high / step.times(1) - 1e-9)
        // Rounding both ends out can add two parts: one step wider, then, when
        // the axis runs both ways.
        if last - first > Double(cuts + 1) {
            step = RoundStep.cutting(step.times(1) * 1.01, into: 1)
            first = floor(low / step.times(1) + 1e-9)
            last = ceil(high / step.times(1) - 1e-9)
        }
    }
    // `+ 0` turns a negative zero into zero.
    let ticks = first > last ? [] : stride(from: first, through: last, by: 1).map { step.times($0) + 0 }
    guard asked == nil, let start = ticks.first, let end = ticks.last else { return ChartAxis(min: low, max: high, ticks: ticks) }
    return ChartAxis(min: start, max: end, ticks: ticks)
}

/// The steps of a bar chart along a length.
struct ChartBands {
    /// A standing bar is never thicker than this, however few there are.
    static let thickestBar: Double = 24
    /// A lying one's most: its row holds a name and a number too.
    static let thickestRow: Double = 20
    /// The surface that shows between two bars, or two parts, that touch.
    static let gap: Double = 2

    /// The middle of each step, from the start.
    let centres: [Double]
    /// Where each bar of a step starts, from the step's middle.
    let offsets: [Double]
    let thickness: Double
    /// A step's bars together, with the gaps between them.
    let group: Double
    /// One step's share of the length.
    let slot: Double

    /// `steps` along `length`, with `beside` bars side by side in each.
    init(steps: Int, length: Double, beside: Int = 1, thickest: Double = ChartBands.thickestBar) {
        let slot = steps > 0 ? length / Double(steps) : length
        let gaps = Self.gap * Double(beside - 1)
        // A fifth of the step at least is air.
        let thickness = min(thickest, max(1, (slot * 0.8 - gaps) / Double(beside)))
        let group = thickness * Double(beside) + gaps
        centres = (0..<steps).map { slot * (Double($0) + 0.5) }
        offsets = (0..<beside).map { Double($0) * (thickness + Self.gap) - group / 2 }
        self.thickness = thickness
        self.group = group
        self.slot = slot
    }
}

/// The points of a line along `length`: edge to edge, and one alone in the middle.
func chartPointPlaces(steps: Int, length: Double) -> [Double] {
    steps == 1 ? [length / 2] : (0..<steps).map { length * Double($0) / Double(steps - 1) }
}

/// The step nearest a pointer, or nil when there is none.
func chartNearestStep(_ at: Double, _ places: [Double]) -> Int? {
    places.indices.min { abs(places[$0] - at) < abs(places[$1] - at) }
}

/// A name under an axis, and its middle from the plot's start.
struct ChartPlacedName: Equatable {
    let step: Int
    let centre: Double
}

/// The names under an axis that fit: every one, or every second, third and so
/// on, with `gap` clear between two. `widths` are the names' own. A name at an
/// end is moved in until it is inside, and one at the start may stand out by
/// `before`, over the foot of the axis's numbers.
func chartPlacedNames(widths: [Double], centres: [Double], length: Double, gap: Double = 8, before: Double = 0) -> [ChartPlacedName] {
    guard !centres.isEmpty else { return [] }
    func placed(_ step: Int) -> ChartPlacedName {
        // One wider than the plot is cut to it.
        let half = min(widths[step], length + before) / 2
        return ChartPlacedName(step: step, centre: max(half - before, min(length - half, centres[step])))
    }
    for every in 1..<max(2, centres.count) {
        let names = stride(from: 0, to: centres.count, by: every).map(placed)
        let clear = zip(names, names.dropFirst()).allSatisfy { one, next in
            let start = next.centre - widths[next.step] / 2
            let end = one.centre + widths[one.step] / 2
            return start - end >= gap - 1e-6
        }
        if clear { return names }
    }
    return [placed(0)]
}

/// Where a standing bar's number goes: `gap` off the bar's end, over its middle.
/// As with a name under the axis, one at an end is moved in until it is inside.
func chartStandingNumber(
    centre: Double, end: Double, under: Bool, size: CGSize, length: Double, gap: Double = 4, before: Double = 0
) -> CGRect {
    let half = min(size.width, length + before) / 2
    let middle = max(half - before, min(length - half, centre))
    return CGRect(origin: CGPoint(x: middle - size.width / 2, y: under ? end + gap : end - gap - size.height), size: size)
}

/// The runs a gridline is drawn in, from the plot's start: one, or what is left
/// of it `clear` of a bar's number it would go through. `number` is where that
/// stands.
func chartLineRuns(at: Double, length: Double, number: CGRect?, clear: Double = 4) -> [ClosedRange<Double>] {
    guard let number, at > number.minY, at < number.maxY else { return [0...length] }
    let before = number.minX - clear
    let after = number.maxX + clear
    return (before > 0 ? [0...before] : []) + (after < length ? [after...length] : [])
}

/// The data colours, in the order several series take them: every neighbour can
/// be told apart by a colour-blind reader.
enum ChartColour: Int, CaseIterable {
    case blue, orange, teal, yellow, purple, red
}

/// What a mark is drawn in: a tone, a colour from the order, or the grey of a
/// series past the sixth.
enum ChartInk: Hashable {
    case tone(KozmosEmotion)
    case order(ChartColour)
    case rest
}

/// What gives a series, or a part, its colour: its own tone, or its place in the order.
struct ChartColoured {
    let tone: KozmosEmotion?
    let place: Int?
}

/// Each series's colour. One series alone takes the theme's, the client's own.
/// Six colours can be told apart: a seventh series is grey.
func chartInks(_ series: [ChartColoured]) -> [ChartInk] {
    if series.count == 1, series[0].tone == nil, series[0].place == nil { return [.tone(.themed)] }
    let taken = Set(series.compactMap(\.place))
    var next = 0
    return series.map { one in
        if let tone = one.tone { return .tone(tone) }
        var place = one.place
        if place == nil {
            repeat { next += 1 } while taken.contains(next)
            place = next
        }
        return ChartColour(rawValue: (place ?? 0) - 1).map(ChartInk.order) ?? .rest
    }
}

/// A part of one bar.
struct ChartStackPart: Equatable {
    let id: String
    /// Where it starts on the value axis, nearer zero than `to`.
    let from: Double
    let to: Double
    /// The last part on its side of zero: the one with the rounded end.
    var end = false
}

/// One bar in parts, in the order of `ids`. Values over zero go one way from it
/// and values under it the other, so neither hides the other. A part that is
/// zero or missing is left out.
func chartStack(_ ids: [String], _ value: (String) -> Double?) -> [ChartStackPart] {
    var over = 0.0, under = 0.0
    var parts: [ChartStackPart] = []
    for id in ids {
        guard let amount = value(id).measured, amount != 0 else { continue }
        let from = amount > 0 ? over : under
        let to = from + amount
        if amount > 0 { over = to } else { under = to }
        parts.append(ChartStackPart(id: id, from: from, to: to))
    }
    if let last = parts.lastIndex(where: { $0.to > $0.from }) { parts[last].end = true }
    if let last = parts.lastIndex(where: { $0.to < $0.from }) { parts[last].end = true }
    return parts
}

/// Both ends of a bar in parts, for its axis.
func chartStackEnds(_ parts: [ChartStackPart]) -> (low: Double, high: Double) {
    (min(0, parts.map(\.to).min() ?? 0), max(0, parts.map(\.to).max() ?? 0))
}

/// A part as a length: its nearer end to the start, and how long it is drawn.
struct ChartDrawnPart {
    let part: ChartStackPart
    let start: Double
    let length: Double

    /// The parts as lengths, `place` turning a value into its place. Each gives
    /// up the gap at the end that touches the next one, and one too small to
    /// see is drawn 1 long.
    static func parts(_ parts: [ChartStackPart], _ place: (Double) -> Double) -> [ChartDrawnPart] {
        parts.map { part in
            let near = place(part.from), far = place(part.to)
            let length = max(1, abs(far - near) - (part.end ? 0 : ChartBands.gap))
            return ChartDrawnPart(part: part, start: far < near ? near - length : near, length: length)
        }
    }
}

/// The side a bar's value is on, the one that is rounded; `none` is a part with
/// another part after it.
enum ChartBarEnd: CaseIterable {
    case top, bottom, left, right, none

    /// How round it is at that end. One shorter than the corner rounds by what it has.
    func corner(of bar: CGSize) -> Double {
        let along = self == .left || self == .right
        let (length, across) = along ? (bar.width, bar.height) : (bar.height, bar.width)
        return self == .none ? 0 : max(0, min(4, length, across / 2))
    }
}

/// A segment of the donut, in turns from 12 o'clock, clockwise, 0 to 1.
struct ChartRingSegment: Equatable {
    let id: String
    /// Its share of the whole, for its words.
    let share: Double
    /// Where it is drawn, its half of each gap taken off.
    let from: Double
    let to: Double
}

/// The donut's segments, clockwise from 12 o'clock in both reading directions,
/// as a circular Progress fills. `gap` and `least` are lengths on the middle of
/// the ring, and `around` its length: a segment too small to see is drawn
/// `least` long, taken from the others by their size. A segment of nothing, or
/// less, has no part of the ring.
func chartRing(_ parts: [(id: String, value: Double)], around: Double, gap: Double = ChartBands.gap, least: Double = 2) -> [ChartRingSegment] {
    let drawn = parts.filter { $0.value.isFinite && $0.value > 0 }
    let total = drawn.reduce(0) { $0 + $1.value }
    guard drawn.count > 1 else { return drawn.map { ChartRingSegment(id: $0.id, share: 1, from: 0, to: 1) } }

    // Each segment's turn, its gap included. The small ones are settled first;
    // what they take comes off the rest, which can make another too small.
    let floor = min((gap + least) / around, 1 / Double(drawn.count))
    var small: Set<String> = []
    var left = 1.0, sum = total
    while true {
        let rest = drawn.filter { !small.contains($0.id) }
        left = 1 - Double(small.count) * floor
        sum = rest.reduce(0) { $0 + $1.value }
        let found = rest.filter { $0.value / sum * left < floor - 1e-12 }
        if found.isEmpty { break }
        small.formUnion(found.map(\.id))
    }
    // With more segments than there is room for, the gaps shrink with them.
    let half = floor * gap / (gap + least) / 2
    var at = 0.0
    return drawn.map { part in
        let size = small.contains(part.id) ? floor : part.value / sum * left
        defer { at += size }
        return ChartRingSegment(id: part.id, share: part.value / total, from: at + half, to: at + size - half)
    }
}

/// The way a chart's steps run on the screen.
enum ChartStepDirection {
    case across, down, both
}

/// The keys a chart answers.
enum ChartKey: String, CaseIterable {
    case left = "ArrowLeft", right = "ArrowRight", up = "ArrowUp", down = "ArrowDown", home = "Home", end = "End"

    /// The step it goes to, or nil when it is not the chart's. `along` is the
    /// way the steps run: across, where left and right follow the reading
    /// direction, down, or both, as round a donut whose parts are listed beside
    /// it. Nothing is chosen at nil: the first key goes to an end.
    func step(from at: Int?, of steps: Int, along: ChartStepDirection, rightToLeft: Bool = false) -> Int? {
        guard steps > 0 else { return nil }
        let on: Bool
        switch self {
        case .home: return 0
        case .end: return steps - 1
        case .up, .down:
            guard along != .across else { return nil }
            on = self == .down
        case .left, .right:
            guard along != .down else { return nil }
            on = (self == .right) != rightToLeft
        }
        guard let at else { return on ? 0 : steps - 1 }
        return on ? min(steps - 1, at + 1) : max(0, at - 1)
    }
}
