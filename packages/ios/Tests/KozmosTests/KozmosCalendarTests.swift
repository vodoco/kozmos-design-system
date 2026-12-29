import SwiftUI
import XCTest
#if os(macOS)
import AppKit
#elseif os(iOS)
import SnapshotTesting
import UIKit
#endif

@testable import Kozmos

/// KozmosCalendar is React's Calendar (decision 258): its arithmetic, its
/// keys, its names, its rules for a choice, the month shown and the day that
/// takes focus, its sizes and its colours, each against React's own
/// expectations (`Calendar.test.tsx`, `recipes/calendar.ts`). These run on
/// the Mac (`swift test`); what VoiceOver and the keyboard are given is
/// KozmosCalendarAccessibilityTests', on the simulator.
final class KozmosCalendarTests: XCTestCase {
    private typealias Days = KozmosCalendarDays

    private func day(_ day: Int, month: Int = 5) -> Date {
        DateComponents(calendar: Calendar(identifier: .gregorian), year: 2026, month: month, day: day, hour: 12).date!
    }

    /// 2026-05-25 as React's day number.
    private let may25 = 20598

    func testDefaults() {
        let calendar = KozmosCalendar(selection: .constant(day(25)))
        XCTAssertNil(calendar.minimumDate)
        XCTAssertNil(calendar.maximumDate)
        XCTAssertNil(calendar.locale)
        XCTAssertFalse(calendar.disabled)
        XCTAssertFalse(calendar.readOnly)
        XCTAssertEqual(calendar.months, 1)
        XCTAssertEqual(calendar.previousMonthLabel, "Previous month")
        XCTAssertEqual(calendar.nextMonthLabel, "Next month")
        XCTAssertFalse(calendar.isRange)
        XCTAssertTrue(KozmosCalendar(range: .constant(KozmosDateRangeValue()), months: 2).isRange)
        XCTAssertEqual(KozmosCalendar(range: .constant(KozmosDateRangeValue()), months: 3).months, 2, "one month or two")
    }

    /// React's stories: en-US starts on Sunday, de-DE on Monday, ar-EG on
    /// Saturday, in the Gregorian calendar whatever the locale's own.
    func testTheLocalePicksTheFirstDayOfTheWeek() {
        XCTAssertEqual(KozmosCalendarNames.of(Locale(identifier: "en-US")).firstDay, 0)
        XCTAssertEqual(KozmosCalendarNames.of(Locale(identifier: "de-DE")).firstDay, 1)
        XCTAssertEqual(KozmosCalendarNames.of(Locale(identifier: "ar-EG")).firstDay, 6)
    }

    // MARK: Arithmetic, React's recipe

    func testDaysAreReactsDayNumbers() {
        XCTAssertEqual(Days.day(year: 2026, month: 5, day: 25), may25)
        XCTAssertEqual(Days.day(year: 1970, month: 1, day: 1), 0)
        XCTAssertEqual(Days.day(year: 1969, month: 12, day: 31), -1)
        XCTAssertEqual(Days.day(year: 2024, month: 2, day: 29), 19782)
        for number in [-1, 0, 11017, 19782, may25] {
            let date = Days.civil(number)
            XCTAssertEqual(Days.day(year: date.year, month: date.month, day: date.day), number)
        }
        XCTAssertEqual(Days.weekdayOf(may25), 1, "a Monday")
        XCTAssertEqual(Days.monthOf(may25), 2026 * 12 + 4)
        XCTAssertEqual(Days.firstOfMonth(2026 * 12 + 4), 20574)
    }

    /// React's "keeps the date in a shorter month on the month's last day".
    func testAMonthOnKeepsTheDateOrTheMonthsLastDay() {
        XCTAssertEqual(Days.civil(Days.addMonths(Days.day(year: 2026, month: 1, day: 31), 1)).day, 28)
        let leap = Days.civil(Days.addMonths(Days.day(year: 2028, month: 2, day: 29), 12))
        XCTAssertEqual([leap.year, leap.month, leap.day], [2029, 2, 28])
        XCTAssertEqual(Days.addMonths(may25, -1), Days.day(year: 2026, month: 4, day: 25))
    }

