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
/// `value` holds the range as React's does, either end of which may be empty.
/// `startDate` and `endDate` are `Binding<Date>`s, which cannot be, so the
/// first day chosen is written to both (a one-day range) until the second is,
/// where React's empties the end field (a platform difference). With either,
/// `onValueChange` hears React's values, `{ start }` and then `{ start, end }`.
public struct KozmosDateRangePicker: View {
    @Binding public var startDate: Date
    @Binding public var endDate: Date

    /// The range held as one value (GAP-421), where the caller holds it so:
    /// either end may be empty.
    private let value: Binding<KozmosDateRangeValue>?

    public let label: String?
    /// Words between the label and the fields (GAP-421).
    public let description: String?
    public let hideFieldLabels: Bool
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
    @Environment(\.kozmosAnalytics) private var trackEvent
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
        /// Words between the label and the fields (GAP-421).
        description: String? = nil,
        /// `startLabel` and `endLabel` are not drawn, for a filter bar one
        /// field tall whose `label` names the range. VoiceOver still names
        /// each field, and an empty one shows its name as its hint.
        hideFieldLabels: Bool = false,
        onValueChange: ((KozmosDateRangeValue) -> Void)? = nil
    ) {
        self.init(
            startDate: startDate, endDate: endDate, value: nil, label: label, startLabel: startLabel,
            endLabel: endLabel, helperText: helperText, disabled: disabled, readOnly: readOnly, status: status,
            showsCalendarPreview: showsCalendarPreview, minimumDate: minimumDate, maximumDate: maximumDate,
            mixed: mixed, mixedLabel: mixedLabel, onResetMixed: onResetMixed, resetMixedLabel: resetMixedLabel,
            readOnlyLabel: readOnlyLabel, months: months, locale: locale, isDateUnavailable: isDateUnavailable,
            today: today, open: open, defaultOpen: defaultOpen, onOpenChange: onOpenChange,
            chooseDatesLabel: chooseDatesLabel, previousMonthLabel: previousMonthLabel,
            nextMonthLabel: nextMonthLabel, required: required, requiredLabel: requiredLabel,
            description: description, hideFieldLabels: hideFieldLabels, onValueChange: onValueChange
        )
    }

    /// The range as one value (GAP-421), as React's `value`, either end of
    /// which may be empty: an empty end's field is empty, and the first day
    /// chosen is the start alone until the second is. A day chosen in an end
    /// that had none keeps the other end's time of day, else the day's start.
    /// `startDate` and `endDate`, read from outside, are then the ends, or
    /// now for an empty one.
    public init(
        value: Binding<KozmosDateRangeValue>,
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
        /// Words between the label and the fields (GAP-421).
        description: String? = nil,
        /// `startLabel` and `endLabel` are not drawn, for a filter bar one
        /// field tall whose `label` names the range. VoiceOver still names
        /// each field, and an empty one shows its name as its hint.
        hideFieldLabels: Bool = false,
        onValueChange: ((KozmosDateRangeValue) -> Void)? = nil
    ) {
        self.init(
            startDate: Binding(get: { value.wrappedValue.start ?? Date() }, set: { value.wrappedValue.start = $0 }),
            endDate: Binding(get: { value.wrappedValue.end ?? Date() }, set: { value.wrappedValue.end = $0 }),
            value: value, label: label, startLabel: startLabel, endLabel: endLabel, helperText: helperText,
            disabled: disabled, readOnly: readOnly, status: status, showsCalendarPreview: showsCalendarPreview,
            minimumDate: minimumDate, maximumDate: maximumDate, mixed: mixed, mixedLabel: mixedLabel,
            onResetMixed: onResetMixed, resetMixedLabel: resetMixedLabel, readOnlyLabel: readOnlyLabel,
            months: months, locale: locale, isDateUnavailable: isDateUnavailable, today: today, open: open,
            defaultOpen: defaultOpen, onOpenChange: onOpenChange, chooseDatesLabel: chooseDatesLabel,
            previousMonthLabel: previousMonthLabel, nextMonthLabel: nextMonthLabel, required: required,
            requiredLabel: requiredLabel, description: description, hideFieldLabels: hideFieldLabels,
            onValueChange: onValueChange
        )
    }

    private init(
        startDate: Binding<Date>,
        endDate: Binding<Date>,
        value: Binding<KozmosDateRangeValue>?,
        label: String?,
        startLabel: String,
        endLabel: String,
        helperText: String?,
        disabled: Bool,
        readOnly: Bool,
        status: KozmosInputStatus,
        showsCalendarPreview: Bool,
        minimumDate: Date?,
        maximumDate: Date?,
        mixed: Bool,
        mixedLabel: String,
        onResetMixed: (() -> Void)?,
        resetMixedLabel: String,
        readOnlyLabel: String,
        months: Int?,
        locale: Locale?,
        isDateUnavailable: ((Date) -> Bool)?,
        today: Date?,
        open: Binding<Bool>?,
        defaultOpen: Bool,
        onOpenChange: ((Bool) -> Void)?,
        chooseDatesLabel: String,
        previousMonthLabel: String,
        nextMonthLabel: String,
        required: Bool,
        requiredLabel: String,
        description: String?,
        hideFieldLabels: Bool,
        onValueChange: ((KozmosDateRangeValue) -> Void)?
    ) {
        self.readOnlyLabel = readOnlyLabel
        self.required = required
        self.requiredLabel = requiredLabel
        self._startDate = startDate
        self._endDate = endDate
        self.value = value
        self.label = label
        self.description = description
        self.hideFieldLabels = hideFieldLabels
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
            get: { pending ?? (mixed ? KozmosDateRangeValue() : held) },
            set: { _ in }
        )
    }

    /// Drawn disabled: by its own argument, or from outside it.
    private var drawsDisabled: Bool { disabled || !isEnabled }

    /// The fields' range: either end may be empty where the caller holds it
    /// as one value.
    var held: KozmosDateRangeValue {
        value?.wrappedValue ?? KozmosDateRangeValue(start: startDate, end: endDate)
    }

    /// Holds what was chosen: the start alone, or both ends.
    func write(_ next: KozmosDateRangeValue) {
        if let value {
            value.wrappedValue = next
        } else if let start = next.start {
            startDate = start
            endDate = next.end ?? start
        }
    }

    /// The range told as React's is, an end it has not yet as no words.
    private func tell(_ next: KozmosDateRangeValue) {
        let calendar = KozmosCalendarDays.gregorian(timeZone: timeZone)
        let iso = { (date: Date?) -> String in
            date.map { KozmosCalendarDays.iso(KozmosCalendarDays.day(of: $0, in: calendar)) } ?? ""
        }
        trackEvent(KozmosAnalyticsEvent(eventName: "date_range_changed", component: "DateRangePicker", properties: ["start": iso(next.start), "end": iso(next.end)]))
    }

    private func written(_ date: Date?) -> String {
        date.map { KozmosTemporalFormat.date($0, locale: calendarLocale ?? locale, timeZone: timeZone) } ?? ""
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

            KozmosFieldDescription(description)

            ends {
                end(startLabel, written(held.start), fromEnd: false, shown: shown)
                    .kozmosResetFocus($startAccessibilityFocused, offered: resets)
                end(endLabel, written(held.end), fromEnd: true, shown: shown)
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
            if !hideFieldLabels {
                Text(name)
                    .kozmosFont(.small, weight: .medium)
                    .foregroundColor(KozmosTemporalFieldColors.label(status: status, disabled: drawsDisabled))
                    .accessibilityHidden(true)
            }
            KozmosTemporalFieldBox(
                name: name, value: value, hint: nil, status: status, disabled: drawsDisabled, readOnly: readOnly,
                iconName: "calendar", open: shown.wrappedValue && fromEnd == openedFromEnd, mixed: mixed, mixedLabel: mixedLabel,
                readOnlyLabel: readOnlyLabel, required: required, requiredLabel: requiredLabel,
                placeholder: hideFieldLabels ? name : "", showsChevron: false,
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
                defaultMonth: months == 1 && !mixed ? (openedFromEnd ? held.end : held.start) : nil,
                isDateUnavailable: isDateUnavailable,
                today: today,
                autoFocus: true,
                previousMonthLabel: previousMonthLabel,
                nextMonthLabel: nextMonthLabel,
                onValueChange: { next in
                    guard next.start != nil else { return }
                    tell(next)
                    write(next)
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
            .startingOn(openedFromEnd && !mixed ? held.end : nil)
            // Mixed, it shows no range, and the start chosen still keeps
            // the start's time of day.
            .keepingTimeOf(held.start ?? held.end)
            .environment(\.timeZone, timeZone)
            .environment(\.kozmosAnalytics, trackEvent)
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
        // An empty end by its field's label, as Compose's.
        guard let start = held.start, let end = held.end else {
            return "\(held.start == nil ? startLabel : written(held.start)) \u{2013} \(held.end == nil ? endLabel : written(held.end))"
        }
        var style = Date.IntervalFormatStyle(date: .abbreviated, time: .omitted)
        style.locale = locale
        style.calendar = calendar
        style.timeZone = timeZone
        return (min(start, end)..<max(start, end)).formatted(style)
    }

    static func earlier(_ a: Date, _ b: Date?) -> Date { b.map { min(a, $0) } ?? a }
    static func later(_ a: Date, _ b: Date?) -> Date { b.map { max(a, $0) } ?? a }
}
