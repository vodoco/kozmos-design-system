import SwiftUI

public struct KozmosFeedbackCard: View {
    @Environment(\.kozmosAnalytics) private var trackEvent

    private let title: String
    private let description: String
    private let isSubmitting: Bool
    private let successMessage: String
    private let surface: KozmosSurfaceStyle
    private let variant: KozmosRatingVariant
    private let count: KozmosCharacterCount?
    private let submitLabel: String
    private let submittingLabel: String
    private let commentPlaceholder: String
    private let titleLevel: KozmosHeadingLevel
    private let onSubmitFeedback: ((Int, String) -> Void)?

    @State private var rating: Int
    @State private var comment: String
    @State private var submitted: Bool

    /// `surface` is what the card is made of, as React's `surface` prop: `.solid`
    /// (the default) or `.glass`, for a card over the map. Until 2026-09-22
    /// SwiftUI drew it solid only.
    ///
    /// `variant` is the scale asked with, Rating's own: stars, or the two
    /// thumbs of a yes or a no, whose rating is 1 down and 2 up. `count`
    /// draws the comment's characters under it, as Textarea's does: past its
    /// limit, or under its minimum once something is typed, the comment is in
    /// error, and Submit still works. `submitLabel`, `submittingLabel` and
    /// `commentPlaceholder` are the card's own words, for a product that
    /// translates. The title is a heading at `titleLevel` to VoiceOver, and
    /// so are the thanks (GAP-423).
    public init(
        title: String = "Rate your experience",
        description: String = "How was your navigation today?",
        isSubmitting: Bool = false,
        successMessage: String = "Thank you for the feedback!",
        initialRating: Int = 0,
        initialComment: String = "",
        surface: KozmosSurfaceStyle = .solid,
        variant: KozmosRatingVariant = .stars,
        count: KozmosCharacterCount? = nil,
        submitLabel: String = "Submit Feedback",
        submittingLabel: String = "Submitting...",
        commentPlaceholder: String = "Tell us more about your experience...",
        titleLevel: KozmosHeadingLevel = .h3,
        onSubmitFeedback: ((Int, String) -> Void)? = nil
    ) {
        self.surface = surface
        self.variant = variant
        self.count = count
        self.submitLabel = submitLabel
        self.submittingLabel = submittingLabel
        self.commentPlaceholder = commentPlaceholder
        self.titleLevel = titleLevel
        self.title = title
        self.description = description
        self.isSubmitting = isSubmitting
        self.successMessage = successMessage
        self.onSubmitFeedback = onSubmitFeedback
        self._rating = State(initialValue: initialRating)
        self._comment = State(initialValue: initialComment)
        self._submitted = State(initialValue: false)
    }

    func commentField(_ comment: Binding<String>) -> KozmosWashedField {
        KozmosWashedField(text: comment, placeholder: commentPlaceholder, multiline: true, counted: count?.resolve(comment.wrappedValue))
    }

    public var body: some View {
        VStack(spacing: 0) {
            if submitted {
                KozmosFeedbackThanks(message: successMessage, level: titleLevel)
            } else {
                VStack(spacing: 6) {
                    // React's text-foreground, as the thanks: it was
                    // foreground/100.
                    Text(title)
                        .kozmosFont(.large, weight: .semibold)
                        .foregroundColor(KozmosInk.default)
                        .multilineTextAlignment(.center)
                        .kozmosHeading(titleLevel)

                    // Muted, and on glass the foreground colour (decision
                    // 48): the card's surface says which.
                    Text(description)
                        .kozmosFont(.small)
                        .kozmosMutedText()
                        .multilineTextAlignment(.center)
                }

                KozmosRating(value: $rating, variant: variant)
                    .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing400)

                // Washed, as React's comment box is, not the outlined text
                // area: it was the standard one until 2026-09-22.
                let field = commentField($comment)
                KozmosFieldFrame(
                    label: nil,
                    message: KozmosFieldMessageLine.text(count: field.counted?.text, message: field.counted?.message),
                    status: field.counted?.invalid == true ? .error : .default
                ) { field }
                .padding(.bottom, KozmosDimensions.primitivesLayoutSpacing150)

                KozmosButton(
                    isSubmitting ? submittingLabel : submitLabel,
                    isDisabled: rating == 0 || isSubmitting,
                    fillsWidth: true
                ) {
                    trackEvent(KozmosAnalyticsEvent(eventName: "feedback_submitted", component: "FeedbackCard", properties: ["rating": String(rating)]))
                    onSubmitFeedback?(rating, comment)
                    submitted = true
                }
                .kozmosWithoutGenericClick()
            }
        }
        // 24 inside the card's line, which is drawn inside its frame.
        .padding(KozmosDimensions.primitivesLayoutSpacing300 + 1)
        .clipShape(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusPanel, style: .continuous))
        // The solid surface React's card sits on by default: the background
        // with the subtle border. It was the background at 90 % under a
        // near-black hairline at 8 % until 2026-09-22.
        .kozmosSurface(RoundedRectangle(cornerRadius: KozmosDimensions.semanticsRadiusPanel, style: .continuous), style: surface)
        .kozmosElevation(KozmosShadows.semanticsElevationOverlay)
    }
}

/// The thanks, once sent: the mark over the message, in foreground/0, React's
/// `text-foreground` (it was foreground/100), a heading as the title was.
struct KozmosFeedbackThanks: View {
    let message: String
    var level: KozmosHeadingLevel = .h3

    var body: some View {
        VStack(spacing: KozmosDimensions.primitivesLayoutSpacing200) {
            KozmosFeedbackMark()

            Text(message)
                .kozmosFont(.large, weight: .semibold)
                .foregroundColor(KozmosInk.default)
                .multilineTextAlignment(.center)
                .kozmosHeading(level)
        }
        .frame(maxWidth: .infinity)
        // 48 over the mark and under the words, with the card's own 24.
        .padding(.vertical, KozmosDimensions.primitivesLayoutSpacing300)
    }
}

/// The thanks' mark, as React's: a 24 check in the success text role on a
/// 48 disc of success 800 at 10 %, `bg-success/10 text-success-text`. It
/// was a 44 filled check with no disc.
struct KozmosFeedbackMark: View {
    var body: some View {
        KozmosPartMark(part: "CheckCircle", size: 24)
            .foregroundColor(KozmosColors.semanticsEmotionSuccessText)
            .frame(width: 48, height: 48)
            .background(Circle().fill(KozmosColors.primitivesColorsEmotionalSuccess800.opacity(0.1)))
    }
}
