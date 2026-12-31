#if os(iOS)
import SwiftUI
import UIKit
import XCTest
@testable import Kozmos

/// How tall a place's card is. In its panel and inline presentations it draws
/// a card of its own, which ends at its last row, as React's and Compose's
/// do: it stood as tall as its room, an empty band under that row. A card
/// longer than its room is as tall as the room and scrolls.
final class KozmosPOIDetailHeightTests: XCTestCase {
    private static let page = Color(red: 1, green: 0, blue: 1)

    @MainActor private func card(_ presentation: KozmosPOIDetailPanel.Presentation, paragraphs: Int) -> some View {
        KozmosPOIDetailPanel(
            poi: KozmosPOIPresentation(id: "gate-12", name: "Gate 12", floorLabel: "Level 1",
                                       description: Array(repeating: "The gate is past the lifts, on the left.", count: paragraphs).joined(separator: " ")),
            actionLabels: [.navigate: "Go"], onAction: { _, _ in }, onClose: {}, presentation: presentation)
    }

    /// Where the card is drawn, in a room this tall, and where its last words
    /// or fill end, and by how much what it scrolls is taller than it.
    @MainActor private func drawn(_ view: some View, room: CGFloat) async throws -> (card: CGRect, content: CGFloat, scrolls: CGFloat) {
        let size = CGSize(width: 360, height: room)
        let window = UIWindow(frame: CGRect(origin: .zero, size: size))
        window.rootViewController = UIHostingController(rootView: view.frame(width: size.width, height: room, alignment: .top)
            .background(Self.page).ignoresSafeArea().environment(\.colorScheme, .light))
        window.makeKeyAndVisible()
        defer { window.isHidden = true }
        for _ in 0..<10 { try await Task.sleep(nanoseconds: 30_000_000) }
        let pixels = try RenderedPixels(UIGraphicsImageRenderer(bounds: window.bounds).image { window.layer.render(in: $0.cgContext) },
                                        pointWidth: size.width)
        let whole = CGRect(origin: .zero, size: size)
        let card = try XCTUnwrap(pixels.boundingBox(in: whole) { r, g, b in !(r > 240 && g < 20 && b > 240) }, "no card")
        // Inside its edge: anything that is not its surface.
        let content = try XCTUnwrap(pixels.boundingBox(in: card.insetBy(dx: 14, dy: 4)) { r, g, b in r < 200 || g < 200 || b < 200 }, "nothing in the card")
        func scrollViews(_ view: UIView) -> [UIScrollView] { (view as? UIScrollView).map { [$0] } ?? view.subviews.flatMap(scrollViews) }
        let scroll = try XCTUnwrap(scrollViews(window).first, "it does not scroll")
        return (card, content.maxY, scroll.contentSize.height - scroll.bounds.height)
    }

    @MainActor func testAPanelOrInlineCardEndsAtItsLastRowUpToItsRoom() async throws {
        for presentation in [KozmosPOIDetailPanel.Presentation.panel, .inline] {
            let short = try await drawn(card(presentation, paragraphs: 1), room: 500)
            XCTAssertEqual(short.card.minY, 0, accuracy: 1, "\(presentation): it is not at the top of its room")
            // 16 under the last line, whose 20 has room under its letters.
            let room = (20 - UIFont.systemFont(ofSize: 14).lineHeight) / 2
            // And the card's own 1 edge.
            XCTAssertEqual(short.card.maxY - short.content, 1 + 16 + room, accuracy: 1.5, "\(presentation): the space under its last row")
            let taller = try await drawn(card(presentation, paragraphs: 1), room: 700)
            XCTAssertEqual(taller.card.height, short.card.height, accuracy: 0.5, "\(presentation): it grows with its room")
            let long = try await drawn(card(presentation, paragraphs: 24), room: 300)
            XCTAssertEqual(long.card.height, 300, accuracy: 0.5, "\(presentation): a long card is not capped at its room")
            XCTAssertGreaterThan(long.scrolls, 40, "\(presentation): a long card does not scroll")
        }
    }

    /// Go's label, 16 on 24, and its estimate, 11 on 14, with nothing between
    /// their lines, as the web's and Compose's: they stood 2 further apart.
    @MainActor func testGosEstimateStandsStraightUnderItsLabel() throws {
        let texts = DrawnTexts.read(KozmosPOIDetailPanel(
            poi: KozmosPOIPresentation(id: "gate-12", name: "Gate 12", floorLabel: "Level 1", actions: [.navigate]),
            actionLabels: [.navigate: "Go"], onAction: { _, _ in },
            details: .init(travelEstimate: .init(durationSeconds: 120, durationLabel: "2 min", distanceMetres: 120, distanceLabel: "120 m"))))
        let go = try XCTUnwrap(texts.first { $0.words == "Go" }?.baselines.first, "\(texts)")
        let estimate = try XCTUnwrap(texts.first { $0.words.hasPrefix("2 min") }?.baselines.first, "\(texts)")
        func baseline(_ size: CGFloat, _ line: CGFloat) -> CGFloat {
            let font = UIFont.systemFont(ofSize: size)
            return (line - font.lineHeight) / 2 + font.ascender
        }
        XCTAssertEqual(estimate - go, 24 - baseline(16, 24) + baseline(11, 14), accuracy: 0.5)
    }

    /// In a sheet the card paints no surface, and keeps the room it is given:
    /// the sheet decides how tall it is.
    @MainActor func testASheetCardKeepsTheRoomItIsGiven() async throws {
        let sheet = try await drawn(card(.sheet, paragraphs: 1).background(Color.white), room: 500)
        XCTAssertEqual(sheet.card.height, 500, accuracy: 0.5)
    }
}
#endif
