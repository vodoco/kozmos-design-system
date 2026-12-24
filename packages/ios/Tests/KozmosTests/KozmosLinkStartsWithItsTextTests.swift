import XCTest
import SwiftUI
@testable import Kozmos

/// A link a part places under its own text starts where the text starts: a
/// place card's Read more, which was also black and small where the web's is
/// the theme's ink, and a tour step's dismiss, which stood its padding in.
///
/// These run in `swift test` on a Mac as well as on a simulator. The words over each link begin and end with
/// the link's own letters, so both edges can be compared.
final class KozmosLinkStartsWithItsTextTests: XCTestCase {
    private let directions: [LayoutDirection] = [.leftToRight, .rightToLeft]

    /// The words' own ink, not the link's.
    private static func dark(_ r: UInt8, _ g: UInt8, _ b: UInt8, _ a: UInt8) -> Bool { Int(r) + Int(g) + Int(b) < 160 }

    /// Where the words start: their left edge, or their right one right to left.
    private func start(_ box: CGRect, _ direction: LayoutDirection) -> CGFloat { direction == .leftToRight ? box.minX : box.maxX }

    @MainActor func testReadMoreStartsWithTheDescriptionInTheLinksInk() throws {
        let ink = try DrawnPixels.resolved(KozmosColors.componentsSecondaryButtonsThemedButtonForegroundContentIdle, in: .light)
        for direction in directions {
            let drawn = try DrawnPixels.draw(
                POIDetailExtendedContent(
                    details: KozmosPOIDetailsPresentation(description: .init(preview: "Rooms and more", full: "Rooms and more, all day.")),
                    readMoreLabel: "Read more", readLessLabel: "Read less", tagsLabel: "Tags")
                    .frame(width: 320).background(Color.white)
                    .environment(\.colorScheme, .light).environment(\.layoutDirection, direction), scale: 3)
            let words = try XCTUnwrap(drawn.boundingBox(where: Self.dark), "no description")
            let link = try XCTUnwrap(drawn.boundingBox(where: DrawnPixels.matches(ink, tolerance: 24)), "\(direction): Read more is not in the link's ink")
            XCTAssertGreaterThan(link.minY, words.maxY, "\(direction): Read more is not under the description")
            XCTAssertEqual(start(link, direction), start(words, direction), accuracy: 1, "\(direction): Read more does not start with the description")
        }
    }

    /// Where the title's and the dismiss link's ink are. On a simulator the
    /// step is drawn in a window: it moves VoiceOver's focus, and a view that
    /// does is blank there without one.
    @MainActor private func step(_ direction: LayoutDirection, _ ink: (r: UInt8, g: UInt8, b: UInt8, a: UInt8)) async throws
        -> (words: CGRect?, link: CGRect?) {
        // No Back or Next, so the link is the only thing under the words.
        let view = KozmosTourStep(title: "Maps and more", dismissLabel: "More", onDismiss: {})
            .frame(width: 340).background(Color.white)
            .environment(\.colorScheme, .light).environment(\.layoutDirection, direction)
        let isLink = DrawnPixels.matches(ink, tolerance: 24)
        #if os(iOS)
        let size = CGSize(width: 340, height: 240)
        let drawn = try await RenderedPixels.render(view, size: size)
        let all = CGRect(origin: .zero, size: size)
        return (drawn.boundingBox(in: all, where: { Self.dark($0, $1, $2, 255) }), drawn.boundingBox(in: all, where: { isLink($0, $1, $2, 255) }))
        #else
        let drawn = try DrawnPixels.draw(view, scale: 3)
        return (drawn.boundingBox(where: Self.dark), drawn.boundingBox(where: isLink))
        #endif
    }

    @MainActor func testATourStepsDismissStartsWithItsWords() async throws {
        let ink = try DrawnPixels.resolved(KozmosColors.componentsSecondaryButtonsThemedButtonForegroundContentIdle, in: .light)
        for direction in directions {
            let drawn = try await step(direction, ink)
            let words = try XCTUnwrap(drawn.words, "\(direction): no title")
            let link = try XCTUnwrap(drawn.link, "\(direction): no dismiss")
            XCTAssertGreaterThan(link.minY, words.maxY, "\(direction): the dismiss is not under the title")
            XCTAssertEqual(start(link, direction), start(words, direction), accuracy: 1, "\(direction): the dismiss does not start with the title")
        }
    }

    /// Its padding gone, a short label keeps a target of 44 by 44; on its own
    /// a link button keeps its padding, which is right beside other buttons.
    @MainActor func testAShortLinkKeepsItsTarget() throws {
        let short = try DrawnPixels.draw(KozmosButton("Go", variant: .link) {}.startsWithText()).size
        XCTAssertEqual(short.width, 44, accuracy: 0.5)
        XCTAssertGreaterThanOrEqual(short.height, 44)
        let long = try DrawnPixels.draw(KozmosButton("Read more", variant: .link) {}).size
        let flush = try DrawnPixels.draw(KozmosButton("Read more", variant: .link) {}.startsWithText()).size
        XCTAssertEqual(long.width - flush.width, 32, accuracy: 0.5)
    }
}
