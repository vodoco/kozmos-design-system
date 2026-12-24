#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// The docked sheet and the room it has to spare: fitted, it is as tall as
/// what it holds, a scrolling part included; at a detent taller than its
/// content, the content is at its top.
final class KozmosMapShellSheetRoomTests: XCTestCase {
    private let phone = CGSize(width: 390, height: 800)
    private static let magenta = Color(red: 1, green: 0, blue: 1)
    private static func isMagenta(_ r: UInt8, _ g: UInt8, _ b: UInt8) -> Bool { r > 200 && g < 80 && b > 200 }
    private static func isSheet(_ r: UInt8, _ g: UInt8, _ b: UInt8) -> Bool { r > 240 && g > 240 && b > 240 }

    @MainActor private func sheet(
        _ detent: KozmosMapPanelDetent, _ detents: [KozmosMapPanelDetent], @ViewBuilder panel: () -> some View
    ) async throws -> RenderedPixels {
        try await RenderedPixels.render(
            KozmosAdaptiveMapShell(panelDetent: .constant(detent), panelDetents: detents, map: { Color.red }, panel: panel)
                .environment(\.horizontalSizeClass, .compact).environment(\.colorScheme, .light), size: phone)
    }

    /// The sheet's top edge, its own surface's first row: its shadow is on
    /// the map above.
    private func top(_ pixels: RenderedPixels) throws -> CGFloat {
        try XCTUnwrap(pixels.boundingBox(in: CGRect(x: 100, y: 0, width: 1, height: phone.height), where: Self.isSheet), "no sheet").minY
    }

    /// The sheet was the large one, whatever the scroll view held: a place
    /// opened in it covered the map.
    @MainActor func testAFittedSheetIsAsTallAsTheScrollingPartItHolds() async throws {
        let list = try await sheet(.content, [.content, .large]) { KozmosPanelScrollView { Self.magenta.frame(height: 100) } }
        let child = try XCTUnwrap(list.boundingBox(in: CGRect(origin: .zero, size: phone), where: Self.isMagenta), "no content")
        XCTAssertEqual(child.height, 100, accuracy: 1, "cut")
        XCTAssertEqual(try top(list), phone.height - 100 - 32, accuracy: 2, "16 above the content and 16 below")

        let poi = KozmosPOIPresentation(id: "a", name: "Harbour Coffee Co.", categoryLabel: "Food & drink", floorId: "1",
                                        floorLabel: "Level 1", buildingLabel: "Main Mall", actions: [.navigate, .share])
        let place = try await sheet(.content, [.content, .large]) {
            KozmosPOIDetailPanel(poi: poi, actionLabels: [.navigate: "Go", .share: "Share"], onAction: { _, _ in }, onClose: {}, presentation: .sheet)
        }
        XCTAssertGreaterThan(try top(place), 500, "a place with two actions covers the map")

        let long = try await sheet(.content, [.content, .large]) { KozmosPanelScrollView { Self.magenta.frame(height: 2000) } }
        XCTAssertLessThan(try top(long), 200, "a long one still has the large sheet's room")
        XCTAssertGreaterThan(try top(long), 20, "and no more")
    }

    @MainActor func testPlainContentShorterThanTheSheetIsAtItsTop() async throws {
        for detent in [KozmosMapPanelDetent.medium, .large] {
            let drawn = try await sheet(detent, [.collapsed, .medium, .large]) { Self.magenta.frame(height: 60) }
            let child = try XCTUnwrap(drawn.boundingBox(in: CGRect(origin: .zero, size: phone), where: Self.isMagenta), "no content")
            XCTAssertEqual(child.minY - (try top(drawn)), 16, accuracy: 1.5, "\(detent): in its middle, not under the grabber")
        }
    }
}
#endif
