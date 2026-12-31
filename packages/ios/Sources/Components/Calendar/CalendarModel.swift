import Foundation
import SwiftUI

/// React's calendar recipe (`packages/react/src/recipes/calendar.ts`) in
/// Swift: the calendar's arithmetic, its keyboard and its names, for
/// `KozmosCalendar` and the pickers that open it (decision 258).
///
/// A day is a whole number, as React's is: days since 1970-01-01 in the
/// proleptic Gregorian calendar, so a step is +1 and an order is <. A month
/// is year × 12 + its index, so a step is ±1. Nothing here reads a clock or
/// a time zone: a `Date` becomes a day, and a day a `Date`, only through
/// `KozmosCalendarDays.day(of:in:)` and `date(of:keeping:in:)`, in the
/// time zone the view is given.
enum KozmosCalendarDays {
    /// The day a Gregorian date is (Howard Hinnant's `days_from_civil`).
    static func day(year: Int, month: Int, day: Int) -> Int {
        let y = month <= 2 ? year - 1 : year
        let era = (y >= 0 ? y : y - 399) / 400
        let yoe = y - era * 400
        let doy = (153 * (month + (month > 2 ? -3 : 9)) + 2) / 5 + day - 1
        let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy
        return era * 146_097 + doe - 719_468
    }

    /// The Gregorian date a day is (Hinnant's `civil_from_days`).
    static func civil(_ day: Int) -> (year: Int, month: Int, day: Int) {
        let z = day + 719_468
        let era = (z >= 0 ? z : z - 146_096) / 146_097
        let doe = z - era * 146_097
        let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146_096) / 365
        let doy = doe - (365 * yoe + yoe / 4 - yoe / 100)
        let mp = (5 * doy + 2) / 153
        let d = doy - (153 * mp + 2) / 5 + 1
        let m = mp + (mp < 10 ? 3 : -9)
        return (yoe + era * 400 + (m <= 2 ? 1 : 0), m, d)
    }

    /// A day as React writes it, `2026-05-14`: in Latin digits, whatever the
    /// reader's are.
    static func iso(_ day: Int) -> String {
        let date = civil(day)
        return String(format: "%04d-%02d-%02d", date.year, date.month, date.day)
    }

    /// A month as one number, year × 12 + its index.
    static func monthOf(_ day: Int) -> Int {
        let date = civil(day)
        return date.year * 12 + date.month - 1
    }

    static func firstOfMonth(_ month: Int) -> Int {
        let year = Int((Double(month) / 12).rounded(.down))
        return Self.day(year: year, month: month - year * 12 + 1, day: 1)
    }

    /// 0 for Sunday to 6 for Saturday: 1970-01-01 was a Thursday.
    static func weekdayOf(_ day: Int) -> Int { ((day + 4) % 7 + 7) % 7 }

    /// The same date `months` later, on the month's last day where it has fewer.
    static func addMonths(_ day: Int, _ months: Int) -> Int {
        let target = monthOf(day) + months
        let length = firstOfMonth(target + 1) - firstOfMonth(target)
        return firstOfMonth(target) + min(civil(day).day, length) - 1
    }

    /// The 42 days a month's grid shows: six weeks from its first week's start.
    static func monthGrid(_ month: Int, firstDay: Int) -> [Int] {
        let first = firstOfMonth(month)
        let start = first - (weekdayOf(first) - firstDay + 7) % 7
        return (0..<42).map { start + $0 }
    }

    static func within(_ day: Int, _ low: Int?, _ high: Int?) -> Bool {
        (low.map { day >= $0 } ?? true) && (high.map { day <= $0 } ?? true)
    }

    /// The day a navigation key moves to from `from`: the arrows a day or a
    /// week (left and right as the page reads, `rtl`), Home and End the
    /// week's ends from the locale's first day, Page Up and Page Down a
    /// month, with Shift a year. React's `calendarKeyTarget`.
    static func keyTarget(_ key: KozmosCalendarKey, shift: Bool, from: Int, firstDay: Int, rtl: Bool) -> Int {
        let back = rtl ? 1 : -1
        let weekStart = from - (weekdayOf(from) - firstDay + 7) % 7
        switch key {
        case .left: return from + back
        case .right: return from - back
        case .up: return from - 7
        case .down: return from + 7
        case .home: return weekStart
        case .end: return weekStart + 6
        case .pageUp: return addMonths(from, shift ? -12 : -1)
        case .pageDown: return addMonths(from, shift ? 12 : 1)
        }
    }

    /// The range after `day` is chosen, as React's `choose()`: the start
    /// alone when there is none or both ends are chosen; else both ends, in
    /// order, whichever was chosen first.
    static func rangeAfter(start: Int?, end: Int?, day: Int) -> (start: Int, end: Int?) {
        guard let start, end == nil else { return (day, nil) }
        return (min(start, day), max(start, day))
    }

    // MARK: Dates

    /// The Gregorian calendar in `timeZone`, named in `locale`.
    static func gregorian(in locale: Locale = Locale(identifier: "en_US_POSIX"), timeZone: TimeZone = .current) -> Calendar {
        var calendar = Calendar(identifier: .gregorian)
        calendar.locale = locale
        calendar.timeZone = timeZone
        return calendar
    }

    /// The day `date` falls on in `calendar`'s time zone.
    static func day(of date: Date, in calendar: Calendar) -> Int {
        let parts = calendar.dateComponents([.year, .month, .day], from: date)
        return day(year: parts.year ?? 1970, month: parts.month ?? 1, day: parts.day ?? 1)
    }

    /// A day as a `Date`: at the time of day `keeping` has, as SwiftUI's
    /// `DatePicker` keeps a selection's time when a day is chosen, else at
    /// the day's start.
    static func date(of day: Int, keeping: Date? = nil, in calendar: Calendar) -> Date {
        let date = civil(day)
        var parts = DateComponents(year: date.year, month: date.month, day: date.day)
        if let keeping {
            let time = calendar.dateComponents([.hour, .minute, .second, .nanosecond], from: keeping)
            parts.hour = time.hour
            parts.minute = time.minute
            parts.second = time.second
            parts.nanosecond = time.nanosecond
            if let kept = calendar.date(from: parts) { return kept }
        }
        parts.hour = 12
        let noon = calendar.date(from: parts) ?? Date(timeIntervalSince1970: TimeInterval(day) * 86_400)
        return calendar.startOfDay(for: noon)
    }

    /// The first day of `month`, as a `Date` at its start.
    static func date(ofMonth month: Int, in calendar: Calendar) -> Date {
        date(of: firstOfMonth(month), in: calendar)
    }
}

