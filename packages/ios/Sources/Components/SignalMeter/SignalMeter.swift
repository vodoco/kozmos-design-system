import SwiftUI

/// How strongly a thing is heard now, such as a beacon while a person walks
/// towards it (decision 282, GAP-242), as React's `SignalMeter` draws it: the
/// reading in a Tag, Progress's own bar and a line of muted words, 8 apart
/// from the leading edge. For a task that gets done, use `KozmosProgress`.
///
/// `value` runs from 0 to 100, and one out of range is the nearer end: the app
/// turns its own unit into it. `tone` says what the strength means: the bar
/// takes the emotion's text colour and the Tag its surface. Never let it say
/// that alone.
///
/// VoiceOver finds one element that says one sentence: `label`, then
/// `valueText`, or without one the `description`, the `reading` or the
/// percentage. `label` is not drawn: your heading says it. It is not live, and
/// so it has no `.updatesFrequently`, with which VoiceOver would read each new
/// value: a reading that changes many times a second is heard when a person
/// comes to it. All the words are the app's.
public struct KozmosSignalMeter: View {
    let label: String
    let value: Double
    let tone: KozmosEmotion?
    let reading: String?
    let description: String?
    let valueText: String?
    @KozmosReduceMotion private var reduceMotion

    public init(
        label: String,
        value: Double,
        tone: KozmosEmotion? = nil,
        reading: String? = nil,
        description: String? = nil,
        valueText: String? = nil
    ) {
        self.label = label
        self.value = value
        self.tone = tone
        self.reading = reading
        self.description = description
        self.valueText = valueText
    }

    /// The bar's share, 0 to 1; what is not a number is none.
    var fraction: Double { value.isNaN ? 0 : min(100, max(0, value)) / 100 }

    /// What VoiceOver says after the label.
    var spokenValue: String {
        valueText ?? description ?? reading ?? fraction.formatted(.percent.precision(.fractionLength(0)))
    }

    /// The bar's way to a new value, as long as the web's Progress takes.
    static func motion(reduced: Bool) -> Animation? { reduced ? nil : KozmosMotion.quick }

    public var body: some View {
        let motion = Self.motion(reduced: reduceMotion)
        VStack(alignment: .leading, spacing: KozmosDimensions.primitivesLayoutSpacing100) {
            if let reading {
                // Isolated, so that it stays "−58 dBm" where an app has its text
                // follow the layout's direction. VoiceOver is given the app's
                // own words.
                KozmosTag("\u{2068}\(reading)\u{2069}", variant: .secondary, emotion: tone)
            }
            KozmosValueBar(placement: .inline, fraction: fraction, fill: tone?.text ?? KozmosValueBar.themed)
                .animation(motion, value: fraction)
                .animation(motion, value: tone)
            if let description {
                KozmosText(description, style: .subheadline, tone: .muted)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(label)
        .accessibilityValue(spokenValue)
    }
}
