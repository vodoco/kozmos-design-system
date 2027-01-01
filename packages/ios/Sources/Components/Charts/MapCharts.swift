import Foundation
import SwiftUI

/// A place on the map, as GeoJSON writes it: the longitude first.
public struct KozmosLngLat: Equatable, Sendable {
    public var longitude: Double
    public var latitude: Double

    public init(longitude: Double, latitude: Double) {
        self.longitude = longitude
        self.latitude = latitude
    }

    fileprivate var pair: [Double] { [longitude, latitude] }
}

/// A place by name and what it has, or nil where nothing was measured.
public struct KozmosMapChartValue: Identifiable, Equatable, Sendable {
    public var id: String
    public var label: String
    public var value: Double?

    public init(id: String, label: String, value: Double?) {
        self.id = id
        self.label = label
        self.value = value
    }
}

/// A place on the map and what it has: see ``KozmosMapChart/placesByValue(id:places:colours:largest:)``.
public struct KozmosMapChartPlace: Identifiable, Equatable, Sendable {
    public var id: String
    public var label: String
    public var at: KozmosLngLat
    public var value: Double?

    public init(id: String, label: String, at: KozmosLngLat, value: Double?) {
        self.id = id
        self.label = label
        self.at = at
        self.value = value
    }
}

/// One of many points, and how much it weighs beside the others: see
/// ``KozmosMapChart/heatmap(id:points:rows:colours:reach:)``.
public struct KozmosMapChartPoint: Equatable, Sendable {
    public var at: KozmosLngLat
    public var value: Double

    public init(at: KozmosLngLat, value: Double = 1) {
        self.at = at
        self.value = value
    }
}

/// How much went from place to place: see ``KozmosMapChart/flows(id:flows:colours:thickest:)``.
public struct KozmosMapChartFlow: Identifiable, Equatable, Sendable {
    public var id: String
    public var label: String
    public var value: Double?
    /// The way it went: at least two places. With two, it is drawn as a curve.
    public var path: [KozmosLngLat]

    public init(id: String, label: String, value: Double?, path: [KozmosLngLat]) {
        self.id = id
        self.label = label
        self.value = value
        self.path = path
    }
}

/// The colours of a chart on a map. A map keeps the ones it is given, so draw
/// the chart again when the theme changes.
public struct KozmosMapChartColours: Equatable, Sendable {
    /// One hue, from the least to the most.
    public var ramp: [Color]
    /// A circle's or a flow's colour.
    public var mark: Color
    /// What is round a mark, so it stands off the map.
    public var surface: Color
    /// A space with no value.
    public var empty: Color

    public init(ramp: [Color], mark: Color, surface: Color, empty: Color) {
        self.ramp = ramp
        self.mark = mark
        self.surface = surface
        self.empty = empty
    }

    /// Kozmos's own, in the light theme or the dark: give it the map's
    /// `@Environment(\.colorScheme)`.
    public init(in scheme: ColorScheme) {
        func colour(_ token: Color) -> Color { ChartRGB(token, in: scheme).color }
        self.init(
            ramp: [
                colour(KozmosColors.primitivesColorsTheme100),
                colour(KozmosColors.primitivesColorsTheme300),
                colour(KozmosColors.primitivesColorsTheme400),
                colour(KozmosColors.primitivesColorsTheme600),
                colour(KozmosColors.primitivesColorsTheme800),
            ],
            mark: colour(KozmosColors.primitivesColorsTheme600),
            surface: colour(KozmosColors.primitivesColorsBackground0),
            empty: colour(KozmosColors.primitivesColorsBackground100)
        )
    }
}

/// A layer of a chart on a map, named as MapLibre's style names it.
public struct KozmosMapChartLayer: Identifiable {
    /// `fill`, `line`, `circle` or `heatmap`.
    public enum Kind: String, Sendable {
        case fill, line, circle, heatmap
    }

