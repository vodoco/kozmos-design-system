import SwiftUI

/// The field a date or time picker opens from, drawn by Kozmos as Compose's
/// `KozmosPickerField` is (decision 258, which replaced the system's compact
/// picker decision 104 had kept here): the label above; a 44 field with the
/// control's corner, on background/0 in the status's edge (theme/600 while
/// its panel is open), Kozmos's icon at its start, the value in the
/// locale's words, and a chevron at its end; the helper below, coloured by
/// the status. Pressed, it opens its panel in Kozmos's Popover, anchored to
/// it; React's field takes typing too, and this one does not (a platform
/// difference: the native fields are not text fields).
///
/// VoiceOver hears one button, named by the label and saying the value, with
/// the helper as its hint, or in error as the error it says; the drawn label and helper are not said apart
/// from it. When the panel closes, UIKit gives VoiceOver's focus and the
/// keyboard's back to the field, as React's Popover hands focus back.
///
/// Disabled, the field and its words are the disabled greys (decision 301),
/// and it opens nothing. Read only (decisions 222 and 310), the field is grey
/// and its value is drawn in full ink, selectable, and said with its name and "Read only"; it opens
/// nothing either. Neither shows its panel even held open by its caller
/// (`open`, `defaultOpen`), and a panel open as the field turns disabled or
/// read only closes, as React's `open = !locked && …`.
///
/// The panel rings the keyboard's day or time only once a key moves it, as
/// `:focus-visible` after a pointer: the field is a button, opened by a tap,
/// a click or the system's own keyboard activation, and no key of React's
/// opens it (decision 105).
///
/// Mixed (GAP-153, GAP-255), the field stands for several values that
/// differ: its value is not shown, the mixed label is drawn in its place in
/// the placeholder's colour, and VoiceOver hears the field's name and the
/// mixed label, once. It opens with nothing chosen, and the visitor's choice
/// writes the binding: the product then clears `mixed`. `onResetMixed`
/// offers `resetMixedLabel` under the field once it is no longer mixed.
struct KozmosTemporalField<Panel: View>: View {
    let label: String
    let value: String
    let helperText: String?
    let status: KozmosInputStatus
    let disabled: Bool
    let readOnly: Bool
    let iconName: String
    @Binding var isOpen: Bool
    var mixed: Bool = false
    var mixedLabel: String = KozmosMixedValue.label
    var onResetMixed: (() -> Void)? = nil
    var resetMixedLabel: String = KozmosMixedValue.resetLabel
    /// Said on a read-only field (decision 222, GAP-235).
    var readOnlyLabel: String = KozmosFieldState.readOnlyLabel
    /// Said on the field while required, with the mark beside the label
    /// (decision 265, GAP-469).
    var required: Bool = false
    var requiredLabel: String = KozmosFieldState.requiredLabel
    /// The field's name when it has no label: React's `chooseDateLabel`.
    var unlabelledName: String = ""
    /// Words between the label and the field, read by VoiceOver before it.
    var description: String? = nil
    /// The field's width, for a panel as wide as it (TimePicker's list).
    var onWidth: ((CGFloat) -> Void)? = nil
    @ViewBuilder let panel: () -> Panel
    @AccessibilityFocusState private var fieldAccessibilityFocused: Bool
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.kozmosHiddenFieldLabel) private var hiddenLabel

    /// Drawn disabled: by its own argument, or from outside it.
    private var drawsDisabled: Bool { disabled || !isEnabled }

    var body: some View {
        // The panel is shown only while the field takes a choice.
        let shown = Binding(get: { isOpen && !drawsDisabled && !readOnly }, set: { isOpen = $0 })
        let resets = KozmosMixedValue.showsReset(mixed: mixed, onReset: onResetMixed, disabled: drawsDisabled, readOnly: readOnly)
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing75) {
            if !label.isEmpty {
                KozmosFieldLabel(text: label, required: required,
                                 color: KozmosTemporalFieldColors.label(status: status, disabled: drawsDisabled))
                    .accessibilityHidden(true)
            }
            KozmosFieldDescription(description)
            KozmosTemporalFieldBox(
                name: KozmosFieldState.name(label, orHidden: hiddenLabel) ?? unlabelledName, value: value, hint: helperText, status: status,
                disabled: drawsDisabled, readOnly: readOnly, iconName: iconName, open: shown.wrappedValue,
                mixed: mixed, mixedLabel: mixedLabel, readOnlyLabel: readOnlyLabel,
                required: required, requiredLabel: requiredLabel,
                onOpen: { isOpen = true }
            )
            .kozmosTakesHiddenLabel(unless: label)
            .kozmosResetFocus($fieldAccessibilityFocused, offered: resets)
            .background(KozmosTemporalFieldWidth(onWidth: onWidth))
            .kozmosPanelPopover(isPresented: shown) {
                panel().environment(\.kozmosRingOnOpen, false)
            }
            if resets {
                KozmosMixedReset(label: resetMixedLabel) {
                    // The reset goes as the field turns mixed again: VoiceOver
                    // goes to the field, which says its several values.
                    fieldAccessibilityFocused = true
                    onResetMixed?()
                }
            }
            if let helperText, !helperText.isEmpty {
                Text(helperText)
                    .kozmosFont(.small)
                    .foregroundColor(KozmosTemporalFieldColors.helper(status: status, disabled: drawsDisabled))
                    .fixedSize(horizontal: false, vertical: true)
                    .accessibilityHidden(true)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

/// Reads the field's width for its caller, where it asks for it.
private struct KozmosTemporalFieldWidth: View {
    let onWidth: ((CGFloat) -> Void)?

    var body: some View {
        if let onWidth {
            GeometryReader { proxy in
                Color.clear
                    .onAppear { onWidth(proxy.size.width) }
                    .onChange(of: proxy.size.width) { onWidth($0) }
            }
        }
    }
}

/// The field itself: a button that opens the panel, or, read only, the
/// value to read.
struct KozmosTemporalFieldBox: View {
    let name: String
    let value: String
    /// Its helper text: its hint, or, in error, the error it says (GAP-394).
    let hint: String?
    let status: KozmosInputStatus
    let disabled: Bool
    let readOnly: Bool
    let iconName: String
    let open: Bool
    var mixed: Bool = false
    var mixedLabel: String = KozmosMixedValue.label
    var readOnlyLabel: String = KozmosFieldState.readOnlyLabel
    var required: Bool = false
    var requiredLabel: String = KozmosFieldState.requiredLabel
    /// Drawn in an empty field in the hint's colour, and never said: a range
    /// field whose label is not drawn shows its name.
    var placeholder: String = ""
    /// Off in a range, whose two fields have no room for one each.
    var showsChevron = true
    let onOpen: () -> Void
    @Environment(\.isEnabled) private var isEnabled

    /// Drawn disabled: by its own argument, or from outside it.
    private var drawsDisabled: Bool { disabled || !isEnabled }

    /// The field's hint: "Required" (GAP-469), its helper out of error, then
    /// "Read only" while read only.
    func fieldHint(readOnly: Bool) -> String {
        KozmosFieldState.hint(readOnly: readOnly, readOnlyLabel: readOnlyLabel, leading: [status == .error ? "" : hint ?? ""],
                              required: required, requiredLabel: requiredLabel)
    }

    /// The error's words, said on the field (GAP-394).
    var fieldError: String? { KozmosFieldState.errorWords(inError: status == .error, message: hint) }

    var body: some View {
        if readOnly && !drawsDisabled && !mixed {
            KozmosTemporalFieldFrame(iconName: iconName, status: status, disabled: false, readOnly: true, open: false, showsChevron: showsChevron) {
                // Read only (decision 222): its value drawn at full strength,
                // selectable, said with its name and "Read only".
                KozmosReadOnlyValue(
                    text: value,
                    placeholder: placeholder,
                    textColor: KozmosInk.default,
                    placeholderColor: KozmosColors.primitivesColorsForeground400,
                    alignment: .leading,
                    accessibilityName: name,
                    hint: fieldHint(readOnly: true),
                    error: fieldError
                )
                .kozmosFont(.small, lineBox: false)
            }
        } else {
            Button(action: onOpen) {
                KozmosTemporalFieldFrame(
                    iconName: iconName, status: status, disabled: drawsDisabled, readOnly: readOnly, open: open,
                    showsChevron: showsChevron
                ) {
                    Text(mixed ? mixedLabel : value.isEmpty ? placeholder : value)
                        .kozmosFont(.small)
                        .foregroundColor(KozmosTemporalFieldColors.words(mixed: mixed || value.isEmpty, disabled: drawsDisabled))
                        .kozmosLines()
                        .frame(maxWidth: .infinity, alignment: .leading)
                }
            }
            // Disabled, it draws itself in the disabled colours: the plain
            // style drew those at half again.
            .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)))
            // A mixed field that is read only shows its several values and
            // opens nothing, as a read-only one.
            .disabled(disabled || readOnly)
            // The button itself is the element, so VoiceOver's double tap is
            // its action: a new element round it (`children: .ignore`) took
            // the action away, and the field could not be opened by it.
            .accessibilityLabel(Text(verbatim: name))
            .accessibilityValue(Text(verbatim: mixed ? mixedLabel : value))
            .accessibilityHint(Text(verbatim: fieldHint(readOnly: false)))
            .kozmosFieldError(fieldError)
            .accessibilityAddTraits(.isButton)
        }
    }
}

