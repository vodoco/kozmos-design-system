import SwiftUI

/// A range of days in two Kozmos fields, the start's and the end's, under one
/// label, as React's DateRangePicker. Pressing either opens Kozmos's calendar
/// (`KozmosCalendar`, as a range) in Kozmos's Popover, anchored to the two
/// fields (decision 258, which replaced the system pickers decision 104
/// kept): the first day chosen starts the range and the second ends it, in
/// order, and the panel closes; closing it any other way keeps what was
/// chosen, and the next opening starts from the fields' range, however it
/// closed (its caller's `open` too). It shows two months side by side where
/// the window is regular width (an iPad), else one, as React's shows two
/// where the window has room; `months` sets it. With one month it opens on
/// the month of the field pressed, and the keyboard starts on that field's
/// day, as React's. Disabled or read only, it opens nothing, even held open,
/// and an open panel closes, as `KozmosDatePicker`'s.
///
/// The ends are `Binding<Date>`s, which cannot be empty, so the first day
/// chosen is written to both (a one-day range) until the second is, where
/// React's empties the end field (a platform difference); `onValueChange`
/// hears React's values, `{ start }` and then `{ start, end }`.
public struct KozmosDateRangePicker: View {
    @Binding public var startDate: Date
    @Binding public var endDate: Date

    public let label: String?
    public let startLabel: String
    public let endLabel: String
    public let helperText: String?
    public let disabled: Bool
    public let readOnly: Bool
    let readOnlyLabel: String
    /// Said on both fields while required, with the mark beside the label
    /// (decision 265, GAP-469).
    public let required: Bool
    let requiredLabel: String
    public let status: KozmosInputStatus
    public let showsCalendarPreview: Bool
    /// The earliest and latest days either end may take, as React's `min` and `max`.
    public let minimumDate: Date?
    public let maximumDate: Date?
    /// The range stands for several ranges that differ (GAP-153, GAP-255):
    /// both fields show the mixed label, and one reset is offered under them.
    public let mixed: Bool
    public let mixedLabel: String
    public let onResetMixed: (() -> Void)?
    public let resetMixedLabel: String
    let months: Int?
    let calendarLocale: Locale?
    let isDateUnavailable: ((Date) -> Bool)?
    let today: Date?
    let chooseDatesLabel: String
    let previousMonthLabel: String
    let nextMonthLabel: String
    let onValueChange: ((KozmosDateRangeValue) -> Void)?
    private let open: Binding<Bool>?
    private let onOpenChange: ((Bool) -> Void)?
    @State private var ownOpen: Bool
    /// The range while it has a start and no end yet.
    @State private var pending: KozmosDateRangeValue?
    /// The field pressed, whose month one month opens on.
    @State private var openedFromEnd = false
    @AccessibilityFocusState private var startAccessibilityFocused: Bool
    @Environment(\.locale) private var locale
    @Environment(\.calendar) private var calendar
    @Environment(\.timeZone) private var timeZone
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize
    #if os(iOS)
    @Environment(\.horizontalSizeClass) private var horizontalSizeClass
    #endif

    public init(
        startDate: Binding<Date> = .constant(Date(timeIntervalSince1970: 1_769_299_200)),
        endDate: Binding<Date> = .constant(Date(timeIntervalSince1970: 1_769_644_800)),
        label: String? = nil,
        startLabel: String = "Start date",
        endLabel: String = "End date",
        helperText: String? = nil,
        disabled: Bool = false,
        readOnly: Bool = false,
        status: KozmosInputStatus = .default,
        showsCalendarPreview: Bool = false,
        minimumDate: Date? = nil,
        maximumDate: Date? = nil,
        mixed: Bool = false,
        mixedLabel: String = KozmosMixedValue.label,
        onResetMixed: (() -> Void)? = nil,
        resetMixedLabel: String = KozmosMixedValue.resetLabel,
        /// Said on a read-only field (decision 222, GAP-235).
        readOnlyLabel: String = KozmosFieldState.readOnlyLabel,
        months: Int? = nil,
        locale: Locale? = nil,
        isDateUnavailable: ((Date) -> Bool)? = nil,
        today: Date? = nil,
        open: Binding<Bool>? = nil,
        defaultOpen: Bool = false,
        onOpenChange: ((Bool) -> Void)? = nil,
        chooseDatesLabel: String = "Choose dates",
        previousMonthLabel: String = "Previous month",
        nextMonthLabel: String = "Next month",
        required: Bool = false,
        requiredLabel: String = KozmosFieldState.requiredLabel,
        onValueChange: ((KozmosDateRangeValue) -> Void)? = nil
    ) {
        self.readOnlyLabel = readOnlyLabel
        self.required = required
        self.requiredLabel = requiredLabel
        self._startDate = startDate
        self._endDate = endDate
        self.label = label
        self.startLabel = startLabel
        self.endLabel = endLabel
        self.helperText = helperText
        self.disabled = disabled
        self.readOnly = readOnly
        self.status = status
        self.showsCalendarPreview = showsCalendarPreview
        self.minimumDate = minimumDate
        self.maximumDate = maximumDate
        self.mixed = mixed
        self.mixedLabel = mixedLabel
        self.onResetMixed = onResetMixed
        self.resetMixedLabel = resetMixedLabel
        self.months = months
        self.calendarLocale = locale
        self.isDateUnavailable = isDateUnavailable
        self.today = today
        self.open = open
        self.onOpenChange = onOpenChange
        self._ownOpen = State(initialValue: defaultOpen)
        self.chooseDatesLabel = chooseDatesLabel
        self.previousMonthLabel = previousMonthLabel
        self.nextMonthLabel = nextMonthLabel
        self.onValueChange = onValueChange
    }

