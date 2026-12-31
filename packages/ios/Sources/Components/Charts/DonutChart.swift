import SwiftUI

/// The parts of one whole, six at most: `KozmosDonutPart.foldSmall` puts the
/// smallest together.
///
/// A person reads a part with a finger on it, on the ring or by its name, with a
/// pointer over it, or with the arrows. To VoiceOver the donut is one value that
/// goes up and down a part at a time and says each part's words, and an audio
/// graph.
public struct KozmosDonutChart<Total: View>: View {
    private let parts: [KozmosDonutPart]
    private let label: String
    private let totalLabel: String
    private let size: KozmosDonutSize
    private let valueLabel: String
    private let shareLabel: String
    private let summary: String?
    private let view: KozmosChartView
    private let stepLabel: String?
    private let emptyLabel: String
    private let locale: Locale?
    private let format: ((Double) -> String)?
    /// Nil where the middle holds all the parts together.
    private let total: Total?

    @State private var reading: ChartReading
    @State private var focused = false
    @State private var places = DonutPlaces()
    @ChartGrown private var grown
    @Environment(\.locale) private var appLocale
    @Environment(\.layoutDirection) private var layoutDirection

    /// - Parameters:
    ///   - parts: The parts of the whole, clockwise from the top.
    ///   - label: What the chart is of, for VoiceOver. A title over it is the
    ///     app's own.
    ///   - totalLabel: What the middle's number counts, such as "levels".
    ///   - size: 144 across, or 192.
    ///   - valueLabel: The table's column of amounts.
    ///   - shareLabel: The table's column of shares.
    ///   - summary: The chart in a sentence, said with its name: what the middle
    ///     holds when it is left out.
    ///   - view: The drawing, or the same numbers as a table.
    ///   - stepLabel: What a part is, such as "State": the table's first column.
    ///   - emptyLabel: Said in place of a whole with no parts.
    ///   - locale: The language numbers are written in, the app's own by default.
    ///   - formatValue: Writes a value everywhere the chart shows one.
    ///   - total: What stands in the middle, in place of all the parts together.
    public init(
        parts: [KozmosDonutPart], label: String, totalLabel: String = "", size: KozmosDonutSize = .md,
        valueLabel: String = "Value", shareLabel: String = "Share", summary: String? = nil, view: KozmosChartView = .chart,
        stepLabel: String? = nil, emptyLabel: String = "No data", locale: Locale? = nil, formatValue: ((Double) -> String)? = nil,
        @ViewBuilder total: () -> Total
    ) {
        self.init(
            parts, label, totalLabel, size, valueLabel, shareLabel, summary, view, stepLabel, emptyLabel, locale, formatValue, total: total()
        )
    }

    fileprivate init(
        _ parts: [KozmosDonutPart], _ label: String, _ totalLabel: String, _ size: KozmosDonutSize, _ valueLabel: String,
        _ shareLabel: String, _ summary: String?, _ view: KozmosChartView, _ stepLabel: String?, _ emptyLabel: String,
        _ locale: Locale?, _ format: ((Double) -> String)?, total: Total?, reading: ChartReading = ChartReading()
    ) {
        self.parts = parts
        self.label = label
        self.totalLabel = totalLabel
        self.size = size
        self.valueLabel = valueLabel
        self.shareLabel = shareLabel
        self.summary = summary
        self.view = view
        self.stepLabel = stepLabel
        self.emptyLabel = emptyLabel
        self.locale = locale
        self.format = format
        self.total = total
        _reading = State(initialValue: reading)
    }

    public var body: some View {
        let language = locale ?? appLocale
        let format = format ?? ChartWords.numbers(in: language)
        let segments = ChartDonutSegment.all(parts, size: size.across, thickness: size.thickness)
        let share = ChartWords.shares(in: language)
        let shares = parts.map { part in share(segments.first { $0.ring.id == part.id }?.ring.share ?? 0) }
        if view == .table {
            if parts.isEmpty {
                ChartEmpty(label: label, words: emptyLabel)
            } else {
                ChartTable(label: label, stepLabel: stepLabel, columns: [valueLabel, shareLabel], rows: parts.indices.map { at in
                    ChartRow(name: parts[at].label, values: [ChartWords.written(parts[at].value, format), shares[at]])
                })
            }
        } else {
            drawing(segments, shares, format)
        }
    }

