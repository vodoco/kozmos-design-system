@testable import Kozmos

/// The numbers the web's stories and pictures are drawn with
/// (`packages/charts/fixtures/samples.ts`), so the two can be laid side by side.
enum ChartSamples {
    private static func steps(_ names: String, _ values: [String: [Double?]]) -> [KozmosChartPoint] {
        names.split(separator: ",").enumerated().map { at, name in
            KozmosChartPoint(id: String(name), label: String(name), values: values.mapValues { $0[at] })
        }
    }

    static let levels = [
        KozmosDonutPart(id: "published", label: "Published", value: 11, tone: .success),
        KozmosDonutPart(id: "review", label: "In review", value: 4, tone: .alert),
        KozmosDonutPart(id: "failed", label: "Failed", value: 2, tone: .danger),
        KozmosDonutPart(id: "none", label: "Not started", value: 3, tone: .neutral),
    ]
    static let devices = [
        KozmosDonutPart(id: "beacon", label: "Beacons", value: 1240),
        KozmosDonutPart(id: "gateway", label: "Gateways", value: 310),
        KozmosDonutPart(id: "tag", label: "Asset tags", value: 185),
    ]
    static let visits = [KozmosChartSeries(id: "visits", label: "Visits")]
    /// Its highest bar ends just under a gridline, which its number stands on.
    static let close = steps("Mon,Tue,Wed,Thu,Fri", ["visits": [820, 940, 1400, 980, 410]])
    static let week = steps("Mon,Tue,Wed,Thu,Fri,Sat,Sun", ["visits": [820, 940, 1010, 980, 1260, 640, 410]])
    static let people = [
        KozmosChartSeries(id: "visitors", label: "Visitors"),
        KozmosChartSeries(id: "staff", label: "Staff"),
        KozmosChartSeries(id: "contractors", label: "Contractors"),
    ]
    static let floors = steps("Level 3,Level 2,Level 1,Ground", [
        "visitors": [120, 210, 260, 340], "staff": [60, 90, 140, 180], "contractors": [40, 55, 70, 95],
    ])
    static let years = [KozmosChartSeries(id: "this", label: "This year"), KozmosChartSeries(id: "last", label: "Last year")]
    static let months = steps("January,February,March,April,May,June,July,August,September,October,November,December", [
        "this": [32, 38, 41, 37, 48, 55, 52, 61, 66, 63, 72, 78],
        "last": [28, 27, 31, 34, 33, 36, 41, 39, 44, 43, 46, 45],
    ])
    static let change = steps("Mon,Tue,Wed,Thu,Fri", ["visits": [12, -8, 4, -19, 7]])
    static let broken = steps("08,09,10,11,12,13,14,15", ["visits": [40, 52, nil, nil, 61, nil, 58, 49]])
    static let states = [
        KozmosChartSeries(id: "ok", label: "On time", tone: .success),
        KozmosChartSeries(id: "late", label: "Late", tone: .alert),
        KozmosChartSeries(id: "missed", label: "Missed", tone: .danger),
    ]
    static let jobs = steps("Gate A,Gate B,Gate C,International arrivals", [
        "ok": [42, 30, 51, 18], "late": [6, 11, 3, 9], "missed": [2, 0, 1, 4],
    ])
    static let nothing = steps("Mon,Tue,Wed", ["visits": [nil, nil, nil]])
    static func thousands(_ value: Double) -> String { value == 0 ? "0" : "\(Int(value))K" }
}