    private var isOpen: Binding<Bool> {
        KozmosOpenState(open: open, own: $ownOpen, onOpenChange: onOpenChange).binding
    }

    /// One month or two: `months`, else two where the window is regular width.
    var shownMonths: Int {
        if let months { return months >= 2 ? 2 : 1 }
        #if os(iOS)
        return horizontalSizeClass == .regular ? 2 : 1
        #else
        return 2
        #endif
    }

    /// The range the calendar shows: the one being chosen, else the
    /// fields', else (mixed) none.
    private var range: Binding<KozmosDateRangeValue> {
        Binding(
            get: { pending ?? (mixed ? KozmosDateRangeValue() : KozmosDateRangeValue(start: startDate, end: endDate)) },
            set: { _ in }
        )
    }

    /// Drawn disabled: by its own argument, or from outside it.
    private var drawsDisabled: Bool { disabled || !isEnabled }

    private func written(_ date: Date) -> String {
        KozmosTemporalFormat.date(date, locale: calendarLocale ?? locale, timeZone: timeZone)
    }

    public var body: some View {
        let isOpen = self.isOpen
        // The panel is shown only while the fields take a choice.
        let locked = drawsDisabled || readOnly
        let shown = Binding(get: { isOpen.wrappedValue && !locked }, set: { isOpen.wrappedValue = $0 })
        let resets = KozmosMixedValue.showsReset(mixed: mixed, onReset: onResetMixed, disabled: drawsDisabled, readOnly: readOnly)
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing75) {
            if let label = label {
                KozmosFieldLabel(text: label, required: required, color: labelColor)
            }

            ends {
                end(startLabel, written(startDate), fromEnd: false, shown: shown)
                    .kozmosResetFocus($startAccessibilityFocused, offered: resets)
                end(endLabel, written(endDate), fromEnd: true, shown: shown)
            }
            // One panel for both, anchored to the two, as React's.
            .kozmosPanelPopover(isPresented: shown) {
                panel(isOpen).environment(\.kozmosRingOnOpen, false)
            }
            // Each opening starts from the fields' range, however the last
            // closed: a range half chosen is forgotten.
            .onChange(of: shown.wrappedValue) { open in
                if !open { pending = nil }
            }

            // One reset for the range: the two ends were edited together.
            if resets {
                KozmosMixedReset(label: resetMixedLabel) {
                    // VoiceOver goes to the start field, which says the
                    // several values again.
                    startAccessibilityFocused = true
                    onResetMixed?()
                }
            }

            if showsCalendarPreview {
                rangePreview
            }

            if let helperText = helperText, !helperText.isEmpty {
                Text(helperText)
                    .kozmosFont(.small)
                    .foregroundColor(helperTextColor)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    /// The two ends, side by side; one above the other at the accessibility
    /// text sizes, where half the width holds two letters of a date.
    private func ends<Fields: View>(@ViewBuilder _ fields: () -> Fields) -> some View {
        let layout = dynamicTypeSize.isAccessibilitySize
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing150))
            : AnyLayout(HStackLayout(alignment: .top, spacing: KozmosDimensions.primitivesLayoutSpacing150))
        return layout(fields)
    }

