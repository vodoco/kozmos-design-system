import SwiftUI
import XCTest
#if os(iOS)
import UIKit
#endif
@testable import Kozmos

/// Decision 258 (15 Dec 2026): the pickers open Kozmos's own calendar and
/// time list in Kozmos's Popover, not the system's pickers. Each is a Kozmos
/// field, one button VoiceOver hears named by its label and saying its
/// value; pressed, it opens its panel; a choice writes the binding, is
/// reported and closes it; closing it otherwise changes nothing. Disabled
/// or read only, it opens nothing. The range opens one calendar for both
/// fields and closes on its end. Mixed, the calendar opens on no day. Its
/// summary is the locale's own interval, with no fixed English "to".
///
/// Hosted with accessibility automation on, so iOS only: on the simulator
/// `scripts/check-ios-poi.mjs` pins. They assume a popover's content is in
/// the window's tree, under its transition view, as UIKit presents it, and
/// that the walk cannot read inside a scroll view (so TimePicker's list is
/// read from its rows, hosted on their own, and its scroll from the
/// UIScrollView itself).
final class KozmosTemporalFieldTests: XCTestCase {
    #if os(iOS)
    private static let calendar: Calendar = {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(identifier: "UTC")!
        return calendar
    }()
    private static func day(_ d: Int, _ m: Int = 5, hour: Int = 12) -> Date {
        calendar.date(from: DateComponents(year: 2026, month: m, day: d, hour: hour))!
    }
    private let english = Locale(identifier: "en-US")

    private final class Log {
        var date = KozmosTemporalFieldTests.day(25)
        var start = KozmosTemporalFieldTests.day(25)
        var end = KozmosTemporalFieldTests.day(29)
        var values: [Date] = []
        var ranges: [KozmosDateRangeValue] = []
        var opens: [Bool] = []
    }

    // MARK: The field

    /// One button, named by the label, saying the date in the locale's
    /// medium style, the helper its hint; the drawn label and helper are not
    /// said apart from it.
    @MainActor func testTheDateFieldIsOneButtonThatSaysItsDate() async throws {
        let field = KozmosDatePicker(selection: .constant(Self.day(25)), label: "Visit date", helperText: "Weekdays only")
        try await host(field) { window in
            let button = try self.accessibilityElement(named: "Visit date", in: window)
            XCTAssertTrue(button.accessibilityTraits.contains(.button))
            XCTAssertEqual(button.accessibilityValue, "May 25, 2026")
            XCTAssertEqual(button.accessibilityHint, "Weekdays only")
            let said = self.accessibilityElements(window).compactMap(\.accessibilityLabel)
            XCTAssertFalse(said.contains("Weekdays only"), "the helper said apart: \(said)")
            XCTAssertEqual(said.filter { $0 == "Visit date" }.count, 1, "the label said apart: \(said)")
        }
    }

    /// Unlabelled, the field is named React's "Choose date"; a time field
    /// says its time in the clock asked for.
    @MainActor func testUnlabelledFieldsAreNamedAsReactsAndTimesTakeTheirClock() async throws {
        let fields = VStack {
            KozmosDatePicker(selection: .constant(Self.day(25)))
            KozmosTimePicker(selection: .constant(Self.day(25, hour: 21)), label: "Opens at", hourCycle: .h23)
        }
        try await host(fields) { window in
            XCTAssertNotNil(try? self.accessibilityElement(named: "Choose date", in: window))
            XCTAssertEqual(try self.accessibilityElement(named: "Opens at", in: window).accessibilityValue, "21:00")
        }
    }

