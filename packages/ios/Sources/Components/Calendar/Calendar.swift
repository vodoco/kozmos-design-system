import SwiftUI
#if canImport(UIKit)
import UIKit
#endif

/// A month grid, one month or two side by side, to choose a day or a range
/// in: Kozmos's own calendar, drawn and behaving as React's `Calendar`
/// (decision 258, which replaced the system's graphical `DatePicker` that
/// decision 70 had drawn here). It draws no surface of its own: the
/// DatePicker's Popover, or a Card, holds it.
///
/// Days are `Date`s in the Gregorian calendar, read in the environment's
/// time zone. A chosen day keeps the time of day its value had, as SwiftUI's
/// `DatePicker` keeps it, else it is the day's start.
///
/// - One day, `selection`: a `Binding<Date>`, or a `Binding<Date?>` for a
///   calendar that may hold none. `onValueChange` is called each time a day
///   is chosen, the chosen one included, as React's is, so a picker can
///   close on it.
/// - A range, `range`: a `Binding<KozmosDateRangeValue>`, `{ start }` when a
///   first day is chosen and `{ start, end }`, in order, when the second is
///   (a day before the start ends the range there); the next choice starts
///   again. While a range has only its start, the day under the pointer or
///   the keyboard's day shows where it would end.
///
/// `months` shows one month or two, 12 apart, side by side where there is
/// room and stacked where there is not, as React's wrap; where even one
/// month is wider than its room (the largest text sizes), the months scroll
/// sideways rather than clip. The first month shown is `month`'s (a binding:
/// any day in it), else `defaultMonth`'s, else the value's, else today's;
/// `onMonthChange` is called with its first day whenever it changes.
/// `minimumDate` and `maximumDate` (React's `min` and `max`) and
/// `isDateUnavailable` close days: they can be reached, and read, and not
/// chosen, and the months stop at the bounds. `today` names the day drawn as
/// today, by default the device's own. `disabled`: nothing can be chosen or
/// reached, drawn in the disabled greys. `readOnly`: the days can be reached and read, and
/// not chosen.
///
/// `locale` (else the environment's) names the months, the weekdays and the
/// days, and picks the first day of the week, as React's `Intl` formats
/// them; the grid stays Gregorian, as React's does, so a locale whose own
/// calendar is another (Thai's Buddhist, Saudi Arabic's Hijri) shows the
/// Gregorian months and years in its own words and digits.
///
/// VoiceOver reads each month's title as a heading, then its weeks a row at
/// a time, a day at a time: each day by its full date, with today said
/// after it in the locale's word, chosen days selected, closed days dimmed;
/// read only, the days are read as text, not buttons. A new month is
/// announced. From iOS 17, with a hardware keyboard, the grid is one focus
/// stop and takes React's keys: the arrows a day or a week (as the layout
/// reads, so mirrored right to left), Home and End the week's ends, Page Up
/// and Page Down a month, with Shift a year, Return or Space chooses;
/// `autoFocus` focuses it, and VoiceOver's focus goes to the day that takes
/// focus. React's ring marks the keyboard's day as `:focus-visible` does:
/// once a key moves it, not after a tap or a click, and at once as it opens
/// only on its own with `autoFocus`, not in a picker's panel, which a tap or
/// a click opened. A day a key moves to out of view (the
/// largest text sizes) is scrolled into view. iOS 16 has no keyboard
/// handling.
public struct KozmosCalendar: View {
    let minimumDate: Date?
    let maximumDate: Date?
    let locale: Locale?
    let disabled: Bool
    let readOnly: Bool
    let months: Int
    let defaultMonth: Date?
    let isDateUnavailable: ((Date) -> Bool)?
    let today: Date?
    let autoFocus: Bool
    let previousMonthLabel: String
    let nextMonthLabel: String
    private let month: Binding<Date>?
    private let onMonthChange: ((Date) -> Void)?
    private let value: KozmosCalendarValue
    /// The day the keyboard starts on, where it is shown (`startingOn`).
    private var openingDay: Date?
    /// Whose time of day a day chosen keeps where the value shown has none
    /// (`keepingTimeOf`).
    private var keptTime: Date?

    @State private var ownMonth: Int?
    @State private var focusedDay: Int?
    @State private var pointerDay: Int?
    @State private var hoveredDay: Int?
    /// Which of the months shown has the keyboard's focus on its grid, from 0:
    /// the one that holds the keyboard's day.
    @FocusState private var focusedGrid: Int?
    /// Whether a key, not a tap or a click, moved last: the ring is drawn only
    /// then. Unset, whether it rings as it opens (`kozmosRingOnOpen`).
    @State private var keyboardMoved: Bool?
    /// Counts the keys that moved the day, each scrolling it into view.
    @State private var keyMoves = 0
    @AccessibilityFocusState private var spokenDay: Int?
    @Environment(\.kozmosRingOnOpen) private var ringOnOpen
    @Environment(\.kozmosPanelScroller) private var panelScroller
    @Environment(\.locale) private var environmentLocale
    @Environment(\.kozmosAnalytics) private var trackEvent
    @Environment(\.timeZone) private var timeZone
    @Environment(\.layoutDirection) private var layoutDirection
    /// React's rem: 16 at the default text size, scaled with it.
    @ScaledMetric(relativeTo: .body) private var rem: CGFloat = 16