    /// One end: its label above its field.
    private func end(_ name: String, _ value: String, fromEnd: Bool, shown: Binding<Bool>) -> some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing75) {
            Text(name)
                .kozmosFont(.small, weight: .medium)
                .foregroundColor(KozmosTemporalFieldColors.label(status: status, disabled: drawsDisabled))
                .accessibilityHidden(true)
            KozmosTemporalFieldBox(
                name: name, value: value, hint: nil, status: status, disabled: drawsDisabled, readOnly: readOnly,
                iconName: "calendar", open: shown.wrappedValue && fromEnd == openedFromEnd, mixed: mixed, mixedLabel: mixedLabel,
                readOnlyLabel: readOnlyLabel, required: required, requiredLabel: requiredLabel,
                showsChevron: false,
                onOpen: {
                    openedFromEnd = fromEnd
                    shown.wrappedValue = true
                }
            )
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private func panel(_ isOpen: Binding<Bool>) -> some View {
        let months = shownMonths
        return KozmosTemporalPanel(name: label ?? chooseDatesLabel, onEscape: { isOpen.wrappedValue = false }) {
            KozmosCalendar(
                range: range,
                minimumDate: minimumDate,
                maximumDate: maximumDate,
                locale: calendarLocale ?? locale,
                months: months,
                // One month opens on the month of the field pressed.
                defaultMonth: months == 1 && !mixed ? (openedFromEnd ? endDate : startDate) : nil,
                isDateUnavailable: isDateUnavailable,
                today: today,
                autoFocus: true,
                previousMonthLabel: previousMonthLabel,
                nextMonthLabel: nextMonthLabel,
                onValueChange: { next in
                    guard let start = next.start else { return }
                    startDate = start
                    endDate = next.end ?? start
                    onValueChange?(next)
                    if next.end == nil {
                        pending = next
                    } else {
                        isOpen.wrappedValue = false
                    }
                }
            )
            // Opened from the end's field, the keyboard starts on the end's
            // day, as React's focuses `[data-day=end]`.
            .startingOn(openedFromEnd && !mixed ? endDate : nil)
            // Mixed, it shows no range, and the start chosen still keeps
            // the start's time of day.
            .keepingTimeOf(startDate)
            .environment(\.timeZone, timeZone)
        }
    }

    /// The range as the locale writes an interval, its own separator and
    /// order: it was `en_US_POSIX` "MMM d, yyyy" with a fixed English "to"
    /// until 2026-10-21.
    private var rangePreview: some View {
        // Mixed, there is no one range to sum up.
        Text(mixed ? mixedLabel : summary)
            .kozmosFont(.small)
            .foregroundColor(KozmosFieldLook.words(disabled: drawsDisabled))
            .padding(KozmosDimensions.primitivesLayoutSpacing150)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(KozmosColors.primitivesColorsBackground0)
            .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
            .overlay(
                RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                    .strokeBorder(KozmosColors.semanticsBorderInput, lineWidth: 1)
            )
    }

    private var labelColor: Color {
        // The status's, or at rest the words' or the muted colour,
        // disabled or not, as React's FieldWrapper: only the field goes grey.
        switch status {
        case .error:
            return KozmosColors.semanticsEmotionDangerText
        case .warning:
            return KozmosColors.semanticsEmotionAlertText
        case .success:
            return KozmosColors.semanticsEmotionSuccessText
        case .default:
            return KozmosInk.default
        }
    }

    private var helperTextColor: Color {
        // The status's, or at rest the words' or the muted colour,
        // disabled or not, as React's FieldWrapper: only the field goes grey.
        switch status {
        case .error:
            return KozmosColors.semanticsEmotionDangerText
        case .warning:
            return KozmosColors.semanticsEmotionAlertText
        case .success:
            return KozmosColors.semanticsEmotionSuccessText
        case .default:
            return KozmosColors.primitivesColorsForeground400
        }
    }

    var summary: String {
        var style = Date.IntervalFormatStyle(date: .abbreviated, time: .omitted)
        style.locale = locale
        style.calendar = calendar
        style.timeZone = timeZone
        return (min(startDate, endDate)..<max(startDate, endDate)).formatted(style)
    }

    static func earlier(_ a: Date, _ b: Date?) -> Date { b.map { min(a, $0) } ?? a }
    static func later(_ a: Date, _ b: Date?) -> Date { b.map { max(a, $0) } ?? a }
}
