import SwiftUI

/// A month to choose a day in, as React's `Calendar` with `mode="single"`
/// (decision 104): the system's own calendar, SwiftUI's graphical
/// `DatePicker`, drawn in Kozmos's theme. The chosen day and the month's
/// arrows take theme/500, React's chosen fill, and the days are the
/// system's, each a system-sized target. It draws no surface, as React's
/// draws none: a sheet or a Card holds it.
///
/// `selection` is the chosen day, as KozmosDatePicker's: the system
/// calendar always holds one, so there is no empty calendar. A day can be
/// chosen only from `minimumDate` to `maximumDate`, React's `min` and `max`.
/// `readOnly`: the months can be moved through and the days read, and a tap
/// chooses nothing: the system calendar draws the tapped day as chosen, and
/// is given the chosen day back at once, the same calendar, so VoiceOver's
/// place in it is kept. Where the tap was in another month, the system
/// calendar goes back to the chosen day's month as it takes the day back.
/// `disabled`: nothing can be chosen or reached, drawn at half.
///
/// It is the Gregorian calendar, as React's is, in `locale` (else the
/// environment's), which names the months and the weekdays and picks the
/// first day of the week: Monday in German, Saturday in Egyptian Arabic.
///
/// What React's Calendar takes and this cannot, because the system calendar
/// has no such setting: a range (`mode="range"`; KozmosDateRangePicker
/// chooses a range on iOS), two months side by side (`months`), single
/// unavailable days (`isDateUnavailable`), the month shown apart from the
/// chosen day (`month`, `defaultMonth`, `onMonthChange`), the day drawn as
/// today (`today`), focus on mount (`autoFocus`), and the arrows' names
/// (`previousMonthLabel`, `nextMonthLabel`), which are the system's.
public struct KozmosCalendar: View {
    @Binding var selection: Date
    let minimumDate: Date?
    let maximumDate: Date?
    let locale: Locale?
    let disabled: Bool
    let readOnly: Bool
    @Environment(\.locale) private var environmentLocale
    /// The day a refused tap chose, held for a moment: the system calendar
    /// draws a tapped day as chosen before asking, so it is told that day,
    /// then the chosen one, a change it draws, without being made anew.
    @State private var refused: Date?

    public init(
        selection: Binding<Date>,
        minimumDate: Date? = nil,
        maximumDate: Date? = nil,
        locale: Locale? = nil,
        disabled: Bool = false,
        readOnly: Bool = false
    ) {
        self._selection = selection
        self.minimumDate = minimumDate
        self.maximumDate = maximumDate
        self.locale = locale
        self.disabled = disabled
        self.readOnly = readOnly
    }

    /// The Gregorian calendar in `locale`, which picks its first weekday.
    static func gregorian(in locale: Locale) -> Calendar {
        var calendar = Calendar(identifier: .gregorian)
        calendar.locale = locale
        return calendar
    }

    /// Whether a tap chooses a day: not while read-only or disabled.
    static func takesChoice(readOnly: Bool, disabled: Bool) -> Bool { !readOnly && !disabled }

    /// The selection as the system calendar sets it: passed on, or refused.
    var choice: Binding<Date> {
        Binding(
            get: { refused ?? selection },
            set: { day in
                if Self.takesChoice(readOnly: readOnly, disabled: disabled) {
                    selection = day
                } else {
                    refused = day
                    DispatchQueue.main.async { refused = nil }
                }
            }
        )
    }

    public var body: some View {
        let shown = locale ?? environmentLocale
        picker
            .datePickerStyle(.graphical)
            .labelsHidden()
            .tint(KozmosColors.primitivesColorsTheme500)
            .environment(\.locale, shown)
            .environment(\.calendar, Self.gregorian(in: shown))
            .disabled(disabled)
            .opacity(disabled ? 0.5 : 1)
    }

    @ViewBuilder private var picker: some View {
        switch (minimumDate, maximumDate) {
        case let (minimum?, maximum?):
            DatePicker("", selection: choice, in: minimum...max(minimum, maximum), displayedComponents: .date)
        case let (minimum?, nil):
            DatePicker("", selection: choice, in: minimum..., displayedComponents: .date)
        case let (nil, maximum?):
            DatePicker("", selection: choice, in: ...maximum, displayedComponents: .date)
        case (nil, nil):
            DatePicker("", selection: choice, displayedComponents: .date)
        }
    }
}

#if DEBUG
private func previewDay(_ day: Int, month: Int = 5) -> Date {
    DateComponents(calendar: Calendar(identifier: .gregorian), year: 2026, month: month, day: day, hour: 12).date ?? Date()
}

#Preview("Default") {
    KozmosCalendar(selection: .constant(previewDay(25)))
        .padding(12)
}

#Preview("Bounds") {
    KozmosCalendar(selection: .constant(previewDay(25)), minimumDate: previewDay(18), maximumDate: previewDay(12, month: 6))
        .padding(12)
}

#Preview("Locale") {
    KozmosCalendar(selection: .constant(previewDay(25)), locale: Locale(identifier: "de-DE"))
        .padding(12)
}

#Preview("Right to left") {
    KozmosCalendar(selection: .constant(previewDay(25)), locale: Locale(identifier: "ar-EG"))
        .padding(12)
        .environment(\.layoutDirection, .rightToLeft)
}

#Preview("Disabled") {
    KozmosCalendar(selection: .constant(previewDay(25)), disabled: true)
        .padding(12)
}

#Preview("Dark") {
    KozmosCalendar(selection: .constant(previewDay(25)), readOnly: true)
        .padding(12)
        .background(KozmosColors.semanticsSurface0)
        // The subtree's scheme, not the window's (tokens:theme).
        .environment(\.colorScheme, .dark)
}
#endif
