import SwiftUI

/// The clock a TimePicker's times are written in, as React's `hourCycle`:
/// `h12` ("9:30 PM") or `h23` ("21:30"). Unset, the locale's, and in the
/// device's own locale the device's 12- or 24-hour setting.
public enum KozmosTimePickerHourCycle: String, CaseIterable {
    case h12
    case h23
}

/// A time in a Kozmos field: the label above, the time in the locale's
/// short style beside Kozmos's clock icon, and the helper below, as React's
/// TimePicker. Pressed, the field opens React's list of times in Kozmos's
/// Popover, anchored to the field and as wide as it (decision 258, which
/// replaced the system's time wheels): a time every `step` seconds (30
/// minutes when none is given, as React's) from `minimumDate`'s time of day
/// to `maximumDate`'s (React's `min` and `max`), else from midnight to the
/// day's last minute, in the locale's words and the clock `hourCycle` asks
/// for. The chosen time is marked and scrolled into view; choosing a time
/// writes it into the selection's day and closes the list. From iOS 17,
/// with a hardware keyboard, the arrows move through the times, Home and End
/// go to the ends, Return or Space chooses, and Escape closes the list.
///
/// React's field also takes typing and steps the time with Up and Down
/// Arrow; this field is not a text field, so neither (a platform
/// difference), and the arrows move through the open list instead.
public struct KozmosTimePicker: View {
    @Binding var selection: Date
    let label: String
    /// Words between the label and the field (GAP-463): grey whatever the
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
    let step: TimeInterval?
    let hourCycle: KozmosTimePickerHourCycle?
    let locale: Locale?
    let chooseTimeLabel: String
    let onValueChange: ((Date) -> Void)?
    private let open: Binding<Bool>?
    private let onOpenChange: ((Bool) -> Void)?
    @State private var ownOpen: Bool
    @State private var fieldWidth: CGFloat?
    @Environment(\.locale) private var environmentLocale
    @Environment(\.timeZone) private var timeZone
    @Environment(\.kozmosAnalytics) private var trackEvent

    /// The label is drawn above the field and names it for VoiceOver; empty,
    /// the field draws none and is named `chooseTimeLabel`.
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
        step: TimeInterval? = nil,
        hourCycle: KozmosTimePickerHourCycle? = nil,
        locale: Locale? = nil,
        open: Binding<Bool>? = nil,
        defaultOpen: Bool = false,
        onOpenChange: ((Bool) -> Void)? = nil,
        chooseTimeLabel: String = "Choose time",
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
        self.step = step
        self.hourCycle = hourCycle
        self.locale = locale
        self.open = open
        self.onOpenChange = onOpenChange
        self._ownOpen = State(initialValue: defaultOpen)
        self.chooseTimeLabel = chooseTimeLabel
        self.onValueChange = onValueChange
    }

    private var isOpen: Binding<Bool> {
        KozmosOpenState(open: open, own: $ownOpen, onOpenChange: onOpenChange).binding
    }

    private var calendar: Calendar { KozmosCalendarDays.gregorian(timeZone: timeZone) }

    /// The list's times: React's `timeGrid` and `timeOptions`.
    var options: [KozmosTimeOption] {
        KozmosTimeOption.list(
            step: step,
            first: minimumDate.map { KozmosTimeOption.minutes(of: $0, in: calendar) },
            last: maximumDate.map { KozmosTimeOption.minutes(of: $0, in: calendar) },
            locale: locale ?? environmentLocale,
            hourCycle: hourCycle
        )
    }

    /// What the field says: the time, in the locale's short style.
    var shown: String {
        KozmosTemporalFormat.time(selection, locale: locale ?? environmentLocale, timeZone: timeZone, hourCycle: hourCycle)
    }

    public var body: some View {
        let isOpen = self.isOpen
        let name = label.isEmpty ? chooseTimeLabel : label
        KozmosTemporalField(
            label: label, value: shown, helperText: helperText, status: status, disabled: disabled,
            readOnly: readOnly, iconName: "clock", isOpen: isOpen,
            mixed: mixed, mixedLabel: mixedLabel, onResetMixed: onResetMixed, resetMixedLabel: resetMixedLabel,
            readOnlyLabel: readOnlyLabel, required: required, requiredLabel: requiredLabel, unlabelledName: chooseTimeLabel,
            description: description, onWidth: { fieldWidth = $0 }
        ) {
            KozmosTimeList(
                options: options,
                // Mixed, no time is marked, as React's.
                selected: mixed ? nil : KozmosTimeOption.minutes(of: selection, in: calendar),
                name: name,
                choose: { minutes in
                    // The time it has is no change of it, as on the web.
                    if mixed || minutes != KozmosTimeOption.minutes(of: selection, in: calendar) {
                        trackEvent(KozmosAnalyticsEvent(eventName: "time_selected", component: "TimePicker",
                                                        properties: ["value": String(format: "%02d:%02d", minutes / 60, minutes % 60)]))
                    }
                    let chosen = KozmosTimeOption.chosen(minutes, on: selection, in: calendar)
                    selection = chosen
                    onValueChange?(chosen)
                    isOpen.wrappedValue = false
                },
                close: { isOpen.wrappedValue = false }
            )
            .frame(width: fieldWidth)
        }
    }
}

