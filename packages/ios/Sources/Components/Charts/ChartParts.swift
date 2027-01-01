import SwiftUI

extension ChartInk {
    /// What a mark is drawn in: a series's colour from the order, a state's from its emotion.
    var color: Color {
        switch self {
        case let .order(colour):
            switch colour {
            case .blue: return KozmosColors.semanticsDataBlue
            case .orange: return KozmosColors.semanticsDataOrange
            case .teal: return KozmosColors.semanticsDataTeal
            case .yellow: return KozmosColors.semanticsDataYellow
            case .purple: return KozmosColors.semanticsDataPurple
            case .red: return KozmosColors.semanticsDataRed
            }
        case let .tone(tone):
            switch tone {
            case .themed: return KozmosColors.primitivesColorsTheme600
            case .success: return KozmosColors.primitivesColorsEmotionalSuccess600
            case .alert: return KozmosColors.primitivesColorsEmotionalAlert600
            case .danger: return KozmosColors.primitivesColorsEmotionalDanger600
            case .informative: return KozmosColors.primitivesColorsEmotionalInfo600
            case .neutral: return KozmosColors.primitivesColorsForeground500
            }
        case .rest: return KozmosColors.primitivesColorsForeground500
        }
    }

    /// A state's sign, or nil for a colour that is no state.
    var glyph: [[CGPoint]]? {
        if case let .tone(tone) = self { return tone.chartGlyph }
        return nil
    }
}

/// How far a length that stands by words has grown with them, as the web's rem:
/// 1 at the default text size.
@propertyWrapper
struct ChartGrown: DynamicProperty {
    // A hundred, since a scaled length is rounded to a pixel.
    @ScaledMetric(relativeTo: .caption) private var hundred: CGFloat = 100

    var wrappedValue: CGFloat { hundred / 100 }
}

/// A chart's words, whose figures are as wide as one another, so they stand in
/// columns.
struct ChartText: View {
    enum Kind {
        /// Names and round numbers: muted.
        case words
        /// A value: in the ink, and heavier.
        case number
        /// A table's cells and a donut's parts: in the ink.
        case plain
    }

    let words: String
    var kind = Kind.words
    var step = KozmosTextStep.caption
    /// A number on its own: its minus stays before it, whichever way the page
    /// is read.
    var amount = false
    var lines: Int? = 1

    init(_ words: String, _ kind: Kind = .words, _ step: KozmosTextStep = .caption, amount: Bool = false, lines: Int? = 1) {
        self.words = words
        self.kind = kind
        self.step = step
        self.amount = amount
        self.lines = lines
    }

    var body: some View {
        // Set apart from the line it is in, which goes left to right unless its
        // own first letter says otherwise.
        Text(verbatim: amount ? "\u{2068}\(words)\u{2069}" : words)
            .monospacedDigit()
            .kozmosFont(step, weight: kind == .number ? .semibold : .regular)
            .foregroundColor(kind == .words ? KozmosColors.primitivesColorsForeground400 : KozmosInk.default)
            .lineLimit(lines)
    }
}

enum ChartMarkShape {
    case box, line
}

/// A series's sign in the legend and in what a step says: its colour, and a
/// state's glyph on it.
struct ChartMark: View {
    let ink: ChartInk
    var shape = ChartMarkShape.box
    @ChartGrown private var grown

    /// The room of a mark: 10 square, 12 of line, or a state's 16.
    static func size(_ ink: ChartInk, _ shape: ChartMarkShape) -> CGSize {
        if ink.glyph != nil { return CGSize(width: 16, height: 16) }
        return shape == .line ? CGSize(width: 12, height: 3) : CGSize(width: 10, height: 10)
    }

    var body: some View {
        let size = Self.size(ink, shape)
        Group {
            if let glyph = ink.glyph {
                Circle().fill(ink.color).overlay {
                    // Black in both themes: the token's own pair is amber's.
                    ChartStrokes(lines: glyph, across: 16)
                        .stroke(KozmosColors.semanticsEmotionAlertOnfill, style: StrokeStyle(lineWidth: 1.5 * grown, lineCap: .round, lineJoin: .round))
                }
            } else {
                RoundedRectangle(cornerRadius: 3 * grown).fill(ink.color)
            }
        }
        .frame(width: size.width * grown, height: size.height * grown)
    }
}

/// Lines through points of a square `across` wide.
struct ChartStrokes: Shape {
    let lines: [[CGPoint]]
    let across: CGFloat

    /// A sign is not turned over right to left.
    @available(iOS 17.0, macOS 14.0, *)
    var layoutDirectionBehavior: LayoutDirectionBehavior { .fixed }

    func path(in rect: CGRect) -> Path {
        var path = Path()
        for line in lines { path.addLines(line) }
        return path.applying(CGAffineTransform(translationX: rect.minX, y: rect.minY).scaledBy(x: rect.width / across, y: rect.height / across))
    }
}

/// The series by name, under the plot. Every step says them, so VoiceOver does
/// not meet them here.
struct ChartLegend: View {
    let items: [(name: String, ink: ChartInk)]
    let shape: ChartMarkShape
    @ChartGrown private var grown

