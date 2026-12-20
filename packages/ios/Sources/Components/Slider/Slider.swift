import SwiftUI

/// A slider, and — `showValue` — its value as text at its trailing end, on
/// the slider's row, at rest as well as while it moves (GAP-163, decision
/// 132), as React's `showValue`.
///
/// `formatValue` writes the value ("60 %"); left out, the number, whole
/// numbers with no decimal point, as React shows a number. The readout is
/// hidden from VoiceOver, which hears the slider's own value: with a
/// `formatValue`, that formatted text in place of the number, so the two say
/// the same once. Disabled, the readout is dimmed with the slider, and its
/// label, its message and its ring keep the status, as React's do; the
/// track and the thumb are the system's disabled slider.
///
/// `label` is drawn over it and names it to VoiceOver, as React's names its
/// thumb. `error` puts it in error, as React's `error`, a flag or words
/// (GAP-375): the flag, or an `errorMessage` that says something. In error
/// the slider is ringed in danger 600 and its range is danger 600, as
/// React's ring and range are; its label and its message, drawn under it,
/// are the danger text role, and the readout stays as at rest (decision
/// 255). VoiceOver hears the message on the slider, as its hint. The thumb
/// is the system's, white, where React's is edged in the range's colour.
public struct KozmosSlider: View {
    @Binding var value: Double
    let range: ClosedRange<Double>
    let showValue: Bool
    let formatValue: ((Double) -> String)?
    let label: String?
    let error: Bool
    let errorMessage: String?
    @Environment(\.kozmosAnalytics) var trackEvent
    @Environment(\.isEnabled) private var isEnabled

    public init(
        value: Binding<Double>,
        range: ClosedRange<Double> = 0...1,
        showValue: Bool = false,
        label: String? = nil,
        error: Bool = false,
        errorMessage: String? = nil,
        formatValue: ((Double) -> String)? = nil
    ) {
        self._value = value
        self.range = range
        self.showValue = showValue
        self.label = label
        self.error = error
        self.errorMessage = errorMessage
        self.formatValue = formatValue
    }

    /// In error: the flag, or words (GAP-375).
    var inError: Bool { KozmosFieldState.inError(error, message: errorMessage) }

    /// The range's colour: danger 600 in error, else theme 600 (decision 59).
    var rangeColor: Color {
        inError ? KozmosColors.primitivesColorsEmotionalDanger600 : KozmosColors.primitivesColorsTheme600
    }

    /// The ring round the slider: danger 600 in error, as React's
    /// `ring-destructive`; none at rest.
    var ringColor: Color { inError ? KozmosColors.primitivesColorsEmotionalDanger600 : .clear }

    /// What VoiceOver hears after the slider: its error message, in error.
    var fieldHint: String {
        KozmosFieldState.hint(readOnly: false, readOnlyLabel: "", inError: inError, errorMessage: errorMessage)
    }

    /// The value as the readout draws it.
    var readout: String {
        if let formatValue { return formatValue(value) }
        if value.truncatingRemainder(dividingBy: 1) == 0, abs(value) < 1e15 {
            return String(Int(value))
        }
        return String(value)
    }

    public var body: some View {
        KozmosFieldFrame(label: label, message: inError ? errorMessage : nil, status: inError ? .error : .default) {
            row
        }
    }

    private var row: some View {
        HStack(spacing: KozmosDimensions.primitivesLayoutSpacing150) {
            Slider(value: $value, in: range, onEditingChanged: { editing in
                if !editing {
                    trackEvent(KozmosAnalyticsEvent(eventName: "slider_value_changed", component: "Slider", properties: ["value": value]))
                }
            })
                // Theme 600, as React's and Figma's: at 500 the range read under
                // 3:1 against its track (decision 59). Danger 600 in error.
                .accentColor(rangeColor)
                .modifier(KozmosSliderSpokenValue(text: formatValue.map { $0(value) }))
                .modifier(KozmosSliderName(label: label))
                .accessibilityHint(fieldHint)
                // React's ring, 1 outside the slider, as tall as its thumb.
                .overlay(Capsule().inset(by: -0.5).stroke(ringColor, lineWidth: 1))

            if showValue {
                Text(readout)
                    .font(KozmosTypography.subheadline)
                    .monospacedDigit()
                    // Dimmed with the slider when it is disabled, as
                    // NumberInput's unit and React's readout are.
                    .foregroundColor(isEnabled ? KozmosColors.primitivesColorsForeground400
                                               : KozmosColors.primitivesColorsForeground500)
                    .lineLimit(1)
                    .fixedSize()
                    // The slider says its value: heard here too, it is said twice.
                    .accessibilityHidden(true)
            }
        }
    }
}

/// The slider's name, its label, when it has one: as React's thumb takes it.
private struct KozmosSliderName: ViewModifier {
    let label: String?

    func body(content: Content) -> some View {
        if let label, !label.isEmpty {
            content.accessibilityLabel(Text(label))
        } else {
            content
        }
    }
}

/// The slider's spoken value, the formatted text, when a product formats it.
/// Keyed on whether there is a formatter, never on the value, so the slider
/// stays one view while it is dragged.
private struct KozmosSliderSpokenValue: ViewModifier {
    let text: String?

    func body(content: Content) -> some View {
        if let text {
            content.accessibilityValue(Text(text))
        } else {
            content
        }
    }
}

#Preview("In error, with words") {
    VStack(spacing: 24) {
        KozmosSlider(value: .constant(0.6), showValue: true, label: "Opacity")
        KozmosSlider(value: .constant(0.1), showValue: true, label: "Opacity",
                     errorMessage: "Set it to 20% or more.")
    }
    .padding()
}