/// The keys that move the calendar's day, as the WAI-ARIA grid's.
enum KozmosCalendarKey: CaseIterable {
    case left, right, up, down, home, end, pageUp, pageDown
}

/// What a calendar names in its locale: its months, its days, its weekdays
/// and its digits, formatted as React's `calendarNames` formats them with
/// `Intl.DateTimeFormat` in the Gregorian calendar: the month as
/// `{ month: "long", year: "numeric" }` ("May 2026"), a day as
/// `{ dateStyle: "full" }` ("Monday, May 25, 2026"), a weekday as
/// `{ weekday: "short" }` ("Mon", German "Mo"), and the day's number in the
/// locale's digits. Both read ICU's patterns, so they agree.
final class KozmosCalendarNames {
    let locale: Locale
    /// The first day of the week, 0 for Sunday to 6 for Saturday.
    let firstDay: Int
    /// The weekdays' short names, from the first day of the week.
    let weekdays: [String]
    /// The locale's own word for today, said after today's date.
    let today: String
    private let titles: DateFormatter
    private let fulls: DateFormatter
    private let digits: NumberFormatter

    init(locale: Locale) {
        self.locale = locale
        let utc = TimeZone(identifier: "UTC") ?? .current
        var calendar = Calendar(identifier: .gregorian)
        calendar.locale = locale
        calendar.timeZone = utc
        firstDay = (calendar.firstWeekday - 1 + 7) % 7
        func formatter(_ template: String?) -> DateFormatter {
            let made = DateFormatter()
            made.locale = locale
            made.calendar = calendar
            made.timeZone = utc
            if let template { made.setLocalizedDateFormatFromTemplate(template) }
            return made
        }
        titles = formatter("yMMMM")
        fulls = formatter(nil)
        fulls.dateStyle = .full
        fulls.timeStyle = .none
        let weekday = formatter("EEE")
        // 1970-01-04 was a Sunday: day 3.
        let first = firstDay
        weekdays = (0..<7).map { index in
            weekday.string(from: Date(timeIntervalSince1970: TimeInterval(((first + index) % 7) + 3) * 86_400))
        }
        digits = NumberFormatter()
        digits.locale = locale
        digits.numberStyle = .none
        digits.usesGroupingSeparator = false
        let relative = RelativeDateTimeFormatter()
        relative.locale = locale
        relative.dateTimeStyle = .named
        relative.formattingContext = .standalone
        today = relative.localizedString(from: DateComponents(day: 0))
    }

