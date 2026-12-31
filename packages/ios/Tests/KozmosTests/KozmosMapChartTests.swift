import SwiftUI
import XCTest
@testable import Kozmos

/// The charts on a map are the web's, layer for layer (GAP-038): one map's
/// style can hold either's.
final class KozmosMapChartTests: XCTestCase {
    private typealias Row = ChartFixture.Row

    private let given = ChartFixture.all.row("maps")

    private func colour(_ hex: String) -> Color {
        let of = Int(hex.dropFirst(), radix: 16) ?? 0
        return Color(.sRGB, red: Double(of >> 16 & 0xFF) / 255, green: Double(of >> 8 & 0xFF) / 255, blue: Double(of & 0xFF) / 255)
    }

    private var colours: KozmosMapChartColours {
        let of = given.row("colours")
        return KozmosMapChartColours(
            ramp: (of["ramp"] as? [String] ?? []).map(colour), mark: colour(of.words("mark")),
            surface: colour(of.words("surface")), empty: colour(of.words("empty"))
        )
    }

    private var places: [KozmosMapChartPlace] {
        given.rows("places").map { row in
            let at = row.numbers("lngLat")
            return KozmosMapChartPlace(id: row.words("id"), label: row.words("label"), at: KozmosLngLat(longitude: at[0], latitude: at[1]), value: row.maybe("value"))
        }
    }

    private var values: [KozmosMapChartValue] { places.map { KozmosMapChartValue(id: $0.id, label: $0.label, value: $0.value) } }

    /// A chart as the web writes it: its GeoJSON read back.
    private func read(_ chart: KozmosMapChart) throws -> Row {
        let sources = try chart.sources.mapValues { ["type": "geojson", "data": try JSONSerialization.jsonObject(with: $0)] as Row }
        let layers = chart.layers.map { layer -> Row in
            var row: Row = ["id": layer.id, "type": layer.type.rawValue, "source": layer.source, "paint": layer.paint]
            row["source-layer"] = layer.sourceLayer
            if !layer.layout.isEmpty { row["layout"] = layer.layout }
            return row
        }
        let legend: Row
        switch chart.keys {
        case let .ramp(colours): legend = ["kind": "ramp", "colours": colours.map(\.hex)]
        case let .sizes(sizes, circle, colour):
            legend = ["kind": "sizes", "shape": circle ? "circle" : "line", "colour": colour.hex, "sizes": sizes.map { ["value": $0.value, "size": $0.size] as Row }]
        case let .steps(steps, empty):
            legend = ["kind": "steps", "empty": empty?.hex ?? NSNull(), "steps": steps.map { step -> Row in
                ["colour": step.colour.hex, "from": step.from ?? NSNull(), "to": step.to ?? NSNull()]
            }]
        }
        let rows = chart.rows.map { ["id": $0.id, "label": $0.label, "value": $0.value ?? NSNull()] as Row }
        return ["sources": sources, "layers": layers, "legend": legend, "rows": rows]
    }

    private func same(_ name: String, _ chart: KozmosMapChart, line: UInt = #line) throws {
        XCTAssertFalse(given.row(name).isEmpty, "the web's \(name)", line: line)
        let difference = ChartFixture.difference(given[name], try read(chart))
        XCTAssertNil(difference, difference ?? "", line: line)
    }

    func testSpacesAreFilledAsTheWebsAre() throws {
        try same("spacesByValue", .spacesByValue(id: "visits", source: "map", sourceLayer: "units", idProperty: "fid", spaces: values, colours: colours))
    }

    func testWarmthIsTheWebs() throws {
        let points = places.map { KozmosMapChartPoint(at: $0.at, value: $0.value ?? 0) }
        try same("heatmap", .heatmap(id: "heat", points: points, rows: values, colours: colours))
    }

    func testCirclesAreAsLargeAsTheWebs() throws {
        try same("placesByValue", .placesByValue(id: "places", places: places, colours: colours))
    }

    func testFlowsBendAsTheWebsDo() throws {
        func at(_ x: Double, _ y: Double) -> KozmosLngLat { KozmosLngLat(longitude: (-1276 + x) / 1e4, latitude: (515_072 + y) / 1e4) }
        try same("flows", .flows(id: "flows", flows: [
            KozmosMapChartFlow(id: "in", label: "In", value: 30, path: [at(0, 0), at(4, 3)]),
            KozmosMapChartFlow(id: "out", label: "Out", value: 60, path: [at(4, 3), at(0, 0)]),
            KozmosMapChartFlow(id: "walk", label: "Walk", value: 1, path: [at(0, 0), at(4, 0), at(4, 3)]),
        ], colours: colours))
    }

    func testAMapsWordsAreTheWebs() {
        let english = ChartWords.numbers(in: Locale(identifier: "en_US"))
        XCTAssertEqual(ChartFixture.all.words("placesSummary"), ChartWords.places(values, english))
        let ranges = ChartFixture.rows("ranges")
        for row in ranges {
            let words = ChartWords.range(from: row.maybe("from"), to: row.maybe("to"), english, whole: row["whole"] as? Bool ?? false)
            XCTAssertEqual(row.words("words"), words, "\(row)")
        }
        XCTAssertEqual(ranges.count, 8)
    }