    /// The grid starts on the week's first day: 26 April for en-US, 27 for
    /// de-DE, 25 for ar-EG; six weeks.
    func testTheGridStartsOnTheLocalesFirstDay() {
        let may = Days.monthOf(may25)
        XCTAssertEqual(Days.monthGrid(may, firstDay: 0).first, Days.day(year: 2026, month: 4, day: 26))
        XCTAssertEqual(Days.monthGrid(may, firstDay: 1).first, Days.day(year: 2026, month: 4, day: 27))
        XCTAssertEqual(Days.monthGrid(may, firstDay: 6).first, Days.day(year: 2026, month: 4, day: 25))
        XCTAssertEqual(Days.monthGrid(may, firstDay: 0).count, 42)
    }

    /// React's keyboard tests, from Monday 25 May 2026.
    func testTheKeysMoveAsReactsDo() {
        func to(_ key: KozmosCalendarKey, shift: Bool = false, from: Int? = nil, firstDay: Int = 0, rtl: Bool = false) -> [Int] {
            let date = Days.civil(Days.keyTarget(key, shift: shift, from: from ?? may25, firstDay: firstDay, rtl: rtl))
            return [date.year, date.month, date.day]
        }
        XCTAssertEqual(to(.right), [2026, 5, 26])
        XCTAssertEqual(to(.left), [2026, 5, 24])
        XCTAssertEqual(to(.down), [2026, 6, 1])
        XCTAssertEqual(to(.up), [2026, 5, 18])
        XCTAssertEqual(to(.end), [2026, 5, 30])
        XCTAssertEqual(to(.home), [2026, 5, 24])
        let sunday = Days.day(year: 2026, month: 5, day: 24)
        XCTAssertEqual(to(.pageDown, from: sunday), [2026, 6, 24])
        XCTAssertEqual(to(.pageDown, shift: true, from: sunday), [2027, 5, 24])
        XCTAssertEqual(to(.pageUp, shift: true, from: sunday), [2025, 5, 24])
        // Right to left, the arrows follow the page: Left is the next day.
        XCTAssertEqual(to(.left, rtl: true), [2026, 5, 26])
        XCTAssertEqual(to(.right, rtl: true), [2026, 5, 24])
        // German weeks run Monday to Sunday.
        let wednesday = Days.day(year: 2026, month: 5, day: 27)
        XCTAssertEqual(to(.home, from: wednesday, firstDay: 1), [2026, 5, 25])
        XCTAssertEqual(to(.end, from: wednesday, firstDay: 1), [2026, 5, 31])
    }

    // MARK: Names, as React's Intl formats them