/// A time in the list: minutes after midnight, and its words.
struct KozmosTimeOption: Equatable, Identifiable {
    let minutes: Int
    let label: String
    var id: Int { minutes }

    /// React's `timeGrid` and `timeOptions`: every `step` seconds, rounded to
    /// whole minutes (30 minutes under a minute or none), from `first` (else
    /// midnight) to `last` (else 23:59), each written as the locale writes a
    /// short time, in the clock asked for.
    static func list(
        step: TimeInterval?, first: Int?, last: Int?, locale: Locale, hourCycle: KozmosTimePickerHourCycle?
    ) -> [KozmosTimeOption] {
        let every = (step ?? 0) >= 60 ? Int(((step ?? 0) / 60).rounded()) : 30
        let from = first ?? 0
        let to = last ?? 24 * 60 - 1
        guard every > 0, from <= to else { return [] }
        let utc = TimeZone(identifier: "UTC") ?? .current
        let formatter = KozmosTemporalFormat.timeFormatter(locale: locale, timeZone: utc, hourCycle: hourCycle)
        return stride(from: from, through: to, by: every).map { at in
            KozmosTimeOption(minutes: at, label: formatter.string(from: Date(timeIntervalSince1970: TimeInterval(at * 60))))
        }
    }

    /// A time chosen from the list: that wall-clock time on the selection's
    /// own day, as React's `HH:MM`, on the days the clocks change too. A time
    /// the spring change skips is the next one that exists (`.nextTime`).
    static func chosen(_ minutes: Int, on day: Date, in calendar: Calendar) -> Date {
        calendar.date(bySettingHour: minutes / 60, minute: minutes % 60, second: 0, of: day,
                      matchingPolicy: .nextTime) ?? day
    }

    /// A date's time of day, in whole minutes, as React's `HH:MM`.
    static func minutes(of date: Date, in calendar: Calendar) -> Int {
        let parts = calendar.dateComponents([.hour, .minute], from: date)
        return (parts.hour ?? 0) * 60 + (parts.minute ?? 0)
    }

    /// The row the keyboard moves to: React's Listbox, round the ends.
    static func moved(_ index: Int?, by key: KozmosTimeListKey, count: Int) -> Int? {
        guard count > 0 else { return nil }
        switch key {
        case .up: return index.map { ($0 - 1 + count) % count } ?? count - 1
        case .down: return index.map { ($0 + 1) % count } ?? 0
        case .home: return 0
        case .end: return count - 1
        }
    }
}