    /// One day, which the calendar always holds.
    public init(
        selection: Binding<Date>,
        minimumDate: Date? = nil,
        maximumDate: Date? = nil,
        locale: Locale? = nil,
        disabled: Bool = false,
        readOnly: Bool = false,
        months: Int = 1,
        month: Binding<Date>? = nil,
        defaultMonth: Date? = nil,
        onMonthChange: ((Date) -> Void)? = nil,
        isDateUnavailable: ((Date) -> Bool)? = nil,
        today: Date? = nil,
        autoFocus: Bool = false,
        previousMonthLabel: String = "Previous month",
        nextMonthLabel: String = "Next month",
        onValueChange: ((Date) -> Void)? = nil
    ) {
        let optional = Binding<Date?>(get: { selection.wrappedValue }, set: { if let day = $0 { selection.wrappedValue = day } })
        self.init(
            value: .single(optional, onValueChange), minimumDate: minimumDate, maximumDate: maximumDate, locale: locale,
            disabled: disabled, readOnly: readOnly, months: months, month: month, defaultMonth: defaultMonth,
            onMonthChange: onMonthChange, isDateUnavailable: isDateUnavailable, today: today, autoFocus: autoFocus,
            previousMonthLabel: previousMonthLabel, nextMonthLabel: nextMonthLabel
        )
    }

    /// One day, or none yet: React's `value` of `null`.
    public init(
        selection: Binding<Date?>,
        minimumDate: Date? = nil,
        maximumDate: Date? = nil,
        locale: Locale? = nil,
        disabled: Bool = false,
        readOnly: Bool = false,
        months: Int = 1,
        month: Binding<Date>? = nil,
        defaultMonth: Date? = nil,
        onMonthChange: ((Date) -> Void)? = nil,
        isDateUnavailable: ((Date) -> Bool)? = nil,
        today: Date? = nil,
        autoFocus: Bool = false,
        previousMonthLabel: String = "Previous month",
        nextMonthLabel: String = "Next month",
        onValueChange: ((Date) -> Void)? = nil
    ) {
        self.init(
            value: .single(selection, onValueChange), minimumDate: minimumDate, maximumDate: maximumDate,
            locale: locale, disabled: disabled, readOnly: readOnly, months: months, month: month,
            defaultMonth: defaultMonth, onMonthChange: onMonthChange, isDateUnavailable: isDateUnavailable,
            today: today, autoFocus: autoFocus, previousMonthLabel: previousMonthLabel, nextMonthLabel: nextMonthLabel
        )
    }

    /// A range: React's `mode="range"`.
    public init(
        range: Binding<KozmosDateRangeValue>,
        minimumDate: Date? = nil,
        maximumDate: Date? = nil,
        locale: Locale? = nil,
        disabled: Bool = false,
        readOnly: Bool = false,
        months: Int = 1,
        month: Binding<Date>? = nil,
        defaultMonth: Date? = nil,
        onMonthChange: ((Date) -> Void)? = nil,
        isDateUnavailable: ((Date) -> Bool)? = nil,
        today: Date? = nil,
        autoFocus: Bool = false,
        previousMonthLabel: String = "Previous month",
        nextMonthLabel: String = "Next month",
        onValueChange: ((KozmosDateRangeValue) -> Void)? = nil
    ) {
        self.init(
            value: .range(range, onValueChange), minimumDate: minimumDate, maximumDate: maximumDate, locale: locale,
            disabled: disabled, readOnly: readOnly, months: months, month: month, defaultMonth: defaultMonth,
            onMonthChange: onMonthChange, isDateUnavailable: isDateUnavailable, today: today, autoFocus: autoFocus,
            previousMonthLabel: previousMonthLabel, nextMonthLabel: nextMonthLabel
        )
    }

    init(
        value: KozmosCalendarValue,
        minimumDate: Date?,
        maximumDate: Date?,
        locale: Locale?,
        disabled: Bool,
        readOnly: Bool,
        months: Int,
        month: Binding<Date>?,
        defaultMonth: Date?,
        onMonthChange: ((Date) -> Void)?,
        isDateUnavailable: ((Date) -> Bool)?,
        today: Date?,
        autoFocus: Bool,
        previousMonthLabel: String,
        nextMonthLabel: String
    ) {
        self.value = value
        self.minimumDate = minimumDate
        self.maximumDate = maximumDate
        self.locale = locale
        self.disabled = disabled
        self.readOnly = readOnly
        // One month or two, as React's `1 | 2`.
        self.months = months >= 2 ? 2 : 1
        self.month = month
        self.defaultMonth = defaultMonth
        self.onMonthChange = onMonthChange
        self.isDateUnavailable = isDateUnavailable
        self.today = today
        self.autoFocus = autoFocus
        self.previousMonthLabel = previousMonthLabel
        self.nextMonthLabel = nextMonthLabel
    }