    public let id: String
    public let type: Kind
    public let source: String
    public let sourceLayer: String?
    /// What each property is, by its name in the style: `line-cap`.
    public let layout: [String: Any]
    /// What each property is, by its name in the style, `fill-color`: words, a
    /// number or, as an array, an expression. ``properties`` has them as
    /// MapLibre's own layer takes them.
    public let paint: [String: Any]

    /// `layout` and `paint` for a layer of MapLibre's on Apple's platforms:
    /// `fillColor` for `fill-color`, and a colour that stands alone as a
    /// `UIColor`, or a Mac's `NSColor`, since it takes no other. An expression
    /// keeps its colours as words. Give each value to MapLibre's
    /// `NSExpression(mglJSONObject:)`, and that to the layer's
    /// `setValue(_:forKey:)`.
    public var properties: [String: Any] {
        var all: [String: Any] = [:]
        for (name, value) in Array(layout) + Array(paint) {
            let parts = name.split(separator: "-")
            let key = parts.prefix(1).joined() + parts.dropFirst().map(\.capitalized).joined()
            all[key] = (value as? String).flatMap(ChartRGB.init(hex:))?.platform ?? value
        }
        return all
    }

    init(_ id: String, _ type: Kind, _ source: String, sourceLayer: String? = nil, layout: [String: Any] = [:], paint: [String: Any]) {
        self.id = id
        self.type = type
        self.source = source
        self.sourceLayer = sourceLayer
        self.layout = layout
        self.paint = paint
    }
}

/// What a map's colours or sizes stand for.
enum MapChartKeys {
    struct Step: Equatable {
        let colour: Color
        /// From here, up to but not with `to`; nil where there is no end.
        let from: Double?
        let to: Double?
    }

    struct Size: Equatable {
        let value: Double
        /// How wide its circle, or how thick its line, is.
        let size: Double
    }

    /// `empty` is what a space with no value is filled with, when there is one.
    case steps([Step], empty: Color?)
    case ramp([Color])
    case sizes([Size], circle: Bool, colour: Color)
}

/// A chart on a map: sources and layers for the map the app has, in the shape
/// MapLibre's style has them in. Nothing here loads MapLibre. Its colours or
/// sizes are read with a ``KozmosMapChartLegend``.
public struct KozmosMapChart {
    /// GeoJSON, by its source's id. Empty where the layers colour a source the
    /// map already has.
    public let sources: [String: Data]
    /// In the order they are drawn.
    public let layers: [KozmosMapChartLayer]
    /// What the map shows, place by place: what its table lists.
    public let rows: [KozmosMapChartValue]
    let keys: MapChartKeys

    /// Each space filled by its value, one hue from light to dark. A space with
    /// no value, or one that is not in `spaces`, is the colours' `empty`.
    ///
    /// - Parameters:
    ///   - source: The source the map already draws its spaces from.
    ///   - sourceLayer: Its layer, in a source of tiles.
    ///   - idProperty: The property of a space's feature that holds its id.
    ///   - limits: Where each step after the first starts, rising: one fewer
    ///     than there are colours at most. Round numbers from the values by
    ///     default; give your own when a few spaces are far over the rest.
    public static func spacesByValue(
        id: String, source: String, sourceLayer: String? = nil, idProperty: String,
        spaces: [KozmosMapChartValue], colours: KozmosMapChartColours, limits: [Double]? = nil
    ) -> KozmosMapChart {
        let ramp = colours.ramp
        let given = limits ?? Array(chartAxis(spaces.map(\.value), parts: ramp.count).ticks.dropFirst().dropLast())
        let starts = Array(Set(given).sorted().prefix(max(0, ramp.count - 1)))
        // Fewer steps than colours still run from the ramp's one end to the other.
        func colour(_ step: Int) -> Color {
            guard !starts.isEmpty else { return ramp.last ?? colours.mark }
            return ramp[Int(rounded(Double(step) * Double(ramp.count - 1) / Double(starts.count), 0))]
        }
        var ids = [[String]](repeating: [], count: starts.count + 1)
        for space in spaces {
            guard let value = space.value.measured else { continue }
            let step = starts.filter { value >= $0 }.count
            if !ids[step].contains(space.id) { ids[step].append(space.id) }
        }
        let filled: [Any] = ids.enumerated().flatMap { step, ids -> [Any] in ids.isEmpty ? [] : [ids, colour(step).hex] }
        let match: [Any] = ["match", ["get", idProperty]]
        let fill: Any = filled.isEmpty ? colours.empty.hex : match + filled + [colours.empty.hex]
        let steps = ids.indices.map { step in
            MapChartKeys.Step(colour: colour(step), from: step == 0 ? nil : starts[step - 1], to: step < starts.count ? starts[step] : nil)
        }
        return KozmosMapChart(
            sources: [:],
            layers: [
                KozmosMapChartLayer("\(id)-fill", .fill, source, sourceLayer: sourceLayer, paint: ["fill-color": fill]),
                KozmosMapChartLayer("\(id)-edge", .line, source, sourceLayer: sourceLayer, paint: ["line-color": colours.surface.hex, "line-width": 2.0]),
            ],
            rows: spaces,
            keys: .steps(steps, empty: spaces.contains { $0.value.measured == nil } ? colours.empty : nil)
        )
    }