    /// Pressed, the field opens Kozmos's calendar on the chosen day; a day
    /// chosen is written, reported, and closes it, with nothing to confirm.
    @MainActor func testTheDateFieldOpensTheCalendarAndAChoiceClosesIt() async throws {
        let log = Log()
        let field = KozmosDatePicker(
            selection: Binding(get: { log.date }, set: { log.date = $0 }), label: "Visit date",
            onOpenChange: { log.opens.append($0) }, onValueChange: { log.values.append($0) }
        )
        try await host(field) { window in
            XCTAssertTrue(try self.accessibilityElement(named: "Visit date", in: window).accessibilityActivate())
            try await self.until("the calendar opens", window) { self.find("Monday, May 25, 2026", window) != nil }
            XCTAssertTrue(try XCTUnwrap(self.find("Monday, May 25, 2026", window)).accessibilityTraits.contains(.selected))
            XCTAssertNotNil(self.find("May 2026", window), "the month's title")
            XCTAssertTrue(try XCTUnwrap(self.find("Wednesday, May 27, 2026", window)).accessibilityActivate())
            try await self.until("the calendar closes", window) { self.find("Monday, May 25, 2026", window) == nil }
            XCTAssertEqual(log.date, Self.day(27), "the day chosen, at the selection's time")
            XCTAssertEqual(log.values, [Self.day(27)])
            XCTAssertEqual(log.opens, [true, false])
        }
    }

    /// Closed without a choice, nothing changes.
    @MainActor func testClosingTheCalendarWithoutAChoiceChangesNothing() async throws {
        let log = Log()
        try await host(OpenHost(log: log)) { window in
            try await self.until("the calendar opens", window) { self.find("Monday, May 25, 2026", window) != nil }
            XCTAssertTrue(try XCTUnwrap(self.find("Close it", window)).accessibilityActivate())
            try await self.until("the calendar closes", window) { self.find("Monday, May 25, 2026", window) == nil }
            XCTAssertEqual(log.date, Self.day(25))
            XCTAssertEqual(log.values, [])
        }
    }

    /// Mixed, the calendar opens on no day: none is selected.
    @MainActor func testAMixedFieldOpensOnNoDay() async throws {
        let field = KozmosDatePicker(selection: .constant(Self.day(25)), label: "Opens on", mixed: true)
        try await host(field) { window in
            XCTAssertTrue(try self.accessibilityElement(named: "Opens on", in: window).accessibilityActivate())
            try await self.until("the calendar opens", window) { self.find("Monday, May 25, 2026", window) != nil }
            let selected = self.accessibilityElements(window).filter {
                $0.accessibilityTraits.contains(.selected) && ($0.accessibilityLabel ?? "").hasSuffix("2026")
            }
            XCTAssertEqual(selected.compactMap(\.accessibilityLabel), [])
        }
    }

    /// Disabled or read only, pressing the field opens nothing.
    @MainActor func testDisabledAndReadOnlyFieldsOpenNothing() async throws {
        for (disabled, readOnly) in [(true, false), (false, true)] {
            let log = Log()
            let fields = VStack {
                KozmosDatePicker(selection: .constant(Self.day(25)), label: "Date", disabled: disabled, readOnly: readOnly,
                                 onOpenChange: { log.opens.append($0) })
                KozmosTimePicker(selection: .constant(Self.day(25)), label: "Time", disabled: disabled, readOnly: readOnly,
                                 onOpenChange: { log.opens.append($0) })
            }
            try await host(fields) { window in
                for name in ["Date", "Time"] {
                    _ = try self.accessibilityElement(named: name, in: window).accessibilityActivate()
                }
                try await Task.sleep(nanoseconds: 500_000_000)
                XCTAssertEqual(log.opens, [], "disabled \(disabled), read only \(readOnly)")
                XCTAssertNil(self.find("Monday, May 25, 2026", window))
            }
        }
    }

    // MARK: The range