/// Whether a calendar or time list rings the keyboard's day or time as it
/// takes focus, before any key. On its own, a calendar whose `autoFocus`
/// focuses it does, as a browser's `:focus-visible` matches a focus from
/// code with no pointer before it; a picker's panel, opened by a tap or a
/// click, does not, as it matches no focus that follows a pointer.
private struct KozmosRingOnOpenKey: EnvironmentKey {
    static let defaultValue = true
}

/// The panel's scroller, for its calendar to scroll a day the keyboard
/// moves to into view in it, as a browser scrolls a focused day into view.
private struct KozmosPanelScrollerKey: EnvironmentKey {
    static let defaultValue: ScrollViewProxy? = nil
}

extension EnvironmentValues {
    var kozmosRingOnOpen: Bool {
        get { self[KozmosRingOnOpenKey.self] }
        set { self[KozmosRingOnOpenKey.self] = newValue }
    }

    var kozmosPanelScroller: ScrollViewProxy? {
        get { self[KozmosPanelScrollerKey.self] }
        set { self[KozmosPanelScrollerKey.self] = newValue }
    }
}

/// The field's frame: its fill, its edge and its icon and chevron round the
/// words, 44 tall and growing with its text.
private struct KozmosTemporalFieldFrame<Words: View>: View {
    let iconName: String
    let status: KozmosInputStatus
    let disabled: Bool
    let readOnly: Bool
    let open: Bool
    let showsChevron: Bool
    @ViewBuilder let words: () -> Words