enum KozmosTimeListKey { case up, down, home, end }

/// React's TimePicker list: the Listbox's surface and rows, 2 between the
/// rows, no taller than 16rem or its room, the chosen time marked with the
/// check on background/100 and scrolled into view as the list opens; the
/// keyboard's row takes the hover fill, and Listbox's inset ring of 2
/// theme/600 once a key has moved it, as React's keyboard modality draws
/// it. VoiceOver reads it as a list named by the field, each time a button,
/// the chosen one selected.
struct KozmosTimeList: View {
    let options: [KozmosTimeOption]
    let selected: Int?
    let name: String
    let choose: (Int) -> Void
    let close: () -> Void
    @State private var active: Int?
    @State private var contentHeight: CGFloat?
    /// Whether a key moved the row last; unset, whether it rings as it opens.
    @State private var keyboardMoved: Bool?
    @Environment(\.kozmosRingOnOpen) private var ringOnOpen
    @FocusState private var focused: Bool
    @AccessibilityFocusState private var spoken: Int?
    @ScaledMetric(relativeTo: .body) private var rem: CGFloat = 16

    private var maxHeight: CGFloat { 16 * rem }

    var body: some View {
        ScrollViewReader { proxy in
            ScrollView(.vertical) {
                KozmosTimeRows(options: options, selected: selected, active: active,
                               ringed: keyboardMoved ?? ringOnOpen, spoken: $spoken, choose: choose)
                    .background(GeometryReader { geometry in
                        Color.clear.preference(key: KozmosTimeListHeightKey.self, value: geometry.size.height)
                    })
            }
            .frame(maxWidth: .infinity)
            // As tall as its rows up to 16 rem, and no taller than its room,
            // as React's `min(16rem, available height)`: a fixed height was
            // cut off by the popover at the largest text sizes.
            .frame(idealHeight: min(contentHeight ?? maxHeight, maxHeight), maxHeight: min(contentHeight ?? maxHeight, maxHeight))
            .onPreferenceChange(KozmosTimeListHeightKey.self) { contentHeight = $0 }
            .onAppear {
                // The chosen row, else the first, as React's Listbox starts.
                let start = options.firstIndex { $0.minutes == selected } ?? (options.isEmpty ? nil : 0)
                active = start
                if let selected, options.contains(where: { $0.minutes == selected }) {
                    DispatchQueue.main.async {
                        proxy.scrollTo(KozmosTimeRowRoom(minutes: selected))
                        spoken = selected
                    }
                }
            }
            .onChange(of: active) { index in
                if let index, options.indices.contains(index) { proxy.scrollTo(KozmosTimeRowRoom(minutes: options[index].minutes)) }
            }
        }
        .kozmosOptionPanel(casts: false)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(Text(verbatim: name))
        .modifier(KozmosTimeListKeys(
            focused: $focused,
            onMove: { key in
                keyboardMoved = true
                active = KozmosTimeOption.moved(active, by: key, count: options.count)
            },
            onChoose: { if let active, options.indices.contains(active) { choose(options[active].minutes) } },
            onEscape: close
        ))
    }
}

/// The list's rows, as Listbox's: each time a button, the chosen one marked
/// with the check on background/100 and said selected, the keyboard's row
/// on the hover fill, and `ringed`, inside Listbox's 2 of theme/600.
struct KozmosTimeRows: View {
    let options: [KozmosTimeOption]
    let selected: Int?
    let active: Int?
    var ringed: Bool = false
    var spoken: AccessibilityFocusState<Int?>.Binding? = nil
    let choose: (Int) -> Void