    func testASpaceWithoutAValueIsNotAStep() {
        func of(_ values: [Double?], limits: [Double]? = nil) -> KozmosMapChart {
            let spaces = values.enumerated().map { KozmosMapChartValue(id: "\($0.offset)", label: "\($0.offset)", value: $0.element) }
            return .spacesByValue(id: "v", source: "map", idProperty: "fid", spaces: spaces, colours: colours, limits: limits)
        }
        XCTAssertEqual(of([nil, .nan]).layers[0].paint["fill-color"] as? String, "#e3e4e8", "nothing measured")
        guard case let .steps(_, empty) = of([1, 2]).keys, case let .steps(three, _) = of([5, 60, 900], limits: [500, 50, 50]).keys else {
            return XCTFail("spaces have steps")
        }
        XCTAssertNil(empty)
        let ramp = colours.ramp.map(\.hex)
        XCTAssertEqual(three.map(\.from), [nil, 50, 500], "its own limits, in order")
        XCTAssertEqual(three.map(\.colour.hex), [ramp[0], ramp[2], ramp[4]], "from one end of the ramp to the other")
    }

    /// What MapLibre's own layer is given: its properties by their names in
    /// Swift, which its docs list, and a colour that stands alone as the
    /// platform's. It takes no words for one.
    func testALayersPropertiesAreMapLibresOwn() throws {
        #if canImport(UIKit)
        typealias PlatformColour = UIColor
        #else
        typealias PlatformColour = NSColor
        #endif
        let walk = KozmosMapChartFlow(id: "w", label: "Walk", value: 9, path: [places[0].at, places[1].at])
        let charts: [KozmosMapChart] = [
            .spacesByValue(id: "v", source: "map", idProperty: "fid", spaces: values, colours: colours),
            .heatmap(id: "h", points: [KozmosMapChartPoint(at: places[0].at)], rows: values, colours: colours),
            .placesByValue(id: "p", places: places, colours: colours),
            .flows(id: "f", flows: [walk], colours: colours),
        ]
        let layers = Dictionary(uniqueKeysWithValues: charts.flatMap(\.layers).map { ($0.id, $0.properties) })
        XCTAssertEqual(layers.mapValues { $0.keys.sorted() }, [
            "v-fill": ["fillColor"],
            "v-edge": ["lineColor", "lineWidth"],
            "h-heat": ["heatmapColor", "heatmapOpacity", "heatmapRadius", "heatmapWeight"],
            "p-circles": ["circleColor", "circleOpacity", "circleRadius", "circleSortKey", "circleStrokeColor", "circleStrokeWidth"],
            "f-edge": ["lineCap", "lineColor", "lineJoin", "lineSortKey", "lineWidth"],
            "f-lines": ["lineCap", "lineColor", "lineJoin", "lineSortKey", "lineWidth"],
        ])
        for (id, properties) in layers {
            for (name, value) in properties where name.hasSuffix("Color") && !(value is [Any]) {
                XCTAssertTrue(value is PlatformColour, "\(id)'s \(name) is \(value)")
            }
        }
        let mark = try XCTUnwrap(layers["p-circles"]?["circleColor"] as? PlatformColour)
        XCTAssertEqual(Color(mark).hex, colours.mark.hex)
        XCTAssertEqual(layers["f-lines"]?["lineCap"] as? String, "round")
        XCTAssertEqual(layers["f-lines"]?["lineWidth"] as? [String], ["get", "width"], "an expression is as it was")
        XCTAssertEqual((layers["v-fill"]?["fillColor"] as? [Any])?.last as? String, colours.empty.hex, "and its colours are words")
    }

    /// A place's id is the app's own words.
    func testWhatIsInAnIdStaysInIt() throws {
        let name = "a \"b\" \\ c\n– é"
        let chart = KozmosMapChart.placesByValue(id: "p", places: [KozmosMapChartPlace(id: name, label: "", at: places[0].at, value: 60)], colours: colours)
        let source = String(decoding: try XCTUnwrap(chart.sources["p"]), as: UTF8.self)
        XCTAssertTrue(source.contains(#"{"id":"a \"b\" \\ c\u000a– é","value":60,"radius":24}"#), source)
        // A place stays where it was put, figure for figure.
        XCTAssertTrue(source.contains("[-0.1276,51.5072]"), source)
    }

    /// The web's own ramps, in both themes.
    func testKozmossColoursFollowTheTheme() {
        let light = KozmosMapChartColours(in: .light), dark = KozmosMapChartColours(in: .dark)
        XCTAssertEqual(light.ramp.map(\.hex), ["#cad9fc", "#7ea2f6", "#5887f3", "#1051e8", "#0b369c"])
        XCTAssertEqual(dark.ramp.map(\.hex), ["#082975", "#0d44c2", "#1051e8", "#5887f3", "#a4bef9"])
        XCTAssertEqual([light.empty.hex, dark.empty.hex, light.mark.hex, dark.mark.hex], ["#e3e4e8", "#17191c", "#1051e8", "#5887f3"])
    }
}
