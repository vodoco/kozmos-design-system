import SwiftUI

/// What a rating is measured on.
///
/// `stars` is an ordinal scale: choosing four means "at least four", so four
/// fill. `thumbs` is a choice between two, and exactly the one chosen fills —
/// a thumbs-up is not "two thumbs". The value is a number either way:
/// **0 is unanswered, 1 is down, 2 is up**, the same "1 is the lowest" rule
/// the stars follow.
public enum KozmosRatingVariant: Sendable, Hashable, CaseIterable {
    case stars
    case thumbs
}

/// How large a rating's marks are, as React's `size` (GAP-507).
public enum KozmosRatingSize: Sendable, Hashable, CaseIterable {
    /// A star of 24, or a thumb of 20 on a disc of 40.
    case `default`
    /// For a rating in a line of small controls, such as thumbs under a reply
    /// beside a small button: a star or a thumb of 16, on a disc of 28. What is
    /// pressed is still 44.
    case sm
}

/// Mirrors the React `Rating` and Compose's `KozmosRating`.
///
/// Every option is a Button. It was an `Image` with `.onTapGesture`, which
/// VoiceOver cannot activate and does not announce: the rating was invisible
/// to it, and unreachable by Switch Control and a keyboard.
public struct KozmosRating: View {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.kozmosAnalytics) private var trackEvent
    @Binding var value: Int
    let variant: KozmosRatingVariant
    let max: Int
    let readOnly: Bool
    let label: String
    let itemLabel: (Int, Int, KozmosRatingVariant) -> String
    let valueLabel: (Int, Int, KozmosRatingVariant) -> String
    /// A read-only score that need not be whole, from `init(rating:)`; nil
    /// for the control.
    let rating: Double?
    let ratingLabel: (Double, Int) -> String
    let size: KozmosRatingSize
    let thumbsUpFirst: Bool

    /// - Parameters:
    ///   - size: How large the marks are (GAP-507): `.sm` for a rating in a
    ///     line of small controls. Each option is a target of 44 at both, so
    ///     small stars to choose stand as far apart as large ones.
    ///   - thumbsUpFirst: Draws thumbs up before thumbs down, and VoiceOver
    ///     goes through them in that order (GAP-507). The values keep their
    ///     meaning, 1 down and 2 up. Stars take no notice of it.
    public init(
        value: Binding<Int>,
        variant: KozmosRatingVariant = .stars,
        max: Int = 5,
        readOnly: Bool = false,
        label: String = "Rating",
        size: KozmosRatingSize = .default,
        thumbsUpFirst: Bool = false,
        itemLabel: @escaping (Int, Int, KozmosRatingVariant) -> String = KozmosRating.defaultItemLabel,
        valueLabel: @escaping (Int, Int, KozmosRatingVariant) -> String = KozmosRating.defaultValueLabel
    ) {
        self._value = value
        self.variant = variant
        self.max = variant == .thumbs ? 2 : max
        self.readOnly = readOnly
        self.label = label
        self.itemLabel = itemLabel
        self.valueLabel = valueLabel
        self.rating = nil
        self.ratingLabel = KozmosRating.defaultRatingLabel
        self.size = size
        self.thumbsUpFirst = thumbsUpFirst
    }

    /// A read-only star rating of a score that need not be whole, an average
    /// of reviews: it is drawn to the nearest half (decision 181), 4.3 as 4.5,
    /// 4.2 as 4 and 4.25 as 4.5, and VoiceOver hears the rounded value,
    /// "Rated 4.5 out of 5 stars". Editing stays whole stars:
    /// `init(value:)` is the control.
    public init(
        rating: Double,
        max: Int = 5,
        label: String = "Rating",
        size: KozmosRatingSize = .default,
        valueLabel: @escaping (Double, Int) -> String = KozmosRating.defaultRatingLabel
    ) {
        self._value = .constant(0)
        self.variant = .stars
        self.max = max
        self.readOnly = true
        self.label = label
        self.itemLabel = KozmosRating.defaultItemLabel
        self.valueLabel = KozmosRating.defaultValueLabel
        self.rating = rating
        self.ratingLabel = valueLabel
        self.size = size
        self.thumbsUpFirst = false
    }

    /// A score to the nearest half: the doubled value rounded half up, as
    /// React's `Math.round(value * 2) / 2` and Compose's are.
    public static func roundedToHalf(_ value: Double) -> Double {
        (value * 2 + 0.5).rounded(.down) / 2
    }

    /// How `init(rating:)` reads, given the rounded value: "Rated 4.5 out of
    /// 5 stars", or "Rated 4 out of 5 stars" when it is whole.
    public static func defaultRatingLabel(_ value: Double, _ max: Int) -> String {
        if value == 0 { return "Not rated" }
        return "Rated \(String(format: "%g", value)) out of \(max) stars"
    }

    /// The value the stars draw: a read-only score to the nearest half, the
    /// control's whole value as it is.
    var shown: Double {
        if let rating { return KozmosRating.roundedToHalf(rating) }
        return Double(value)
    }

    /// What VoiceOver hears for the whole row.
    var accessibilityText: String {
        if rating != nil { return ratingLabel(shown, max) }
        return readOnly ? valueLabel(value, max, variant) : label
    }

    /// Whether a star is filled only to its middle: a read-only score's half.
    func isHalf(_ item: Int) -> Bool {
        variant == .stars && Double(item) - 0.5 == shown
    }

    public static func defaultItemLabel(_ item: Int, _ max: Int, _ variant: KozmosRatingVariant) -> String {
        variant == .thumbs ? (item == 1 ? "Poor" : "Good") : "Rate \(item) out of \(max) stars"
    }

    public static func defaultValueLabel(_ value: Int, _ max: Int, _ variant: KozmosRatingVariant) -> String {
        if value == 0 { return "Not rated" }
        return variant == .thumbs
            ? (value == 1 ? "Rated poor" : "Rated good")
            : "Rated \(value) out of \(max) stars"
    }

    private func filled(_ item: Int) -> Bool {
        variant == .thumbs ? item == value : Double(item) <= shown
    }

    public var body: some View {
        HStack(spacing: choosesStars ? 0 : KozmosDimensions.primitivesLayoutSpacing50) {
            ForEach(options, id: \.self) { item in
                if readOnly {
                    face(item)
                } else {
                    Button {
                        // Choosing what is already chosen clears it, so a
                        // visitor who taps the wrong thumb can undo it without
                        // dismissing the whole dialog.
                        let next = item == value ? 0 : item
                        trackEvent(KozmosAnalyticsEvent(eventName: "rating_changed", component: "Rating",
                                                        properties: ["value": next, "max": max, "variant": variant == .thumbs ? "thumbs" : "stars"]))
                        withAnimation { value = next }
                    } label: {
                        face(item)
                            // A star to choose is a 44 target, and the next
                            // starts where it ends (decision 311). A thumb's
                            // face is its own 44.
                            .frame(minWidth: KozmosRating.target, minHeight: KozmosRating.target)
                            .contentShape(Rectangle())
                    }
                    .buttonStyle(KozmosPlainPressButtonStyle(hoverShape: Rectangle()))
                    .accessibilityLabel(itemLabel(item, max, variant))
                    .accessibilityAddTraits(item == value ? [.isButton, .isSelected] : .isButton)
                }
            }
        }
        // Read-only is not a control: it reads as one image with the rating as
        // its label, rather than as a row of things that cannot be pressed.
        .accessibilityElement(children: readOnly ? .ignore : .contain)
        .accessibilityLabel(accessibilityText)
    }

    private static var target: CGFloat { 44 }

    /// The options' values in the order they are drawn, and so read: rising,
    /// or thumbs up first (GAP-507). What each means stays.
    var options: [Int] {
        let rising = Array(1...max)
        return variant == .thumbs && thumbsUpFirst ? rising.reversed() : rising
    }

    /// Stars to choose stand 44 apart, target by target; stars to read, and
    /// the two thumbs, keep 4 between them.
    private var choosesStars: Bool { variant == .stars && !readOnly }

    /// Disabled from outside, a rating to choose is grey, chosen or not; one
    /// to read is no control and keeps its colours.
    private var drawsDisabled: Bool { !readOnly && !isEnabled }

    /// A star, given or not: one outline, its inside filled as well when it
    /// is given, as React's is.
    private func star(filled: Bool) -> some View {
        KozmosPartMark(part: "Star01", size: size == .sm ? 16 : 24, growsWith: size == .sm ? .body : .title2, filled: filled)
            .foregroundColor(drawsDisabled ? KozmosDisabledLook.ink : filled ? KozmosColors.semanticsDataYellow : KozmosColors.primitivesColorsForeground400)
    }

    @ViewBuilder private func face(_ item: Int) -> some View {
        switch variant {
        case .stars where isHalf(item):
            // The empty star, and the filled one over it masked to its leading
            // half: an HStack lays out in the writing direction, so the mask
            // keeps the left half left to right and the right half right to
            // left. Same glyphs, size and colours as a full and an empty star.
            star(filled: false)
                .overlay(
                    star(filled: true)
                        .mask(HStack(spacing: 0) { Rectangle(); Color.clear })
                )
        case .stars:
            star(filled: filled(item))
        case .thumbs:
            let small = size == .sm
            let disc: CGFloat = small ? 28 : 40
            // One to read is its disc alone, 4 from the next, as the web's;
            // one to choose has a target's room.
            let room: CGFloat = readOnly ? disc : KozmosRating.target
            KozmosPartMark(part: item == 1 ? "ThumbsDown" : "ThumbsUp", size: small ? 16 : 20, growsWith: small ? .body : .title3,
                           upTo: small ? 18 : 24)
                .foregroundColor(
                    drawsDisabled ? KozmosDisabledLook.ink : filled(item)
                        ? KozmosColors.primitivesColorsTheme600
                        : KozmosColors.primitivesColorsForeground400
                )
                .frame(width: disc, height: disc)
                .background(
                    Circle().fill(
                        drawsDisabled ? KozmosDisabledLook.fill : filled(item)
                            ? KozmosColors.primitivesColorsTheme0
                            : KozmosColors.primitivesColorsBackground100
                    )
                )
                .overlay(
                    Circle().strokeBorder(
                        filled(item) ? (drawsDisabled ? KozmosDisabledLook.edge : KozmosColors.primitivesColorsTheme600) : .clear,
                        lineWidth: drawsDisabled ? 1 : 2
                    )
                )
                // 44 is the target even though the circle is 40, as React's
                // 44px button round its 40px face: without a content shape
                // the frame added nothing, and the target was the circle.
                .frame(width: room, height: room)
                .contentShape(Circle())
        }
    }
}