    /// The month's title: "May 2026".
    func title(month: Int) -> String {
        titles.string(from: Self.instant(KozmosCalendarDays.firstOfMonth(month)))
    }

    /// The day's full date: "Monday, May 25, 2026".
    func full(_ day: Int) -> String { fulls.string(from: Self.instant(day)) }

    /// The day of the month, in the locale's digits: "25", "٢٥".
    func number(_ day: Int) -> String {
        let value = KozmosCalendarDays.civil(day).day
        return digits.string(from: NSNumber(value: value)) ?? String(value)
    }

    private static func instant(_ day: Int) -> Date { Date(timeIntervalSince1970: TimeInterval(day) * 86_400) }

    private static let lock = NSLock()
    private static var made: [String: KozmosCalendarNames] = [:]

    /// The names for `locale`, made once.
    static func of(_ locale: Locale) -> KozmosCalendarNames {
        lock.lock()
        defer { lock.unlock() }
        if let found = made[locale.identifier] { return found }
        let names = KozmosCalendarNames(locale: locale)
        made[locale.identifier] = names
        return names
    }
}

/// The calendar's sizes, React's `owned-calendar.css` in points: a 36 day in
/// one month and a 40 day in a range, with the Control corner; a 32 header
/// and 32 month buttons with a 16 chevron; a 20 weekday row 4 above the
/// weeks' spacing; 8 between the header and the weekdays; months 12 apart.
/// Every size React writes in rems scales with the reader's text size, as a
/// rem does (`scale`); the 4, 8 and 12 React writes in pixels do not.
///
/// On touch (iOS), React's `@media (pointer: coarse)` rule (GAP-313): each
/// day and month button holds a 44 target, its look unchanged, and the space
/// between them grows until neighbouring targets meet: one month's 36 days
/// are 8 apart (36 + 8 = 44), a range's 40 days keep their 4, and the month
/// buttons are 12 apart. With a pointer (a Mac), the days are 4 apart and
/// the buttons 4.
struct KozmosCalendarMetrics: Equatable {
    var day: CGFloat
    var gap: CGFloat
    var header: CGFloat
    var navButton: CGFloat
    var navIcon: CGFloat
    var navGap: CGFloat
    var weekdayRow: CGFloat
    var tapTarget: CGFloat

    static let weekdayPadding = KozmosDimensions.primitivesLayoutSpacing50
    static let headerGap = KozmosDimensions.primitivesLayoutSpacing100
    static let monthGap = KozmosDimensions.primitivesLayoutSpacing150

    static func make(range: Bool, scale: CGFloat, touch: Bool) -> KozmosCalendarMetrics {
        let px = KozmosDimensions.primitivesLayoutSpacing50
        let day = (range ? 40 : 36) * scale
        let tap: CGFloat = 44 * scale
        let button: CGFloat = 32 * scale
        return KozmosCalendarMetrics(
            day: day,
            gap: touch ? max(px, tap - day) : px,
            header: 32 * scale,
            navButton: button,
            navIcon: 16 * scale,
            navGap: touch ? max(px, tap - button) : px,
            weekdayRow: 20 * scale,
            tapTarget: touch ? tap : 0
        )
    }

    /// A month's width: seven days and the six spaces between them.
    var monthWidth: CGFloat { 7 * day + 6 * gap }

    /// The hit area round a day or a button of `size`: the 44 target on
    /// touch, never less than what is drawn.
    func reach(_ size: CGFloat) -> CGFloat { max(0, (tapTarget - size) / 2) }

    /// Whether this device is touch first, so React's coarse-pointer rule
    /// holds: an iPhone or an iPad; not a Mac, nor Mac Catalyst.
    static var touch: Bool {
        #if os(iOS) && !targetEnvironment(macCatalyst)
        return true
        #else
        return false
        #endif
    }
}

