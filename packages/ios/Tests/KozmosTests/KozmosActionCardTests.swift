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

    /// The content starts 8 under the title, the whole width.
    @MainActor func testTheContentSitsEightUnderTheTitleTheWholeWidth() async throws {
        let content = KozmosAssistantFrame(), card = KozmosAssistantFrame()
        let view = VStack {
            KozmosActionCard(title: "2 results") {
                Color.blue.frame(height: 40).kozmosAssistantMeasured(content)
            }
            .kozmosAssistantMeasured(card)
            Spacer(minLength: 0)
        }
        let close = await kozmosAssistantHost(view, size: CGSize(width: 300, height: 200))
        defer { close() }
        XCTAssertEqual(card.frame.width, 300, accuracy: 0.5)
        XCTAssertEqual(content.frame.width, 300, accuracy: 0.5)
        XCTAssertEqual(card.frame.maxY, content.frame.maxY, accuracy: 0.5)
        XCTAssertGreaterThan(content.frame.minY - card.frame.minY, 8, "the title is above the content")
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
