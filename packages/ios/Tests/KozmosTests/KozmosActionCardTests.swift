import SwiftUI
import XCTest
@testable import Kozmos

/// Decision 70, GAP-141: React's ActionCard on SwiftUI. An optional caption
/// over the product's content, the whole width, no surface of its own.
final class KozmosActionCardTests: XCTestCase {
    func testTheTitleIsOptional() {
        XCTAssertNil(KozmosActionCard { EmptyView() }.title)
        XCTAssertEqual(KozmosActionCard(title: "2 results") { EmptyView() }.title, "2 results")
    }

    /// The content starts 8 under the title, the whole width. The title's
    /// own height is read from a card with the title alone, whose content,
    /// EmptyView, takes no room and no spacing.
    @MainActor func testTheContentSitsEightUnderTheTitleTheWholeWidth() async throws {
        let content = KozmosAssistantFrame(), card = KozmosAssistantFrame(), title = KozmosAssistantFrame()
        let view = VStack(spacing: 0) {
            KozmosActionCard(title: "2 results") {
                Color.blue.frame(height: 40).kozmosAssistantMeasured(content)
            }
            .kozmosAssistantMeasured(card)
            KozmosActionCard(title: "2 results") { EmptyView() }
                .kozmosAssistantMeasured(title)
            Spacer(minLength: 0)
        }
        let close = await kozmosAssistantHost(view, size: CGSize(width: 300, height: 200))
        defer { close() }
        XCTAssertEqual(card.frame.width, 300, accuracy: 0.5)
        XCTAssertEqual(content.frame.width, 300, accuracy: 0.5)
        XCTAssertEqual(card.frame.maxY, content.frame.maxY, accuracy: 0.5)
        XCTAssertGreaterThan(title.frame.height, 8, "no title was drawn: \(title.frame)")
        let gap = content.frame.minY - (card.frame.minY + title.frame.height)
        XCTAssertEqual(gap, 8, accuracy: 0.5, "title \(title.frame.height) tall, content at \(content.frame.minY - card.frame.minY)")
    }

    /// An empty title draws nothing, not an empty line: the content starts
    /// at the card's top, as React's and Compose's.
    @MainActor func testAnEmptyTitleDrawsNothing() async throws {
        let content = KozmosAssistantFrame(), card = KozmosAssistantFrame()
        let view = VStack {
            KozmosActionCard(title: "") {
                Color.blue.frame(height: 40).kozmosAssistantMeasured(content)
            }
            .kozmosAssistantMeasured(card)
            Spacer(minLength: 0)
        }
        let close = await kozmosAssistantHost(view, size: CGSize(width: 300, height: 200))
        defer { close() }
        XCTAssertEqual(content.frame.minY, card.frame.minY, accuracy: 0.5, "an empty title took room")
        XCTAssertEqual(card.frame.height, 40, accuracy: 0.5)
    }

    #if os(iOS)
    /// The title is a caption, as React's `<p>`, not a heading.
    @MainActor func testTheTitleIsNoHeading() async throws {
        try await inspectAccessibility(KozmosActionCard(title: "2 results") { Text("Boots") }.padding(16)) { window in
            let title = try accessibilityElement(named: "2 results", in: window)
            XCTAssertFalse(title.accessibilityTraits.contains(.header))
        }
    }
    #endif
}
