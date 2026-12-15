import SwiftUI
import XCTest

@testable import Kozmos

/// What VoiceOver and the keyboard are given by Kozmos's own calendar
/// (decision 258), as React's grid gives a screen reader: each month a
/// container named by its title, which is a heading; a row a week; each day
/// one element, named by its full date, read in order, a day at a time;
/// another month's days not read; the chosen day selected, today said by
/// the locale's word, a closed day dimmed, a read-only day text. A choice
/// made by VoiceOver's double tap writes the binding and is reported, as a
/// tap's is.
///
/// Hosted in a window with accessibility automation on (without it SwiftUI
/// builds no accessibility tree in a unit test), so iOS only: these run on
/// the simulator `scripts/check-ios-poi.mjs` pins. They assume what the
/// other hosted tests here assume: that the in-process walk reads what
/// VoiceOver reads, outside scroll views (it cannot read inside one, so the
/// months are measured where they fit, at the default text size).
final class KozmosCalendarAccessibilityTests: XCTestCase {
    #if os(iOS)
    private func day(_ day: Int, month: Int = 5) -> Date {
        DateComponents(calendar: Calendar(identifier: .gregorian), year: 2026, month: month, day: day, hour: 12).date!
    }

    private let english = Locale(identifier: "en-US")

    private final class Log {
        var values: [Date] = []
        var ranges: [KozmosDateRangeValue] = []
        var months: [Date] = []
        var selection: Date?
    }

    @MainActor private func labels(_ window: UIWindow) -> [String] {
        accessibilityElements(window).compactMap(\.accessibilityLabel)
    }