    /// Either field opens one calendar; the first day starts the range, the
    /// second ends it, in order, and closes it.
    @MainActor func testTheRangeOpensOneCalendarAndClosesOnItsEnd() async throws {
        let log = Log()
        let range = KozmosDateRangePicker(
            startDate: Binding(get: { log.start }, set: { log.start = $0 }),
            endDate: Binding(get: { log.end }, set: { log.end = $0 }),
            label: "Stay", onOpenChange: { log.opens.append($0) }, onValueChange: { log.ranges.append($0) }
        )
        try await host(range) { window in
            XCTAssertEqual(try self.accessibilityElement(named: "Start date", in: window).accessibilityValue, "May 25, 2026")
            XCTAssertEqual(try self.accessibilityElement(named: "End date", in: window).accessibilityValue, "May 29, 2026")
            XCTAssertTrue(try self.accessibilityElement(named: "End date", in: window).accessibilityActivate())
            try await self.until("the calendar opens", window) { self.find("Monday, May 25, 2026", window) != nil }
            XCTAssertEqual(self.accessibilityElements(window).filter { $0.accessibilityLabel == "Next month" }.count, 1,
                           "one calendar for both fields")
            XCTAssertTrue(try XCTUnwrap(self.find("Thursday, May 21, 2026", window)).accessibilityActivate())
            try await self.until("the start", window) { log.ranges.count == 1 }
            XCTAssertNotNil(self.find("Thursday, May 21, 2026", window), "still open on the start")
            XCTAssertTrue(try XCTUnwrap(self.find("Wednesday, May 27, 2026", window)).accessibilityActivate())
            try await self.until("the calendar closes", window) { self.find("Thursday, May 21, 2026", window) == nil }
            XCTAssertEqual(log.ranges.map(\.start), [Self.day(21), Self.day(21)])
            XCTAssertEqual(log.ranges.map(\.end), [nil, Self.day(27)])
            XCTAssertEqual(log.start, Self.day(21))
            XCTAssertEqual(log.end, Self.day(27))
            XCTAssertEqual(log.opens, [true, false])
        }
    }

    /// The summary is the locale's own interval: no "to", no fixed US order.
    @MainActor func testTheRangesSummaryIsTheLocalesOwnInterval() async throws {
        for identifier in ["de_DE", "en_GB", "ja_JP", "ar_EG"] {
            let locale = Locale(identifier: identifier)
            let start = Self.day(25), end = Self.day(29)
            let range = KozmosDateRangePicker(startDate: .constant(start), endDate: .constant(end), showsCalendarPreview: true)
                .environment(\.locale, locale)
            var style = Date.IntervalFormatStyle(date: .abbreviated, time: .omitted)
            style.locale = locale
            style.timeZone = TimeZone(identifier: "UTC")!
            let expected = (start..<end).formatted(style)
            try await host(range) { window in
                let labels = self.accessibilityElements(window).compactMap(\.accessibilityLabel)
                XCTAssertTrue(labels.contains(expected), "\(identifier): no summary \"\(expected)\" among \(labels)")
                XCTAssertFalse(labels.contains("to"), "\(identifier): a fixed English \"to\" among \(labels)")
            }
        }
    }

    // MARK: TimePicker's list

    /// The time field opens its list.
    @MainActor func testTheTimeFieldOpensItsList() async throws {
        let log = Log()
        let field = KozmosTimePicker(selection: .constant(Self.day(25, hour: 21)), label: "Opens at",
                                     onOpenChange: { log.opens.append($0) })
        try await host(field) { window in
            let before = self.scrollViews(in: window).count
            XCTAssertTrue(try self.accessibilityElement(named: "Opens at", in: window).accessibilityActivate())
            try await self.until("the list opens", window) { self.scrollViews(in: window).count > before }
            XCTAssertEqual(log.opens, [true])
        }
    }