    var isRange: Bool {
        if case .range = value { return true }
        return false
    }

    /// The calendar with the keyboard starting on `date`, where it is shown:
    /// a range picker opened from its end's field starts on the end, as
    /// React's focuses `[data-day=end]`.
    func startingOn(_ date: Date?) -> KozmosCalendar {
        var calendar = self
        calendar.openingDay = date
        return calendar
    }

    /// The calendar keeping `date`'s time of day for a day chosen where the
    /// value it shows has none: a mixed picker shows no day chosen, and its
    /// binding's time is still the one kept.
    func keepingTimeOf(_ date: Date?) -> KozmosCalendar {
        var calendar = self
        calendar.keptTime = date
        return calendar
    }

    private var calendar: Calendar { KozmosCalendarDays.gregorian(timeZone: timeZone) }

    private func dayOf(_ date: Date?) -> Int? {
        date.map { KozmosCalendarDays.day(of: $0, in: calendar) }
    }

    /// React's Calendar, read from the value, the bounds and what the
    /// keyboard and the pointer have done.
    var model: KozmosCalendarModel {
        let calendar = self.calendar
        var model = KozmosCalendarModel(
            range: isRange, months: months, single: nil, start: nil, end: nil,
            lowest: dayOf(minimumDate), highest: dayOf(maximumDate),
            today: dayOf(today ?? Date()) ?? 0, first: 0
        )
        switch value {
        case let .single(selection, _):
            model.single = dayOf(selection.wrappedValue)
        case let .range(range, _):
            model.start = dayOf(range.wrappedValue.start)
            model.end = dayOf(range.wrappedValue.end)
        }
        if let isDateUnavailable {
            model.isUnavailable = { isDateUnavailable(KozmosCalendarDays.date(of: $0, in: calendar)) }
        }
        let opening = model.openingMonth(defaultMonth: dayOf(defaultMonth).map(KozmosCalendarDays.monthOf))
        model.first = dayOf(month?.wrappedValue).map(KozmosCalendarDays.monthOf) ?? ownMonth ?? opening
        model.focusedDay = focusedDay
        model.pointerDay = pointerDay
        model.gridFocused = focusedGrid != nil
        return model
    }

    /// Which of the months shown from `first` on `day` is in, from 0.
    private func place(of day: Int, from first: Int) -> Int { KozmosCalendarDays.monthOf(day) - first }

    public var body: some View {
        let model = self.model
        let names = KozmosCalendarNames.of(locale ?? environmentLocale)
        let metrics = KozmosCalendarMetrics.make(range: isRange, scale: rem / 16, touch: KozmosCalendarMetrics.touch)
        let monthViews = (0..<months).map { offset in
            KozmosCalendarMonth(
                month: model.first + offset,
                showsButtons: offset == months - 1,
                model: model,
                names: names,
                metrics: metrics,
                disabled: disabled,
                readOnly: readOnly,
                ringShown: focusedGrid != nil && (keyboardMoved ?? ringOnOpen),
                hoveredDay: hoveredDay,
                spokenDay: autoFocus ? $spokenDay : nil,
                previousMonthLabel: previousMonthLabel,
                nextMonthLabel: nextMonthLabel,
                keyboard: KozmosCalendarKeyboard(
                    focused: $focusedGrid,
                    place: offset,
                    // One that has the focus keeps it until it has gone on
                    // to the other month's.
                    enabled: !disabled && (place(of: model.activeDay, from: model.first) == offset || focusedGrid == offset),
                    onKey: press,
                    onChoose: {
                        keyboardMoved = true
                        choose(model.activeDay)
                    }
                ),
                choose: tap,
                step: step,
                hover: hover
            )
        }
        ScrollViewReader { scroller in
            KozmosCalendarMonths(months: monthViews, spacing: KozmosCalendarMetrics.monthGap)
                // The keyboard's day's row, marked outside the months' own
                // scroller, for the panel's to scroll to: given the day
                // itself, the panel's reader scrolled the inner one alone.
                .overlayPreferenceValue(KozmosCalendarDayFrames.self) { frames in
                    GeometryReader { space in
                        if let frame = frames[model.activeDay].map({ space[$0] }) {
                            Color.clear
                                .frame(width: 1, height: frame.height)
                                .id(KozmosCalendarKeyboardRow())
                                .position(x: 0.5, y: frame.midY)
                        }
                    }
                    .accessibilityHidden(true)
                }
                .onChange(of: keyMoves) { _ in
                    // The day a key moved to, into view, as a browser
                    // scrolls a focused day into view: sideways in the
                    // months' scroller, down in the panel's.
                    scroller.scrollTo(KozmosCalendarDayID(day: self.model.activeDay))
                    panelScroller?.scrollTo(KozmosCalendarKeyboardRow())
                }
        }
        // The focus goes with the keyboard's day to the other month's grid,
        // as React's roving focus does, once that grid can take it.
        .onChange(of: place(of: model.activeDay, from: model.first)) { now in
            if focusedGrid != nil { focusedGrid = now }
        }
        .onAppear {
            if ownMonth == nil { ownMonth = model.first }
            var opening = model
            if focusedDay == nil, let day = dayOf(openingDay), model.shows(day) {
                focusedDay = day
                opening.focusedDay = day
            }
            if autoFocus, !disabled {
                // VoiceOver's focus on the day that takes focus, once
                // the calendar is on screen, as React focuses it.
                let day = opening.activeDay
                focusedGrid = place(of: day, from: opening.first)
                DispatchQueue.main.async { spokenDay = day }
            }
        }
    }

