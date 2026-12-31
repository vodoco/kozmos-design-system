import SwiftUI
import XCTest
@testable import Kozmos

/// GAP-507: a rating for a line of small controls. Small, a star or a thumb is
/// 16 and a thumb's disc 28, each still 44 to press; read only, they stand 4
/// apart. `thumbsUpFirst` draws and reads thumbs up before thumbs down; up is
/// still 2 and down 1.
final class KozmosRatingSmallTests: XCTestCase {
    @MainActor private func draw(_ rating: KozmosRating, _ direction: LayoutDirection = .leftToRight) throws -> DrawnPixels {
        try DrawnPixels.draw(rating.environment(\.colorScheme, .light).environment(\.layoutDirection, direction), scale: 3)
    }

    private func thumbs(_ value: Int = 0, readOnly: Bool = false, size: KozmosRatingSize = .default, upFirst: Bool = false) -> KozmosRating {
        KozmosRating(value: .constant(value), variant: .thumbs, readOnly: readOnly, size: size, thumbsUpFirst: upFirst)
    }

    @MainActor func testASmallStarIs16InATargetOf44() throws {
        let yellow = DrawnPixels.matches(try DrawnPixels.resolved(KozmosColors.semanticsDataYellow, in: .light), tolerance: 24)
        for (size, side) in [(KozmosRatingSize.default, 24.0), (.sm, 16)] {
            let one = try draw(KozmosRating(value: .constant(1), max: 1, size: size))
            XCTAssertEqual(one.size.width, 44, accuracy: 0.5, "\(size): the target's width")
            XCTAssertEqual(one.size.height, 44, accuracy: 0.5, "\(size): the target's height")
            let star = try XCTUnwrap(one.boundingBox(where: yellow), "no star")
            // The star's drawing is 20 of its 24 grid.
            XCTAssertEqual(star.width, side * 20 / 24, accuracy: side / 12, "\(size): \(star)")
            XCTAssertEqual(star.midX, 22, accuracy: 0.6, "\(size): in the middle of its target")
        }
        let score = try draw(KozmosRating(rating: 5, size: .sm))
        XCTAssertEqual(score.size.width, 5 * 16 + 4 * 4, accuracy: 0.5, "five read only, 4 apart")
        XCTAssertEqual(score.size.height, 16, accuracy: 0.5)
    }

    /// A score's half is drawn at the small size too.
    @MainActor func testASmallScoreKeepsItsHalf() throws {
        let yellow = DrawnPixels.matches(try DrawnPixels.resolved(KozmosColors.semanticsDataYellow, in: .light), tolerance: 24)
        let half = try draw(KozmosRating(rating: 0.5, max: 1, size: .sm))
        XCTAssertEqual(half.size.width, 16, accuracy: 0.5)
        XCTAssertGreaterThan(half.count(in: CGRect(x: 0, y: 0, width: 7, height: 16), where: yellow), 40, "the leading half is not filled")
        XCTAssertEqual(half.count(in: CGRect(x: 9, y: 0, width: 7, height: 16), where: yellow), 0, "the other half is")
    }

