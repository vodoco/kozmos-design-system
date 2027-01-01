import SwiftUI
import XCTest
@testable import Kozmos

/// The legend of a chart on a map, as wide as it is given (GAP-038).
@MainActor
final class KozmosMapChartLegendTests: XCTestCase {
    private let colours = KozmosMapChartColours(in: .light)
    private let values = [
        KozmosMapChartValue(id: "a", label: "Gate A", value: 460), KozmosMapChartValue(id: "b", label: "Café", value: 180),
        KozmosMapChartValue(id: "c", label: "Desk", value: 0), KozmosMapChartValue(id: "d", label: "Store", value: nil),
    ]
    private var places: [KozmosMapChartPlace] {
        values.enumerated().map { KozmosMapChartPlace(id: $1.id, label: $1.label, at: KozmosLngLat(longitude: Double($0) / 1e4, latitude: 51), value: $1.value) }
    }
    private var steps: some View {
        KozmosMapChartLegend(
            chart: .spacesByValue(id: "visits", source: "map", idProperty: "fid", spaces: values, colours: colours, limits: [50, 100, 200, 400]),
            label: "Visits by space", stepLabel: "Space", valueLabel: "Visits"
        )
    }
    private var warmth: some View { KozmosMapChartLegend(chart: .heatmap(id: "heat", points: [], rows: values, colours: colours), label: "Warmth") }

    private func assert(_ box: CGRect, is x: CGFloat, _ y: CGFloat, _ width: CGFloat, _ height: CGFloat, by: CGFloat = 0.1, _ what: String, file: StaticString = #filePath, line: UInt = #line) {
        for (got, wanted) in [(box.minX, x), (box.minY, y), (box.width, width), (box.height, height)] {
            XCTAssertEqual(got, wanted, accuracy: by, "\(what): \(box)", file: file, line: line)
        }
    }

    func testTheStepsShareTheRoomAndAreAListWhereItIsNarrow() throws {
        let wide = try ChartDrawing(steps, width: 350)
        for (at, colour) in colours.ramp.enumerated() {
            let part: CGFloat = (350 - 8) / 5
            assert(try wide.box(colour), is: CGFloat(at) * (part + 2), 0, part, 8, by: 0.6, "a fifth of it, 2 between, 8 high")
        }
        assert(try wide.box(colours.empty, in: CGRect(x: 0, y: 34, width: 12, height: 20)), is: 0, 39, 10, 10, "the unmeasured under them: 8, 4, 16, 8, then 3 to a square of 10")

        // At 288 itself a list, as on the web.
        for width: CGFloat in [280, 288] {
            let narrow = try ChartDrawing(steps, width: width)
            for (at, colour) in colours.ramp.enumerated() {
                assert(try narrow.box(colour), is: 0, 3 + 24 * CGFloat(at), 10, 10, "a square of 10 in a line of 16, 8 apart")
            }
            assert(try narrow.box(colours.empty, in: CGRect(x: 0, y: 118, width: 12, height: 20)), is: 0, 3 + 24 * 5, 10, 10, "and the unmeasured after them")
        }
        XCTAssertEqual(try ChartDrawing(steps, width: 289).box(colours.ramp[0]).height, 8, accuracy: 0.1, "a scale past it")
    }

    func testRightToLeftTheLeastIsOnTheRight() throws {
        let turned = try ChartDrawing(steps, width: 350, rightToLeft: true)
        XCTAssertEqual(try turned.box(colours.ramp[0]).maxX, 350, accuracy: 0.1)
        XCTAssertEqual(try turned.box(colours.ramp[4]).minX, 0, accuracy: 0.1)
        XCTAssertLessThan(try ChartDrawing(warmth, width: 350).box(colours.ramp[0]).minX, 5, "the cool end first")
        XCTAssertGreaterThan(try ChartDrawing(warmth, width: 350, rightToLeft: true).box(colours.ramp[0]).maxX, 345, "and from the right")
    }

    func testCirclesAndFlowsAreTheSizeTheyAreOnTheMap() throws {
        let circles = try ChartDrawing(KozmosMapChartLegend(chart: .placesByValue(id: "places", places: places, colours: colours), label: "Visits by place"), width: 350)
        XCTAssertEqual(try circles.box(colours.mark.opacity(0.8)).height, 44.76, accuracy: 1, "400's circle")
        let walks = KozmosMapChart.flows(id: "walks", flows: [KozmosMapChartFlow(id: "in", label: "In", value: 400, path: places.map(\.at))], colours: colours)
        XCTAssertEqual(try ChartDrawing(KozmosMapChartLegend(chart: walks, label: "Walks"), width: 350).box(colours.mark).height, 12, accuracy: 0.6, "the thickest")
    }

    func testItsColoursAreTheThemesItIsReadIn() throws {
        func hexes(_ scheme: ColorScheme) throws -> [String] { try KozmosMapChartColours(in: scheme).ramp.map { try ChartDrawing.hex($0).lowercased() } }
        XCTAssertEqual(try hexes(.light), ["#cad9fc", "#7ea2f6", "#5887f3", "#1051e8", "#0b369c"])
        XCTAssertEqual(try hexes(.dark), ["#082975", "#0d44c2", "#1051e8", "#5887f3", "#a4bef9"])
    }

    #if os(iOS)
    func testVoiceOverReadsEachPlaceFromOneValue() async throws {
        try await inspectAccessibility(steps.padding(20)) { window in
            let all = accessibilityElements(window)
            XCTAssertEqual(all.map(\.accessibilityLabel), ["Visits by space. Highest 460, Gate A; lowest 0, Desk."], "its colours and ranges are not read one by one")
            var said: [String?] = []
            for _ in 0..<5 {
                let legend = try XCTUnwrap(accessibilityElements(window).first)
                said.append(legend.accessibilityValue)
                legend.accessibilityIncrement()
                try await Task.sleep(nanoseconds: 60_000_000)
            }
            XCTAssertEqual(said, ["Gate A: 460", "Café: 180", "Desk: 0", "Store: –", "Store: –"])
        }
    }

    func testItsPlacesAreATableAndWithNoneItSaysSo() async throws {
        let spaces = KozmosMapChart.spacesByValue(id: "v", source: "map", idProperty: "fid", spaces: values, colours: colours)
        try await inspectAccessibility(KozmosMapChartLegend(chart: spaces, label: "Visits by space", view: .table, stepLabel: "Space", valueLabel: "Visits")) { window in
            XCTAssertEqual(accessibilityElements(window).compactMap(\.accessibilityLabel).filter { $0.contains(": ") }, ["Gate A: 460", "Café: 180", "Desk: 0", "Store: –"])
        }
        let nothing = KozmosMapChart.spacesByValue(id: "v", source: "map", idProperty: "fid", spaces: [KozmosMapChartValue(id: "a", label: "A", value: nil)], colours: colours)
        try await inspectAccessibility(KozmosMapChartLegend(chart: nothing, label: "Visits")) { window in
            XCTAssertEqual(accessibilityElements(window).compactMap(\.accessibilityLabel), ["Visits: No data"])
        }
    }
    #endif
}