    @MainActor private func element(_ label: String, in window: UIWindow) -> NSObject? {
        accessibilityElements(window).first { $0.accessibilityLabel == label }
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

    /// The month's title, its buttons, then each of May's 31 days, in order,
    /// by its full date; April's and June's days are not read, and nor are
    /// the weekdays' short names, which each day's name already says.
    @MainActor func testEachDayIsOneElementInOrderNamedByItsFullDate() async throws {
        let calendar = KozmosCalendar(selection: .constant(day(25)), locale: english, today: day(22))
        try await inspectAccessibility(calendar) { window in
            let said = self.labels(window)
            XCTAssertEqual(Array(said.prefix(3)), ["May 2026", "Previous month", "Next month"], "\(said)")
            let days = Array(said.dropFirst(3))
            XCTAssertEqual(days.count, 31, "\(days)")
            XCTAssertEqual(days.first, "Friday, May 1, 2026")
            XCTAssertEqual(days[24], "Monday, May 25, 2026")
            XCTAssertEqual(days.last, "Sunday, May 31, 2026")
            XCTAssertFalse(said.contains { $0.contains("April") || $0.contains("June") }, "\(said)")
            XCTAssertFalse(said.contains("Sun"), "the weekdays are said by each day")

            let title = try XCTUnwrap(self.element("May 2026", in: window))
            XCTAssertTrue(title.accessibilityTraits.contains(.header), "the month's title is a heading")
            let chosen = try XCTUnwrap(self.element("Monday, May 25, 2026", in: window))
            XCTAssertTrue(chosen.accessibilityTraits.contains(.selected))
            XCTAssertTrue(chosen.accessibilityTraits.contains(.button))
            let today = try XCTUnwrap(self.element("Friday, May 22, 2026", in: window))
            XCTAssertEqual(today.accessibilityValue, "today")
            XCTAssertFalse(today.accessibilityTraits.contains(.selected))
        }
    }

    /// Each week is a row: one container holds a week's days, and no more.
    @MainActor func testEachWeekIsARow() async throws {
        let calendar = KozmosCalendar(selection: .constant(day(25)), locale: english, today: day(22))
        try await inspectAccessibility(calendar) { window in
            let rows = self.accessibilityNodes(window)
                .filter { !$0.isAccessibilityElement }
                .map { self.accessibilityElements($0).compactMap(\.accessibilityLabel) }
            let week = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
                .enumerated().map { "\($0.element), May \($0.offset + 3), 2026" }
            XCTAssertTrue(rows.contains(week), "no row holds 3 to 9 May alone:\n\(self.describeAccessibility(window))")
            XCTAssertTrue(rows.contains(["Friday, May 1, 2026", "Saturday, May 2, 2026"]), "the first week's row")
        }
    }

    /// Read only, the days are read as text, not dimmed, and a double tap
    /// chooses nothing.
    @MainActor func testReadOnlyDaysAreReadNotChosen() async throws {
        let log = Log()
        let selection = Binding<Date>(get: { log.selection ?? self.day(25) }, set: { log.selection = $0 })
        let calendar = KozmosCalendar(selection: selection, locale: english, readOnly: true, today: day(22),
                                      onValueChange: { log.values.append($0) })
        try await inspectAccessibility(calendar) { window in
            let day = try XCTUnwrap(self.element("Wednesday, May 27, 2026", in: window))
            XCTAssertFalse(day.accessibilityTraits.contains(.button), "a read-only day is not a button")
            XCTAssertFalse(day.accessibilityTraits.contains(.notEnabled), "a read-only day is not dimmed")
            _ = day.accessibilityActivate()
            try await Task.sleep(nanoseconds: 300_000_000)
            XCTAssertNil(log.selection)
            XCTAssertEqual(log.values, [])
        }
    }

    /// Disabled, every day and both buttons are dimmed; out of bounds, the
    /// days are still read, dimmed, and the month before is out of reach.
    @MainActor func testDisabledAndClosedDaysAreDimmed() async throws {
        try await inspectAccessibility(KozmosCalendar(selection: .constant(day(25)), locale: english, disabled: true)) { window in
            for label in ["Monday, May 25, 2026", "Previous month", "Next month"] {
                let found = try XCTUnwrap(self.element(label, in: window), label)
                XCTAssertTrue(found.accessibilityTraits.contains(.notEnabled), "\(label) is not dimmed")
            }
        }
        let bounded = KozmosCalendar(
            selection: .constant(day(11)), minimumDate: day(10), maximumDate: day(20, month: 6), locale: english,
            isDateUnavailable: { Calendar(identifier: .gregorian).component(.day, from: $0) == 23 }
        )
        try await inspectAccessibility(bounded) { window in
            let before = try XCTUnwrap(self.element("Saturday, May 9, 2026", in: window), "a day out of bounds is read")
            XCTAssertTrue(before.accessibilityTraits.contains(.notEnabled))
            let closed = try XCTUnwrap(self.element("Saturday, May 23, 2026", in: window), "a closed day is read")
            XCTAssertTrue(closed.accessibilityTraits.contains(.notEnabled))
            XCTAssertFalse(try XCTUnwrap(self.element("Sunday, May 10, 2026", in: window)).accessibilityTraits.contains(.notEnabled))
            XCTAssertTrue(try XCTUnwrap(self.element("Previous month", in: window)).accessibilityTraits.contains(.notEnabled))
        }
    }

    /// A double tap chooses a day, keeping the selection's time of day, and
    /// is reported each time, the chosen day again included.
    @MainActor func testADoubleTapChoosesADayEachTime() async throws {
        let log = Log()
        let selection = Binding<Date>(get: { log.selection ?? self.day(25) }, set: { log.selection = $0 })
        let calendar = KozmosCalendar(selection: selection, locale: english, onValueChange: { log.values.append($0) })
        try await inspectAccessibility(calendar) { window in
            XCTAssertTrue(try XCTUnwrap(self.element("Wednesday, May 27, 2026", in: window)).accessibilityActivate())
            try await self.until("the 27th chosen", window) { log.values.count == 1 }
            XCTAssertEqual(log.selection, self.day(27))
            XCTAssertTrue(try XCTUnwrap(self.element("Wednesday, May 27, 2026", in: window)).accessibilityActivate())
            try await self.until("the 27th chosen again", window) { log.values.count == 2 }
            XCTAssertEqual(log.values, [self.day(27), self.day(27)])
        }
    }

    /// The next month's button shows June, says so, and reports its first day.
    @MainActor func testTheMonthButtonsMoveTheMonth() async throws {
        let log = Log()
        let calendar = KozmosCalendar(selection: .constant(day(25)), locale: english, onMonthChange: { log.months.append($0) })
        try await inspectAccessibility(calendar) { window in
            XCTAssertTrue(try XCTUnwrap(self.element("Next month", in: window)).accessibilityActivate())
            try await self.until("June shown", window) { self.element("June 2026", in: window) != nil }
            XCTAssertEqual(log.months.count, 1)
            let first = try XCTUnwrap(log.months.first)
            XCTAssertEqual(Calendar(identifier: .gregorian).dateComponents([.year, .month, .day], from: first),
                           DateComponents(year: 2026, month: 6, day: 1))
        }
    }

    /// A range over two months: each month its own grid, one pair of
    /// buttons; a start, then an earlier end, reported in order.
    @MainActor func testARangeOverTwoMonths() async throws {
        let log = Log()
        var held = KozmosDateRangeValue()
        let range = Binding<KozmosDateRangeValue>(get: { held }, set: { held = $0 })
        let calendar = KozmosCalendar(range: range, locale: english, months: 2, defaultMonth: day(1),
                                      onValueChange: { log.ranges.append($0) })
        try await inspectAccessibility(calendar, size: CGSize(width: 700, height: 500)) { window in
            let said = self.labels(window)
            XCTAssertTrue(said.contains("May 2026") && said.contains("June 2026"), "\(said)")
            XCTAssertEqual(said.filter { $0 == "Next month" }.count, 1)
            XCTAssertEqual(said.filter { $0 == "Previous month" }.count, 1)
            XCTAssertTrue(try XCTUnwrap(self.element("Monday, May 25, 2026", in: window)).accessibilityActivate())
            try await self.until("the start", window) { log.ranges.count == 1 }
            XCTAssertTrue(try XCTUnwrap(self.element("Thursday, May 21, 2026", in: window)).accessibilityActivate())
            try await self.until("the end", window) { log.ranges.count == 2 }
            XCTAssertEqual(log.ranges, [
                KozmosDateRangeValue(start: self.day(25).startOfDay, end: nil),
                KozmosDateRangeValue(start: self.day(21).startOfDay, end: self.day(25).startOfDay),
            ])
        }
    }

    /// Two months side by side where they fit (React's 620), stacked on a phone.
    @MainActor func testTwoMonthsStackWhereTheyDoNotFit() async throws {
        let calendar = KozmosCalendar(range: .constant(KozmosDateRangeValue()), locale: english, months: 2, defaultMonth: day(1))
        try await inspectAccessibility(calendar, size: CGSize(width: 700, height: 500)) { window in
            let may = try XCTUnwrap(self.element("May 2026", in: window)).accessibilityFrame
            let june = try XCTUnwrap(self.element("June 2026", in: window)).accessibilityFrame
            XCTAssertEqual(may.minY, june.minY, accuracy: 1, "side by side")
            XCTAssertGreaterThan(june.minX, may.maxX)
        }
        try await inspectAccessibility(calendar, size: CGSize(width: 390, height: 844)) { window in
            let may = try XCTUnwrap(self.element("May 2026", in: window)).accessibilityFrame
            let june = try XCTUnwrap(self.element("June 2026", in: window)).accessibilityFrame
            XCTAssertGreaterThan(june.minY, may.maxY, "stacked")
        }
    }

    /// Right to left, the days run from the right.
    @MainActor func testRightToLeftTheDaysRunFromTheRight() async throws {
        let calendar = KozmosCalendar(selection: .constant(day(25)), locale: english)
            .environment(\.layoutDirection, .rightToLeft)
        try await inspectAccessibility(calendar) { window in
            let first = try XCTUnwrap(self.element("Sunday, May 3, 2026", in: window)).accessibilityFrame
            let second = try XCTUnwrap(self.element("Monday, May 4, 2026", in: window)).accessibilityFrame
            XCTAssertGreaterThan(first.minX, second.minX)
        }
    }

    /// `autoFocus`: the grid takes the keyboard's focus as it appears, and
    /// its day, the chosen one, draws React's ring (theme/600); without it,
    /// no ring. This assumes, as KozmosTourStepTests found on the simulator,
    /// that SwiftUI gives a focusable view the focus asked for in code with
    /// no hardware keyboard attached.
    @MainActor func testAutoFocusPutsTheKeyboardOnTheChosenDay() async throws {
        guard #available(iOS 17.0, *) else { throw XCTSkip("a view takes a keyboard's focus from iOS 17") }
        func ring(_ autoFocus: Bool) async throws -> Int {
            let view = KozmosCalendar(selection: .constant(day(25)), locale: english, today: day(22), autoFocus: autoFocus)
                .frame(width: 390, height: 500, alignment: .topLeading)
            let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 500))
            window.rootViewController = UIHostingController(rootView: view)
            window.makeKeyAndVisible()
            defer { window.isHidden = true }
            try await Task.sleep(nanoseconds: 800_000_000)
            let image = UIGraphicsImageRenderer(bounds: window.bounds).image { _ in
                window.drawHierarchy(in: window.bounds, afterScreenUpdates: true)
            }
            let drawn = try RenderedPixels(image, pointWidth: 390)
            let ink = try DrawnPixels.resolved(KozmosColors.primitivesColorsTheme600, in: .light)
            return drawn.count(in: CGRect(x: 0, y: 0, width: 390, height: 500)) { r, g, b in
                abs(Int(r) - Int(ink.r)) <= 6 && abs(Int(g) - Int(ink.g)) <= 6 && abs(Int(b) - Int(ink.b)) <= 6
            }
        }
        let focused = try await ring(true)
        let unfocused = try await ring(false)
        XCTAssertGreaterThan(focused, 100, "no ring round the chosen day")
        XCTAssertEqual(unfocused, 0, "a ring with no keyboard focus")
    }
    #endif
}

private extension Date {
    /// The day's start, in the test's own time zone, as a chosen range's
    /// first day is set with no time of its own to keep.
    var startOfDay: Date { Calendar.current.startOfDay(for: self) }
}
