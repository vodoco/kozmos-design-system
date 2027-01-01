#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// The docked sheet and the room it has to spare: fitted, it is as tall as
/// what it holds, a scrolling part included; at a detent taller than its
/// content, the content is at its top. And neither it nor the side panel
/// draws what it holds past its own shape.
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

    /// Plain content, in no scroll view, that is taller than the panel and
    /// runs up under its top edge. The web's panel hides its overflow. What
    /// is cut takes no touch either: `KozmosMapShellPanelTouchTests`.
    @MainActor func testWhatIsTallerThanThePanelIsCutToItsShape() async throws {
        for (name, size, sizeClass) in [("side panel", CGSize(width: 1000, height: 700), UserInterfaceSizeClass.regular), ("sheet", phone, .compact)] {
            for surface in [KozmosSurfaceStyle.solid, .glass] {
                let shell = KozmosAdaptiveMapShell(
                    panelDetent: .constant(.medium), panelDetents: [.medium], panelSurface: surface,
                    panelPresentation: name == "sheet" ? .auto : .side, map: { Color.green },
                    panel: { Self.magenta.frame(height: 2000).padding(.top, -16) })
                    .environment(\.horizontalSizeClass, sizeClass).environment(\.colorScheme, .light)
                    .frame(width: size.width, height: size.height).ignoresSafeArea()
                let window = UIWindow(frame: CGRect(origin: .zero, size: size))
                window.rootViewController = UIHostingController(rootView: shell)
                window.makeKeyAndVisible()
                defer { window.isHidden = true }
                for _ in 0..<10 { try await Task.sleep(nanoseconds: 30_000_000) }
                let pixels = try RenderedPixels(UIGraphicsImageRenderer(bounds: window.bounds).image { window.layer.render(in: $0.cgContext) },
                                                pointWidth: size.width)
                let what = "\(name), \(surface)"
                let box = try XCTUnwrap(pixels.boundingBox(in: window.bounds, where: Self.isMagenta), "\(what): no content")
                for x in [box.minX + 2, box.maxX - 2] {
                    let corner = pixels.color(at: CGPoint(x: x, y: box.minY + 2))
                    XCTAssertFalse(Self.isMagenta(corner.r, corner.g, corner.b), "\(what): it covers the panel's corner at \(x)")
                }
                guard name == "side panel" else { continue }
                XCTAssertLessThanOrEqual(box.maxY, size.height - 16, "\(what): it is drawn over the map under the panel")
                // The panel's shadow is on the map still.
                let under = CGPoint(x: box.midX, y: box.maxY + 4), map = pixels.color(at: CGPoint(x: size.width - 40, y: size.height / 2))
                XCTAssertLessThan(Int(pixels.color(at: under).g), Int(map.g) - 3, "\(what): no shadow under it")
            }
        }
    }
}
#endif