    var body: some View {
        let mark = KozmosFieldLook.muted(disabled: disabled || readOnly)
        HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            // Kozmos's icon in the field's muted ink, as React's field draws it.
            KozmosIcon(iconName, size: .sm)
                .environment(\.kozmosIconHostInk, mark)
                .accessibilityHidden(true)
            words()
            // Figma's chevron, as Compose's field draws it; up while the
            // panel is open, as React's.
            if showsChevron {
                KozmosIcon(open ? "chevron-up" : "chevron-down", size: .sm)
                    .environment(\.kozmosIconHostInk, mark)
                    .accessibilityHidden(true)
            }
        }
        .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing150)
        .frame(maxWidth: .infinity, minHeight: 44, alignment: .center)
        .background(KozmosFieldLook.fill(disabled: disabled, readOnly: readOnly))
        .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
        .overlay(
            RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                .strokeBorder(KozmosTemporalFieldColors.border(status: status, open: open), lineWidth: 1)
        )
        .contentShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
    }
}

/// The panel a picker opens: React's `kozmos-date-picker-panel`, 12 inside
/// on the surface, named by the field, and scrolling where it is taller than
/// its room (the largest text sizes), as React's `overflow-y: auto`.
struct KozmosTemporalPanel<Content: View>: View {
    let name: String
    var padding: CGFloat = KozmosDimensions.primitivesLayoutSpacing150
    let onEscape: () -> Void
    @ViewBuilder let content: () -> Content

    var body: some View {
        ScrollViewReader { scroller in
            ViewThatFits(in: .vertical) {
                inner
                ScrollView(.vertical) { inner }
            }
            .environment(\.kozmosPanelScroller, scroller)
        }
        .background(KozmosColors.semanticsSurface0)
        .modifier(KozmosEscapeKey(onEscape: onEscape))
    }

    private var inner: some View {
        content()
            .padding(padding)
            .accessibilityElement(children: .contain)
            .accessibilityLabel(Text(verbatim: name))
    }
}

/// Escape closes the panel, as React's Popover, where SwiftUI has the key
/// (iOS 17, macOS 14): the panel's focused part hands it up to here.
struct KozmosEscapeKey: ViewModifier {
    let onEscape: () -> Void

    func body(content: Content) -> some View {
        if #available(iOS 17.0, macOS 14.0, *) {
            content.onKeyPress(.escape) {
                onEscape()
                return .handled
            }
        } else {
            content
        }
    }
}

