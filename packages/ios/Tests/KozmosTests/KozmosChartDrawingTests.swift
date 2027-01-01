import SwiftUI
import XCTest
@testable import Kozmos

/// What the charts draw, held to the web's own measures: where bars, lines and
/// rings stand, and what reading a step adds (GAP-038). A chart is 300 wide.
@MainActor
final class KozmosChartDrawingTests: XCTestCase {
    private typealias Samples = ChartSamples
    private let theme = KozmosColors.primitivesColorsTheme600
    private let orange = KozmosColors.semanticsDataOrange
    private let success = KozmosColors.primitivesColorsEmotionalSuccess600
    private let alert = KozmosColors.primitivesColorsEmotionalAlert600
    private let line = KozmosColors.semanticsBorderSubtle
    private let band = KozmosColors.semanticsHoverFill

    private func near(_ what: String, _ expected: CGFloat, _ actual: CGFloat, by: CGFloat = 0.6, file: StaticString = #filePath, line: UInt = #line) {
        XCTAssertEqual(actual, expected, accuracy: by, what, file: file, line: line)
    }

    private func rect(_ left: CGFloat, _ top: CGFloat, _ right: CGFloat, _ bottom: CGFloat) -> CGRect {
        CGRect(x: left, y: top, width: right - left, height: bottom - top)
    }

    private var week: some View { KozmosBarChart(data: Samples.week, series: Samples.visits, label: "Visits") }

    /// A plot with one of its steps being read.
    private func reading(_ step: Int, _ kind: PlotModel.Kind = .up, _ data: [KozmosChartPoint] = Samples.week, _ series: [KozmosChartSeries] = Samples.visits, format: ChartFormat? = nil) -> some View {
        PlotChart(
            model: PlotModel(kind: kind, data: data, series: series, height: nil),
            words: .init(label: "Visits", summary: nil, view: .chart, stepLabel: nil, emptyLabel: "", locale: nil, format: format),
            reading: ChartReading(step: step, isOpen: true)
        )
    }

    func testABarStandsOnZeroAsHighAsItsValue() throws {
        let drawn = try ChartDrawing(week)
        let bars = try drawn.box(theme)
        // 22 over the plot for its number, then 160 up to 1,500.
        near("the highest", 22 + 160 * (1 - 1260 / 1500), bars.minY)
        near("all of them on zero", 22 + 160, bars.maxY)
        let last = try drawn.box(theme, in: rect(262, 0, 300, 200))
        near("the last", 22 + 160 * (1 - 410 / 1500), last.minY)
        near("no thicker than 24", 24, last.width)
        let zero = try drawn.box(line, in: rect(200, 178, 300, 190))
        near("zero's line under them", 182, zero.midY)
        near("to the chart's end", 300, zero.maxX)
        near("8 and a line of names under it", 22 + 160 + 8 + 16, drawn.size.height)
    }

    /// 1,400 stands on the line of 1,500, at the top of the plot.
    func testAGridlineStopsBesideABarsNumber() throws {
        for rightToLeft in [false, true] {
            let drawn = try ChartDrawing(KozmosBarChart(data: Samples.close, series: Samples.visits, label: "Visits"), rightToLeft: rightToLeft)
            let number = try drawn.ink(in: rect(60, 12, 240, 29))
            func clear(_ x: CGFloat) -> Bool { drawn.hex(x, 22) == "#FFFFFF" }
            XCTAssertTrue(clear(number.minX - 2) && clear(number.maxX + 2), "rtl \(rightToLeft): clear on both sides of \(number)")
            XCTAssertFalse(clear(number.minX - 8) || clear(number.maxX + 8), "rtl \(rightToLeft): and there again past that")
        }
    }

    func testALyingBarStartsAtTheLineAndEndsAtItsNumber() throws {
        let drawn = try ChartDrawing(KozmosBarChart(data: Samples.week, series: Samples.visits, label: "Visits", direction: .along))
        let first = try drawn.box(theme, in: rect(0, 0, 300, 34))
        near("20 thick in a row of 34", 7, first.minY)
        near("and to its foot", 27, first.maxY)
        let longest = try drawn.box(theme, in: rect(0, 34 * 4, 300, 34 * 5))
        near("from one line", first.minX, longest.minX)
        near("as long as its value", 820 / 1260, first.width / longest.width, by: 0.01)
        near("its number 6 past it", 6, try drawn.ink(in: rect(first.maxX + 1, 0, 300, 34)).minX - first.maxX, by: 1.5)
        XCTAssertLessThanOrEqual(try drawn.ink(in: rect(longest.maxX + 1, 34 * 4, 340, 34 * 5)).maxX, 300, "and inside the chart")
        let axis = try drawn.box(line, in: rect(0, 0, 300, 34 * 7))
        near("their line down every row", 34 * 7, axis.height)
        near("over their square ends", first.minX, axis.maxX, by: 1)
    }

