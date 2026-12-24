#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// Where an overlay stands on a phone, with its clock and home indicator: a
/// drawer's words are clear of both while its surface reaches the screen's
/// edge, one from the top or the foot is as tall as what it holds, and a
/// sheet is one surface from top to bottom, what it holds at its top.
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

    /// What it holds is drawn whole, 24 in from the safe area on every side:
    /// a description over two lines and a block, whose foot was cut off.
    @MainActor func testATopOrBottomDrawerDrawsAllItHolds() async throws {
        let block: Match = { r, g, b in r < 20 && g > 100 && g < 140 && b < 20 }
        for side in [KozmosDrawerSide.top, .bottom] {
            let window = try await window(Color.red.ignoresSafeArea().overlay {
                KozmosDrawer(isPresented: .constant(true), side: side, title: "Manage venue layers",
                             description: "Review visibility, routing and publishing for this map.", bodyText: "Nine layers are drawn.") {
                    Color(red: 0, green: 120 / 255, blue: 0).frame(height: 40)
                }
            })
            defer { window.isHidden = true }
            let drawn = try pixels(window), whole = CGRect(origin: .zero, size: Self.screen)
            let surface = try XCTUnwrap(drawn.boundingBox(in: whole, where: surface), "\(side): no surface")
            let box = try XCTUnwrap(drawn.boundingBox(in: whole, where: block), "\(side): no block")
            let words = try XCTUnwrap(drawn.boundingBox(in: surface.insetBy(dx: 8, dy: side == .top ? 80 : 8), where: words), "\(side): no title")
            XCTAssertEqual(box.height, 40, accuracy: 0.7, "\(side): cut")
            XCTAssertEqual(surface.maxY - box.maxY, side == .top ? 24 : 24 + window.safeAreaInsets.bottom, accuracy: 1.5, "\(side): its foot")
            // 24, and the room above a capital in the title's 44 row.
            XCTAssertEqual(words.minY - surface.minY, (side == .top ? window.safeAreaInsets.top : 0) + 30, accuracy: 6, "\(side): its head")
        }
    }

    /// Up to 80 % of the room; longer than that it scrolls.
    @MainActor func testATopOrBottomDrawerStopsAtFourFifths() async throws {
        for side in [KozmosDrawerSide.top, .bottom] {
            let drawn = try await drawer(side, content: 2000)
            let room = Self.screen.height - drawn.safe.top - drawn.safe.bottom
            let edge = side == .top ? drawn.safe.top : drawn.safe.bottom
            XCTAssertEqual(drawn.surface.height, room * 0.8 + edge, accuracy: 3, "\(side)")
            // Its title at the top of that, not of 80 % of it again.
            XCTAssertEqual(drawn.words.minY - drawn.surface.minY, (side == .top ? drawn.safe.top : 0) + 30, accuracy: 8, "\(side): its head")
        }
    }

    /// The sheet is Kozmos's background all the way down, not only behind
    /// what it holds.
    @MainActor func testABottomSheetIsOneSurface() async throws {
        for scheme in [ColorScheme.light, .dark] {
            let drawn = try await sheet(scheme) { Text("Reception").padding() }
            let want = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground0, in: scheme)
            for y in stride(from: 40.0, to: Self.sheetHeight - 2, by: 40) {
                let c = drawn.color(at: CGPoint(x: 6, y: y))
                XCTAssertTrue(abs(Int(c.r) - Int(want.r)) <= 2 && abs(Int(c.g) - Int(want.g)) <= 2 && abs(Int(c.b) - Int(want.b)) <= 2,
                              "\(scheme), \(y) of \(Self.sheetHeight) down: \(c), not \(want)")
            }
        }
    }

    /// The sheet's room, at its middle.
    private static let sheetHeight = 437.0

    @MainActor private func sheet<V: View>(_ scheme: ColorScheme = .light, @ViewBuilder _ content: @escaping () -> V) async throws -> RenderedPixels {
        let window = try await window(Color.red.kozmosBottomSheet(isPresented: .constant(true), content: content), scheme)
        defer { window.isHidden = true }
        let deadline = Date().addingTimeInterval(5)
        while window.rootViewController?.presentedViewController == nil, Date() < deadline { try await Task.sleep(nanoseconds: 50_000_000) }
        let sheet = try XCTUnwrap(window.rootViewController?.presentedViewController?.view, "no sheet")
        // A window with no scene does not run the sheet's arrival: put it on
        // the screen by hand.
        window.addSubview(sheet)
        sheet.frame = CGRect(x: 0, y: 0, width: Self.screen.width, height: Self.sheetHeight)
        sheet.layoutIfNeeded()
        try await Task.sleep(nanoseconds: 300_000_000)
        return try pixels(sheet)
    }

    /// Short content is at the sheet's top, offered its whole width, as in
    /// React's and Compose's; it stood in the middle. Content that fills or
    /// scrolls still has the whole sheet.
    @MainActor func testWhatABottomSheetHoldsIsAtItsTop() async throws {
        let blue: Match = { r, g, b in r < 20 && g < 20 && b > 235 }
        let block = Color(.sRGB, red: 0, green: 0, blue: 1, opacity: 1)
        let width = Self.screen.width, height = Self.sheetHeight
        let whole = CGRect(x: 0, y: 0, width: width, height: height)
        let states: [(name: String, view: AnyView, want: CGRect)] = [
            ("a small block", AnyView(block.frame(width: 60, height: 40)), CGRect(x: 0, y: 0, width: 60, height: 40)),
            ("a row of the sheet's width", AnyView(block.frame(height: 40)), CGRect(x: 0, y: 0, width: width, height: 40)),
            ("a block its caller centres", AnyView(block.frame(width: 60, height: 40).frame(maxWidth: .infinity)),
             CGRect(x: width / 2 - 30, y: 0, width: 60, height: 40)),
            ("a fill", AnyView(block), whole),
            ("a scroll view", AnyView(ScrollView { block.frame(height: 2000) }), whole),
        ]
        for state in states {
            let drawn = try await sheet { state.view }
            let box = try XCTUnwrap(drawn.boundingBox(in: whole, where: blue), "\(state.name) is not drawn")
            for (edge, got, want) in [("start", box.minX, state.want.minX), ("top", box.minY, state.want.minY),
                                      ("end", box.maxX, state.want.maxX), ("foot", box.maxY, state.want.maxY)] {
                XCTAssertEqual(got, want, accuracy: 1, "\(state.name): its \(edge)")
            }
        }
    }
}
#endif