    @ViewBuilder
    private func drawing(_ segments: [ChartDonutSegment], _ shares: [String], _ format: @escaping ChartFormat) -> some View {
        let inks = chartInks(parts.map(\.coloured))
        let whole = format(parts.map(\.value).filter { $0.isFinite && $0 > 0 }.reduce(0, +))
        let read = segments.isEmpty ? nil : reading.shown(of: parts.count)
        let frame = DonutFrame(size: size, grown: grown, places: places) {
            DonutRing(segments: segments, size: size, read: read.map { parts[$0].id })
                .overlay { middle(segments, whole, read, format) }
            ForEach(parts.indices, id: \.self) { at in
                DonutRow(ink: inks[at], name: parts[at].label, amount: ChartWords.written(parts[at].value, format), isRead: read == at)
            }
        }
        if segments.isEmpty {
            frame
                .accessibilityElement(children: .ignore)
                .accessibilityLabel("\(label): \(emptyLabel)")
        } else {
            let said = summary ?? "\(whole) \(totalLabel)".trimmingCharacters(in: .whitespaces)
            frame
                .overlay {
                    if focused { RoundedRectangle(cornerRadius: 9).stroke(KozmosColors.primitivesColorsTheme600, lineWidth: 2).padding(-5) }
                }
                .modifier(ChartReader(
                    reading: $reading, count: parts.count, along: .both, said: chartSaid(label, said),
                    words: { "\(parts[$0].label): \(ChartWords.written(parts[$0].value, format)), \(shares[$0])" },
                    across: false, under: { point, touch in under(point, segments, touch) },
                    sound: ChartSound(
                        title: label, summary: said, stepLabel: stepLabel ?? "", steps: parts.map(\.label),
                        lines: [ChartSound.Line(name: totalLabel, values: parts.map { Optional($0.value).measured })],
                        continuous: false, format: format
                    ),
                    onFocus: { focused = $0 }
                ))
        }
    }

    /// The number in the middle and what it counts; or the part being read.
    @ViewBuilder
    private func middle(_ segments: [ChartDonutSegment], _ whole: String, _ read: Int?, _ format: ChartFormat) -> some View {
        VStack(spacing: 0) {
            if segments.isEmpty {
                ChartText(emptyLabel)
            } else if let read {
                DonutWhole(number: ChartWords.written(parts[read].value, format))
                ChartText(parts[read].label)
            } else {
                if let total {
                    total.kozmosFont(.donut, weight: .semibold).foregroundColor(KozmosInk.default)
                } else {
                    DonutWhole(number: whole)
                }
                if !totalLabel.isEmpty { ChartText(totalLabel) }
            }
        }
        // 24 in from the ring's outside.
        .padding(24 * grown)
    }

    private func under(_ point: CGPoint, _ segments: [ChartDonutSegment], _ touch: Bool) -> Int? {
        places.part(at: point, isTurned: layoutDirection == .rightToLeft, across: size.across) { inside in
            // A finger covers more than the ring is wide.
            let id = chartPart(at: inside, segments.map(\.ring), size: size.across, thickness: size.thickness, reach: touch ? 12 : 2)
            return parts.firstIndex { $0.id == id }
        }
    }
}

extension KozmosDonutChart where Total == EmptyView {
    /// All the parts together in the middle. See the other initializer for each
    /// parameter.
    public init(
        parts: [KozmosDonutPart], label: String, totalLabel: String = "", size: KozmosDonutSize = .md,
        valueLabel: String = "Value", shareLabel: String = "Share", summary: String? = nil, view: KozmosChartView = .chart,
        stepLabel: String? = nil, emptyLabel: String = "No data", locale: Locale? = nil, formatValue: ((Double) -> String)? = nil
    ) {
        self.init(
            parts, label, totalLabel, size, valueLabel, shareLabel, summary, view, stepLabel, emptyLabel, locale, formatValue, total: nil
        )
    }

    /// A part being read from the start, so a test can draw it without a finger.
    init(parts: [KozmosDonutPart], label: String, totalLabel: String = "", size: KozmosDonutSize = .md, locale: Locale? = nil, reading: Int) {
        self.init(
            parts, label, totalLabel, size, "Value", "Share", nil, .chart, nil, "No data", locale, nil, total: nil,
            reading: ChartReading(step: reading, isOpen: true)
        )
    }
}

/// Where the ring and the parts' names last were, from the donut's start and top.
final class DonutPlaces {
    var ring: CGRect = .zero
    var rows: [CGRect] = []
    var width: CGFloat = 0

    /// The part a point is on, by its name or on the ring. `on` is asked in the
    /// ring's own measure, `across` wide.
    func part(at point: CGPoint, isTurned: Bool, across: Double, _ on: (CGPoint) -> Int?) -> Int? {
        let place = CGPoint(x: isTurned ? width - point.x : point.x, y: point.y)
        if let row = rows.firstIndex(where: { $0.contains(place) }) { return row }
        guard ring.width > 0 else { return nil }
        // The ring turns one way whichever way the page is read.
        let left = isTurned ? width - ring.maxX : ring.minX
        let by = across / ring.width
        return on(CGPoint(x: (point.x - left) * by, y: (point.y - ring.minY) * by))
    }
}