    var body: some View {
        // Every row is laid out, as React's Listbox renders every option: a
        // lazy stack only guesses where a row it has not made yet is, so the
        // chosen time scrolled to fell short of the view.
        VStack(alignment: .leading, spacing: KozmosOptionPanel.apart) {
            ForEach(Array(options.enumerated()), id: \.element.id) { index, option in
                row(option, active: index == active)
                    // What a scroll to the row brings into view: the row and
                    // the panel's room over and under it, so it stops that far
                    // from the edge (GAP-599). The rows' own room, not the
                    // scroll view's, which is not there yet as the list opens.
                    .background(Color.clear.id(KozmosTimeRowRoom(minutes: option.minutes)).padding(.vertical, -KozmosOptionPanel.inset))
                    .modifier(KozmosTimeRowSpoken(focus: spoken, minutes: option.minutes))
            }
        }
        .padding(KozmosOptionPanel.inset)
    }

    private func row(_ option: KozmosTimeOption, active: Bool) -> some View {
        let chosen = option.minutes == selected
        return Button { choose(option.minutes) } label: {
            HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
                Text(option.label)
                    .kozmosFont(.small)
                    .foregroundColor(KozmosInk.default)
                    .lineLimit(1)
                    .frame(maxWidth: .infinity, alignment: .leading)
                if chosen {
                    // An icon on the row: theme 600 (decision 59), as Listbox's.
                    KozmosPartMark("check", size: 16, growsWith: .subheadline)
                        .foregroundColor(KozmosColors.primitivesColorsTheme600)
                        .frame(minWidth: 20, minHeight: 20)
                }
            }
            .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing150)
            .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing100)
            .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
            .background(
                chosen ? KozmosColors.primitivesColorsBackground100
                    : active ? KozmosColors.semanticsHoverFill : Color.clear
            )
            .clipShape(KozmosOptionPanel.row)
            .overlay {
                // Listbox's `box-shadow: inset 0 0 0 2px theme-600` on the
                // keyboard's row.
                if active && ringed {
                    KozmosOptionPanel.row
                        .strokeBorder(KozmosColors.primitivesColorsTheme600, lineWidth: 2)
                }
            }
            .contentShape(KozmosOptionPanel.row)
        }
        .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: KozmosOptionPanel.row))
        .accessibilityLabel(Text(verbatim: option.label))
        .accessibilityAddTraits(chosen ? .isSelected : [])
    }
}

/// A row and the room over and under it, by its own name: a row's `minutes`
/// name the row alone, and a scroll to them put it on the panel's edge.
private struct KozmosTimeRowRoom: Hashable {
    let minutes: Int
}

/// VoiceOver's focus on the chosen row as the list opens.
private struct KozmosTimeRowSpoken: ViewModifier {
    let focus: AccessibilityFocusState<Int?>.Binding?
    let minutes: Int
    func body(content: Content) -> some View {
        if let focus { content.accessibilityFocused(focus, equals: minutes) } else { content }
    }
}

private struct KozmosTimeListHeightKey: PreferenceKey {
    static var defaultValue: CGFloat = 0
    static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) { value = max(value, nextValue()) }
}

/// The list's keys on a hardware keyboard (iOS 17, macOS 14): it takes the
/// keyboard's focus as it opens, as React's Listbox.
struct KozmosTimeListKeys: ViewModifier {
    let focused: FocusState<Bool>.Binding
    let onMove: (KozmosTimeListKey) -> Void
    let onChoose: () -> Void
    let onEscape: () -> Void

    func body(content: Content) -> some View {
        if #available(iOS 17.0, macOS 14.0, *) {
            content
                .focusable()
                .focused(focused)
                .focusEffectDisabled()
                .onKeyPress(keys: [.upArrow, .downArrow, .home, .end, .return, .space, .escape]) { press in
                    switch press.key {
                    case .upArrow: onMove(.up)
                    case .downArrow: onMove(.down)
                    case .home: onMove(.home)
                    case .end: onMove(.end)
                    case .escape: onEscape()
                    default: onChoose()
                    }
                    return .handled
                }
                .onAppear { focused.wrappedValue = true }
        } else {
            content
        }
    }
}
