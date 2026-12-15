#if os(macOS)
import AppKit
import SwiftUI
import XCTest
@testable import Kozmos

/// A Kozmos button draws no system bezel on a Mac. A Button with no style
/// takes SwiftUI's automatic one, which is borderless on iOS and AppKit's
/// bordered push button on macOS and Mac-idiom Catalyst: a grey box with
/// padding of its own round the part, making it bigger. Every ghost,
/// outline, link and glass Button and IconButton took it until 15 Dec 2026,
/// so TourStep's close sat in a grey box in the card's corner.
///
/// Drawn in a window, as an app draws them, where AppKit draws its own
/// controls; `ImageRenderer` draws some of them differently and some not at
/// all. Each part is on white with 20 round it, and must be its own size
/// there, with nothing drawn in it but its mark or words, and the outline's
/// edge, in their own colours.
final class KozmosButtonMacBezelTests: XCTestCase {
    private static let margin: CGFloat = 20

    /// The part in a window on white, `margin` round it: what is drawn, in
    /// points, and the part's own frame in it.
    @MainActor private func host<V: View>(_ part: V) async throws -> (DrawnPixels, CGRect) {
        let hosting = NSHostingView(rootView: part
            .padding(Self.margin)
            .background(Color.white)
            .environment(\.colorScheme, .light))
        hosting.frame = CGRect(origin: .zero, size: hosting.fittingSize)
        let window = NSWindow(contentRect: hosting.frame, styleMask: [.borderless], backing: .buffered, defer: false)
        // AppKit draws its controls by the window's appearance, which follows
        // the Mac's own light or dark: pinned, so the drawing is the same at night.
        window.appearance = NSAppearance(named: .aqua)
        window.isReleasedWhenClosed = false
        window.contentView = hosting
        window.orderFront(nil)
        defer { window.close() }
        for _ in 0..<4 {
            hosting.layoutSubtreeIfNeeded()
            try await Task.sleep(nanoseconds: 50_000_000)
        }
        let rep = try XCTUnwrap(hosting.bitmapImageRepForCachingDisplay(in: hosting.bounds))
        hosting.cacheDisplay(in: hosting.bounds, to: rep)
        let drawn = try DrawnPixels(try XCTUnwrap(rep.cgImage), scale: CGFloat(rep.pixelsWide) / hosting.bounds.width)
        return (drawn, hosting.bounds.insetBy(dx: Self.margin, dy: Self.margin))
    }

    private static let white: (r: UInt8, g: UInt8, b: UInt8, a: UInt8) = (255, 255, 255, 255)

    /// Where an IconButton's circle and a Button's rounded rectangle draw
    /// their edge, in the part's frame.
    private static let onTheCircle: (CGRect, CGPoint) -> Bool = { frame, p in
        let distance = frame.width / 2 - hypot(p.x - frame.midX, p.y - frame.midY)
        return distance > -1 && distance < 2.5
    }
    private static let onTheRoundedRectangle: (CGRect, CGPoint) -> Bool = { frame, p in
        let radius = KozmosDimensions.semanticsRadiusControl
        let across = p.x < frame.minX + radius || p.x > frame.maxX - radius
        let down = p.y < frame.minY + radius || p.y > frame.maxY - radius
        // In a corner, how far inside the arc; elsewhere, inside the nearest side.
        let distance = across && down
            ? radius - hypot(p.x - min(max(p.x, frame.minX + radius), frame.maxX - radius),
                             p.y - min(max(p.y, frame.minY + radius), frame.maxY - radius))
            : min(p.x - frame.minX, frame.maxX - p.x, p.y - frame.minY, frame.maxY - p.y)
        return distance > -1 && distance < 2.5
    }

