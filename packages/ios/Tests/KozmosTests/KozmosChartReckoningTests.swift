import XCTest
@testable import Kozmos

/// The charts reckon as the web's do (GAP-038): an axis, a bar's outline, a
/// line, a ring and what each step says are read beside what React's core
/// answered, place for place and word for word, from the one file all three
/// platforms read.
final class KozmosChartReckoningTests: XCTestCase {
    private typealias Row = ChartFixture.Row
    private let english = ChartWords.numbers(in: Locale(identifier: "en_US"))

    private func same(_ what: String, _ expected: Any?, _ actual: Any?, line: UInt = #line) {
        let difference = ChartFixture.difference(expected, actual)
        XCTAssertNil(difference, "\(what)\(difference ?? "")", line: line)
    }

    private func read(_ axis: ChartAxis) -> Row { ["min": axis.min, "max": axis.max, "ticks": axis.ticks] }

    private func domain(_ row: Row) -> ClosedRange<Double>? {
        let ends = row.numbers("domain")
        return ends.count == 2 ? ends[0]...ends[1] : nil
    }

    func testAnAxisStartsEndsAndIsCutWhereTheWebsIs() {
        let axes = ChartFixture.rows("axes")
        for row in axes {
            let values = (row["values"] as? [Any] ?? []).map { ($0 as? NSNumber)?.doubleValue }
            let axis = chartAxis(values, parts: row.maybe("parts").map { Int($0) } ?? 4, domain: domain(row))
            same("the axis of \(values)", row["axis"], read(axis))
        }
        XCTAssertEqual(axes.count, 12)
    }

    func testBarsAndPointsStandWhereTheWebsDo() {
        let bands = ChartFixture.rows("bands")
        for row in bands {
            let of = ChartBands(steps: row.whole("steps"), length: row.number("length"), beside: row.whole("beside"))
            same("bands", row["bands"], ["centres": of.centres, "offsets": of.offsets, "thickness": of.thickness, "group": of.group, "slot": of.slot] as Row)
        }
        for row in ChartFixture.rows("points") {
            same("points", row["places"], chartPointPlaces(steps: row.whole("steps"), length: row.number("length")))
        }
        let nearest = ChartFixture.rows("nearest")
        for row in nearest {
            let step = chartNearestStep(row.number("at"), row.numbers("places"))
            XCTAssertEqual(row.whole("step"), step ?? -1, "\(row)")
        }
        XCTAssertNil(chartNearestStep(10, []))
        XCTAssertEqual([bands.count, nearest.count], [3, 5])
    }

    // MARK: What the web writes as a path

    /// A bar's outline in the web's words, from its box, its end and that end's corner.
    private func path(_ bar: CGRect, _ end: ChartBarEnd) -> String {
        let n = ChartFixture.path as (Double) -> String
        let c = end.corner(of: bar.size)
        let (x, y, right, bottom) = (bar.minX, bar.minY, bar.maxX, bar.maxY)
        guard c > 0 else { return "M\(n(x)),\(n(y))H\(n(right))V\(n(bottom))H\(n(x))Z" }
        func turn(_ toX: Double, _ toY: Double) -> String { "A\(n(c)),\(n(c)) 0 0 1 \(n(toX)),\(n(toY))" }
        switch end {
        case .top: return "M\(n(x)),\(n(bottom))V\(n(y + c))\(turn(x + c, y))H\(n(right - c))\(turn(right, y + c))V\(n(bottom))Z"
        case .bottom: return "M\(n(right)),\(n(y))V\(n(bottom - c))\(turn(right - c, bottom))H\(n(x + c))\(turn(x, bottom - c))V\(n(y))Z"
        case .left: return "M\(n(right)),\(n(bottom))H\(n(x + c))\(turn(x, bottom - c))V\(n(y + c))\(turn(x + c, y))H\(n(right))Z"
        default: return "M\(n(x)),\(n(y))H\(n(right - c))\(turn(right, y + c))V\(n(bottom - c))\(turn(right - c, bottom))H\(n(x))Z"
        }
    }