/// How a day is filled and inked, React's `owned-calendar.css` cascade: today
/// is background/100 at rest; a day under the pointer (or the finger) takes
/// the hover fill unless it is closed, chosen or in the range; the range's
/// days are theme/100; a chosen day and a range's ends are theme/500 under
/// the themed button's words (decision 59). A closed day (out of bounds or
/// unavailable, and the calendar not disabled) and a neighbouring month's
/// day are foreground/400, the closed rule after the chosen one, as React's.
enum KozmosCalendarDayFill: Equatable { case none, today, hover, band, chosen, disabledBand, disabledChosen }
enum KozmosCalendarDayInk: Equatable { case text, disabled, onChosen }

extension KozmosCalendarDayFill {
    static func of(selected: Bool, inRange: Bool, today: Bool, hovered: Bool, closed: Bool, disabled: Bool) -> Self {
        // Disabled, the choice is still read, in grey; today, which nothing
        // can be done with, is a day as any other.
        if disabled { return selected ? .disabledChosen : inRange ? .disabledBand : .none }
        if selected { return .chosen }
        if inRange { return .band }
        if hovered && !closed { return .hover }
        return today ? .today : .none
    }

    var color: Color {
        switch self {
        case .none: return .clear
        case .today: return KozmosColors.primitivesColorsBackground100
        case .hover: return KozmosColors.semanticsHoverFill
        case .band: return KozmosColors.primitivesColorsTheme100
        case .chosen: return KozmosColors.primitivesColorsTheme500
        case .disabledBand: return KozmosDisabledLook.quietFill
        case .disabledChosen: return KozmosDisabledLook.fill
        }
    }
}

extension KozmosCalendarDayInk {
    static func of(selected: Bool, closed: Bool, disabled: Bool = false) -> Self {
        if closed || disabled { return .disabled }
        return selected ? .onChosen : .text
    }

    var color: Color {
        switch self {
        case .text: return KozmosInk.default
        case .disabled: return KozmosDisabledLook.ink
        case .onChosen: return KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle
        }
    }
}

/// A range of days, either end of which may be unchosen yet, as React's
/// `DateRangeValue`: `{ start }` once a first day is chosen, `{ start, end }`,
/// in order, once the second is.
public struct KozmosDateRangeValue: Equatable, Hashable {
    public var start: Date?
    public var end: Date?

    public init(start: Date? = nil, end: Date? = nil) {
        self.start = start
        self.end = end
    }
}

/// What a day draws and says, from React's `Calendar`: a neighbouring
/// month's day is drawn for the eye only; a day in the month says its full
/// date, and whether it is chosen (`selected`, React's `aria-selected`: the
/// chosen day, or a chosen range's every day), an end of the range (`ends`,
/// React's `data-selected`, drawn theme/500), between the ends (`inRange`,
/// drawn theme/100, the pointer's or the keyboard's end too while a range
/// has only its start), today, or closed (out of bounds or unavailable,
/// React's `aria-disabled`, and not while the whole calendar is disabled).
/// `active` is the day that takes the keyboard's focus.
struct KozmosCalendarCell: Equatable {
    let day: Int
    let outside: Bool
    let selected: Bool
    let ends: Bool
    let inRange: Bool
    let today: Bool
    let closed: Bool
    let active: Bool
}

/// React's `Calendar` without its drawing: from the value, the bounds, the
/// month shown and where the keyboard and the pointer are, which days are
/// shown and how, which day takes focus, and where a key, a month button or
/// a choice leads. Every rule here is React's; the view only draws it.
struct KozmosCalendarModel {
    var range: Bool
    var months: Int
    var single: Int?
    var start: Int?
    var end: Int?
    var lowest: Int?
    var highest: Int?
    var today: Int
    /// The first month shown.
    var first: Int
    /// The day the keyboard last reached, while shown.
    var focusedDay: Int? = nil
    /// The day under the pointer, which shows where a range would end.
    var pointerDay: Int? = nil
    /// Whether the grid has the keyboard's focus.
    var gridFocused: Bool = false
    var isUnavailable: (Int) -> Bool = { _ in false }

    /// Out of bounds, or a day the product closes.
    func unavailable(_ day: Int) -> Bool {
        !KozmosCalendarDays.within(day, lowest, highest) || isUnavailable(day)
    }