    /// Where things gather: warmth from many points.
    ///
    /// - Parameters:
    ///   - rows: What the table says, since the points have no names: visits by
    ///     area, say.
    ///   - reach: How far a point's warmth reaches at zoom 18.
    public static func heatmap(
        id: String, points: [KozmosMapChartPoint], rows: [KozmosMapChartValue], colours: KozmosMapChartColours, reach: Double = 24
    ) -> KozmosMapChart {
        let warm = points.filter { $0.value.isFinite && $0.value > 0 }
        let most = warm.map(\.value).max() ?? 0
        let last = Double(max(1, colours.ramp.count - 1))
        let clear = (colours.ramp.first ?? colours.mark).clearWords
        var density: [Any] = ["interpolate", ["linear"], ["heatmap-density"], 0.0, clear]
        for (at, colour) in colours.ramp.enumerated() {
            density.append(rounded(0.1 + 0.9 * Double(at) / last, 4))
            density.append(colour.hex)
        }
        // Twice as far for each step in, so the warmth keeps to its place.
        let near: Double = rounded(max(2, reach / 16)), far: Double = reach * 16
        let radius: [Any] = ["interpolate", ["exponential", 2.0] as [Any], ["zoom"], 14.0, near, 22.0, far]
        return KozmosMapChart(
            sources: [id: collection(warm.map { feature([("weight", rounded($0.value / most, 4))], "Point", $0.at.pair) })],
            layers: [
                KozmosMapChartLayer("\(id)-heat", .heatmap, id, paint: [
                    "heatmap-weight": ["get", "weight"],
                    "heatmap-color": density,
                    "heatmap-radius": radius,
                    "heatmap-opacity": 0.8,
                ]),
            ],
            rows: rows,
            keys: .ramp(colours.ramp)
        )
    }

    /// A circle on each place, its area its value. The largest are drawn first,
    /// so none hides a smaller one. A place with nothing, or less, has no circle
    /// and stays in the table.
    ///
    /// - Parameter largest: How wide the largest circle is.
    public static func placesByValue(
        id: String, places: [KozmosMapChartPlace], colours: KozmosMapChartColours, largest: Double = 48
    ) -> KozmosMapChart {
        let shown = largestFirst(places, \.value)
        let most = shown.first?.value ?? 0
        func size(_ value: Double) -> Double { rounded(max(smallestCircle, (value / most).squareRoot() * largest)) }
        let features = shown.map { place, value in
            feature([("id", place.id), ("value", value), ("radius", rounded(size(value) / 2))], "Point", place.at.pair)
        }
        return KozmosMapChart(
            sources: [id: collection(features)],
            layers: [
                KozmosMapChartLayer("\(id)-circles", .circle, id, layout: ["circle-sort-key": sortKey], paint: [
                    "circle-radius": ["get", "radius"],
                    "circle-color": colours.mark.hex,
                    "circle-opacity": 0.8,
                    "circle-stroke-color": colours.surface.hex,
                    "circle-stroke-width": 2.0,
                ]),
            ],
            rows: places.map { KozmosMapChartValue(id: $0.id, label: $0.label, value: $0.value) },
            keys: .sizes(named(most).map { MapChartKeys.Size(value: $0, size: size($0)) }, circle: true, colour: colours.mark)
        )
    }