    /// The list's rows, as a Listbox's: each time a button by its words, the
    /// chosen one selected; one pressed is chosen.
    @MainActor func testTheTimeRowsAreAListOfTimes() async throws {
        var chosen: [Int] = []
        let rows = KozmosTimeRows(
            options: KozmosTimeOption.list(step: nil, first: nil, last: nil, locale: english, hourCycle: nil),
            selected: 21 * 60 + 30, active: nil, choose: { chosen.append($0) }
        )
        try await inspectAccessibility(rows, size: CGSize(width: 320, height: 2400)) { window in
            let said = self.accessibilityElements(window)
            XCTAssertEqual(said.count, 48)
            let words = said.compactMap(\.accessibilityLabel).map { $0.replacingOccurrences(of: "\u{202F}", with: " ") }
            XCTAssertEqual(words.first, "12:00 AM")
            XCTAssertEqual(words[43], "9:30 PM")
            XCTAssertTrue(said[43].accessibilityTraits.contains(.selected))
            XCTAssertEqual(said.filter { $0.accessibilityTraits.contains(.selected) }.count, 1)
            XCTAssertTrue(said.allSatisfy { $0.accessibilityTraits.contains(.button) })
            XCTAssertTrue(said[44].accessibilityActivate())
            try await Task.sleep(nanoseconds: 200_000_000)
            XCTAssertEqual(chosen, [22 * 60])
        }
    }

    /// The chosen time is scrolled into view as the list opens: 21:30 is the
    /// 44th row, far below the list's 16rem.
    @MainActor func testTheChosenTimeIsScrolledIntoView() async throws {
        let list = KozmosTimeList(
            options: KozmosTimeOption.list(step: nil, first: nil, last: nil, locale: english, hourCycle: nil),
            selected: 21 * 60 + 30, name: "Opens at", choose: { _ in }, close: {}
        )
        try await host(list) { window in
            let scroll = try XCTUnwrap(self.scrollViews(in: window).first, "no scroll view")
            try await self.until("the list scrolls", window) { scroll.contentOffset.y > 0 }
            let row = 4 + 43 * (44 + 2)
            XCTAssertLessThanOrEqual(scroll.contentOffset.y, CGFloat(row) + 1)
            XCTAssertGreaterThanOrEqual(scroll.contentOffset.y + scroll.bounds.height, CGFloat(row + 44) - 1)
        }
    }

    /// A time chosen keeps the selection's day.
    func testATimeChosenKeepsTheDay() {
        XCTAssertEqual(KozmosTimeOption.chosen(9 * 60 + 15, on: Self.day(25, hour: 21), in: Self.calendar),
                       Self.calendar.date(from: DateComponents(year: 2026, month: 5, day: 25, hour: 9, minute: 15)))
    }

    // MARK: - Hosting and reading

    /// A date picker opened from the start, with a way to close it.
    private struct OpenHost: View {
        let log: Log
        @State private var open = true

        var body: some View {
            VStack {
                Button("Close it") { open = false }.buttonStyle(.plain)
                KozmosDatePicker(
                    selection: Binding(get: { log.date }, set: { log.date = $0 }), label: "Visit date",
                    open: $open, onValueChange: { log.values.append($0) }
                )
            }
        }
    }

    @MainActor private func find(_ label: String, _ window: UIWindow) -> NSObject? {
        accessibilityElements(window).first { $0.accessibilityLabel == label }
    }

    @MainActor private func scrollViews(in view: UIView) -> [UIScrollView] {
        ((view as? UIScrollView).map { [$0] } ?? []) + view.subviews.flatMap { scrollViews(in: $0) }
    }

    @MainActor private func until(_ what: String, _ window: UIWindow, _ done: () -> Bool) async throws {
        let deadline = Date().addingTimeInterval(5)
        while !done() {
            if Date() > deadline {
                XCTFail("\(what) never happened:\n\(describeAccessibility(window))")
                return
            }
            try await Task.sleep(nanoseconds: 50_000_000)
        }
    }

    @MainActor private func host<V: View>(_ view: V, check: (UIWindow) async throws -> Void) async throws {
        try await inspectAccessibility(
            view.frame(width: 358).environment(\.timeZone, TimeZone(identifier: "UTC")!).environment(\.locale, english)
                .frame(maxHeight: .infinity, alignment: .top),
            check: check
        )
    }
    #endif
}
