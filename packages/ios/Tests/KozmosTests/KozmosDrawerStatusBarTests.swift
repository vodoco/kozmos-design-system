#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// Decision 341: a side drawer starts 16 under the status bar, where the tall
/// bottom sheet stops, so the bar stays on one colour, the page's under the
/// scrim. It ran up behind the clock, half the bar on it and half beside it.
final class KozmosDrawerStatusBarTests: XCTestCase {
    private static let screen = CGSize(width: 402, height: 780)
    private static let bar: CGFloat = 62

    private struct Drawn {
        let pixels: RenderedPixels
        /// The drawer's white surface, from its first row to its last.
        let surface: CGRect
    }

    /// The drawer as drawn on a screen that keeps `top` clear for its clock
    /// and 34 for its home indicator.
    @MainActor private func draw(_ side: KozmosDrawerSide, top: CGFloat, _ direction: LayoutDirection = .leftToRight) async throws -> Drawn {
        let window = UIWindow(frame: CGRect(origin: .zero, size: Self.screen))
        window.overrideUserInterfaceStyle = .light
        let host = UIHostingController(rootView: Color.red.ignoresSafeArea().overlay {
            KozmosDrawer(isPresented: .constant(true), side: side, title: "Filters") { Color.clear.frame(height: 40) }
        }.environment(\.layoutDirection, direction))
        window.rootViewController = host
        window.makeKeyAndVisible()
        defer { window.isHidden = true }
        // In place of what the simulator's own phone keeps clear.
        let own = window.safeAreaInsets
        host.additionalSafeAreaInsets = UIEdgeInsets(top: top - own.top, left: 0, bottom: 34 - own.bottom, right: 0)
        XCTAssertEqual(host.view.safeAreaInsets.top, top, "the screen's own top")
        try await Task.sleep(nanoseconds: 300_000_000)
        let image = UIGraphicsImageRenderer(bounds: window.bounds).image { window.layer.render(in: $0.cgContext) }
        let attachment = XCTAttachment(image: image)
        attachment.name = "drawer-\(side)-\(direction)-\(Int(top))"
        attachment.lifetime = .keepAlways
        add(attachment)
        let pixels = try RenderedPixels(image, pointWidth: Self.screen.width)
        let surface = try XCTUnwrap(pixels.boundingBox(in: CGRect(origin: .zero, size: Self.screen)) { $0 > 250 && $1 > 250 && $2 > 250 }, "\(side): no drawer")
        return Drawn(pixels: pixels, surface: surface)
    }

    @MainActor func testASideDrawerStartsSixteenUnderTheStatusBarAndRunsToTheFoot() async throws {
        for side in [KozmosDrawerSide.left, .right] {
            for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                let what = "\(side), \(direction)"
                let drawn = try await draw(side, top: Self.bar, direction)
                // Its line is the first of it, 1 over the white.
                XCTAssertEqual(drawn.surface.minY, Self.bar + 16 + 1, accuracy: 0.5, what)
                XCTAssertEqual(drawn.surface.maxY, Self.screen.height, accuracy: 0.5, "\(what): under the home indicator too")
                // The bar is on one colour from side to side.
                let across = stride(from: CGFloat(2), to: Self.screen.width, by: 8).map { drawn.pixels.color(at: CGPoint(x: $0, y: Self.bar / 2)) }
                XCTAssertEqual(Set(across.map { "\($0.r) \($0.g) \($0.b)" }).count, 1, "\(what): the status bar's row has more than one colour")
            }
        }
    }

    /// Its top faces the page now: it has the line there, and none on the
    /// screen's own edge.
    @MainActor func testItsTopHasTheLineAndTheScreensEdgeHasNone() async throws {
        let line = DrawnPixels.matches(try DrawnPixels.resolved(KozmosColors.semanticsBorderSubtle, in: .light), tolerance: 6)
        for (side, atTheRight) in [(KozmosDrawerSide.right, true), (.left, false)] {
            let drawn = try await draw(side, top: Self.bar)
            let half = 0.5 / drawn.pixels.scale
            for x in stride(from: drawn.surface.minX + 40, to: drawn.surface.maxX - 40, by: 20) {
                let c = drawn.pixels.color(at: CGPoint(x: x, y: Self.bar + 16 + half))
                XCTAssertTrue(line(c.r, c.g, c.b, 255), "\(side): no line at the top, \(x) across: \(c)")
            }
            let edge = atTheRight ? Self.screen.width - half : half
            for y in [Self.bar + 16 + 4, Self.bar + 16 + 20, 400] {
                let c = drawn.pixels.color(at: CGPoint(x: edge, y: y))
                XCTAssertTrue(c.r > 250 && c.g > 250 && c.b > 250, "\(side): a line on the screen's own edge, \(y) down: \(c)")
            }
        }
    }

    /// Its words and its close stand from that line as they do from the
    /// screen's edge.
    @MainActor func testItsCloseStandsAsFarFromTheLineAsFromTheScreensEdge() async throws {
        func close(_ drawn: Drawn) throws -> CGFloat {
            let corner = CGRect(x: Self.screen.width - 50, y: drawn.surface.minY, width: 46, height: 60)
            return try XCTUnwrap(drawn.pixels.boundingBox(in: corner) { $0 < 200 && $1 < 200 && $2 < 200 }, "no close").midY - drawn.surface.minY
        }
        let under = try close(try await draw(.right, top: Self.bar))
        let full = try close(try await draw(.right, top: 0))
        XCTAssertEqual(under, full, accuracy: 0.5)
    }

    /// With nothing at the top to keep clear, a phone on its side, it is as
    /// tall as the screen; a top drawer runs to the screen's edge, as it did.
    @MainActor func testWithNoBarItIsAsTallAsItWas() async throws {
        for side in [KozmosDrawerSide.left, .right] {
            let drawn = try await draw(side, top: 0)
            XCTAssertEqual(drawn.surface.minY, 0, accuracy: 0.5, "\(side)")
            XCTAssertEqual(drawn.surface.maxY, Self.screen.height, accuracy: 0.5, "\(side)")
        }
        let top = try await draw(.top, top: Self.bar)
        XCTAssertEqual(top.surface.minY, 0, accuracy: 0.5)
    }
}
#endif
