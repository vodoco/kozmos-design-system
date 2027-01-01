#if os(iOS)
import SwiftUI
import UIKit
import XCTest

@testable import Kozmos

/// GAP-423: React's FeedbackCard words, its count, its scale and its title's
/// level. As Compose's `KozmosFeedbackCardWordsTest`.
final class KozmosFeedbackCardWordsTests: XCTestCase {
    @MainActor private func labels(_ card: KozmosFeedbackCard) async throws -> [String] {
        var found: [String] = []
        try await inspectAccessibility(card.frame(width: 340)) { found = accessibilityElements($0).compactMap(\.accessibilityLabel) }
        return found
    }

    @MainActor func testTheCardsWordsAreTheProducts() async throws {
        let submit = try await labels(KozmosFeedbackCard(submitLabel: "Envoyer", submittingLabel: "Envoi"))
        XCTAssertTrue(submit.contains("Envoyer"), "\(submit)")
        let busy = try await labels(KozmosFeedbackCard(isSubmitting: true, submitLabel: "Envoyer", submittingLabel: "Envoi"))
        XCTAssertTrue(busy.contains("Envoi"), "\(busy)")
        let old = try await labels(KozmosFeedbackCard()), oldBusy = try await labels(KozmosFeedbackCard(isSubmitting: true))
        XCTAssertTrue(old.contains("Submit Feedback"), "as it was: \(old)")
        XCTAssertTrue(oldBusy.contains("Submitting..."), "as it was: \(oldBusy)")
    }

    @MainActor func testThePlaceholderIsTheProducts() {
        for (card, words) in [(KozmosFeedbackCard(commentPlaceholder: "Dites-nous tout"), "Dites-nous tout"),
                              (KozmosFeedbackCard(), "Tell us more about your experience...")] {
            XCTAssertEqual(card.commentField(.constant("")).placeholder, words)
        }
    }

    @MainActor func testAYesOrANoIsAskedWithTwoThumbs() async throws {
        var sent: [String] = []
        let card = KozmosFeedbackCard(variant: .thumbs) { rating, comment in sent.append("\(rating) \(comment)") }
        try await inspectAccessibility(card.frame(width: 340)) { window in
            let marks = self.marks(window)
            XCTAssertEqual(marks.count, 2, describeAccessibility(window))
            XCTAssertTrue(try XCTUnwrap(marks.last).accessibilityActivate())
            try await Task.sleep(nanoseconds: 200_000_000)
            XCTAssertTrue(try accessibilityElement(named: "Submit Feedback", in: window).accessibilityActivate())
            XCTAssertEqual(sent, ["2 "], "up is 2, as Rating's")
        }
        try await inspectAccessibility(KozmosFeedbackCard().frame(width: 340)) { XCTAssertEqual(self.marks($0).count, 5, "five stars, as it was") }
    }

    /// The scale's own buttons: every one but Submit.
    @MainActor private func marks(_ window: UIWindow) -> [NSObject] {
        accessibilityElements(window).filter { $0.accessibilityTraits.contains(.button) && $0.accessibilityLabel != "Submit Feedback" }
    }

    /// Past its limit the comment is in error, and still sent.
    @MainActor func testACountIsDrawnUnderTheCommentAndHeardWithIt() async throws {
        var sent: [String] = []
        let long = KozmosFeedbackCard(initialRating: 3, initialComment: "The lift is shut", count: .init(limit: 8)) { sent.append("\($0) \($1)") }
        try await inspectAccessibility(long.frame(width: 340)) { window in
            // The hosted tree leaves out a field of several lines: its hint is read below.
            let line = accessibilityElements(window).compactMap(\.accessibilityLabel).filter { $0.contains("16/8") }
            XCTAssertEqual(line.count, 1, describeAccessibility(window))
            XCTAssertTrue(line.allSatisfy { $0.contains("Maximum character limit exceeded") }, "\(line)")
            XCTAssertTrue(try accessibilityElement(named: "Submit Feedback", in: window).accessibilityActivate())
            XCTAssertEqual(sent, ["3 The lift is shut"])
        }
        let over = long.commentField(.constant("The lift is shut"))
        XCTAssertEqual(over.hint, "16/8")
        XCTAssertEqual(over.fieldError, "Maximum character limit exceeded")
        XCTAssertEqual(long.commentField(.constant("Fine")).hint, "4/8")
        XCTAssertEqual(KozmosFeedbackCard().commentField(.constant("Fine")).hint, "", "as it was")
    }

    /// Muted while it is right and the danger text once it is not, 6 under
    /// the comment's box; and no room is kept for it where it was not asked.
    @MainActor func testTheCountsLineIsDrawnInTheTextRoles() async throws {
        for scheme in [ColorScheme.light, .dark] {
            func draw(_ card: KozmosFeedbackCard) async throws -> RenderedPixels {
                try await RenderedPixels.render(card.frame(width: 340).background(KozmosColors.primitivesColorsBackground0)
                    .environment(\.colorScheme, scheme), size: CGSize(width: 340, height: 420))
            }
            func count(_ colour: Color, _ drawn: RenderedPixels) throws -> Int {
                let want = try DrawnPixels.resolved(colour, in: scheme)
                // Under the box, over the button, and left of the middle.
                return drawn.count(in: CGRect(x: 0, y: 0, width: 340, height: 420)) { r, g, b in
                    abs(Int(r) - Int(want.r)) <= 3 && abs(Int(g) - Int(want.g)) <= 3 && abs(Int(b) - Int(want.b)) <= 3
                }
            }
            let danger = KozmosColors.semanticsEmotionDangerText
            let wrong = try await draw(KozmosFeedbackCard(initialComment: "The lift is shut", count: .init(limit: 8)))
            let right = try await draw(KozmosFeedbackCard(initialComment: "Fine", count: .init(limit: 8)))
            XCTAssertGreaterThan(try count(danger, wrong), 40, "\(scheme)")
            XCTAssertEqual(try count(danger, right), 0, "\(scheme)")
        }
        let old = try DrawnPixels.draw(KozmosFeedbackCard().frame(width: 340)).size.height
        XCTAssertEqual(try DrawnPixels.draw(KozmosFeedbackCard(count: .init(limit: 8)).frame(width: 340)).size.height, old + 26, accuracy: 0.6,
                       "6 and a line of 20")
    }

    @MainActor func testTheTitleIsAHeadingAtItsLevelAndSoAreTheThanks() async throws {
        for (card, expected) in [(KozmosFeedbackCard(title: "How was it?", titleLevel: .h2), "How was it? h2"), (KozmosFeedbackCard(title: "How was it?"), "How was it? h3")] {
            try await inspectAccessibility(card.frame(width: 340)) { window in
                XCTAssertEqual(accessibilityHeadings(window), [expected], describeAccessibility(window))
            }
        }
        let card = KozmosFeedbackCard(successMessage: "Thanks!", initialRating: 4, titleLevel: .h2)
        try await inspectAccessibility(card.frame(width: 340)) { window in
            XCTAssertTrue(try accessibilityElement(named: "Submit Feedback", in: window).accessibilityActivate())
            try await Task.sleep(nanoseconds: 200_000_000)
            XCTAssertEqual(accessibilityHeadings(window), ["Thanks! h2"], describeAccessibility(window))
        }
    }
}
#endif
