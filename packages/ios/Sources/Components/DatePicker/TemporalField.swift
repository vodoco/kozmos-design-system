import SwiftUI

/// A Kozmos field around the system date or time picker (decision 104): the
/// label above it, the field with Kozmos's icon and the picker, and the
/// helper below, coloured by the status, as React's pickers sit in its
/// `FieldWrapper`. iOS keeps its own picker, which opens the system calendar
/// or the time wheels.
///
/// The picker carries the field's name and its helper as its hint, as React's
/// input takes its label and `aria-describedby`; the drawn label and helper
/// are not said apart from it, so VoiceOver hears each once.
///
/// Mixed (GAP-153, GAP-255), the field stands for several values that
/// differ: the picker's own value is not shown, the mixed label is drawn in
/// its place in the placeholder's colour, and VoiceOver hears the field's
/// name and the mixed label, once. The picker stays under the words, so a tap
/// (or VoiceOver's double tap, at the words) still opens the system picker,
/// and the visitor's choice writes the binding: the product then clears
/// `mixed`. `onResetMixed` offers `resetMixedLabel` under the field once it
/// is no longer mixed.
struct KozmosTemporalField: View {
    @Binding var selection: Date
    let label: String
    let helperText: String?
    let status: KozmosInputStatus
    let disabled: Bool
    let readOnly: Bool
    let minimumDate: Date?
    let maximumDate: Date?
    let components: DatePickerComponents
    let iconName: String
    var mixed: Bool = false
    var mixedLabel: String = KozmosMixedValue.label
    var onResetMixed: (() -> Void)? = nil
    var resetMixedLabel: String = KozmosMixedValue.resetLabel
    /// VoiceOver's focus on the field, when the caller holds it (the range's
    /// one reset sends it to the start field); else the field's own.
    var focus: AccessibilityFocusState<Bool>.Binding? = nil
    /// Said on a read-only field (decision 222, GAP-235).
    var readOnlyLabel: String = KozmosFieldState.readOnlyLabel
    @AccessibilityFocusState private var fieldAccessibilityFocused: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing75) {
            if !label.isEmpty {
                Text(label)
                    .font(.subheadline.weight(.semibold))
                    .foregroundColor(KozmosTemporalFieldColors.label(status: status, disabled: disabled))
                    .accessibilityHidden(true)
            }
            KozmosTemporalFieldBox(
                selection: $selection, label: label, hint: helperText, status: status, disabled: disabled,
                readOnly: readOnly, minimumDate: minimumDate, maximumDate: maximumDate,
                components: components, iconName: iconName,
                mixed: mixed, mixedLabel: mixedLabel, focus: focus ?? $fieldAccessibilityFocused,
                readOnlyLabel: readOnlyLabel
            )
            if KozmosMixedValue.showsReset(mixed: mixed, onReset: onResetMixed, disabled: disabled, readOnly: readOnly) {
                KozmosMixedReset(label: resetMixedLabel) {
                    // The reset goes as the field turns mixed again: VoiceOver
                    // goes to the field, which says its several values.
                    fieldAccessibilityFocused = true
                    onResetMixed?()
                }
            }
            if let helperText, !helperText.isEmpty {
                Text(helperText)
                    .font(KozmosTypography.subheadline)
                    .foregroundColor(KozmosTemporalFieldColors.helper(status: status, disabled: disabled))
                    .fixedSize(horizontal: false, vertical: true)
                    .accessibilityHidden(true)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

/// The field itself: Kozmos's icon and the system's compact picker on the
/// field's fill, in a border the status colours, 44pt tall and growing with
/// its text.
struct KozmosTemporalFieldBox: View {
    @Binding var selection: Date
    let label: String
    let hint: String?
    let status: KozmosInputStatus
    let disabled: Bool
    let readOnly: Bool
    let minimumDate: Date?
    let maximumDate: Date?
    let components: DatePickerComponents
    let iconName: String
    var mixed: Bool = false
    var mixedLabel: String = KozmosMixedValue.label
    var focus: AccessibilityFocusState<Bool>.Binding? = nil
    var readOnlyLabel: String = KozmosFieldState.readOnlyLabel

    /// A read-only field's value, as the compact picker writes it: the date,
    /// the time, or both, in the reader's locale.
    var readOnlyText: String {
        let date = components.contains(.date)
        let time = components.contains(.hourAndMinute)
        return selection.formatted(
            date: date ? .abbreviated : .omitted,
            time: time ? .shortened : .omitted
        )
    }

    var body: some View {
        HStack(spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            // Kozmos's icon in the field's muted ink, as React's field draws it.
            KozmosIcon(iconName, size: .sm)
                .environment(\.kozmosIconHostInk, disabled ? KozmosColors.primitivesColorsForeground500 : KozmosColors.primitivesColorsForeground400)
            if mixed {
                mixedPicker
            } else if readOnly && !disabled {
                // Read only (decision 222): its value drawn at full strength,
                // selectable, said with its name and "Read only", not the
                // system picker dimmed.
                KozmosReadOnlyValue(
                    text: readOnlyText,
                    placeholder: "",
                    textColor: KozmosColors.primitivesColorsForeground0,
                    placeholderColor: KozmosColors.primitivesColorsForeground400,
                    alignment: .leading,
                    accessibilityName: label,
                    hint: KozmosFieldState.hint(readOnly: true, readOnlyLabel: readOnlyLabel, inError: false, errorMessage: nil,
                                                leading: [hint ?? ""].filter { !$0.isEmpty })
                )
                .font(KozmosTypography.subheadline)
                .kozmosAccessibilityFocused(focus)
            } else {
                picker
                    .datePickerStyle(.compact)
                    .labelsHidden()
                    .accessibilityHint(hint ?? "")
                    .disabled(disabled || readOnly)
                    .kozmosAccessibilityFocused(focus)
                    .frame(maxWidth: .infinity, alignment: .leading)
            }
        }
        .padding(.horizontal, KozmosDimensions.primitivesLayoutSpacing150)
        .frame(maxWidth: .infinity, minHeight: 44, alignment: .center)
        .background((disabled || readOnly) ? KozmosColors.primitivesColorsBackground100 : KozmosColors.primitivesColorsBackground0)
        .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl))
        .overlay(
            RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusControl)
                .stroke(KozmosTemporalFieldColors.border(status: status), lineWidth: 1)
        )
    }

    /// Mixed: the system picker, drawn all but clear and kept from
    /// VoiceOver, under the mixed label in the placeholder's colour. A view
    /// at 1.1% opacity still takes a tap (UIKit stops at 1%), so a tap on the
    /// words opens the system picker. The words are the one element VoiceOver
    /// reads, the field's name and the mixed label, laid over the picker's
    /// own button: its double tap lands there and opens the picker too.
    private var mixedPicker: some View {
        picker
            .datePickerStyle(.compact)
            .labelsHidden()
            .disabled(disabled || readOnly)
            .opacity(0.011)
            .accessibilityHidden(true)
            .overlay(alignment: .leading) {
                Text(mixedLabel)
                    .font(KozmosTypography.subheadline)
                    .foregroundColor(
                        disabled ? KozmosColors.primitivesColorsForeground500 : KozmosColors.primitivesColorsForeground400
                    )
                    .lineLimit(1)
                    .fixedSize()
                    .allowsHitTesting(false)
                    .accessibilityElement(children: .ignore)
                    .accessibilityLabel(label)
                    .accessibilityValue(mixedLabel)
                    .accessibilityHint(hint ?? "")
                    .accessibilityAddTraits(.isButton)
                    .kozmosAccessibilityFocused(focus)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
    }

    /// The system picker, bounded as React's `min` and `max` bound its input.
    @ViewBuilder private var picker: some View {
        switch (minimumDate, maximumDate) {
        case let (minimum?, maximum?) where minimum <= maximum:
            DatePicker(label, selection: $selection, in: minimum...maximum, displayedComponents: components)
        case let (minimum?, nil):
            DatePicker(label, selection: $selection, in: minimum..., displayedComponents: components)
        case let (nil, maximum?):
            DatePicker(label, selection: $selection, in: ...maximum, displayedComponents: components)
        default:
            DatePicker(label, selection: $selection, displayedComponents: components)
        }
    }
}

/// The field's colours by its status, as the other Kozmos fields colour them.
enum KozmosTemporalFieldColors {
    static func label(status: KozmosInputStatus, disabled: Bool) -> Color {
        if disabled { return KozmosColors.primitivesColorsForeground500 }
        return words(status) ?? KozmosColors.primitivesColorsForeground100
    }

    /// The muted colour, as `KozmosFieldWrapper`'s helper; disabled, the
    /// disabled text's colour, never darker than the dimmed words beside it.
    static func helper(status: KozmosInputStatus, disabled: Bool) -> Color {
        if disabled { return KozmosColors.primitivesColorsForeground500 }
        return words(status) ?? KozmosColors.primitivesColorsForeground400
    }

    static func border(status: KozmosInputStatus) -> Color {
        edge(status) ?? KozmosColors.primitivesColorsForeground500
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

private extension View {
    /// VoiceOver's focus, when the field is given a binding for it.
    @ViewBuilder func kozmosAccessibilityFocused(_ focus: AccessibilityFocusState<Bool>.Binding?) -> some View {
        if let focus { accessibilityFocused(focus) } else { self }
    }
}