    // MARK: Actions

    private func setFirstMonth(_ next: Int, from model: KozmosCalendarModel) {
        guard next != model.first else { return }
        ownMonth = next
        let date = KozmosCalendarDays.date(ofMonth: next, in: calendar)
        month?.wrappedValue = date
        onMonthChange?(date)
        announce((0..<months).map { KozmosCalendarNames.of(locale ?? environmentLocale).title(month: next + $0) })
    }

    private func choose(_ day: Int) {
        let model = self.model
        guard let choice = model.choosing(day, disabled: disabled, readOnly: readOnly) else { return }
        focusedDay = day
        let calendar = self.calendar
        switch value {
        case let .single(selection, onValueChange):
            let date = KozmosCalendarDays.date(of: choice.start, keeping: selection.wrappedValue ?? keptTime, in: calendar)
            trackEvent(KozmosAnalyticsEvent(eventName: "date_selected", component: "Calendar", properties: ["value": KozmosCalendarDays.iso(choice.start)]))
            selection.wrappedValue = date
            onValueChange?(date)
        case let .range(range, onValueChange):
            let held = range.wrappedValue
            let next = KozmosDateRangeValue(
                start: KozmosCalendarDays.date(of: choice.start, keeping: held.start ?? keptTime, in: calendar),
                end: choice.end.map { KozmosCalendarDays.date(of: $0, keeping: held.end ?? held.start ?? keptTime, in: calendar) }
            )
            var days = ["start": KozmosCalendarDays.iso(choice.start)]
            days["end"] = choice.end.map(KozmosCalendarDays.iso)
            trackEvent(KozmosAnalyticsEvent(eventName: "date_range_changed", component: "Calendar", properties: days))
            range.wrappedValue = next
            onValueChange?(next)
        }
    }

    /// A day tapped or clicked: the keyboard's day, chosen where it can be,
    /// and the ring hidden. A read-only or a closed day takes the keyboard's
    /// day too, as React's grid sets it before it chooses; disabled, nothing.
    private func tap(_ day: Int) {
        keyboardMoved = false
        if !disabled { focusedDay = day }
        choose(day)
    }

    private func press(_ key: KozmosCalendarKey, shift: Bool) {
        let model = self.model
        let names = KozmosCalendarNames.of(locale ?? environmentLocale)
        let moved = model.pressing(key, shift: shift, firstDay: names.firstDay, rtl: layoutDirection == .rightToLeft)
        setFirstMonth(moved.first, from: model)
        focusedDay = moved.focused
        // The keyboard moved last, so its day shows where a range would end,
        // ringed, and in view.
        pointerDay = nil
        keyboardMoved = true
        keyMoves += 1
    }

    /// A month button pressed: the ring hidden, as the button, not the
    /// grid, has React's focus then.
    private func step(_ by: Int) {
        keyboardMoved = false
        let model = self.model
        let moved = model.stepping(by)
        setFirstMonth(moved.first, from: model)
        focusedDay = moved.focused
    }

    private func hover(_ day: Int?, _ inside: Bool) {
        if inside {
            hoveredDay = day
            if isRange { pointerDay = day }
        } else if hoveredDay == day {
            hoveredDay = nil
            if isRange { pointerDay = nil }
        }
    }

    /// The new month, said as React's title, a polite live region, says it.
    private func announce(_ titles: [String]) {
        #if canImport(UIKit) && !os(watchOS)
        UIAccessibility.post(notification: .announcement, argument: titles.joined(separator: ", "))
        #endif
    }
}

/// A day's place in the months, for the keyboard's day to be scrolled to.
struct KozmosCalendarDayID: Hashable {
    let day: Int
}

/// The keyboard's day's row, for a scroller round the months to scroll to.
struct KozmosCalendarKeyboardRow: Hashable {}