    func testTheLocaleNamesTheMonthTheDaysAndTheWeekdays() {
        let english = KozmosCalendarNames(locale: Locale(identifier: "en-US"))
        XCTAssertEqual(english.title(month: Days.monthOf(may25)), "May 2026")
        XCTAssertEqual(english.full(may25), "Monday, May 25, 2026")
        XCTAssertEqual(english.weekdays, ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"])
        XCTAssertEqual(english.number(may25), "25")
        XCTAssertEqual(english.today, "today")

        let german = KozmosCalendarNames(locale: Locale(identifier: "de-DE"))
        XCTAssertEqual(german.title(month: Days.monthOf(may25)), "Mai 2026")
        XCTAssertEqual(german.full(may25), "Montag, 25. Mai 2026")
        XCTAssertEqual(german.weekdays.first, "Mo")

        // Egypt: Saturday first, in Arabic-Indic digits.
        let arabic = KozmosCalendarNames(locale: Locale(identifier: "ar-EG"))
        // Saturday's short name: V8's CLDR writes السبت, Apple's سبت.
        XCTAssertTrue(arabic.weekdays.first?.contains("سبت") == true, arabic.weekdays.first ?? "-")
        XCTAssertEqual(arabic.number(Days.day(year: 2026, month: 4, day: 25)), "٢٥")

        // Thai's own calendar is Buddhist; the grid and its names stay Gregorian.
        let thai = KozmosCalendarNames(locale: Locale(identifier: "th-TH"))
        XCTAssertTrue(thai.title(month: Days.monthOf(may25)).contains("2026"), thai.title(month: Days.monthOf(may25)))
    }

    // MARK: The calendar's rules

    private func model(
        range: Bool = false, months: Int = 1, single: Int? = nil, start: Int? = nil, end: Int? = nil,
        lowest: Int? = nil, highest: Int? = nil, today: Int? = nil, first: Int? = nil
    ) -> KozmosCalendarModel {
        KozmosCalendarModel(
            range: range, months: months, single: single, start: start, end: end, lowest: lowest, highest: highest,
            today: today ?? may25 - 3, first: first ?? Days.monthOf(may25)
        )
    }

    /// One day: each choice, the chosen one again included, is reported.
    func testOneDayIsChosenEachTime() {
        let calendar = model(single: may25)
        XCTAssertEqual(calendar.choosing(may25 + 2, disabled: false, readOnly: false)?.start, may25 + 2)
        XCTAssertEqual(calendar.choosing(may25, disabled: false, readOnly: false)?.start, may25, "the chosen day again")
    }

    /// React's "chooses a range: a start, then an end, in order, and starts again".
    func testARangeIsAStartThenAnEndInOrderThenStartsAgain() {
        var calendar = model(range: true)
        let first = calendar.choosing(may25, disabled: false, readOnly: false)
        XCTAssertEqual(first?.start, may25)
        XCTAssertNil(first?.end)
        calendar.start = may25
        // An earlier day ends the range there, in order.
        let falling = calendar.choosing(may25 - 4, disabled: false, readOnly: false)
        XCTAssertEqual(falling?.start, may25 - 4)
        XCTAssertEqual(falling?.end, may25)
        let rising = calendar.choosing(may25 + 3, disabled: false, readOnly: false)
        XCTAssertEqual(rising?.start, may25)
        XCTAssertEqual(rising?.end, may25 + 3)
        calendar.start = may25 - 4
        calendar.end = may25
        let again = calendar.choosing(may25 + 4, disabled: false, readOnly: false)
        XCTAssertEqual(again?.start, may25 + 4)
        XCTAssertNil(again?.end, "the next choice starts again")
        // All its days are selected; its ends are drawn chosen, the rest in the band.
        let shown = Days.monthOf(may25)
        let cells = (may25 - 5...may25 + 1).map { calendar.cell($0, in: shown, disabled: false) }
        XCTAssertEqual(cells.map(\.selected), [false, true, true, true, true, true, false])
        XCTAssertEqual(cells.map(\.ends), [false, true, false, false, false, true, false])
        XCTAssertEqual(cells.map(\.inRange), [false, false, true, true, true, false, false])
    }

    /// The grid's keys are the grid's only while it has the keyboard's focus
    /// itself, as React takes them on its table alone: a key on a focused
    /// month button is the button's, and Space chose the keyboard's day, the
    /// arrows and Page Down moved it, as they went on from the button to the
    /// calendar round it. Nothing here focuses a month button (no Full
    /// Keyboard Access, no Mac keyboard navigation), so this reads the rule
    /// the calendar's key handler follows.
    func testAKeyOnAMonthButtonIsNotTheGrids() throws {
        guard #available(iOS 17.0, macOS 14.0, *) else { throw XCTSkip("SwiftUI has the keys from iOS 17 and macOS 14") }
        let keys: [KeyEquivalent] = [.space, .return, .rightArrow, .pageDown, .home, .end]
        let onAButton = keys.map { KozmosCalendarKeyPress.of($0, shift: false, gridFocused: false, enabled: true) }
        XCTAssertEqual(onAButton, Array(repeating: nil, count: keys.count), "a key on a month button chose or moved the grid's day")
        XCTAssertEqual(KozmosCalendarKeyPress.of(.space, shift: false, gridFocused: true, enabled: true), .choose)
        XCTAssertEqual(KozmosCalendarKeyPress.of(.pageDown, shift: true, gridFocused: true, enabled: true), .move(.pageDown, shift: true))
        XCTAssertNil(KozmosCalendarKeyPress.of(.space, shift: false, gridFocused: true, enabled: false), "disabled, nothing")
        XCTAssertNil(KozmosCalendarKeyPress.of("a", shift: false, gridFocused: true, enabled: true), "a key the grid does not take")
    }

    /// With a start and no end, the day under the pointer, or the keyboard's
    /// day, shows where the range would end: in the band, not selected.
    func testARangesEndIsPreviewedFromThePointerOrTheKeyboard() {
        var calendar = model(range: true, start: may25)
        calendar.pointerDay = may25 - 4
        let between = calendar.cell(may25 - 2, in: Days.monthOf(may25), disabled: false)
        XCTAssertTrue(between.inRange)
        XCTAssertFalse(between.selected)
        calendar.pointerDay = nil
        XCTAssertNil(calendar.previewEnd, "nothing previewed without the pointer or the focus")
        calendar.gridFocused = true
        calendar.focusedDay = may25 + 2
        XCTAssertEqual(calendar.previewEnd, may25 + 2)
    }

    /// Disabled, read only, or a closed day: nothing is chosen.
    func testDisabledReadOnlyAndClosedDaysAreNotChosen() {
        var calendar = model(single: may25, lowest: may25 - 15, highest: may25 + 26)
        XCTAssertNil(calendar.choosing(may25 + 1, disabled: true, readOnly: false))
        XCTAssertNil(calendar.choosing(may25 + 1, disabled: false, readOnly: true))
        XCTAssertNil(calendar.choosing(may25 - 16, disabled: false, readOnly: false), "before min")
        XCTAssertNil(calendar.choosing(may25 + 27, disabled: false, readOnly: false), "after max")
        calendar.isUnavailable = { $0 == self.may25 - 2 }
        XCTAssertNil(calendar.choosing(may25 - 2, disabled: false, readOnly: false), "a closed day")
        let closed = calendar.cell(may25 - 2, in: Days.monthOf(may25), disabled: false)
        XCTAssertTrue(closed.closed, "drawn closed and said dimmed")
        XCTAssertFalse(calendar.cell(may25 - 2, in: Days.monthOf(may25), disabled: true).closed,
                       "disabled, the calendar is dimmed as a whole, not each day")
    }

    /// React's "keeps to its bounds": the months stop at them, and so does the keyboard.
    func testTheMonthsAndTheKeyboardKeepToTheBounds() {
        let lowest = Days.day(year: 2026, month: 5, day: 10)
        let highest = Days.day(year: 2026, month: 6, day: 20)
        var calendar = model(single: lowest + 1, lowest: lowest, highest: highest)
        XCTAssertFalse(calendar.canGoBack)
        XCTAssertTrue(calendar.canGoForward)
        XCTAssertEqual(calendar.pressing(.up, shift: false, firstDay: 0, rtl: false).focused, lowest)
        calendar.focusedDay = lowest
        XCTAssertEqual(calendar.pressing(.pageUp, shift: false, firstDay: 0, rtl: false).focused, lowest)
        let forward = calendar.stepping(1)
        XCTAssertEqual(forward.first, Days.monthOf(highest))
        calendar.first = forward.first
        XCTAssertFalse(calendar.canGoForward)
        XCTAssertEqual(calendar.stepping(1).first, Days.monthOf(highest), "no month past the bounds")
        XCTAssertEqual(calendar.clampMonth(Days.monthOf(highest) + 5), Days.monthOf(highest))
        // Two months: the first stops a month before the last day's.
        XCTAssertEqual(model(months: 2, lowest: lowest, highest: highest).clampMonth(Days.monthOf(highest)), Days.monthOf(lowest))
    }

    /// The month a calendar opens on: the default month's, else the value's,
    /// else today's; the keyboard moves the months to show its day.
    func testTheMonthShownAndTheKeyboardsMonth() {
        let calendar = model(single: Days.day(year: 2026, month: 8, day: 3), today: may25)
        XCTAssertEqual(calendar.openingMonth(defaultMonth: nil), 2026 * 12 + 7)
        XCTAssertEqual(calendar.openingMonth(defaultMonth: 2026 * 12 + 1), 2026 * 12 + 1)
        XCTAssertEqual(model(today: may25).openingMonth(defaultMonth: nil), Days.monthOf(may25))
        let start = model(single: may25)
        let down = start.pressing(.down, shift: false, firstDay: 0, rtl: false)
        XCTAssertEqual(down.first, Days.monthOf(may25) + 1, "June shown")
        XCTAssertEqual(down.focused, Days.day(year: 2026, month: 6, day: 1))
        // Two months show June already.
        XCTAssertEqual(model(months: 2, single: may25).pressing(.down, shift: false, firstDay: 0, rtl: false).first,
                       Days.monthOf(may25))
    }

    /// The day that takes focus: the chosen day, else today, else the first
    /// month's first day; only one, and never another month's.
    func testOneDayTakesFocus() {
        XCTAssertEqual(model(single: may25).activeDay, may25)
        XCTAssertEqual(model(today: may25 - 1).activeDay, may25 - 1)
        XCTAssertEqual(model(today: 0).activeDay, 20574, "the month's first day")
        let calendar = model(single: may25)
        let month = Days.monthOf(may25)
        let active = Days.monthGrid(month, firstDay: 0).map { calendar.cell($0, in: month, disabled: false) }.filter(\.active)
        XCTAssertEqual(active.map(\.day), [may25])
        let outside = calendar.cell(Days.day(year: 2026, month: 4, day: 26), in: month, disabled: false)
        XCTAssertTrue(outside.outside)
        XCTAssertFalse(outside.active || outside.selected || outside.today)
        XCTAssertTrue(model(single: may25).cell(may25 - 3, in: month, disabled: false).today)
    }

    // MARK: Look

    /// owned-calendar.css's sizes: 36 days in one month and 40 in a range; on
    /// touch the 44 target's spacing (one month 300 wide, a range's 304, two
    /// months 620), with a pointer 4 (276); they scale with the text.
    func testTheSizesAreReacts() {
        let one = KozmosCalendarMetrics.make(range: false, scale: 1, touch: true)
        XCTAssertEqual([one.day, one.gap, one.header, one.navButton, one.navIcon, one.navGap, one.weekdayRow], [36, 8, 32, 32, 16, 12, 20])
        XCTAssertEqual(one.monthWidth, 300)
        let range = KozmosCalendarMetrics.make(range: true, scale: 1, touch: true)
        XCTAssertEqual([range.day, range.gap], [40, 4])
        XCTAssertEqual(range.monthWidth * 2 + KozmosCalendarMetrics.monthGap, 620)
        let mac = KozmosCalendarMetrics.make(range: false, scale: 1, touch: false)
        XCTAssertEqual([mac.gap, mac.navGap, mac.monthWidth], [4, 4, 276])
        XCTAssertEqual(KozmosCalendarMetrics.make(range: false, scale: 2, touch: true).day, 72)
        XCTAssertEqual(KozmosCalendarMetrics.headerGap, 8)
        XCTAssertEqual(KozmosCalendarMetrics.monthGap, 12)
    }

    /// owned-calendar.css's colours: today background/100; the hover fill
    /// only on an open day not chosen; the band theme/100; the ends theme/500
    /// under the themed button's words; closed days foreground/400.
    func testTheDaysColoursAreReacts() {
        typealias Fill = KozmosCalendarDayFill
        XCTAssertEqual(Fill.of(selected: true, inRange: false, today: true, hovered: true, closed: false, disabled: false), .chosen)
        XCTAssertEqual(Fill.of(selected: false, inRange: true, today: true, hovered: true, closed: false, disabled: false), .band)
        XCTAssertEqual(Fill.of(selected: false, inRange: false, today: true, hovered: true, closed: false, disabled: false), .hover)
        XCTAssertEqual(Fill.of(selected: false, inRange: false, today: true, hovered: true, closed: true, disabled: false), .today)
        XCTAssertEqual(Fill.of(selected: false, inRange: false, today: true, hovered: false, closed: false, disabled: false), .today)
        XCTAssertEqual(Fill.of(selected: false, inRange: false, today: false, hovered: false, closed: false, disabled: false), .none)
        XCTAssertEqual(KozmosCalendarDayInk.of(selected: true, closed: false), .onChosen)
        XCTAssertEqual(KozmosCalendarDayInk.of(selected: true, closed: true), .disabled, "the closed rule after the chosen one")
        XCTAssertEqual(KozmosCalendarDayInk.of(selected: false, closed: false), .text)
    }

    /// Drawn: one month is the size React's is, the chosen day theme/500 and
    /// today background/100. React's day is `--kozmos-calendar-day: 2.25rem`
    /// (36) in one month, 4 apart, and the previous- and next-month buttons
    /// 32 squares 4 apart (owned-calendar.css). Under a coarse pointer, a
    /// phone's or a tablet's finger (GAP-313), the days' 4 grows to the 44
    /// target less the day, 8, and the buttons' 4 becomes 12, 44 less 32: so
    /// React on an iPhone draws the month 7 × 36 + 6 × 8 = 300 wide and 32 +
    /// 8 + 24 + 8 + 6 × 36 + 5 × 8 = 328 tall, its chevrons 44 apart; under a
    /// Mac's fine pointer it keeps the 4s: 276 by 304, the chevrons 36 apart.
    /// iOS is touch, SwiftUI on a Mac is not. Drawn in a window, as an app
    /// draws it: the 26 releases' ImageRenderer leaves some buttons' labels
    /// out.
    @MainActor func testTheMonthIsDrawnAtReactsSize() async throws {
        #if os(iOS) && !targetEnvironment(macCatalyst)
        let gap: CGFloat = 8, buttonGap: CGFloat = 12
        #else
        let gap: CGFloat = 4, buttonGap: CGFloat = 4
        #endif
        let view = KozmosCalendar(selection: .constant(day(25)), locale: Locale(identifier: "en-US"), today: day(22))
            .environment(\.timeZone, Calendar.current.timeZone)
        let drawn = try await drawnAsAnAppDraws(view)
        XCTAssertEqual(drawn.size.width, 7 * 36 + 6 * gap, accuracy: 1)
        // 32 header, 8, 24 weekdays, the gap, six 36 weeks the gap apart.
        let firstWeek = 32 + 8 + 24 + gap
        XCTAssertEqual(drawn.size.height, firstWeek + 6 * 36 + 5 * gap, accuracy: 1)
        let chosen = try DrawnPixels.resolved(KozmosColors.primitivesColorsTheme500, in: .light)
        let box = try XCTUnwrap(drawn.boundingBox(where: DrawnPixels.matches(chosen, tolerance: 4)), "no chosen day drawn")
        XCTAssertEqual(box.width, 36, accuracy: 1)
        XCTAssertEqual(box.height, 36, accuracy: 1)
        // May 25 2026 is the fifth week's Monday: column 1, row 4.
        XCTAssertEqual(box.minX, 36 + gap, accuracy: 1)
        XCTAssertEqual(box.minY, firstWeek + 4 * (36 + gap), accuracy: 1)
        let today = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground100, in: .light)
        // Friday 22 May: column 5, the fourth week.
        let todayAt = CGPoint(x: 5 * (36 + gap), y: firstWeek + 3 * (36 + gap))
        let todayBox = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: todayAt.x - 2, y: todayAt.y - 2, width: 40, height: 40),
                                                       where: DrawnPixels.matches(today, tolerance: 2)), "no today drawn")
        XCTAssertEqual(todayBox.width, 36, accuracy: 1)
        XCTAssertEqual(todayBox.minX, todayAt.x, accuracy: 1)
        XCTAssertEqual(todayBox.minY, todayAt.y, accuracy: 1)
        // The month buttons, found by their chevrons in the 32 header: the
        // next month's at the header's end, the previous one's 32 and the
        // buttons' gap before it. A system chevron is not drawn on its box's
        // centre line, so each button's centre is its chevron's less where
        // that chevron sits in a 32 square drawn alone.
        let ink400 = KozmosColors.primitivesColorsForeground400
        let ink = DrawnPixels.matches(try DrawnPixels.resolved(ink400, in: .light))
        func offset(_ icon: String) async throws -> CGFloat {
            let alone = try await drawnAsAnAppDraws(
                KozmosIcon(icon, size: .sm).environment(\.kozmosIconHostSize, 16).environment(\.kozmosIconHostInk, ink400)
                    .frame(width: 32, height: 32)
            )
            return try XCTUnwrap(alone.boundingBox(where: ink), "no \(icon) drawn").midX - 16
        }
        let end = drawn.size.width
        let nextInk = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: end - 32, y: 0, width: 32, height: 32), where: ink),
                                    "no next-month chevron drawn")
        let previousInk = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: end - 92, y: 0, width: 60, height: 32), where: ink),
                                        "no previous-month chevron drawn")
        let next = nextInk.midX - (try await offset("chevron-right"))
        let previous = previousInk.midX - (try await offset("chevron-left"))
        XCTAssertEqual(next, end - 16, accuracy: 0.5, "the next month's button at the header's end")
        XCTAssertEqual(next - previous, 32 + buttonGap, accuracy: 0.5, "the month buttons \(buttonGap) apart")
    }

    /// What `view` draws at its own size, in a window as an app draws it, on
    /// clear: on iOS hosted as the snapshots are, as KozmosTourStepTests
    /// draws its Close; on a Mac in a borderless window in the Aqua
    /// appearance, read back from AppKit's cache, as KozmosButtonMacBezelTests
    /// draws.
    @MainActor private func drawnAsAnAppDraws<V: View>(_ view: V) async throws -> DrawnPixels {
        #if os(macOS)
        let hosting = NSHostingView(rootView: view.environment(\.colorScheme, .light))
        hosting.frame = CGRect(origin: .zero, size: hosting.fittingSize)
        let window = NSWindow(contentRect: hosting.frame, styleMask: [.borderless], backing: .buffered, defer: false)
        window.appearance = NSAppearance(named: .aqua)
        window.isReleasedWhenClosed = false
        window.backgroundColor = .clear
        window.isOpaque = false
        window.contentView = hosting
        window.orderFront(nil)
        defer { window.close() }
        hosting.layoutSubtreeIfNeeded()
        // At 2 pixels a point, as a Retina Mac draws: a window on no screen
        // caches at 1, where a day's straight edges come out part covered.
        let rep = try XCTUnwrap(NSBitmapImageRep(
            bitmapDataPlanes: nil, pixelsWide: Int(hosting.bounds.width * 2), pixelsHigh: Int(hosting.bounds.height * 2),
            bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB,
            bytesPerRow: 0, bitsPerPixel: 0
        ))
        rep.size = hosting.bounds.size
        hosting.cacheDisplay(in: hosting.bounds, to: rep)
        return try DrawnPixels(try XCTUnwrap(rep.cgImage), scale: 2)
        #else
        let controller = UIHostingController(rootView: view.environment(\.colorScheme, .light))
        controller.view.backgroundColor = .clear
        let size = controller.sizeThatFits(in: UIView.layoutFittingExpandedSize)
        let image = await withCheckedContinuation { continuation in
            Snapshotting<UIViewController, UIImage>.image(size: size).snapshot(controller).run { continuation.resume(returning: $0) }
        }
        let drawn = try XCTUnwrap(image.cgImage)
        return try DrawnPixels(drawn, scale: CGFloat(drawn.width) / size.width)
        #endif
    }

    // MARK: TimePicker's list

    /// React's TimePicker tests: every 30 minutes by default, `step`, `min`
    /// and `max`, the locale's clock or the one asked for.
    func testTheTimeListIsReacts() {
        let gb = KozmosTimeOption.list(step: nil, first: nil, last: nil, locale: Locale(identifier: "en-GB"), hourCycle: nil)
        XCTAssertEqual(gb.count, 48)
        XCTAssertEqual(gb.first?.label, "00:00")
        XCTAssertEqual(gb.last?.label, "23:30")
        let bounded = KozmosTimeOption.list(step: 900, first: 8 * 60, last: 10 * 60, locale: Locale(identifier: "en-GB"), hourCycle: nil)
        XCTAssertEqual(bounded.map(\.label), ["08:00", "08:15", "08:30", "08:45", "09:00", "09:15", "09:30", "09:45", "10:00"])
        let us = KozmosTimeOption.list(step: nil, first: nil, last: nil, locale: Locale(identifier: "en-US"), hourCycle: nil)
        XCTAssertEqual(us[18].label.replacingOccurrences(of: "\u{202F}", with: " "), "9:00 AM")
        let h23 = KozmosTimeOption.list(step: nil, first: nil, last: nil, locale: Locale(identifier: "en-US"), hourCycle: .h23)
        XCTAssertEqual(h23[26].label, "13:00")
        let h12 = KozmosTimeOption.list(step: nil, first: nil, last: nil, locale: Locale(identifier: "en-GB"), hourCycle: .h12)
        XCTAssertTrue(h12[26].label.hasPrefix("1:00"), h12[26].label)
        XCTAssertEqual(KozmosTimeOption.list(step: 30, first: nil, last: nil, locale: Locale(identifier: "en-GB"), hourCycle: nil).count, 48,
                       "under a minute, 30 minutes")
        XCTAssertEqual(KozmosTimeOption.list(step: 3600, first: 600, last: 540, locale: Locale(identifier: "en-GB"), hourCycle: nil), [])
    }

    /// A time chosen is that wall-clock time on the selection's day, as
    /// React's `HH:MM`, on the days the clocks change too. Minutes added to
    /// the day's start count elapsed time: in New York, 09:00 on 8 March 2026
    /// wrote 10:00, and 08:00 on 1 November wrote 07:00. A time the spring
    /// change skips is the next one that exists, as Foundation's `.nextTime`.
    func testATimeChosenIsItsWallClockTimeOnTheDaysTheClocksChange() {
        var newYork = Calendar(identifier: .gregorian)
        newYork.timeZone = TimeZone(identifier: "America/New_York")!
        func on(_ month: Int, _ day: Int, at hour: Int = 12) -> Date {
            newYork.date(from: DateComponents(year: 2026, month: month, day: day, hour: hour))!
        }
        func clock(_ date: Date) -> String {
            let parts = newYork.dateComponents([.month, .day, .hour, .minute], from: date)
            return String(format: "%02d-%02d %02d:%02d", parts.month!, parts.day!, parts.hour!, parts.minute!)
        }
        XCTAssertEqual(clock(KozmosTimeOption.chosen(9 * 60, on: on(3, 8), in: newYork)), "03-08 09:00", "spring forward")
        XCTAssertEqual(clock(KozmosTimeOption.chosen(8 * 60, on: on(11, 1), in: newYork)), "11-01 08:00", "fall back")
        XCTAssertEqual(clock(KozmosTimeOption.chosen(23 * 60 + 30, on: on(11, 1), in: newYork)), "11-01 23:30")
        XCTAssertEqual(clock(KozmosTimeOption.chosen(2 * 60 + 30, on: on(3, 8), in: newYork)), "03-08 03:00",
                       "02:30 never happens there that day: the next time that does")
        XCTAssertEqual(clock(KozmosTimeOption.chosen(0, on: on(3, 8, at: 23), in: newYork)), "03-08 00:00")
        XCTAssertEqual(clock(KozmosTimeOption.chosen(21 * 60, on: on(5, 25), in: newYork)), "05-25 21:00")
    }

    /// The list's keys: the arrows move through the rows, round the ends, as
    /// React's Listbox; Home and End go to the ends.
    func testTheTimeListsKeysMove() {
        XCTAssertEqual(KozmosTimeOption.moved(3, by: .down, count: 5), 4)
        XCTAssertEqual(KozmosTimeOption.moved(4, by: .down, count: 5), 0)
        XCTAssertEqual(KozmosTimeOption.moved(0, by: .up, count: 5), 4)
        XCTAssertEqual(KozmosTimeOption.moved(nil, by: .down, count: 5), 0)
        XCTAssertEqual(KozmosTimeOption.moved(2, by: .home, count: 5), 0)
        XCTAssertEqual(KozmosTimeOption.moved(2, by: .end, count: 5), 4)
        XCTAssertNil(KozmosTimeOption.moved(2, by: .end, count: 0))
    }

    /// The fields write a date in the locale's medium style and a time in
    /// its short one, in the clock asked for.
    func testTheFieldsWriteTheLocalesWords() {
        let utc = TimeZone(identifier: "UTC")!
        let evening = Date(timeIntervalSince1970: 1_779_744_600) // 2026-05-25 21:30 UTC
        XCTAssertEqual(KozmosTemporalFormat.date(evening, locale: Locale(identifier: "en-US"), timeZone: utc), "May 25, 2026")
        XCTAssertEqual(KozmosTemporalFormat.date(evening, locale: Locale(identifier: "de-DE"), timeZone: utc), "25.05.2026")
        func time(_ locale: String, _ cycle: KozmosTimePickerHourCycle?) -> String {
            KozmosTemporalFormat.time(evening, locale: Locale(identifier: locale), timeZone: utc, hourCycle: cycle)
                .replacingOccurrences(of: "\u{202F}", with: " ")
        }
        XCTAssertEqual(time("en-US", nil), "9:30 PM")
        XCTAssertEqual(time("en-US", .h23), "21:30")
        XCTAssertEqual(time("de-DE", nil), "21:30")
        XCTAssertEqual(time("de-DE", .h12), "9:30 PM")
    }
}