    /// What is wrong with a part drawn in a window: its size, and anything in
    /// it but its ink, and its edge where `onEdge` says its outline is.
    @MainActor private func problems<V: View>(_ name: String, _ part: V, size want: CGSize?, height: CGFloat,
                                              edge: Color? = nil,
                                              onEdge: (CGRect, CGPoint) -> Bool = KozmosButtonMacBezelTests.onTheRoundedRectangle) async throws -> [String] {
        let (drawn, frame) = try await host(part)
        var found: [String] = []
        if let want, frame.size != want {
            found.append("\(name) is \(frame.width) by \(frame.height), not its own \(want.width) by \(want.height)")
        }
        if frame.height != height {
            found.append("\(name) is \(frame.height) tall, not its own \(height)")
        }
        let ink = try DrawnPixels.resolved(KozmosColors.componentsSecondaryButtonsThemedButtonForegroundContentIdle, in: .light)
        var inside = drawn.strays(in: frame, ground: Self.white, inks: [ink])
        if let edge {
            // What is not ink may be the outline's edge, where its outline is.
            let edgeColour = try DrawnPixels.resolved(edge, in: .light)
            let notEdge = Set(drawn.strays(in: frame, ground: Self.white, inks: [ink, edgeColour]).map { "\($0.point)" })
            inside = inside.filter { !onEdge(frame, $0.point) || notEdge.contains("\($0.point)") }
        }
        if !inside.isEmpty {
            let first = inside[0]
            found.append(String(format: "%@ draws %d pixels that are not its own, first #%02X%02X%02X at %.1f,%.1f",
                                name, inside.count, first.colour.r, first.colour.g, first.colour.b, first.point.x, first.point.y))
        }
        return found
    }

    @MainActor func testGhostOutlineAndLinkIconButtonsDrawNoBezelOnAMac() async throws {
        var found: [String] = []
        let side = CGSize(width: 44, height: 44)
        found += try await problems("a ghost IconButton", KozmosIconButton(iconName: "plus", variant: .ghost, action: {}),
                                    size: side, height: 44)
        found += try await problems("a link IconButton", KozmosIconButton(iconName: "plus", variant: .link, action: {}),
                                    size: side, height: 44)
        found += try await problems("an outline IconButton", KozmosIconButton(iconName: "plus", variant: .outline, action: {}),
                                    size: side, height: 44, edge: KozmosColors.primitivesColorsForeground300,
                                    onEdge: Self.onTheCircle)
        found += try await problems("a close IconButton", KozmosIconButton(closeMarkSize: 16, variant: .ghost, action: {}),
                                    size: side, height: 44)
        XCTAssertTrue(found.isEmpty, found.joined(separator: "\n"))
    }

    @MainActor func testGhostOutlineAndLinkButtonsDrawNoBezelOnAMac() async throws {
        var found: [String] = []
        found += try await problems("a ghost Button", KozmosButton("Skip", variant: .ghost, action: {}), size: nil, height: 44)
        found += try await problems("a link Button", KozmosButton("Skip", variant: .link, action: {}), size: nil, height: 44)
        found += try await problems("an outline Button", KozmosButton("Skip", variant: .outline, action: {}), size: nil, height: 44,
                                    edge: KozmosColors.primitivesColorsForeground300)
        found += try await problems("a ghost Button with an icon",
                                    KozmosButton("Share", variant: .ghost, leadingIconName: "share-07", action: {}),
                                    size: nil, height: 44)
        XCTAssertTrue(found.isEmpty, found.joined(separator: "\n"))
    }

    /// The same Button's width with and without a style round it: a bezel
    /// adds its own padding, so the part is its own width only when it sets
    /// its style itself.
    @MainActor func testAButtonIsItsOwnWidthWhateverStyleIsSetRoundIt() async throws {
        let own = try await host(KozmosButton("Skip", variant: .ghost, action: {})).1
        let underPlain = try await host(KozmosButton("Skip", variant: .ghost, action: {}).buttonStyle(.plain)).1
        let underBordered = try await host(KozmosButton("Skip", variant: .ghost, action: {}).buttonStyle(.bordered)).1
        XCTAssertEqual(own.size, underPlain.size, "a ghost Button's size under the plain style")
        XCTAssertEqual(own.size, underBordered.size, "a ghost Button's size under the bordered style: it keeps its own")
    }
}
#endif