    /// How much goes from place to place, or along each path: the thicker, the more.
    ///
    /// - Parameter thickest: How thick the largest flow is.
    public static func flows(
        id: String, flows: [KozmosMapChartFlow], colours: KozmosMapChartColours, thickest: Double = 12
    ) -> KozmosMapChart {
        let shown = largestFirst(flows.filter { $0.path.count > 1 }, \.value)
        let most = shown.first?.value ?? 0
        func width(_ value: Double) -> Double { rounded(max(thinnestFlow, value / most * thickest)) }
        func line(_ part: String, _ colour: Color, _ width: Any) -> KozmosMapChartLayer {
            KozmosMapChartLayer(
                "\(id)-\(part)", .line, id, layout: ["line-cap": "round", "line-join": "round", "line-sort-key": sortKey],
                paint: ["line-color": colour.hex, "line-width": width]
            )
        }
        let features = shown.map { flow, value in
            let path = flow.path.count == 2 ? curve(from: flow.path[0], to: flow.path[1]) : flow.path
            return feature([("id", flow.id), ("value", value), ("width", width(value))], "LineString", path.map(\.pair))
        }
        return KozmosMapChart(
            sources: [id: collection(features)],
            layers: [
                line("edge", colours.surface, ["+", ["get", "width"], 4.0] as [Any]),
                line("lines", colours.mark, ["get", "width"]),
            ],
            rows: flows.map { KozmosMapChartValue(id: $0.id, label: $0.label, value: $0.value) },
            keys: .sizes(named(most).map { MapChartKeys.Size(value: $0, size: width($0)) }, circle: false, colour: colours.mark)
        )
    }
}

private let smallestCircle: Double = 8
private let thinnestFlow: Double = 2
private let curveParts = 24
private var sortKey: [Any] { ["-", 0.0, ["get", "value"]] }

/// What has a value over nothing, the largest first, and the first of two alike.
private func largestFirst<Part>(_ parts: [Part], _ value: (Part) -> Double?) -> [(part: Part, value: Double)] {
    let shown = parts.compactMap { part in value(part).measured.flatMap { $0 > 0 ? (part: part, value: $0) : nil } }
    return shown.enumerated().sorted { ($1.element.value, $0.offset) < ($0.element.value, $1.offset) }.map(\.element)
}

/// The least and the most round number up to `most`.
private func named(_ most: Double) -> [Double] {
    guard most > 0 else { return [] }
    let ticks = chartAxis([most]).ticks.filter { $0 > 0 && $0 <= most }
    guard let first = ticks.first, let last = ticks.last else { return [] }
    return first == last ? [first] : [first, last]
}

/// As the web rounds: a half goes up.
private func rounded(_ value: Double, _ places: Int = 2) -> Double {
    let by = pow(10, Double(places))
    return floor(value * by + 0.5) / by + 0
}

/// A curve from one place to another that bends to the right of its own way, so
/// a flow there and a flow back stand side by side.
private func curve(from: KozmosLngLat, to: KozmosLngLat) -> [KozmosLngLat] {
    // A degree of longitude is shorter than one of latitude, away from the equator.
    let cosine = cos((from.latitude + to.latitude) / 2 * .pi / 180)
    let squash = cosine == 0 ? 1 : cosine
    let across = (to.longitude - from.longitude) * squash
    let up = to.latitude - from.latitude
    let bend = KozmosLngLat(
        longitude: (from.longitude + to.longitude) / 2 + up * 0.2 / squash,
        latitude: (from.latitude + to.latitude) / 2 - across * 0.2
    )
    return (0...curveParts).map { part in
        let t = Double(part) / Double(curveParts), rest = 1 - t
        func on(_ axis: KeyPath<KozmosLngLat, Double>) -> Double {
            let start = rest * rest * from[keyPath: axis]
            let middle = 2 * t * rest * bend[keyPath: axis]
            return rounded(start + middle + t * t * to[keyPath: axis], 7)
        }
        return KozmosLngLat(longitude: on(\.longitude), latitude: on(\.latitude))
    }
}