/// Where each day of the months is, by its day number.
struct KozmosCalendarDayFrames: PreferenceKey {
    static var defaultValue: [Int: Anchor<CGRect>] = [:]
    static func reduce(value: inout [Int: Anchor<CGRect>], nextValue: () -> [Int: Anchor<CGRect>]) {
        value.merge(nextValue()) { $1 }
    }
}

/// What the calendar holds: one day or a range, and who hears of a choice.
enum KozmosCalendarValue {
    case single(Binding<Date?>, ((Date) -> Void)?)
    case range(Binding<KozmosDateRangeValue>, ((KozmosDateRangeValue) -> Void)?)
}

/// The months, side by side where they fit, 12 apart, else stacked, as
/// React's flex-wrap lays them; where even one is wider than its room, they
/// scroll sideways, never clipped.
struct KozmosCalendarMonths: View {
    let months: [KozmosCalendarMonth]
    let spacing: CGFloat

    var body: some View {
        if months.count > 1 {
            ViewThatFits(in: .horizontal) {
                HStack(alignment: .top, spacing: spacing) { content }
                VStack(alignment: .leading, spacing: spacing) { content }
                ScrollView(.horizontal) {
                    VStack(alignment: .leading, spacing: spacing) { content }
                }
            }
        } else {
            ViewThatFits(in: .horizontal) {
                VStack(alignment: .leading, spacing: spacing) { content }
                ScrollView(.horizontal) {
                    VStack(alignment: .leading, spacing: spacing) { content }
                }
            }
        }
    }

    @ViewBuilder private var content: some View {
        ForEach(months, id: \.month) { $0 }
    }
}

/// One month: its title and, on the last month, the previous- and
/// next-month buttons; 8 under them, the weekdays and six weeks.
struct KozmosCalendarMonth: View {
    let month: Int
    let showsButtons: Bool
    let model: KozmosCalendarModel
    let names: KozmosCalendarNames
    let metrics: KozmosCalendarMetrics
    let disabled: Bool
    let readOnly: Bool
    let ringShown: Bool
    let hoveredDay: Int?
    let spokenDay: AccessibilityFocusState<Int?>.Binding?
    let previousMonthLabel: String
    let nextMonthLabel: String
    let keyboard: KozmosCalendarKeyboard
    let choose: (Int) -> Void
    let step: (Int) -> Void
    let hover: (Int?, Bool) -> Void

    var body: some View {
        let title = names.title(month: month)
        VStack(alignment: .leading, spacing: KozmosCalendarMetrics.headerGap) {
            header(title)
            grid
                // A focus stop of its own, after the month's buttons, as
                // React's table is (GAP-386): round the months it came before
                // them, and they read its focus as theirs.
                .modifier(keyboard)
                // Each month is its grid, named by its title.
                .accessibilityElement(children: .contain)
                .accessibilityLabel(title)
        }
        .frame(width: metrics.monthWidth, alignment: .leading)
        .modifier(KozmosCalendarMonthIsASection())
    }

    private func header(_ title: String) -> some View {
        HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            Text(title)
                .kozmosFont(.small, weight: .medium)
                .foregroundColor(KozmosFieldLook.words(disabled: disabled))
                .fixedSize(horizontal: false, vertical: true)
                .frame(maxWidth: .infinity, alignment: .leading)
                .accessibilityAddTraits(.isHeader)
            if showsButtons {
                HStack(spacing: metrics.navGap) {
                    monthButton(-1, label: previousMonthLabel, icon: "chevron-left", can: model.canGoBack)
                    monthButton(1, label: nextMonthLabel, icon: "chevron-right", can: model.canGoForward)
                }
            }
        }
        .frame(minHeight: metrics.header)
    }

    private func monthButton(_ by: Int, label: String, icon: String, can: Bool) -> some View {
        Button { step(by) } label: {
            KozmosIcon(icon, size: .sm)
                .environment(\.kozmosIconHostSize, metrics.navIcon)
                // The chevrons turn right to left, as React's `kozmos-rtl-mirror`.
                .flipsForRightToLeftLayoutDirection(true)
                .frame(width: metrics.navButton, height: metrics.navButton)
        }
        .buttonStyle(KozmosCalendarMonthButtonStyle(size: metrics.navButton, reach: metrics.reach(metrics.navButton)))
        .disabled(disabled || !can)
        .accessibilityLabel(label)
    }

    private var grid: some View {
        let days = KozmosCalendarDays.monthGrid(month, firstDay: names.firstDay)
        return VStack(alignment: .leading, spacing: metrics.gap) {
            // Every day's name says its weekday, so a reader hears the
            // columns' names there, not here.
            HStack(spacing: metrics.gap) {
                ForEach(0..<7, id: \.self) { index in
                    Text(names.weekdays[index])
                        .kozmosFont(.caption)
                        .foregroundColor(KozmosFieldLook.muted(disabled: disabled))
                        .lineLimit(1)
                        // No wrap, as React's `nowrap`: a long name runs past its column.
                        .fixedSize()
                        .frame(width: metrics.day, height: metrics.weekdayRow)
                }
            }
            .padding(.bottom, KozmosCalendarMetrics.weekdayPadding)
            .accessibilityHidden(true)
            ForEach(0..<6, id: \.self) { week in
                // A row a week, as React's grid rows: VoiceOver reads a
                // week's days in turn, and a week of another month's days
                // only is no row at all.
                HStack(spacing: metrics.gap) {
                    ForEach(days[(week * 7)..<(week * 7 + 7)], id: \.self) { day in
                        KozmosCalendarDayView(
                            cell: model.cell(day, in: month, disabled: disabled),
                            number: names.number(day),
                            name: names.full(day),
                            todayWord: names.today,
                            metrics: metrics,
                            disabled: disabled,
                            readOnly: readOnly,
                            ringShown: ringShown,
                            hovered: hoveredDay == day,
                            spokenDay: spokenDay,
                            choose: choose,
                            hover: hover
                        )
                    }
                }
                .accessibilityElement(children: .contain)
            }
        }
    }
}