    private func through(_ run: [CGPoint]) -> String {
        run.enumerated().map { ($0.offset == 0 ? "M" : "L") + ChartFixture.path($0.element) }.joined()
    }

    private func read(_ mark: ChartPlotMark) -> Row {
        let n = ChartFixture.path as (Double) -> String
        let (kind, path): (String, String)
        switch mark.shape {
        case let .bar(rect, end): (kind, path) = ("bar", self.path(rect, end))
        case let .line(runs): (kind, path) = ("line", runs.map(through).joined())
        case let .area(runs, baseline):
            let washes = runs.map { through($0) + "L\(n($0[$0.count - 1].x)),\(n(baseline))L\(n($0[0].x)),\(n(baseline))Z" }
            (kind, path) = ("area", washes.joined())
        case let .dots(points):
            let dots = points.map { dot -> String in
                let top = ChartFixture.path(CGPoint(x: dot.x, y: dot.y - 4))
                let foot = ChartFixture.path(CGPoint(x: dot.x, y: dot.y + 4))
                return "M\(top)A4,4 0 0 1 \(foot)A4,4 0 0 1 \(top)"
            }
            (kind, path) = ("dot", dots.joined())
        }
        return ["id": mark.id, "ink": ChartFixture.ink(mark.ink), "kind": kind, "path": path]
    }

    /// An arc's ends on the ring's middle, as the web strokes it.
    private func path(_ segment: ChartRingSegment, middle: Double, radius: Double) -> String {
        func at(_ turn: Double) -> String {
            let angle = turn * 2 * .pi
            return ChartFixture.path(CGPoint(x: middle + radius * sin(angle), y: middle - radius * cos(angle)))
        }
        let round = ChartFixture.path(radius)
        guard segment.to - segment.from < 1 else {
            return "M\(at(0))A\(round),\(round) 0 0 1 \(at(0.5))A\(round),\(round) 0 0 1 \(at(0))"
        }
        return "M\(at(segment.from))A\(round),\(round) 0 \(segment.to - segment.from > 0.5 ? 1 : 0) 1 \(at(segment.to))"
    }

    func testABarIsRoundOnTheSideItsValueIsOn() {
        let ends: [String: ChartBarEnd] = ["top": .top, "bottom": .bottom, "left": .left, "right": .right, "none": .none]
        let bars = ChartFixture.rows("bars")
        for row in bars {
            guard let end = ends[row.words("end")] else { XCTFail("no such end: \(row)"); continue }
            XCTAssertEqual(row.words("path"), path(CGRect(x: 10, y: 20, width: 24, height: 80), end))
        }
        XCTAssertEqual(bars.count, ChartBarEnd.allCases.count)
    }

    func testABarInPartsGrowsBothWaysFromZero() {
        let stacks = ChartFixture.rows("stacks")
        for row in stacks {
            let values = row.row("values")
            let parts = chartStack(["a", "b", "c"]) { values.maybe($0) }
            let axis = chartAxis(parts.map(\.to))
            same("the axis of \(values)", row["axis"], read(axis))
            let drawn = ChartDrawnPart.parts(parts) { axis.place($0, from: 200, to: 0) }
            same("the parts of \(values)", row["parts"], drawn.map { one -> Row in
                ["id": one.part.id, "from": one.part.from, "to": one.part.to, "end": one.part.end, "start": one.start, "length": one.length]
            })
        }
        XCTAssertEqual(stacks.count, 3)
    }

    private func read(_ segment: ChartRingSegment) -> Row {
        ["id": segment.id, "share": segment.share, "from": segment.from, "to": segment.to]
    }

    func testARingTurnsAsTheWebsDoes() {
        let rings = ChartFixture.rows("rings")
        for row in rings {
            let values = row.numbers("values")
            let segments = chartRing(values.enumerated().map { ("\($0.offset)", $0.element) }, around: row.number("around"))
            same("the ring of \(values)", row["segments"], segments.map(read))
            same("the arcs of \(values)", row["arcs"], segments.map { path($0, middle: 76, radius: 62) })
        }
        XCTAssertEqual(rings.count, 6)
    }

