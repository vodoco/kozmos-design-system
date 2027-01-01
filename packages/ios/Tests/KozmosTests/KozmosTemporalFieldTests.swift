import SwiftUI
import XCTest
#if os(iOS)
import UIKit
#endif
@testable import Kozmos

/// Decision 258 (15 Dec 2026): the pickers open Kozmos's own calendar and
/// time list in Kozmos's Popover, not the system's pickers. Each is a Kozmos
/// field, one button VoiceOver hears named by its label and saying its
/// value; pressed, it opens its panel in a popover UIKit may put on any side
/// of it. Disabled or read only, it opens nothing. The range's summary is
/// the locale's own interval, with no fixed English "to". The panel scrolls
/// where the month is taller than its room.
///
/// Hosted with accessibility automation on, so iOS only: on the simulator
/// `scripts/check-ios-poi.mjs` pins. These tests run in no app, and there no
/// presentation ever finishes (a SwiftUI popover or sheet, or a UIKit
/// popover: the controller is presented and its view never reaches a
/// window). What happens in the open popover, a choice closing it, a tap
/// outside it, the range's two days, the time list, is tested where UIKit
/// presents it, in the interaction host's app: `InteractionTests`,
/// "Decision 258". TimePicker's rows and its scroll are read here from the
/// list hosted on its own.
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

    /// Disabled or read only, pressing the field opens nothing. An enabled
    /// field pressed after them is waited for: by the time it opens, theirs
    /// have been handled, however slow the machine.
    @MainActor func testDisabledAndReadOnlyFieldsOpenNothing() async throws {
        for (disabled, readOnly) in [(true, false), (false, true)] {
            let log = Log()
            var after: [Bool] = []
            let fields = VStack {
                KozmosDatePicker(selection: .constant(Self.day(25)), label: "Date", disabled: disabled, readOnly: readOnly,
                                 onOpenChange: { log.opens.append($0) })
                KozmosTimePicker(selection: .constant(Self.day(25)), label: "Time", disabled: disabled, readOnly: readOnly,
                                 onOpenChange: { log.opens.append($0) })
                KozmosTimePicker(selection: .constant(Self.day(25)), label: "After", onOpenChange: { after.append($0) })
            }
            try await host(fields) { window in
                for name in ["Date", "Time"] {
                    _ = try self.accessibilityElement(named: name, in: window).accessibilityActivate()
                }
                XCTAssertTrue(try self.accessibilityElement(named: "After", in: window).accessibilityActivate())
                try await self.until("the enabled field opens", window) { after == [true] }
                XCTAssertEqual(log.opens, [], "disabled \(disabled), read only \(readOnly)")
            }
        }
    }

    /// Pressed, each field asks UIKit for a popover on whichever side has
    /// room. SwiftUI, from iOS 18.1, keeps a popover given an arrow edge on
    /// that one side: the bottom edge's put it above the field, so a field
    /// at the top of the screen opened a sliver of its calendar.
    @MainActor func testEachFieldOpensItsPanelInAPopoverOnAnySide() async throws {
        let log = Log()
        let fields = VStack {
            KozmosDatePicker(selection: .constant(Self.day(25)), label: "Date", onOpenChange: { log.opens.append($0) })
            KozmosDateRangePicker(startDate: .constant(Self.day(25)), endDate: .constant(Self.day(29)), label: "Stay",
                                  onOpenChange: { log.opens.append($0) })
            KozmosTimePicker(selection: .constant(Self.day(25)), label: "Time", onOpenChange: { log.opens.append($0) })
        }
        for name in ["Date", "Start date", "Time"] {
            try await host(fields) { window in
                XCTAssertTrue(try self.accessibilityElement(named: name, in: window).accessibilityActivate())
                try await self.until("\(name) asks for its popover", window) {
                    window.rootViewController?.presentedViewController != nil
                }
                let popover = try XCTUnwrap(window.rootViewController?.presentedViewController?.popoverPresentationController,
                                            "\(name): presented, not in a popover")
                XCTAssertEqual(popover.permittedArrowDirections, .any, "\(name): kept on one side")
            }
        }
        XCTAssertEqual(log.opens, [true, true, true])
    }

    /// The panel scrolls where the month is taller than its room: at the
    /// largest text, in the room UIKit gave the popover on the pinned iPhone
    /// (382 by 629); at the default size it fits and does not scroll.
    @MainActor func testThePanelScrollsWhereTheMonthIsTallerThanItsRoom() async throws {
        for (size, scrolls) in [(DynamicTypeSize.large, false), (.accessibility5, true)] {
            let panel = KozmosTemporalPanel(name: "Visit date", onEscape: {}) {
                KozmosCalendar(selection: .constant(Self.day(25)), locale: self.english, today: Self.day(22))
            }
            .frame(width: 382, height: 629, alignment: .top)
            .environment(\.dynamicTypeSize, size)
            try await inspectAccessibility(panel) { window in
                let tall = self.scrollViews(in: window).filter { $0.contentSize.height > $0.bounds.height + 1 }
                XCTAssertEqual(!tall.isEmpty, scrolls, "\(size): scroll views \(self.scrollViews(in: window).map { ($0.bounds, $0.contentSize) })")
            }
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
            try await self.until("a time chosen", window) { !chosen.isEmpty }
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
            let row = CGFloat(4 + 43 * (44 + 2))
            // The list scrolls as it opens and again once it is laid out, so
            // its first move may still stop short.
            try await self.until("the chosen row is in view", window) {
                scroll.contentOffset.y > 0 && scroll.contentOffset.y + scroll.bounds.height >= row + 44 - 1
            }
            XCTAssertLessThanOrEqual(scroll.contentOffset.y, row + 1)
        }
    }

    /// A time chosen keeps the selection's day.
    func testATimeChosenKeepsTheDay() {
        XCTAssertEqual(KozmosTimeOption.chosen(9 * 60 + 15, on: Self.day(25, hour: 21), in: Self.calendar),
                       Self.calendar.date(from: DateComponents(year: 2026, month: 5, day: 25, hour: 9, minute: 15)))
    }

    // MARK: - Hosting and reading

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