    #if os(iOS)
    /// At the largest text size "Gate A", "Gate B" and "Gate C" are still three
    /// names, not "Gat…" three times. (A Mac's text has one size.)
    func testTheNamesOfRowsAreWholeAtTheLargestTextSize() throws {
        let gates = Array(Samples.jobs.prefix(3))
        let drawn = try ChartDrawing(
            KozmosBarChart(data: gates, series: [KozmosChartSeries(id: Samples.states[0].id, label: "On time")], label: "Jobs", direction: .along)
                .environment(\.dynamicTypeSize, .accessibility5),
            width: 336
        )
        let row = drawn.size.height / 3
        for (at, gate) in gates.enumerated() {
            let bar = try drawn.box(theme, in: rect(0, row * CGFloat(at), 336, row * CGFloat(at + 1)))
            let name = try drawn.ink(in: rect(-20, row * CGFloat(at), bar.minX - 2, row * CGFloat(at + 1)))
            let whole = try ChartDrawing(ChartText(gate.label).environment(\.dynamicTypeSize, .accessibility5), width: 336).ink(in: rect(0, 0, 336, 60))
            near(gate.label, whole.width, name.width, by: 1)
            XCTAssertGreaterThan(bar.width, 40, "and its bar still has room")
        }
    }
    #endif

    func testABarIsRoundAtItsEndAndSquareAtZero() throws {
        let up = try ChartDrawing(week)
        let last = try up.box(theme, in: rect(262, 0, 300, 200))
        let blue = try ChartDrawing.hex(theme)
        XCTAssertNotEqual(up.hex(last.minX + 0.25, last.minY + 0.25), blue, "round at its top")
        XCTAssertEqual(up.hex(last.minX + 0.25, last.maxY - 2), blue, "square on zero")
        let under = try ChartDrawing(KozmosBarChart(data: Samples.change, series: Samples.visits, label: "Change"))
        // Thursday, 19 under zero: the fourth of five.
        let hung = try under.box(theme, in: rect(200, 110, 245, 200))
        XCTAssertNotEqual(under.hex(hung.minX + 0.25, hung.maxY - 0.75), blue, "one that hangs is round at its foot")
    }

    func testALineGoesThroughItsValues() throws {
        let drawn = try ChartDrawing(KozmosLineChart(data: Samples.months, series: Samples.years, label: "Visits", formatValue: Samples.thousands))
        // 8 over the plot; its axis goes to 80.
        func y(_ value: CGFloat) -> CGFloat { 8 + 160 * (1 - value / 80) }
        let blue = KozmosColors.semanticsDataBlue
        let last = try drawn.run(orange, 293, y(45), down: true)
        near("December of last year", y(45), (last.lowerBound + last.upperBound) / 2)
        let this = try drawn.box(blue, in: rect(280, 0, 300, 100))
        near("6 in from the plot's end", 294, this.maxX, by: 1.2)
        near("at its highest", y(78), this.minY, by: 1.2)
        near("a line 2 thick", 2, last.upperBound - last.lowerBound, by: 0.8)
        // The legend: 12 under the names, a short line before each.
        let key = try drawn.box(orange, in: rect(0, 200, 300, drawn.size.height))
        near("a line of the legend's", 3, key.height, by: 1)
    }

    /// The middle of a ring's track, part of the way round from its top.
    private func ring(_ part: CGFloat) -> CGPoint {
        CGPoint(x: 72 + 62 * sin(part * 2 * .pi), y: 72 - 62 * cos(part * 2 * .pi))
    }

