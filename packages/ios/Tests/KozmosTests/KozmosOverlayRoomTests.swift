#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// Where an overlay stands on a phone, with its clock and home indicator: a
/// drawer's words are clear of both while its surface reaches the screen's
/// edge, one from the top or the foot is as tall as what it holds, and a
/// sheet is one surface from top to bottom.
final class KozmosOverlayRoomTests: XCTestCase {
    private static let screen = CGSize(width: 402, height: 874)
    private typealias Match = (UInt8, UInt8, UInt8) -> Bool
    /// The surface is white and its words near black; the page under the
    /// scrim is a red neither is mistaken for.
    private let surface: Match = { r, g, b in r > 250 && g > 250 && b > 250 }
    private let words: Match = { r, g, b in r < 70 && g < 70 && b < 80 }

    @MainActor private func window(_ view: some View, _ scheme: ColorScheme = .light) async throws -> UIWindow {
        let window = UIWindow(frame: CGRect(origin: .zero, size: Self.screen))
        window.overrideUserInterfaceStyle = scheme == .dark ? .dark : .light
        window.rootViewController = UIHostingController(rootView: view)
        window.makeKeyAndVisible()
        try await Task.sleep(nanoseconds: 400_000_000)
        try XCTSkipIf(window.safeAreaInsets.top < 20 || window.safeAreaInsets.bottom < 10, "this simulator has no safe area to test with")
        return window
    }

    private func pixels(_ view: UIView) throws -> RenderedPixels {
        let image = UIGraphicsImageRenderer(bounds: view.bounds).image { view.layer.render(in: $0.cgContext) }
        return try RenderedPixels(image, pointWidth: view.bounds.width)
    }

    @MainActor private func drawer(_ side: KozmosDrawerSide, content: CGFloat = 40) async throws -> (surface: CGRect, words: CGRect, safe: UIEdgeInsets) {
        let window = try await window(Color.red.ignoresSafeArea().overlay {
            KozmosDrawer(isPresented: .constant(true), side: side, title: "HHHH", showsCloseButton: false) { Color.white.frame(height: content) }
        })
        defer { window.isHidden = true }
        let drawn = try pixels(window), whole = CGRect(origin: .zero, size: Self.screen)
        return (try XCTUnwrap(drawn.boundingBox(in: whole, where: surface), "\(side): no surface"),
                try XCTUnwrap(drawn.boundingBox(in: whole, where: words), "\(side): no title"), window.safeAreaInsets)
    }

    /// The surface runs under the clock and past the home indicator; the
    /// title does not. Read inside the surface's 1 edge.
    @MainActor func testASideDrawersTitleIsClearOfTheClock() async throws {
        for side in [KozmosDrawerSide.left, .right] {
            let (surface, words, safe) = try await drawer(side)
            XCTAssertLessThan(surface.minY, 2, "\(side)")
            XCTAssertGreaterThan(surface.maxY, Self.screen.height - 2, "\(side)")
            XCTAssertGreaterThan(words.minY, safe.top + 20, "\(side): the title is under the clock")
        }
    }

    /// The header, 24 round it and what it holds, on the screen's edge.
    @MainActor func testATopOrBottomDrawerIsAsTallAsWhatItHolds() async throws {
        let top = try await drawer(.top)
        XCTAssertLessThan(top.surface.minY, 2, "it floats below the top edge")
        XCTAssertGreaterThan(top.words.minY, top.safe.top + 20)
        XCTAssertLessThan(top.surface.maxY, top.safe.top + 200, "mostly empty: \(top.surface)")
        let bottom = try await drawer(.bottom)
        XCTAssertGreaterThan(bottom.surface.maxY, Self.screen.height - 2, "it floats above the foot")
        XCTAssertGreaterThan(bottom.surface.minY, Self.screen.height - bottom.safe.bottom - 200, "mostly empty: \(bottom.surface)")
    }

    /// Up to 80 % of the room; longer than that it scrolls.
    @MainActor func testATopOrBottomDrawerStopsAtFourFifths() async throws {
        for side in [KozmosDrawerSide.top, .bottom] {
            let drawn = try await drawer(side, content: 2000)
            let room = Self.screen.height - drawn.safe.top - drawn.safe.bottom
            let edge = side == .top ? drawn.safe.top : drawn.safe.bottom
            XCTAssertEqual(drawn.surface.height, room * 0.8 + edge, accuracy: 3, "\(side)")
        }
    }

    /// The sheet is Kozmos's background all the way down, not only behind
    /// what it holds.
    @MainActor func testABottomSheetIsOneSurface() async throws {
        for scheme in [ColorScheme.light, .dark] {
            let window = try await window(Color.red.kozmosBottomSheet(isPresented: .constant(true)) { Text("Reception").padding() }, scheme)
            defer { window.isHidden = true }
            let deadline = Date().addingTimeInterval(5)
            while window.rootViewController?.presentedViewController == nil, Date() < deadline { try await Task.sleep(nanoseconds: 50_000_000) }
            let sheet = try XCTUnwrap(window.rootViewController?.presentedViewController?.view, "no sheet")
            // A window with no scene does not run the sheet's arrival: put it on
            // the screen by hand, with the room of a sheet at the middle.
            window.addSubview(sheet)
            sheet.frame = CGRect(x: 0, y: 0, width: Self.screen.width, height: 437)
            sheet.layoutIfNeeded()
            try await Task.sleep(nanoseconds: 300_000_000)
            let drawn = try pixels(sheet), want = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground0, in: scheme)
            for y in stride(from: 40.0, to: sheet.bounds.height - 2, by: 40) {
                let c = drawn.color(at: CGPoint(x: 6, y: y))
                XCTAssertTrue(abs(Int(c.r) - Int(want.r)) <= 2 && abs(Int(c.g) - Int(want.g)) <= 2 && abs(Int(c.b) - Int(want.b)) <= 2,
                              "\(scheme), \(y) of \(sheet.bounds.height) down: \(c), not \(want)")
            }
        }
    }
}
#endif