    func testSeriesTakeTheWebsColoursAndStatesTheirGlyphs() {
        let colours = ChartFixture.rows("colours")
        for row in colours {
            let inks = chartInks(row.rows("series").map(\.series.coloured))
            same("the inks of \(row.rows("series"))", row["inks"], inks.map(ChartFixture.ink))
        }
        XCTAssertEqual(colours.count, 7)

        let glyphs = ChartFixture.tones.compactMapValues { tone in
            tone.chartGlyph?.map { line -> String in
                // The web's shortest way to say it: along, up or to.
                func n(_ value: Double) -> String { value == value.rounded() ? "\(Int(value))" : "\(value)" }
                var said = "M\(n(line[0].x)) \(n(line[0].y))"
                for (from, to) in zip(line, line.dropFirst()) {
                    if from.x == to.x { said += "V\(n(to.y))" } else if from.y == to.y { said += "H\(n(to.x))" } else { said += "L\(n(to.x)) \(n(to.y))" }
                }
                return said
            }.joined()
        }
        same("glyphs", ChartFixture.all["glyphs"], glyphs as Row)
    }

    func testAWholePlotIsTheWebsPlaceForPlaceAndWordForWord() {
        let plots = ChartFixture.rows("plots")
        for (at, row) in plots.enumerated() {
            let what = "plot \(at)"
            let data = row.rows("data").map(\.point), series = row.rows("series").map(\.series)
            let width = row.number("width"), height = row.number("height")
            let bars = row.words("chart") == "bar"
            let layout: KozmosBarLayout = row.words("layout") == "beside" ? .beside : .parts
            let plot = bars
                ? ChartPlot.bars(data, series, width: width, height: height, direction: row.words("direction") == "along" ? .along : .up, layout: layout)
                : ChartPlot.lines(data, series, width: width, height: height, area: row["area"] as? Bool ?? false, domain: domain(row))
            var read: Row = [
                "axis": self.read(plot.axis),
                "ticks": plot.ticks.map { ["value": $0.value, "at": $0.at] as Row },
                "baseline": plot.baseline, "centres": plot.centres, "slot": plot.slot, "band": plot.band,
                "marks": plot.marks.map(self.read) as [Row],
            ]
            if bars {
                read["totals"] = plot.totals.map { total -> Row in
                    ["key": total.key, "value": total.value ?? NSNull(), "centre": total.centre, "end": total.end, "under": total.under]
                }
            } else {
                read["points"] = plot.points.map { line in line.map { point -> Any in point.map { [Double($0.x), Double($0.y)] } ?? NSNull() } }
            }
            same(what, row["plot"], read)

            let words = row.row("words")
            XCTAssertEqual(words.words("summary"), ChartWords.summary(data, series, english), "\(what) in a sentence")
            let total = bars && layout == .parts && series.count > 1 ? "Total" : nil
            XCTAssertEqual(words["steps"] as? [String], data.map { ChartWords.step($0, series, english, total: total) }, "\(what) step by step")
        }
        XCTAssertEqual(plots.count, 11)
    }

    func testADonutsPartIsTheOneUnderTheFinger() {
        let donuts = ChartFixture.rows("donuts")
        for row in donuts {
            let size = row.number("size"), thickness = row.number("thickness")
            let segments = ChartDonutSegment.all(row.rows("parts").map(\.part), size: size, thickness: thickness)
            same("its segments", row["segments"], segments.map { segment -> Row in
                let arc = path(segment.ring, middle: size / 2, radius: (size - thickness) / 2)
                return read(segment.ring).merging(["ink": ChartFixture.ink(segment.ink), "path": arc]) { $1 }
            })
            for probe in row.rows("at") {
                let point = CGPoint(x: probe.number("x"), y: probe.number("y"))
                let part = chartPart(at: point, segments.map(\.ring), size: size, thickness: thickness, reach: probe.number("reach"))
                XCTAssertEqual(probe["part"] as? String, part, "the part at \(probe)")
            }
        }
        XCTAssertEqual(donuts.count, 3)
    }