    var body: some View {
        FlowLayout(spacing: 16 * grown, lineSpacing: 4 * grown) {
            ForEach(items.indices, id: \.self) { at in
                HStack(spacing: 6 * grown) {
                    ChartMark(ink: items[at].ink, shape: shape)
                    ChartText(items[at].name, lines: nil)
                }
            }
        }
        .padding(.top, 12 * grown)
        .accessibilityHidden(true)
    }
}

/// What stands in place of a chart, or of its table, with nothing in it.
struct ChartEmpty: View {
    let label: String
    let words: String
    var height: CGFloat = 0

    var body: some View {
        Text(words)
            .kozmosFont(.small)
            .foregroundColor(KozmosColors.primitivesColorsForeground400)
            .multilineTextAlignment(.center)
            .frame(maxWidth: .infinity, minHeight: height)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("\(label): \(words)")
    }
}

/// A chart's numbers by step, or by part: what its table lists.
struct ChartRow {
    let name: String
    let values: [String]
}

/// The same numbers as a table: names at the start, numbers at the end, a line
/// under each row. VoiceOver meets a row at a time, each number with its
/// column's name. Narrower than its words, it scrolls sideways.
struct ChartTable: View {
    let label: String
    let stepLabel: String?
    let columns: [String]
    let rows: [ChartRow]
    @ChartGrown private var grown

    var body: some View {
        ViewThatFits(in: .horizontal) {
            table
            ScrollView(.horizontal) { table }
        }
        .kozmosNamedRegion(label)
    }

    private var table: some View {
        ChartTableLayout(columns: columns.count + 1, gap: 16 * grown, least: 32 * grown, room: 4 * grown) {
            cells(ChartRow(name: stepLabel ?? "", values: columns), head: true)
            ForEach(rows.indices, id: \.self) { cells(rows[$0], head: false) }
        }
    }

    /// A row's cells, then its line, which is what VoiceOver meets of it.
    @ViewBuilder
    private func cells(_ row: ChartRow, head: Bool) -> some View {
        ForEach(0...columns.count, id: \.self) { at in
            let words = at == 0 ? row.name : row.values[at - 1]
            ChartText(words, head ? .words : .plain, head ? .caption : .small, amount: at > 0 && !head)
                .accessibilityHidden(true)
        }
        Color.clear
            .overlay(alignment: .bottom) { Rectangle().fill(KozmosColors.semanticsBorderSubtle).frame(height: 1) }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(said(row))
            .accessibilityHidden(head)
    }

    private func said(_ row: ChartRow) -> String {
        guard row.values.count > 1 else { return "\(row.name): " + row.values.joined() }
        return "\(row.name): " + zip(columns, row.values).map { "\($0) \($1)" }.joined(separator: ", ")
    }
}

/// Cells row by row, and each row's line after them. A column is as wide as the
/// widest in it, and what is over is shared by how wide each is, as a page's
/// table is.
private struct ChartTableLayout: Layout {
    let columns: Int
    /// Clear before a number.
    let gap: CGFloat
    /// The lowest a row is.
    let least: CGFloat
    /// Over and under a row's words.
    let room: CGFloat

    private struct Measured {
        var widths: [CGFloat]
        var heights: [CGFloat]
        var sizes: [[CGSize]]
        var total: CGFloat { widths.reduce(0, +) }
    }

    private func measure(_ subviews: Subviews) -> Measured {
        let rows = stride(from: 0, to: subviews.count, by: columns + 1)
        let sizes = rows.map { row in (0..<columns).map { subviews[row + $0].sizeThatFits(.unspecified) } }
        let widths = (0..<columns).map { column in (sizes.map { $0[column].width }.max() ?? 0) + (column == 0 ? 0 : gap) }
        let heights = sizes.map { max(least, ($0.map(\.height).max() ?? 0) + 2 * room) }
        return Measured(widths: widths, heights: heights, sizes: sizes)
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let of = measure(subviews)
        return CGSize(width: max(of.total, proposal.width ?? 0), height: of.heights.reduce(0, +))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let of = measure(subviews)
        let over = max(0, bounds.width - of.total) / max(1, of.total)
        var ends: [CGFloat] = []
        for width in of.widths { ends.append((ends.last ?? 0) + width * (1 + over)) }
        var top = bounds.minY
        for (row, height) in of.heights.enumerated() {
            let first = row * (columns + 1)
            for column in 0..<columns {
                let size = of.sizes[row][column]
                let x = column == 0 ? 0 : ends[column] - size.width
                subviews[first + column].place(at: CGPoint(x: bounds.minX + x, y: top + (height - size.height) / 2), proposal: ProposedViewSize(size))
            }
            subviews[first + columns].place(at: CGPoint(x: bounds.minX, y: top), proposal: ProposedViewSize(width: bounds.width, height: height))
            top += height
        }
    }
}

/// Its name, then the chart in a sentence.
func chartSaid(_ label: String, _ summary: String) -> String {
    summary.trimmingCharacters(in: .whitespaces).isEmpty ? label : "\(label). \(summary)"
}