    func testARingGoesRoundFromItsTopByShareAndFadesWhatIsNotRead() throws {
        func on(_ drawn: ChartDrawing, _ part: CGFloat) -> String { drawn.hex(ring(part).x, ring(part).y) }
        let (green, amber) = (try ChartDrawing.hex(success), try ChartDrawing.hex(alert))
        let rest = try ChartDrawing(KozmosDonutChart(parts: Samples.levels, label: "Levels", totalLabel: "levels"))
        XCTAssertEqual([0.02, 0.53, 0.57, 0.73].map { on(rest, $0) }, [green, green, amber, amber], "eleven of twenty, then four")
        let first = try rest.box(success, in: rect(72, 0, 160, 144))
        near("to its edge", 144, first.maxX)
        near("from its top", 0, first.minY)
        near("20 wide", 124, try rest.box(success, in: rect(100, 71, 160, 73)).minX)

        let read = try ChartDrawing(KozmosDonutChart(parts: Samples.levels, label: "Levels", totalLabel: "levels", reading: 1))
        XCTAssertEqual(on(read, 0.65), amber, "the part read is as it was")
        XCTAssertEqual(on(read, 0.3), try ChartDrawing.hex(success.opacity(0.35)), "the others at 35 %")
        // Its name's row, the second of 32 under the ring, 8 past it on both sides.
        let row = try read.run(band, 150, 160 + 48, down: true)
        near("a row of 32", 160 + 32, row.lowerBound)
        near("to its foot", 160 + 64, row.upperBound)
        near("8 past its start", -8, try read.run(band, -4, 160 + 48).lowerBound)
        near("and its end", 308, try read.run(band, 304, 160 + 48).upperBound)
    }

    func testAStepBeingReadHasABandBehindItAndItsWordsBesideIt() throws {
        let drawn = try ChartDrawing(reading(1))
        // The second bar: between its band's edges, which are higher than it.
        let (across, high) = (try drawn.run(band, 95, 40), try drawn.run(band, 95, 40, down: true))
        let bar = try drawn.run(theme, 95, 170)
        near("the band is round its bar", (bar.lowerBound + bar.upperBound) / 2, (across.lowerBound + across.upperBound) / 2)
        XCTAssertGreaterThan(across.upperBound - across.lowerBound, bar.upperBound - bar.lowerBound + 4, "wider than it")
        near("from the plot's top", 22, high.lowerBound, by: 1)
        near("the tip is 8 past the band", across.upperBound + 8, try drawn.meets(line, from: across.upperBound + 1, 45), by: 1)

        let later = try ChartDrawing(reading(4))
        let before = try later.run(band, 210, 30).lowerBound
        near("past the middle it is before it", before - 8, try later.meets(line, from: before - 1, 45, back: true), by: 1)

        let turned = try ChartDrawing(reading(1), rightToLeft: true)
        let mirrored = try turned.run(band, 300 - 95, 40)
        near("right to left all is turned over", 300 - across.upperBound, mirrored.lowerBound, by: 1)
        near("and the tip on the other side", mirrored.lowerBound - 8, try turned.meets(line, from: mirrored.lowerBound - 1, 45, back: true), by: 1)
    }

    /// The tip of a lying bar opens down over the names of what each colour is.
    func testTheTipStandsOverTheLegend() throws {
        func draw(_ step: Int?) throws -> ChartDrawing {
            try ChartDrawing(PlotChart(
                model: PlotModel(kind: .along, data: Samples.jobs, series: Samples.states, height: nil, total: "Total"),
                words: .init(label: "Jobs", summary: nil, view: .chart, stepLabel: nil, emptyLabel: "", locale: nil, format: nil),
                reading: ChartReading(step: step ?? 0, isOpen: step != nil)
            ))
        }
        let legend = rect(0, 34 * 4 + 12, 300, 34 * 4 + 28)
        let closed = try draw(nil), open = try draw(1)
        // The legend's second sign, which the tip of the second row covers.
        let sign = try closed.box(alert, in: legend)
        XCTAssertNotEqual(open.hex(sign.minX + 2, sign.midY), closed.hex(sign.minX + 2, sign.midY), "the tip is over it")
        XCTAssertEqual(open.hex(sign.minX + 2, sign.midY), "#FFFFFF")
    }

    func testALinesStepHasALineAndADotOnEach() throws {
        let drawn = try ChartDrawing(reading(11, .line, Samples.months, Samples.years, format: Samples.thousands))
        let upright = try drawn.box(KozmosColors.primitivesColorsForeground500, in: rect(285, 100, 300, 170))
        near("a line down the plot", 168, upright.maxY, by: 1)
        near("one wide", 1, upright.width)
        let value = 8 + 160 * (1 - 45.0 / 80)
        let dot = try drawn.run(orange, 294, value, down: true)
        near("8 of colour", 8, dot.upperBound - dot.lowerBound, by: 1)
        near("at its value", value, (dot.lowerBound + dot.upperBound) / 2)
        XCTAssertEqual(drawn.hex(294, dot.lowerBound - 1.2), "#FFFFFF", "a ring of the surface round it")
    }
}
