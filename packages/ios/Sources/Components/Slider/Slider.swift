import SwiftUI

/// A slider of one value, of two, or of as many as it is given (GAP-454).
///
/// It is Kozmos's own, drawn as the web's: a track 8 tall, filled to the
/// thumb or between the outer two, and round thumbs of 20 in a ring. It is as
/// tall as its thumb in the layout and takes a finger in 44 (GAP-568): a
/// press beside a thumb brings the nearest one, a drag that goes sideways
/// moves it, and one that goes up or down scrolls the page. Right to left it
/// runs from the right.
///
/// `showValue` writes its value at its trailing end, on the slider's row, at
/// rest as well as while it moves (GAP-163, decision 132), as React's
/// `showValue`; with several, each, "20 – 80". `showValueTooltip` writes it in
/// a bubble over the thumb while a finger, a pointer or the keyboard has it.
///
/// `formatValue` writes the value ("60 %"); left out, the number, whole
/// numbers with no decimal point, as React shows a number. The readout and the
/// bubble are hidden from VoiceOver, which hears the thumb's own value: with a
/// `formatValue`, that formatted text in place of the number, so the two say
/// the same once. Disabled, the slider and the readout are grey (decision
/// 301), and its label and its message keep the status, as React's do.
///
/// `label` is drawn over it and names it to VoiceOver, as React's names its
/// thumb; with several it names their group, and `thumbLabels` each of them.
/// `error` puts it in error, as React's `error`, a flag or words (GAP-375):
/// the flag, or an `errorMessage` that says something. In error the track's
/// line, its filled part and the thumb's ring are danger 600 (GAP-397); its
/// label and its message, drawn under it, are the danger text role, and the
/// readout stays as at rest (decision 255). VoiceOver hears the message on the
/// slider, after its name and value (GAP-394).
///
/// VoiceOver's adjust and a hardware keyboard's arrows move it by `step`. With
/// no `step` it moves freely: VoiceOver by a tenth of the range, as the
/// system's slider, and an arrow by a hundredth.
public struct KozmosSlider: View {
    /// The values it holds, one or more, however the app holds them.
    let values: Binding<[Double]>
    /// Whether it was given one value, and not a list.
    let single: Bool
    let scale: KozmosSliderScale
    let showValue: Bool
    let showValueTooltip: Bool
    let inverted: Bool
    let thumbLabels: [String]
    let label: String?
    let error: Bool
    let errorMessage: String?
    let formatValue: ((Double) -> String)?
    let onValueCommit: (([Double]) -> Void)?
    /// The thumb whose bubble shows with nothing on it, so a test can draw it.
    var bubbleShownOn: Int?
    /// The colour picker's, and not an option, as it is none on the web: the
    /// scale its track is painted with, where it takes a finger, what
    /// VoiceOver moves it by, and who hears of the end of a drag that left the
    /// value where it was too.
    var paint: [Color] = []
    var reach = KozmosSliderReach()
    var spokenStep: Double?
    var lifted: () -> Void = {}
    @Environment(\.kozmosAnalytics) var trackEvent
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.kozmosHiddenFieldLabel) private var hiddenLabel

    private init(
        values: Binding<[Double]>, single: Bool, scale: KozmosSliderScale, showValue: Bool, label: String?, error: Bool,
        errorMessage: String?, formatValue: ((Double) -> String)?, showValueTooltip: Bool, inverted: Bool,
        thumbLabels: [String] = [], onValueCommit: (([Double]) -> Void)?
    ) {
        self.values = values
        self.single = single
        self.scale = scale
        self.showValue = showValue
        self.label = label
        self.error = error
        self.errorMessage = errorMessage
        self.formatValue = formatValue
        self.showValueTooltip = showValueTooltip
        self.inverted = inverted
        self.thumbLabels = thumbLabels
        self.onValueCommit = onValueCommit
    }

    // MARK: One value

    /// - Parameters:
    ///   - step: The least it moves by, counted from the range's lower end.
    ///     The upper end is reached though it is off the steps. Nil, it moves
    ///     freely.
    ///   - showValueTooltip: The value in a bubble over the thumb while it is
    ///     touched, dragged, under a pointer or has the keyboard.
    ///   - inverted: The least value at the trailing end.
    public init(
        value: Binding<Double>,
        range: ClosedRange<Double> = 0...1,
        showValue: Bool = false,
        label: String? = nil,
        error: Bool = false,
        errorMessage: String? = nil,
        formatValue: ((Double) -> String)? = nil,
        step: Double? = nil,
        showValueTooltip: Bool = false,
        inverted: Bool = false
    ) {
        self.init(
            values: Self.one(value), single: true, scale: KozmosSliderScale(range: range, step: step), showValue: showValue,
            label: label, error: error, errorMessage: errorMessage, formatValue: formatValue,
            showValueTooltip: showValueTooltip, inverted: inverted, onValueCommit: nil
        )
    }

    /// The same, told its value once each time the reader is done moving it.
    ///
    /// - Parameter onValueCommit: Told as a drag or a press ends, and at each
    ///   key and each of VoiceOver's adjusts, when the value is not what it was
    ///   before. In an initialiser of its own, so that a lone trailing closure
    ///   stays `formatValue`.
    public init(
        value: Binding<Double>,
        range: ClosedRange<Double> = 0...1,
        showValue: Bool = false,
        label: String? = nil,
        error: Bool = false,
        errorMessage: String? = nil,
        formatValue: ((Double) -> String)? = nil,
        step: Double? = nil,
        showValueTooltip: Bool = false,
        inverted: Bool = false,
        onValueCommit: ((Double) -> Void)?
    ) {
        self.init(
            values: Self.one(value), single: true, scale: KozmosSliderScale(range: range, step: step), showValue: showValue,
            label: label, error: error, errorMessage: errorMessage, formatValue: formatValue,
            showValueTooltip: showValueTooltip, inverted: inverted,
            onValueCommit: onValueCommit.map { told in { told($0[0]) } }
        )
    }

    // MARK: Several values

    /// A thumb for each of `values`, in order from the least. A thumb stops at
    /// its neighbour, and a move changes one value and leaves the others as
    /// they were given.
    ///
    /// - Parameters:
    ///   - minStepsBetweenThumbs: How many steps apart two neighbours stay; with
    ///     no `step`, hundredths of the range.
    ///   - thumbLabels: What VoiceOver calls each. Left out or empty, "Minimum
    ///     value", "Value 2" and so on, "Maximum value".
    public init(
        values: Binding<[Double]>,
        range: ClosedRange<Double> = 0...1,
        showValue: Bool = false,
        label: String? = nil,
        error: Bool = false,
        errorMessage: String? = nil,
        formatValue: ((Double) -> String)? = nil,
        step: Double? = nil,
        minStepsBetweenThumbs: Int = 0,
        thumbLabels: [String] = [],
        showValueTooltip: Bool = false,
        inverted: Bool = false
    ) {
        self.init(
            values: values, range: range, showValue: showValue, label: label, error: error, errorMessage: errorMessage,
            formatValue: formatValue, step: step, minStepsBetweenThumbs: minStepsBetweenThumbs, thumbLabels: thumbLabels,
            showValueTooltip: showValueTooltip, inverted: inverted, onValueCommit: nil
        )
    }

    /// The same, told its values once each time the reader is done moving one.
    public init(
        values: Binding<[Double]>,
        range: ClosedRange<Double> = 0...1,
        showValue: Bool = false,
        label: String? = nil,
        error: Bool = false,
        errorMessage: String? = nil,
        formatValue: ((Double) -> String)? = nil,
        step: Double? = nil,
        minStepsBetweenThumbs: Int = 0,
        thumbLabels: [String] = [],
        showValueTooltip: Bool = false,
        inverted: Bool = false,
        onValueCommit: (([Double]) -> Void)?
    ) {
        self.init(
            values: values, single: false,
            scale: KozmosSliderScale(range: range, step: step, minStepsBetweenThumbs: minStepsBetweenThumbs),
            showValue: showValue, label: label, error: error, errorMessage: errorMessage, formatValue: formatValue,
            showValueTooltip: showValueTooltip, inverted: inverted, thumbLabels: thumbLabels, onValueCommit: onValueCommit
        )
    }

    // MARK: A range

    /// Two thumbs, for a range the reader chooses inside `range`: `values` with
    /// two, held as a `ClosedRange`.
    public init(
        value: Binding<ClosedRange<Double>>,
        range: ClosedRange<Double> = 0...1,
        showValue: Bool = false,
        label: String? = nil,
        error: Bool = false,
        errorMessage: String? = nil,
        formatValue: ((Double) -> String)? = nil,
        step: Double? = nil,
        minStepsBetweenThumbs: Int = 0,
        thumbLabels: [String] = [],
        showValueTooltip: Bool = false,
        inverted: Bool = false
    ) {
        self.init(
            value: value, range: range, showValue: showValue, label: label, error: error, errorMessage: errorMessage,
            formatValue: formatValue, step: step, minStepsBetweenThumbs: minStepsBetweenThumbs, thumbLabels: thumbLabels,
            showValueTooltip: showValueTooltip, inverted: inverted, onValueCommit: nil
        )
    }

    /// The same, told the range once each time the reader is done moving an end.
    public init(
        value: Binding<ClosedRange<Double>>,
        range: ClosedRange<Double> = 0...1,
        showValue: Bool = false,
        label: String? = nil,
        error: Bool = false,
        errorMessage: String? = nil,
        formatValue: ((Double) -> String)? = nil,
        step: Double? = nil,
        minStepsBetweenThumbs: Int = 0,
        thumbLabels: [String] = [],
        showValueTooltip: Bool = false,
        inverted: Bool = false,
        onValueCommit: ((ClosedRange<Double>) -> Void)?
    ) {
        self.init(
            values: Self.two(value), range: range, showValue: showValue, label: label, error: error,
            errorMessage: errorMessage, formatValue: formatValue, step: step, minStepsBetweenThumbs: minStepsBetweenThumbs,
            thumbLabels: thumbLabels, showValueTooltip: showValueTooltip, inverted: inverted,
            onValueCommit: onValueCommit.map { told in { told(Self.span($0)) } }
        )
    }

    private static func one(_ value: Binding<Double>) -> Binding<[Double]> {
        Binding(get: { [value.wrappedValue] }, set: { value.wrappedValue = $0[0] })
    }

    private static func two(_ value: Binding<ClosedRange<Double>>) -> Binding<[Double]> {
        Binding(
            get: { [value.wrappedValue.lowerBound, value.wrappedValue.upperBound] },
            set: { value.wrappedValue = span($0) }
        )
    }

    private static func span(_ values: [Double]) -> ClosedRange<Double> {
        min(values[0], values[1])...max(values[0], values[1])
    }

    // MARK: What it says

    /// In error: the flag, or words (GAP-375).
    var inError: Bool { KozmosFieldState.inError(error, message: errorMessage) }

    /// The error's words, said on the field (GAP-394).
    var fieldError: String? { KozmosFieldState.errorWords(inError: inError, message: errorMessage) }

    /// Between several values in the readout: React's.
    static let separator = " – "

    /// The value as the readout draws it, or each of them.
    var readout: String { values.wrappedValue.map(words).joined(separator: Self.separator) }

    /// One value in words: the bubble's.
    func words(_ value: Double) -> String {
        if let formatValue { return formatValue(value) }
        if value.truncatingRemainder(dividingBy: 1) == 0, abs(value) < 1e15 {
            return String(Int(value))
        }
        return String(value)
    }

    /// What VoiceOver calls a thumb. One alone has the slider's label, or the
    /// name the app gives the view.
    func thumbName(_ index: Int) -> String? {
        let label = KozmosFieldState.name(self.label, orHidden: hiddenLabel) ?? self.label
        if single { return label }
        if thumbLabels.indices.contains(index), !thumbLabels[index].isEmpty { return thumbLabels[index] }
        let count = values.wrappedValue.count
        if count == 1 { return label }
        if index == 0 { return "Minimum value" }
        return index == count - 1 ? "Maximum value" : "Value \(index + 1)"
    }

    /// What VoiceOver says a thumb is at: `formatValue`'s words. With none, one
    /// alone says how far along it is, "50%", as the system's slider does, and
    /// one of several its number.
    func thumbValue(_ index: Int) -> String {
        let value = values.wrappedValue[index]
        guard single, formatValue == nil else { return words(value) }
        return scale.fraction(value).formatted(.percent.precision(.fractionLength(0)))
    }

    /// The reader is done moving it: the event, and the app.
    private func commit(_ now: [Double]) {
        // An event's property is one value, so several go as text: "20,80".
        let said: Any = single ? now[0] : now.map { "\($0)" }.joined(separator: ",")
        trackEvent(KozmosAnalyticsEvent(eventName: "slider_value_changed", component: "Slider", properties: ["value": said]))
        onValueCommit?(now)
    }

    public var body: some View {
        KozmosFieldFrame(label: label, message: inError ? errorMessage : nil, status: inError ? .error : .default) {
            // Over the message, which its reach of 44 comes down on.
            row.zIndex(1)
        }
    }

    private var row: some View {
        HStack(spacing: KozmosDimensions.primitivesLayoutSpacing150) {
            KozmosSliderTrack(
                values: values, scale: scale, inverted: inverted, inError: inError, paint: paint, reach: reach,
                name: thumbName, spoken: thumbValue,
                bubble: showValueTooltip ? { words(values.wrappedValue[$0]) } : nil, bubbleShownOn: bubbleShownOn, error: fieldError,
                spokenStep: spokenStep, commit: commit, lifted: lifted
            )
            .kozmosNamedRegion(single ? nil : KozmosFieldState.name(label, orHidden: hiddenLabel))
            .kozmosTakesHiddenLabel(unless: label)

            if showValue {
                Text(readout)
                    .monospacedDigit()
                    .kozmosFont(.small)
                    // Grey with the slider when it is disabled, as
                    // NumberInput's unit and React's readout are.
                    .foregroundColor(KozmosFieldLook.muted(disabled: !isEnabled))
                    .lineLimit(1)
                    .fixedSize()
                    // The slider says its value: heard here too, it is said twice.
                    .accessibilityHidden(true)
            }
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

#Preview("Two thumbs") {
    VStack(spacing: 24) {
        KozmosSlider(values: .constant([20, 80]), range: 0...100, showValue: true, label: "Price", thumbLabels: ["Minimum price", "Maximum price"])
        KozmosSlider(value: .constant(20...80), range: 0...100, label: "Price", inverted: true)
            .environment(\.layoutDirection, .rightToLeft)
    }
    .padding()
}
