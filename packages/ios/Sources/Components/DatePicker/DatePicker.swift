import SwiftUI

/// A date in a Kozmos field: the label above, the date in the locale's
/// medium style beside Kozmos's calendar icon, and the helper below, as
/// React's DatePicker. Pressed, the field opens Kozmos's calendar
/// (`KozmosCalendar`) in Kozmos's Popover, anchored to the field (decision
/// 258, which replaced the system picker decision 104 kept): choosing a day
/// writes it and closes the panel, with nothing to confirm; closing it any
/// other way changes nothing. A chosen day keeps the selection's time of day.
///
/// `minimumDate` and `maximumDate` bound the calendar, as React's `min` and
/// `max`, and `isDateUnavailable` closes days in it. `locale` (else the
/// environment's) names its months and days and writes the field. `today`
/// is the day drawn as today. `open`, `defaultOpen` and `onOpenChange` hold
/// the panel open or hear it open and close. `chooseDateLabel` names the
/// field and the panel when there is no label, as React's.
public struct KozmosDatePicker: View {
    @Binding var selection: Date
    let label: String
    /// Words between the label and the field (GAP-420): grey whatever the
    /// field's status, and read by VoiceOver before it.
    let description: String?
    let helperText: String?
    let status: KozmosInputStatus
    let disabled: Bool
    let readOnly: Bool
    let readOnlyLabel: String
    /// Said on the field while required, with the mark beside the label
    /// (decision 265, GAP-469).
    let required: Bool
    let requiredLabel: String
    let minimumDate: Date?
    let maximumDate: Date?
    /// The field stands for several values that differ (GAP-153, GAP-255).
    /// `KozmosMixedValue` has the whole of it.
    let mixed: Bool
    let mixedLabel: String
    let onResetMixed: (() -> Void)?
    let resetMixedLabel: String
    let locale: Locale?
    let isDateUnavailable: ((Date) -> Bool)?
    let today: Date?
    let chooseDateLabel: String
    let previousMonthLabel: String
    let nextMonthLabel: String
    let onValueChange: ((Date) -> Void)?
    private let open: Binding<Bool>?
    private let onOpenChange: ((Bool) -> Void)?
    @State private var ownOpen: Bool
    @Environment(\.locale) private var environmentLocale
    @Environment(\.timeZone) private var timeZone
    @Environment(\.kozmosAnalytics) private var trackEvent

    /// The label is drawn above the field and names it for VoiceOver; empty,
    /// the field draws none and is named `chooseDateLabel`.
    public init(
        selection: Binding<Date>,
        label: String = "",
        helperText: String? = nil,
        status: KozmosInputStatus = .default,
        disabled: Bool = false,
        readOnly: Bool = false,
        minimumDate: Date? = nil,
        maximumDate: Date? = nil,
        mixed: Bool = false,
        mixedLabel: String = KozmosMixedValue.label,
        onResetMixed: (() -> Void)? = nil,
        resetMixedLabel: String = KozmosMixedValue.resetLabel,
        /// Said on a read-only field (decision 222, GAP-235).
        readOnlyLabel: String = KozmosFieldState.readOnlyLabel,
        locale: Locale? = nil,
        isDateUnavailable: ((Date) -> Bool)? = nil,
        today: Date? = nil,
        open: Binding<Bool>? = nil,
        defaultOpen: Bool = false,
        onOpenChange: ((Bool) -> Void)? = nil,
        chooseDateLabel: String = "Choose date",
        previousMonthLabel: String = "Previous month",
        nextMonthLabel: String = "Next month",
        required: Bool = false,
        requiredLabel: String = KozmosFieldState.requiredLabel,
        description: String? = nil,
        onValueChange: ((Date) -> Void)? = nil
    ) {
        self.readOnlyLabel = readOnlyLabel
        self.required = required
        self.requiredLabel = requiredLabel
        self._selection = selection
        self.label = label
        self.description = description
        self.helperText = helperText
        self.status = status
        self.disabled = disabled
        self.readOnly = readOnly
        self.minimumDate = minimumDate
        self.maximumDate = maximumDate
        self.mixed = mixed
        self.mixedLabel = mixedLabel
        self.onResetMixed = onResetMixed
        self.resetMixedLabel = resetMixedLabel
        self.locale = locale
        self.isDateUnavailable = isDateUnavailable
        self.today = today
        self.open = open
        self.onOpenChange = onOpenChange
        self._ownOpen = State(initialValue: defaultOpen)
        self.chooseDateLabel = chooseDateLabel
        self.previousMonthLabel = previousMonthLabel
        self.nextMonthLabel = nextMonthLabel
        self.onValueChange = onValueChange
    }

    private var isOpen: Binding<Bool> {
        KozmosOpenState(open: open, own: $ownOpen, onOpenChange: onOpenChange).binding
    }

    /// A day chosen: the calendar tells analytics of it, and then this does,
    /// where it is not the day it has already, as on the web.
    private func choose(_ next: Date) {
        let calendar = KozmosCalendarDays.gregorian(timeZone: timeZone)
        let day = KozmosCalendarDays.day(of: next, in: calendar)
        if mixed || day != KozmosCalendarDays.day(of: selection, in: calendar) {
            trackEvent(KozmosAnalyticsEvent(eventName: "date_selected", component: "DatePicker", properties: ["value": KozmosCalendarDays.iso(day)]))
        }
        selection = next
    }

    /// What the field says: the date, in the locale's medium style.
    var shown: String {
        KozmosTemporalFormat.date(selection, locale: locale ?? environmentLocale, timeZone: timeZone)
    }

    public var body: some View {
        let isOpen = self.isOpen
        KozmosTemporalField(
            label: label, value: shown, helperText: helperText, status: status, disabled: disabled,
            readOnly: readOnly, iconName: "calendar", isOpen: isOpen,
            mixed: mixed, mixedLabel: mixedLabel, onResetMixed: onResetMixed, resetMixedLabel: resetMixedLabel,
            readOnlyLabel: readOnlyLabel, required: required, requiredLabel: requiredLabel, unlabelledName: chooseDateLabel, description: description
        ) {
            KozmosTemporalPanel(name: label.isEmpty ? chooseDateLabel : label, onEscape: { isOpen.wrappedValue = false }) {
                KozmosCalendar(
                    // Mixed, it opens on no day, as React's.
                    selection: Binding<Date?>(
                        get: { mixed ? nil : selection },
                        set: { if let day = $0 { choose(day) } }
                    ),
                    minimumDate: minimumDate,
                    maximumDate: maximumDate,
                    // The field's own, as a popover may not carry the environment.
                    locale: locale ?? environmentLocale,
                    isDateUnavailable: isDateUnavailable,
                    today: today,
                    autoFocus: true,
                    previousMonthLabel: previousMonthLabel,
                    nextMonthLabel: nextMonthLabel,
                    onValueChange: { day in
                        onValueChange?(day)
                        isOpen.wrappedValue = false
                    }
                )
                // Mixed, it shows no day chosen, and a day chosen still
                // keeps the binding's time of day.
                .keepingTimeOf(selection)
                .environment(\.timeZone, timeZone)
                .environment(\.kozmosAnalytics, trackEvent)
            }
        }
    }
}