    /// The grey discs of two thumbs with no answer.
    @MainActor private func discs(_ rating: KozmosRating) throws -> (all: CGSize, one: CGRect, two: CGRect) {
        let drawn = try draw(rating)
        let grey = DrawnPixels.matches(try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground100, in: .light), tolerance: 3)
        let (w, h) = (drawn.size.width, drawn.size.height)
        let one = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 0, y: 0, width: w / 2, height: h), where: grey), "no first disc")
        let two = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: w / 2, y: 0, width: w / 2, height: h), where: grey), "no second disc")
        return (drawn.size, one, two)
    }

    @MainActor func testASmallThumbsDiscIs28InATargetOf44() throws {
        for (size, disc) in [(KozmosRatingSize.default, 40.0), (.sm, 28)] {
            let (all, one, two) = try discs(thumbs(size: size))
            XCTAssertEqual(all.height, 44, accuracy: 0.5, "\(size): the target's height")
            XCTAssertEqual(all.width, 44 + 4 + 44, accuracy: 0.5, "\(size): two targets, 4 apart")
            for box in [one, two] {
                XCTAssertEqual(box.width, disc, accuracy: 0.8, "\(size): \(box)")
                XCTAssertEqual(box.height, disc, accuracy: 0.8, "\(size): \(box)")
            }
        }
    }

    /// A thumb to choose has a room of 44 round its disc, and one only to
    /// read is its disc alone, at both sizes; 4 between, as the web's.
    @MainActor func testThumbsToReadAreTheirDiscsAlone() throws {
        for (size, readOnly, height, apart) in [(KozmosRatingSize.default, false, 44.0, 8.0), (.default, true, 40, 4),
                                                (.sm, false, 44, 20), (.sm, true, 28, 4)] {
            let (all, one, two) = try discs(thumbs(readOnly: readOnly, size: size))
            let which = "\(size), \(readOnly ? "to read" : "to choose")"
            XCTAssertEqual(all.height, height, accuracy: 0.5, "\(which): the row's height")
            XCTAssertEqual(all.width, height + 4 + height, accuracy: 0.5, "\(which): the row's width")
            XCTAssertEqual(two.minX - one.maxX, apart, accuracy: 0.8, "\(which): between the discs")
        }
    }

    /// The order drawn turns round, and each value keeps its thumb.
    @MainActor func testThumbsUpFirstTurnsTheOrderAndNotTheValues() throws {
        XCTAssertEqual(thumbs().options, [1, 2])
        XCTAssertEqual(thumbs(upFirst: true).options, [2, 1])
        let theme = DrawnPixels.matches(try DrawnPixels.resolved(KozmosColors.primitivesColorsTheme600, in: .light), tolerance: 12)
        for (value, upFirst, first) in [(2, false, false), (2, true, true), (1, false, true), (1, true, false)] {
            for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                let drawn = try draw(thumbs(value, upFirst: upFirst), direction)
                let chosen = try XCTUnwrap(drawn.boundingBox(where: theme), "no answer drawn")
                XCTAssertEqual(chosen.midX < drawn.size.width / 2, first == (direction == .leftToRight),
                               "value \(value), up first \(upFirst), \(direction): \(chosen)")
            }
        }
    }

    /// Stars take no notice of `thumbsUpFirst`.
    @MainActor func testStarsStillRise() throws {
        let stars = KozmosRating(value: .constant(2), thumbsUpFirst: true)
        XCTAssertEqual(stars.options, [1, 2, 3, 4, 5])
        XCTAssertLessThanOrEqual(try XCTUnwrap(try draw(stars).largestDifference(from: draw(KozmosRating(value: .constant(2))))), 1)
    }

    /// A call written before the options draws and says what it did, and a
    /// lone trailing block is still the closure it was.
    @MainActor func testAnOldCallIsUnchanged() throws {
        let named = KozmosRating(value: .constant(2), variant: .thumbs) { value, _, _ in "Value \(value)" }
        XCTAssertEqual(named.valueLabel(2, 2, .thumbs), "Value 2", "the trailing block no longer says the value")
        XCTAssertEqual(named.itemLabel(1, 2, .thumbs), KozmosRating.defaultItemLabel(1, 2, .thumbs))
        XCTAssertEqual(KozmosRating(rating: 4) { value, max in "\(value) of \(max)" }.accessibilityText, "4.0 of 5")
        XCTAssertEqual(named.options, [1, 2])
        for (old, new) in [(KozmosRating(value: .constant(3)), KozmosRating(value: .constant(3), size: .default)),
                           (KozmosRating(rating: 3.5), KozmosRating(rating: 3.5, size: .default)),
                           (KozmosRating(value: .constant(1), variant: .thumbs), thumbs(1))] {
            XCTAssertLessThanOrEqual(try XCTUnwrap(try draw(old).largestDifference(from: draw(new))), 1)
        }
    }

    #if os(iOS)
    private struct Asked: View {
        @State var value = 0
        let written: (Int) -> Void
        var body: some View {
            KozmosRating(value: Binding(get: { value }, set: { value = $0; written($0) }), variant: .thumbs, size: .sm, thumbsUpFirst: true)
        }
    }

    /// VoiceOver goes through them as drawn, each a target of 44, and thumbs
    /// up still writes 2.
    @MainActor func testVoiceOverHearsThumbsUpFirstAndItWrites2() async throws {
        var writes: [Int] = []
        try await inspectAccessibility(Asked { writes.append($0) }) { window in
            let buttons = self.accessibilityElements(window).filter { $0.accessibilityTraits.contains(.button) }
            XCTAssertEqual(buttons.map { $0.accessibilityLabel ?? "" }, ["Good", "Poor"])
            for button in buttons {
                XCTAssertEqual(button.accessibilityFrame.width, 44, accuracy: 0.5)
                XCTAssertEqual(button.accessibilityFrame.height, 44, accuracy: 0.5)
                XCTAssertTrue(button.accessibilityActivate())
            }
        }
        XCTAssertEqual(writes, [2, 1])
    }
    #endif
}
