#if os(iOS)
import Accessibility
import SwiftUI
import XCTest
@testable import Kozmos

/// How VoiceOver reads a chart (GAP-038). A finger, a pointer and the arrows are
/// the interaction host's.
@MainActor
final class KozmosChartReadingTests: XCTestCase {
    private typealias Samples = ChartSamples

    /// What a chart says at each of so many swipes up, from where it starts.
    private func said<V: View>(_ chart: V, swipes: Int, file: StaticString = #filePath, line: UInt = #line) async throws -> (name: String?, steps: [String?]) {
        var name: String?, steps: [String?] = []
        try await inspectAccessibility(chart.environment(\.locale, Locale(identifier: "en_US"))) { window in
            for swipe in 0...swipes {
                let all = accessibilityElements(window)
                XCTAssertEqual(all.count, 1, "nothing else to stop on: \(all.map(\.accessibilityLabel))", file: file, line: line)
                let one = try XCTUnwrap(all.first)
                name = one.accessibilityLabel
                steps.append(one.accessibilityValue)
                if swipe < swipes { one.accessibilityIncrement() }
                try await Task.sleep(nanoseconds: 60_000_000)
            }
        }
        return (name, steps)
    }

    func testToVoiceOverItIsOneValueThatSaysEachStep() async throws {
        let bars = try await said(KozmosBarChart(data: Samples.week, series: Samples.visits, label: "Visits a day"), swipes: 7)
        XCTAssertEqual(bars.name, "Visits a day. Mon to Sun. Highest 1,260, Fri; lowest 410, Sun.")
        XCTAssertEqual(bars.steps, ["Mon: 820", "Tue: 940", "Wed: 1,010", "Thu: 980", "Fri: 1,260", "Sat: 640", "Sun: 410", "Sun: 410"], "no further than the last")
    }

    func testASwipeDownGoesBackAndNothingOpensOverThePage() async throws {
        try await inspectAccessibility(KozmosBarChart(data: Samples.week, series: Samples.visits, label: "Visits a day")) { window in
            @MainActor func chart() throws -> NSObject { try XCTUnwrap(accessibilityElements(window).first) }
            let before = DrawnTexts.read(layersOf: window).map(\.words)
            try chart().accessibilityIncrement()
            try chart().accessibilityIncrement()
            try await Task.sleep(nanoseconds: 60_000_000)
            try chart().accessibilityDecrement()
            try await Task.sleep(nanoseconds: 60_000_000)
            XCTAssertEqual(try chart().accessibilityValue, "Tue: 940")
            XCTAssertTrue(try chart().accessibilityTraits.contains(.adjustable))
            XCTAssertEqual(DrawnTexts.read(layersOf: window).map(\.words), before)
        }
    }

    func testSeveralSeriesSayTheirNamesAndWhatTheyComeTo() async throws {
        let bars = try await said(KozmosBarChart(data: Samples.floors, series: Samples.people, label: "People", direction: .along), swipes: 1)
        XCTAssertEqual(bars.steps, ["Level 3: Visitors 120, Staff 60, Contractors 40, Total 220", "Level 2: Visitors 210, Staff 90, Contractors 55, Total 355"])
    }

    func testADonutSaysEachPartsShare() async throws {
        let donut = try await said(KozmosDonutChart(parts: Samples.levels, label: "Levels by status", totalLabel: "levels"), swipes: 3)
        XCTAssertEqual(donut.name, "Levels by status. 20 levels")
        XCTAssertEqual(donut.steps, ["Published: 11, 55%", "In review: 4, 20%", "Failed: 2, 10%", "Not started: 3, 15%"])
    }

    func testOneStepIsAValueThatDoesNotMove() async throws {
        try await inspectAccessibility(KozmosLineChart(data: Array(Samples.week.prefix(1)), series: Samples.visits, label: "Visits")) { window in
            let only = try XCTUnwrap(accessibilityElements(window).first)
            XCTAssertEqual(only.accessibilityLabel, "Visits. Mon only. 820 throughout.")
            XCTAssertEqual(only.accessibilityValue, "Mon: 820")
            XCTAssertFalse(only.accessibilityTraits.contains(.adjustable))
        }
    }

    /// What a person reads in the chart, a row at a time, each number with its
    /// column's name.
    func testAsATableEachRowIsOneStop() async throws {
        try await inspectAccessibility(KozmosBarChart(data: Samples.jobs, series: Samples.states, label: "Jobs by gate", direction: .along, view: .table)) { window in
            XCTAssertEqual(accessibilityElements(window).compactMap(\.accessibilityLabel).filter { $0.contains(": ") }, [
                "Gate A: On time 42, Late 6, Missed 2, Total 50",
                "Gate B: On time 30, Late 11, Missed 0, Total 41",
                "Gate C: On time 51, Late 3, Missed 1, Total 55",
                "International arrivals: On time 18, Late 9, Missed 4, Total 31",
            ])
            XCTAssertTrue(accessibilityNodes(window).contains { $0.accessibilityLabel == "Jobs by gate" }, describeAccessibility(window))
        }
    }

    func testWithNothingInThemTheySaySo() async throws {
        func all(_ view: KozmosChartView) -> some View {
            VStack {
                KozmosBarChart(data: Samples.nothing, series: Samples.visits, label: "Bars", view: view)
                KozmosLineChart(data: [], series: Samples.visits, label: "Lines", view: view, emptyLabel: "Nothing yet")
                KozmosDonutChart(parts: [], label: "Donut", view: view)
            }
        }
        try await inspectAccessibility(all(.chart)) { window in
            XCTAssertEqual(accessibilityElements(window).compactMap(\.accessibilityLabel), ["Bars: No data", "Lines: Nothing yet", "Donut: No data"])
        }
        try await inspectAccessibility(all(.table)) { window in
            XCTAssertEqual(
                accessibilityElements(window).compactMap(\.accessibilityLabel).filter { $0.contains(": ") },
                ["Mon: –", "Tue: –", "Wed: –", "Lines: Nothing yet", "Donut: No data"], "a step that was not measured is still a row"
            )
        }
    }

    /// Its numbers as sound: what was not measured is no point of it.
    func testItsNumbersCanBePlayed() async throws {
        try await inspectAccessibility(KozmosLineChart(data: Samples.broken, series: Samples.visits, label: "Visits", stepLabel: "Hour")) { window in
            let chart = try XCTUnwrap(accessibilityElements(window).first as? AXChart, "no audio graph")
            let sound = try XCTUnwrap(chart.accessibilityChartDescriptor)
            XCTAssertEqual(sound.title, "Visits")
            XCTAssertEqual((sound.xAxis as? AXCategoricalDataAxisDescriptor)?.categoryOrder, Samples.broken.map(\.label))
            XCTAssertEqual(sound.xAxis.title, "Hour")
            XCTAssertEqual(sound.series.map { $0.dataPoints.map { $0.yValue?.__number } }, [[40, 52, 61, 58, 49]])
            XCTAssertTrue(try XCTUnwrap(sound.series.first).isContinuous)
        }
    }
}
#endif