/// A day: another month's, drawn for the eye only, or a button that says its
/// full date and its state.
struct KozmosCalendarDayView: View {
    let cell: KozmosCalendarCell
    let number: String
    let name: String
    let todayWord: String
    let metrics: KozmosCalendarMetrics
    let disabled: Bool
    let readOnly: Bool
    let ringShown: Bool
    let hovered: Bool
    let spokenDay: AccessibilityFocusState<Int?>.Binding?
    let choose: (Int) -> Void
    let hover: (Int?, Bool) -> Void

    var body: some View {
        if cell.outside {
            Text(number)
                .kozmosFont(.small)
                .foregroundColor(KozmosFieldLook.muted(disabled: disabled))
                .lineLimit(1)
                .frame(width: metrics.day, height: metrics.day)
                .accessibilityHidden(true)
        } else {
            let ink = KozmosCalendarDayInk.of(selected: cell.ends, closed: cell.closed, disabled: disabled)
            let fill = KozmosCalendarDayFill.of(selected: cell.ends, inRange: cell.inRange, today: cell.today,
                                                hovered: hovered, closed: cell.closed, disabled: disabled)
            let pressed = KozmosCalendarDayFill.of(selected: cell.ends, inRange: cell.inRange, today: cell.today,
                                                   hovered: true, closed: cell.closed, disabled: disabled)
            Button { choose(cell.day) } label: { Text(number) }
                .buttonStyle(KozmosCalendarDayStyle(
                    fill: fill, pressedFill: readOnly ? fill : pressed, ink: ink, size: metrics.day,
                    ring: ringShown && cell.active, reach: metrics.reach(metrics.day)
                ))
                // A closed day is said dimmed, and its button takes no tap;
                // the keyboard still reaches it, through the grid.
                .disabled(disabled || cell.closed)
                // Its tap is taken over the dimmed button, as React's grid
                // takes a click on an aria-disabled day: the keyboard's day
                // moves there, and nothing is chosen. A disabled button's
                // own target takes no tap, nor does a gesture round it.
                .overlay {
                    if cell.closed && !disabled {
                        Color.clear
                            .contentShape(Rectangle().inset(by: -metrics.reach(metrics.day)))
                            .onTapGesture { choose(cell.day) }
                            .accessibilityHidden(true)
                    }
                }
                .onHover { hover(cell.day, $0) }
                .modifier(KozmosCalendarDayIsNoStop())
                .accessibilityLabel(name)
                .accessibilityValue(cell.today ? todayWord : "")
                .accessibilityAddTraits(cell.selected ? .isSelected : [])
                .modifier(KozmosCalendarReadOnlyDay(readOnly: readOnly))
                .modifier(KozmosCalendarSpokenDay(focus: spokenDay, day: cell.day))
                .id(KozmosCalendarDayID(day: cell.day))
                .anchorPreference(key: KozmosCalendarDayFrames.self, value: .bounds) { [cell.day: $0] }
        }
    }
}

/// A month's stops are reached before the next month's, beside it, as React's
/// are: a Mac goes from one stop to the next by where they stand, row by row.
private struct KozmosCalendarMonthIsASection: ViewModifier {
    func body(content: Content) -> some View {
        #if os(macOS)
        content.focusSection()
        #else
        content
        #endif
    }
}

/// The grid is the days' one stop for a Mac's keyboard navigation, as React's
/// roving tab stop is: each day was one of its own.
private struct KozmosCalendarDayIsNoStop: ViewModifier {
    func body(content: Content) -> some View {
        #if os(macOS)
        content.focusable(false)
        #else
        content
        #endif
    }
}

/// Read only, a day is read and never chosen: said as text, not a button.
private struct KozmosCalendarReadOnlyDay: ViewModifier {
    let readOnly: Bool
    func body(content: Content) -> some View {
        if readOnly { content.accessibilityRemoveTraits(.isButton) } else { content }
    }
}