/// The ring, first, with its parts' names beside it; or under it where they have
/// less room than a ring.
private struct DonutFrame: Layout {
    let size: KozmosDonutSize
    let grown: CGFloat
    let places: DonutPlaces

    private struct Placed {
        var ring: CGRect
        var rows: [CGRect]
        var height: CGFloat
    }

    private func place(_ subviews: Subviews, _ width: CGFloat) -> Placed {
        let across = min(size.across * grown, width)
        let aside = 20 * grown
        let rows = subviews.dropFirst()
        let isBeside = rows.isEmpty || width - across - aside >= KozmosDonutSize.md.across * grown
        let room = isBeside ? max(0, width - across - aside) : width
        let heights = rows.map { $0.sizeThatFits(ProposedViewSize(width: room, height: nil)).height }
        let list = heights.reduce(0, +)
        let height = isBeside ? max(across, list) : across + 16 * grown + list
        var top = isBeside ? (height - list) / 2 : height - list
        let start = isBeside ? across + aside : 0
        let placed = heights.map { tall -> CGRect in
            defer { top += tall }
            return CGRect(x: start, y: top, width: room, height: tall)
        }
        return Placed(ring: CGRect(x: 0, y: isBeside ? (height - across) / 2 : 0, width: across, height: across), rows: placed, height: height)
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        // As wide as it may be, and 320 where nothing says.
        let width = proposal.width ?? 320
        return CGSize(width: width, height: place(subviews, min(width, 1e5)).height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let placed = place(subviews, bounds.width)
        places.ring = placed.ring
        places.rows = placed.rows
        places.width = bounds.width
        for (view, box) in zip(subviews, [placed.ring] + placed.rows) {
            view.place(at: CGPoint(x: bounds.minX + box.minX, y: bounds.minY + box.minY), proposal: ProposedViewSize(box.size))
        }
    }
}

/// The ring: its own arcs, since Swift Charts draws none before iOS 17.
private struct DonutRing: View {
    let segments: [ChartDonutSegment]
    let size: KozmosDonutSize
    let read: String?

    var body: some View {
        GeometryReader { room in
            let by = room.size.width / size.across
            ZStack {
                if segments.isEmpty { arc(from: 0, to: 1, by).stroke(KozmosColors.primitivesColorsBackground100, lineWidth: size.thickness * by) }
                ForEach(segments.indices, id: \.self) { at in
                    let segment = segments[at]
                    arc(from: segment.ring.from, to: segment.ring.to, by)
                        .stroke(segment.ink.color, lineWidth: size.thickness * by)
                        .opacity(read == nil || read == segment.ring.id ? 1 : 0.35)
                }
            }
        }
    }

    private func arc(from: Double, to: Double, _ by: Double) -> ChartArc { ChartArc(from: from, to: to, inset: size.thickness * by / 2) }
}

/// A part of a circle, in turns clockwise from its top.
struct ChartArc: Shape {
    let from: Double
    let to: Double
    let inset: CGFloat

    /// The ring turns one way whichever way the page is read.
    @available(iOS 17.0, macOS 14.0, *)
    var layoutDirectionBehavior: LayoutDirectionBehavior { .fixed }

    func path(in rect: CGRect) -> Path {
        var path = Path()
        path.addArc(
            center: CGPoint(x: rect.midX, y: rect.midY), radius: max(0, rect.width / 2 - inset),
            startAngle: .degrees(from * 360 - 90), endAngle: .degrees(to * 360 - 90), clockwise: false
        )
        return path
    }
}

/// The middle's number. A long one is set smaller, so it stays inside the ring.
private struct DonutWhole: View {
    let number: String

    var body: some View {
        ChartText(number, .number, number.count > 8 ? .small : number.count > 5 ? .donutLong : .donut, amount: true)
            .fixedSize()
    }
}

/// A part by name, with its sign before it and its amount at the end.
private struct DonutRow: View {
    let ink: ChartInk
    let name: String
    let amount: String
    let isRead: Bool
    @ChartGrown private var grown

    var body: some View {
        HStack(spacing: 8 * grown) {
            // Every name starts on one line, whichever sign is before it.
            ChartMark(ink: ink).frame(width: 16 * grown)
            ChartText(name, .plain, .small, lines: nil).frame(maxWidth: .infinity, alignment: .leading)
            ChartText(amount, .number, .small, amount: true).fixedSize()
        }
        .frame(minHeight: 32 * grown)
        .background {
            // 8 past the row on both sides.
            if isRead { RoundedRectangle(cornerRadius: 8 * grown).fill(KozmosColors.semanticsHoverFill).padding(.horizontal, -8 * grown) }
        }
    }
}