    func testTheNamesThatFitAreTheWebs() {
        let names = ChartFixture.rows("names")
        for row in names {
            let placed = chartPlacedNames(
                widths: row.numbers("widths"), centres: row.numbers("centres"), length: row.number("length"), before: row.number("before")
            )
            same("names", row["placed"], placed.map { ["step": $0.step, "centre": $0.centre] as Row })
        }
        XCTAssertEqual(names.count, 5)
    }

    func testABarsNumberStandsWhereTheWebsDoes() {
        let rows = ChartFixture.rows("numbers")
        for row in rows {
            let placed = chartStandingNumber(
                centre: row.number("centre"), end: row.number("end"), under: row["under"] as? Bool == true,
                size: CGSize(width: row.number("width"), height: row.number("height")), length: row.number("length"), before: row.number("before")
            )
            same("numbers", row["placed"], [
                "centre": Double(placed.midX), "top": Double(placed.minY), "width": Double(placed.width), "height": Double(placed.height)
            ] as Row)
        }
        XCTAssertEqual(rows.count, 6)
    }

    func testAGridlineStopsBesideANumberAsTheWebsDoes() {
        let rows = ChartFixture.rows("lines")
        for row in rows {
            let number = CGRect(
                x: row.number("centre") - row.number("width") / 2, y: row.number("top"), width: row.number("width"), height: row.number("height")
            )
            let runs = chartLineRuns(at: row.number("at"), length: row.number("length"), number: number)
            same("lines", row["runs"], runs.map { ["start": $0.lowerBound, "end": $0.upperBound] as Row })
        }
        XCTAssertEqual(rows.count, 6)
    }

    func testTheArrowsGoWhereTheWebsDo() {
        let ways: [String: ChartStepDirection] = ["across": .across, "down": .down, "both": .both]
        let rows = ChartFixture.rows("keys")
        for row in rows {
            guard let along = ways[row.words("along")] else { XCTFail("no such way: \(row)"); continue }
            // "Enter" is no key of a chart's. Nothing chosen is -1 to the web.
            let at = row.whole("at")
            let step = ChartKey(rawValue: row.words("key"))?.step(
                from: at < 0 ? nil : at, of: row.whole("steps"), along: along, rightToLeft: row["rtl"] as? Bool ?? false
            )
            XCTAssertEqual(row.maybe("step").map { Int($0) }, step, "\(row)")
        }
        XCTAssertEqual(rows.count, 126)
    }

    func testAShareIsNeverNoneOrAllOfIt() {
        let shares = ChartFixture.rows("shares")
        for row in shares { XCTAssertEqual(row.words("words"), ChartWords.shares(in: Locale(identifier: "en_US"))(row.number("share"))) }
        XCTAssertEqual(shares.count, 6)
    }

    func testNumbersAreWrittenAsTheAppsLanguageDoes() {
        XCTAssertEqual(english(1260.5), "1,260.5")
        XCTAssertEqual(ChartWords.numbers(in: Locale(identifier: "de_DE"))(1260.5), "1.260,5")
        // Half goes up, as the web's Intl writes it.
        XCTAssertEqual(english(0.1245 + 0.0005), "0.125")
        XCTAssertEqual(english(2.0005), "2.001")
    }

    func testTheSmallPartsFoldIntoOne() {
        let parts = (1...8).map { KozmosDonutPart(id: "p\($0)", label: "Part \($0)", value: $0 == 3 ? 90 : Double($0)) }
        let folded = KozmosDonutPart.foldSmall(parts, into: KozmosDonutPart(id: "rest", label: "Everything else", value: 0))
        XCTAssertEqual(folded.map(\.id), ["p3", "p5", "p6", "p7", "p8", "rest"])
        XCTAssertEqual(folded.last?.value, 1 + 2 + 4)
        let few = KozmosDonutPart.foldSmall(parts, into: KozmosDonutPart(id: "rest", label: "", value: 0), most: 8)
        XCTAssertEqual(few, parts, "few enough are left as they are")
    }
}