/// VoiceOver's focus on a day, where the calendar moves it (`autoFocus`).
private struct KozmosCalendarSpokenDay: ViewModifier {
    let focus: AccessibilityFocusState<Int?>.Binding?
    let day: Int
    func body(content: Content) -> some View {
        if let focus { content.accessibilityFocused(focus, equals: day) } else { content }
    }
}

/// A day's look: its fill, Control's corner, its number, and, where the
/// keyboard is, React's focus ring (2 of theme/600, 2 outside the day, the
/// page's colour between). The hit area is the 44 target round it on touch.
/// The number is never shrunk to fit (GAP-354): the day grows with the text,
/// by rems, as React's does.
struct KozmosCalendarDayStyle: ButtonStyle {
    let fill: KozmosCalendarDayFill
    let pressedFill: KozmosCalendarDayFill
    let ink: KozmosCalendarDayInk
    let size: CGFloat
    let ring: Bool
    let reach: CGFloat

    func makeBody(configuration: Configuration) -> some View {
        let radius = KozmosDimensions.semanticsRadiusControl
        return configuration.label
            .kozmosFont(.small)
            .foregroundColor(ink.color)
            .lineLimit(1)
            .frame(width: size, height: size)
            .background(
                RoundedRectangle(cornerRadius: radius)
                    .fill((configuration.isPressed ? pressedFill : fill).color)
            )
            .overlay {
                if ring { KozmosCalendarFocusRing(radius: radius) }
            }
            .padding(reach)
            .contentShape(Rectangle())
            .padding(-reach)
    }
}

/// React's focus ring, `ring-2 ring-offset-2 ring-offset-background`, round
/// a day or a month button: two bands of box-shadow, each filled, their
/// corners the day's own, growing by the band.
struct KozmosCalendarFocusRing: View {
    let radius: CGFloat

    var body: some View {
        ZStack {
            KozmosCalendarRingBand(radius: radius, from: 0, to: 2)
                .fill(KozmosColors.primitivesColorsBackground0, style: FillStyle(eoFill: true))
            KozmosCalendarRingBand(radius: radius, from: 2, to: 4)
                .fill(KozmosColors.primitivesColorsTheme600, style: FillStyle(eoFill: true))
        }
        // Drawn only: the control's target takes the taps (macOS 26
        // hit-tests an even-odd fill without its hole).
        .allowsHitTesting(false)
    }
}

/// A band round a rounded rectangle, `from` to `to` outside its edge, as CSS
/// draws a box-shadow's spread: each edge's corner is the shape's radius
/// grown by the spread, smooth as the day's. Two rounded rectangles filled even
/// odd: a fill, so no stroke is laid along the edge in pieces.
struct KozmosCalendarRingBand: Shape {
    let radius: CGFloat
    let from: CGFloat
    let to: CGFloat

    func path(in rect: CGRect) -> Path {
        var path = Path()
        for spread in [to, from] {
            path.addRoundedRect(
                in: rect.insetBy(dx: -spread, dy: -spread),
                cornerSize: CGSize(width: radius + spread, height: radius + spread),
                style: .continuous
            )
        }
        return path
    }

    /// A band alike on both sides, drawn the same in either direction.
    @available(iOS 17.0, macOS 14.0, *)
    var layoutDirectionBehavior: LayoutDirectionBehavior { .fixed }
}

/// The previous- and next-month buttons: a 32 square, its chevron in ink
/// 400, ink 0 under the pointer or the finger; at its limit, or disabled,
/// ink 500, a step lighter than one that works; the days'
/// ring while the keyboard has it, as React's
/// `.kozmos-calendar-nav-button:focus-visible` (the calendar turns the
/// system's focus effect off).
struct KozmosCalendarMonthButtonStyle: ButtonStyle {
    let size: CGFloat
    let reach: CGFloat

    func makeBody(configuration: Configuration) -> some View {
        KozmosCalendarMonthButtonLabel(configuration: configuration, size: size, reach: reach)
    }
}

private struct KozmosCalendarMonthButtonLabel: View {
    let configuration: ButtonStyleConfiguration
    let size: CGFloat
    let reach: CGFloat
    @Environment(\.isEnabled) private var enabled
    /// The button's own focus: only a keyboard focuses it (Full Keyboard
    /// Access, a Mac's keyboard navigation), so it is React's focus-visible.
    @Environment(\.isFocused) private var focused
    @State private var hovered = false

    var body: some View {
        configuration.label
            .environment(
                \.kozmosIconHostInk,
                // At its limit, or in a disabled calendar, the arrow alone in
                // the grey of a day that cannot be chosen: a working one is in
                // full ink, as the web's.
                enabled ? KozmosInk.default : KozmosDisabledLook.ink
            )
            .frame(width: size, height: size)
            .background {
                if enabled, hovered || configuration.isPressed {
                    RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl).fill(KozmosColors.semanticsHoverFill)
                }
            }
            .overlay {
                if focused { KozmosCalendarFocusRing(radius: KozmosDimensions.semanticsRadiusControl) }
            }
            .contentShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
            .onHover { hovered = $0 }
            .padding(reach)
            .contentShape(Rectangle())
            .padding(-reach)
    }
}