/// How a picker's field writes its value: a date in the locale's medium
/// style ("May 25, 2026") and a time in its short one ("9:30 PM"), in the
/// Gregorian calendar the calendar shows, in the environment's time zone.
enum KozmosTemporalFormat {
    static func date(_ date: Date, locale: Locale, timeZone: TimeZone) -> String {
        let formatter = DateFormatter()
        formatter.locale = locale
        formatter.calendar = KozmosCalendarDays.gregorian(in: locale, timeZone: timeZone)
        formatter.timeZone = timeZone
        formatter.dateStyle = .medium
        formatter.timeStyle = .none
        return formatter.string(from: date)
    }

    /// A time in the clock asked for, else the locale's (or, in the device's
    /// own locale, the device's 12- or 24-hour setting).
    static func time(_ date: Date, locale: Locale, timeZone: TimeZone, hourCycle: KozmosTimePickerHourCycle?) -> String {
        timeFormatter(locale: locale, timeZone: timeZone, hourCycle: hourCycle).string(from: date)
    }

    static func timeFormatter(locale: Locale, timeZone: TimeZone, hourCycle: KozmosTimePickerHourCycle?) -> DateFormatter {
        let formatter = DateFormatter()
        formatter.locale = locale
        formatter.calendar = KozmosCalendarDays.gregorian(in: locale, timeZone: timeZone)
        formatter.timeZone = timeZone
        switch hourCycle {
        case .h12?: formatter.setLocalizedDateFormatFromTemplate("hmma")
        case .h23?: formatter.setLocalizedDateFormatFromTemplate("HHmm")
        case nil: formatter.setLocalizedDateFormatFromTemplate("jmm")
        }
        return formatter
    }
}

/// The field's colours by its status, as the other Kozmos fields colour them.
enum KozmosTemporalFieldColors {
    /// The status's text role, or the default ink at rest (decision 284),
    /// disabled or not, as React's label: only the field goes grey.
    static func label(status: KozmosInputStatus, disabled: Bool) -> Color {
        words(status) ?? KozmosInk.default
    }

    /// The status's text role, or the muted colour at rest, as
    /// `KozmosFieldWrapper`'s helper, disabled or not, as React's
    /// FieldWrapper draws its message.
    static func helper(status: KozmosInputStatus, disabled: Bool) -> Color {
        words(status) ?? KozmosColors.primitivesColorsForeground400
    }

    /// The value at full strength; mixed, the placeholder's colour; disabled,
    /// the disabled text's.
    static func words(mixed: Bool, disabled: Bool) -> Color {
        mixed ? KozmosFieldLook.muted(disabled: disabled) : KozmosFieldLook.words(disabled: disabled)
    }

    /// The status's edge, else theme/600 while the panel is open, as a
    /// focused field's, else the field's own.
    static func border(status: KozmosInputStatus, open: Bool = false) -> Color {
        edge(status) ?? (open ? KozmosColors.primitivesColorsTheme600 : KozmosColors.semanticsBorderInput)
    }

    /// A status's words, the label and the message, in its emotion's text
    /// role, as React's field message is (decision 250): they were each
    /// ramp's 600, 2.8:1 (success) and 1.9:1 (alert) on white.
    private static func words(_ status: KozmosInputStatus) -> Color? {
        switch status {
        case .error: return KozmosColors.semanticsEmotionDangerText
        case .warning: return KozmosColors.semanticsEmotionAlertText
        case .success: return KozmosColors.semanticsEmotionSuccessText
        case .default: return nil
        }
    }

    /// A status's edge, as React's `border-destructive`, `border-warning`
    /// and `border-success`: danger 600, alert 800 and success 800.
    private static func edge(_ status: KozmosInputStatus) -> Color? {
        switch status {
        case .error: return KozmosColors.primitivesColorsEmotionalDanger600
        case .warning: return KozmosColors.primitivesColorsEmotionalAlert800
        case .success: return KozmosColors.primitivesColorsEmotionalSuccess800
        case .default: return nil
        }
    }
}

/// Whether a picker's panel is open: the caller's (`open`), else the
/// picker's own, starting at `defaultOpen`; `onOpenChange` hears each change,
/// as React's `open`, `defaultOpen` and `onOpenChange`.
struct KozmosOpenState {
    let open: Binding<Bool>?
    let own: Binding<Bool>
    let onOpenChange: ((Bool) -> Void)?

    var binding: Binding<Bool> {
        Binding(
            get: { open?.wrappedValue ?? own.wrappedValue },
            set: { next in
                guard next != (open?.wrappedValue ?? own.wrappedValue) else { return }
                if let open { open.wrappedValue = next } else { own.wrappedValue = next }
                onOpenChange?(next)
            }
        )
    }
}