// MARK: - Colours as a map reads them

/// A colour's own red, green and blue, 0 to 255, in one theme.
struct ChartRGB: Equatable {
    let red: Int, green: Int, blue: Int

    init(_ colour: Color, in scheme: ColorScheme = .light) {
        var parts: (CGFloat, CGFloat, CGFloat, CGFloat) = (0, 0, 0, 0)
        #if canImport(UIKit)
        let traits = UITraitCollection(userInterfaceStyle: scheme == .dark ? .dark : .light)
        UIColor(colour).resolvedColor(with: traits).getRed(&parts.0, green: &parts.1, blue: &parts.2, alpha: &parts.3)
        #else
        NSAppearance(named: scheme == .dark ? .darkAqua : .aqua)?.performAsCurrentDrawingAppearance {
            NSColor(colour).usingColorSpace(.sRGB)?.getRed(&parts.0, green: &parts.1, blue: &parts.2, alpha: &parts.3)
        }
        #endif
        func whole(_ part: CGFloat) -> Int { Int((min(1, max(0, part)) * 255).rounded()) }
        (red, green, blue) = (whole(parts.0), whole(parts.1), whole(parts.2))
    }

    /// `#rrggbb`, and nothing else.
    init?(hex: String) {
        guard hex.count == 7, hex.hasPrefix("#"), let of = Int(hex.dropFirst(), radix: 16) else { return nil }
        (red, green, blue) = (of >> 16 & 0xFF, of >> 8 & 0xFF, of & 0xFF)
    }

    #if canImport(UIKit)
    var platform: Any { UIColor(red: CGFloat(red) / 255, green: CGFloat(green) / 255, blue: CGFloat(blue) / 255, alpha: 1) }
    #else
    var platform: Any { NSColor(srgbRed: CGFloat(red) / 255, green: CGFloat(green) / 255, blue: CGFloat(blue) / 255, alpha: 1) }
    #endif

    var color: Color { Color(.sRGB, red: Double(red) / 255, green: Double(green) / 255, blue: Double(blue) / 255) }
}

extension Color {
    /// `#rrggbb`, which MapLibre reads on every platform.
    var hex: String {
        let of = ChartRGB(self)
        return String(format: "#%02x%02x%02x", of.red, of.green, of.blue)
    }

    /// The same colour with nothing of it seen.
    fileprivate var clearWords: String {
        let of = ChartRGB(self)
        return "rgba(\(of.red),\(of.green),\(of.blue),0)"
    }
}

// MARK: - GeoJSON

private func feature(_ properties: [(String, Any)], _ shape: String, _ coordinates: Any) -> String {
    let fields = properties.map { json($0.0) + ":" + json($0.1) }.joined(separator: ",")
    return #"{"type":"Feature","properties":{\#(fields)},"geometry":{"type":"\#(shape)","coordinates":\#(json(coordinates))}}"#
}

private func collection(_ features: [String]) -> Data {
    Data(#"{"type":"FeatureCollection","features":[\#(features.joined(separator: ","))]}"#.utf8)
}

/// Written by hand: `JSONSerialization` writes 51.5072 with seventeen figures.
private func json(_ value: Any) -> String {
    switch value {
    case let list as [Any]: return "[" + list.map(json).joined(separator: ",") + "]"
    // 60, never 60.0.
    case let number as Double: return number == number.rounded() && abs(number) < 1e15 ? String(Int(number)) : "\(number)"
    default:
        let signs = "\(value)".unicodeScalars.map { sign -> String in
            switch sign {
            case "\"", "\\": return "\\\(sign)"
            case _ where sign.value < 0x20: return String(format: "\\u%04x", sign.value)
            default: return String(sign)
            }
        }
        return "\"" + signs.joined() + "\""
    }
}
