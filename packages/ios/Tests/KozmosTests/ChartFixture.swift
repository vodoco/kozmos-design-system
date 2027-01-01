import CoreGraphics
import Foundation
@testable import Kozmos

/// What the web's charts answered, for the same questions:
/// `packages/charts/fixtures/charts.json`, which the web's own tests write.
enum ChartFixture {
    typealias Row = [String: Any]

    static let all: Row = {
        // …/packages/ios/Tests/KozmosTests/ChartFixture.swift
        var root = URL(fileURLWithPath: #filePath)
        for _ in 0..<4 { root.deleteLastPathComponent() }
        let file = root.appendingPathComponent("charts/fixtures/charts.json")
        guard let data = try? Data(contentsOf: file), let read = try? JSONSerialization.jsonObject(with: data) as? Row else {
            fatalError("\(file.path) cannot be read")
        }
        return read
    }()

    static func rows(_ name: String) -> [Row] { all.rows(name) }

    /// Whether two are the same, and where the first difference is: numbers to a billionth.
    static func difference(_ expected: Any?, _ actual: Any?, at path: String = "") -> String? {
        let one = settled(expected), other = settled(actual)
        switch (one, other) {
        case (nil, nil): return nil
        case let (one as Row, other as Row):
            guard Set(one.keys) == Set(other.keys) else { return "\(path): \(one.keys.sorted()) is \(other.keys.sorted())" }
            return one.keys.sorted().lazy.compactMap { difference(one[$0], other[$0], at: "\(path).\($0)") }.first
        case let (one as [Any?], other as [Any?]):
            guard one.count == other.count else { return "\(path): \(one.count) is \(other.count): \(other)" }
            return one.indices.lazy.compactMap { difference(one[$0], other[$0], at: "\(path)[\($0)]") }.first
        case let (one as Bool, other as Bool): return one == other ? nil : "\(path): \(one) is \(other)"
        case let (one as Double, other as Double): return abs(one - other) <= 1e-9 ? nil : "\(path): \(one) is \(other)"
        case let (one as String, other as String): return one == other ? nil : "\(path): \(one) is \(other)"
        default: return "\(path): \(String(describing: one)) is \(String(describing: other))"
        }
    }

    /// JSON's null is nil, and every number a Double, but true and false.
    private static func settled(_ value: Any?) -> Any? {
        guard let value, !(value is NSNull) else { return nil }
        if case Optional<Any>.none = value as Any? { return nil }
        if let number = value as? NSNumber, type(of: value) != Bool.self, CFGetTypeID(number) != CFBooleanGetTypeID() { return number.doubleValue }
        if let list = value as? [Any?] { return list }
        return value
    }
}

extension Dictionary where Key == String, Value == Any {
    func rows(_ name: String) -> [ChartFixture.Row] { self[name] as? [ChartFixture.Row] ?? [] }
    func row(_ name: String) -> ChartFixture.Row { self[name] as? ChartFixture.Row ?? [:] }
    func number(_ name: String) -> Double { (self[name] as? NSNumber)?.doubleValue ?? .nan }
    func whole(_ name: String) -> Int { (self[name] as? NSNumber)?.intValue ?? .min }
    func words(_ name: String) -> String { self[name] as? String ?? "" }
    func numbers(_ name: String) -> [Double] { (self[name] as? [NSNumber] ?? []).map(\.doubleValue) }
    /// A number, or nil where it says null or nothing.
    func maybe(_ name: String) -> Double? { (self[name] as? NSNumber)?.doubleValue }

    var tone: KozmosEmotion? { ChartFixture.tones[words("tone")] }
    var series: KozmosChartSeries { KozmosChartSeries(id: words("id"), label: words("label"), tone: tone, place: maybe("place").map { Int($0) }) }
    var part: KozmosDonutPart { KozmosDonutPart(id: words("id"), label: words("label"), value: number("value"), tone: tone, place: maybe("place").map { Int($0) }) }
    var point: KozmosChartPoint {
        KozmosChartPoint(id: words("id"), label: words("label"), values: row("values").mapValues { ($0 as? NSNumber)?.doubleValue })
    }
}

extension ChartFixture {
    static let tones: [String: KozmosEmotion] = [
        "neutral": .neutral, "themed": .themed, "success": .success, "danger": .danger, "informative": .informative, "alert": .alert,
    ]

    /// An ink as the web writes it.
    static func ink(_ ink: ChartInk) -> Row {
        switch ink {
        case let .tone(tone): return ["kind": "tone", "tone": tones.first { $0.value == tone }?.key ?? "?"]
        case let .order(colour): return ["kind": "order", "colour": "\(colour)"]
        case .rest: return ["kind": "rest"]
        }
    }

    /// A length as the web writes it in a path: to a hundredth, a half up.
    static func path(_ value: Double) -> String {
        let to = (value * 100 + 0.5).rounded(.down) / 100 + 0
        return to == to.rounded() ? "\(Int(to))" : "\(to)"
    }

    static func path(_ point: CGPoint) -> String { "\(path(point.x)),\(path(point.y))" }
}