/// What a key on the calendar does: nothing unless the grid itself has the
/// keyboard's focus, as React takes the keys on its table alone. A key on a
/// focused month button is the button's. Where SwiftUI has the keys (iOS 17,
/// macOS 14).
@available(iOS 17.0, macOS 14.0, *)
enum KozmosCalendarKeyPress: Equatable {
    case move(KozmosCalendarKey, shift: Bool)
    case choose

    static let moves: [KeyEquivalent: KozmosCalendarKey] = [
        .leftArrow: .left, .rightArrow: .right, .upArrow: .up, .downArrow: .down,
        .home: .home, .end: .end, .pageUp: .pageUp, .pageDown: .pageDown,
    ]

    /// Every key the grid takes.
    static var taken: Set<KeyEquivalent> { Set(moves.keys).union([.return, .space]) }

    static func of(_ key: KeyEquivalent, shift: Bool, gridFocused: Bool, enabled: Bool) -> KozmosCalendarKeyPress? {
        guard enabled, gridFocused else { return nil }
        if key == .return || key == .space { return .choose }
        return moves[key].map { .move($0, shift: shift) }
    }
}

/// A month's grid on a hardware keyboard, where SwiftUI has the keys (iOS 17,
/// macOS 14): one focus stop while it holds the keyboard's day, as React's.
struct KozmosCalendarKeyboard: ViewModifier {
    let focused: FocusState<Int?>.Binding
    /// Which of the months shown it is, from 0.
    let place: Int
    /// The grid can be used, and holds the keyboard's day or its focus.
    let enabled: Bool
    let onKey: (KozmosCalendarKey, Bool) -> Void
    let onChoose: () -> Void

    func body(content: Content) -> some View {
        if #available(iOS 17.0, macOS 14.0, *) {
            content.modifier(KozmosCalendarKeys(
                focused: focused, place: place, enabled: enabled, onKey: onKey, onChoose: onChoose
            ))
        } else {
            content
        }
    }
}

@available(iOS 17.0, macOS 14.0, *)
private struct KozmosCalendarKeys: ViewModifier {
    let focused: FocusState<Int?>.Binding
    let place: Int
    let enabled: Bool
    let onKey: (KozmosCalendarKey, Bool) -> Void
    let onChoose: () -> Void

    func body(content: Content) -> some View {
        content
            .focusable(enabled)
            .focused(focused, equals: place)
            // The ring is the day's, drawn by the calendar, not round the grid.
            .focusEffectDisabled()
            .onKeyPress(keys: KozmosCalendarKeyPress.taken) { press in
                let action = KozmosCalendarKeyPress.of(
                    press.key, shift: press.modifiers.contains(.shift),
                    gridFocused: focused.wrappedValue == place, enabled: enabled
                )
                switch action {
                case .none:
                    return .ignored
                case .choose?:
                    onChoose()
                case let .move(key, shift)?:
                    onKey(key, shift)
                }
                return .handled
            }
    }
}

#if DEBUG
private func previewDay(_ day: Int, month: Int = 5) -> Date {
    DateComponents(calendar: Calendar(identifier: .gregorian), year: 2026, month: month, day: day, hour: 12).date ?? Date()
}

#Preview("Default") {
    KozmosCalendar(selection: .constant(previewDay(25)), today: previewDay(22))
        .padding(12)
}

#Preview("Range, two months") {
    KozmosCalendar(
        range: .constant(KozmosDateRangeValue(start: previewDay(21), end: previewDay(3, month: 6))),
        months: 2, today: previewDay(22)
    )
    .padding(12)
}

#Preview("Bounds and closed days") {
    KozmosCalendar(
        selection: .constant(previewDay(25)), minimumDate: previewDay(10), maximumDate: previewDay(28),
        isDateUnavailable: { Calendar(identifier: .gregorian).component(.day, from: $0) == 16 }, today: previewDay(22)
    )
    .padding(12)
}

#Preview("Right to left") {
    KozmosCalendar(selection: .constant(previewDay(25)), locale: Locale(identifier: "ar-EG"), today: previewDay(22))
        .padding(12)
        .environment(\.layoutDirection, .rightToLeft)
}

#Preview("Disabled") {
    KozmosCalendar(selection: .constant(previewDay(25)), disabled: true, today: previewDay(22))
        .padding(12)
}

#Preview("Dark") {
    KozmosCalendar(selection: .constant(previewDay(25)), readOnly: true, today: previewDay(22))
        .padding(12)
        .background(KozmosColors.semanticsSurface0)
        // The subtree's scheme, not the window's (tokens:theme).
        .environment(\.colorScheme, .dark)
}
#endif