    var lowMonth: Int? { lowest.map(KozmosCalendarDays.monthOf) }
    /// The first month shown can be no later than leaves the last one on the
    /// latest day's month.
    var highMonth: Int? { highest.map { KozmosCalendarDays.monthOf($0) - months + 1 } }

    func clampMonth(_ month: Int) -> Int {
        max(lowMonth ?? month, min(highMonth ?? month, month))
    }

    /// The month a calendar opens on: `defaultMonth`, else the value's, else
    /// today's, kept within the bounds.
    func openingMonth(defaultMonth: Int?) -> Int {
        clampMonth(defaultMonth ?? KozmosCalendarDays.monthOf(single ?? start ?? end ?? today))
    }

    var firstShown: Int { KozmosCalendarDays.firstOfMonth(first) }
    var lastShown: Int { KozmosCalendarDays.firstOfMonth(first + months) - 1 }

    func shows(_ day: Int?) -> Bool {
        guard let day else { return false }
        return day >= firstShown && day <= lastShown
    }

    /// The day that takes focus: the one the keyboard last reached, while it
    /// is shown; else the chosen day, the range's start, today, or the first
    /// month's first day; never outside the bounds.
    var activeDay: Int {
        let preferred = [focusedDay, single, start, today].first { shows($0) } ?? nil
        return max(lowest ?? Int.min, min(highest ?? Int.max, preferred ?? firstShown))
    }

    /// While a range has a start and no end, the day under the pointer or
    /// the focus shows where it would end.
    var previewEnd: Int? {
        guard range, start != nil, end == nil else { return nil }
        return pointerDay ?? (gridFocused ? activeDay : nil)
    }

    var rangeLow: Int? { start.map { min($0, end ?? previewEnd ?? $0) } }
    var rangeHigh: Int? { start.map { max($0, end ?? previewEnd ?? $0) } }

    var canGoBack: Bool { lowMonth.map { first > $0 } ?? true }
    var canGoForward: Bool { highMonth.map { first < $0 } ?? true }

    func cell(_ day: Int, in month: Int, disabled: Bool) -> KozmosCalendarCell {
        guard KozmosCalendarDays.monthOf(day) == month else {
            return KozmosCalendarCell(day: day, outside: true, selected: false, ends: false, inRange: false,
                                      today: false, closed: false, active: false)
        }
        let ends = range ? (day == start || day == end) : day == single
        let inRange = range && rangeLow.map { day >= $0 } == true && rangeHigh.map { day <= $0 } == true
        let chosen: Bool
        if range, let start, let end { chosen = day >= start && day <= end } else { chosen = ends }
        return KozmosCalendarCell(
            day: day, outside: false, selected: chosen || ends, ends: ends, inRange: inRange && !ends,
            today: day == today, closed: !disabled && unavailable(day), active: !disabled && day == activeDay
        )
    }

    /// What a choice of `day` makes, or nil where it is refused: disabled,
    /// read only, or a closed day.
    func choosing(_ day: Int, disabled: Bool, readOnly: Bool) -> (start: Int, end: Int?)? {
        if disabled || readOnly || unavailable(day) { return nil }
        if range { return KozmosCalendarDays.rangeAfter(start: start, end: end, day: day) }
        return (day, nil)
    }

    /// Where focus goes on its way to `day`: the bounds keep it, and the
    /// months shown move to show it. React's `focusDay`.
    func moving(to day: Int) -> (first: Int, focused: Int) {
        let target = max(lowest ?? Int.min, min(highest ?? Int.max, day))
        var next = first
        if target < firstShown { next = clampMonth(KozmosCalendarDays.monthOf(target)) }
        else if target > lastShown { next = clampMonth(KozmosCalendarDays.monthOf(target) - months + 1) }
        return (next, target)
    }

    /// A key's move from the day that takes focus.
    func pressing(_ key: KozmosCalendarKey, shift: Bool, firstDay: Int, rtl: Bool) -> (first: Int, focused: Int) {
        moving(to: KozmosCalendarDays.keyTarget(key, shift: shift, from: activeDay, firstDay: firstDay, rtl: rtl))
    }

    /// A month button's move: the months, by one, within the bounds, and the
    /// day that takes focus with them. Focus stays on the button.
    func stepping(_ by: Int) -> (first: Int, focused: Int) {
        (clampMonth(first + by), KozmosCalendarDays.addMonths(activeDay, by))
    }
}
