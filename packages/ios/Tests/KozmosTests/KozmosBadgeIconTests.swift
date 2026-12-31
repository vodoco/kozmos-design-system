#if os(iOS)
import SwiftUI
import UIKit
import XCTest

@testable import Kozmos

/// All of a part's icon box, in the colour its host gives an icon: a glyph's
/// own shape does not say where its box is.
struct KozmosWholeIcon: View {
    @Environment(\.kozmosIconHostInk) private var ink
    var side: CGFloat = 16
    var body: some View { Rectangle().fill(ink ?? .red).frame(width: side, height: side) }
}

/// GAP-407: React's Badge `icon`.
final class KozmosBadgeIconTests: XCTestCase {
    @MainActor private func size(_ view: some View) -> CGSize {
        UIHostingController(rootView: view).sizeThatFits(in: CGSize(width: 390, height: 200))
    }

    /// As far from the round end as from the top and bottom, 4 before the
    /// words, in their colour.
    @MainActor func testItStandsInTheRoundEndBeforeTheWords() throws {
        let sizes: [(KozmosBadge.KozmosBadgeSize, CGFloat, CGFloat)] = [(.sm, 28, 12), (.default, 32, 16), (.lg, 36, 32)]
        let inks: [(KozmosBadge.KozmosBadgeVariant, Color)] = [
            (.default, KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle), (.secondary, KozmosInk.default),
            (.destructive, KozmosColors.primitivesColorsForeground1000), (.outline, KozmosInk.default), (.link, KozmosColors.primitivesColorsTheme600),
        ]
        for (size, height, padding) in sizes {
            for (variant, ink) in inks {
                for scheme in [ColorScheme.light, .dark] {
                    let name = "\(size) \(variant) \(scheme)"
                    let badge = KozmosBadge("New", variant: variant, size: size) { KozmosWholeIcon() }
                    let drawn = try DrawnPixels.draw(badge.environment(\.colorScheme, scheme))
                    let end = (height - 16) / 2
                    let want = try DrawnPixels.resolved(ink, in: scheme)
                    let icon = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 3, y: 3, width: end + 16 + 1 - 3, height: height - 6), where: DrawnPixels.matches(want)), name)
                    XCTAssertEqual(icon, CGRect(x: end, y: end, width: 16, height: 16), name)
                    // The line of an outline is inside the box, on the side of the words alone.
                    let edge: CGFloat = variant == .outline ? 1 : 0
                    let words = self.size(KozmosBadge("New", variant: variant, size: size)).width - 2 * (padding + edge)
                    XCTAssertEqual(drawn.size.width, end + 16 + 4 + words + padding + edge, accuracy: 0.6, name)
                    XCTAssertEqual(drawn.size.height, height, accuracy: 0.1, name)
                }
            }
        }
    }

    /// Whatever size it was asked for, as the web's CSS holds it.
    @MainActor func testAKozmosIconOfAnySizeIsSixteen() throws {
        for size in [KozmosBadge.KozmosBadgeSize.sm, .default, .lg, .icon] {
            let small = try DrawnPixels.draw(KozmosBadge("New", size: size) { KozmosIcon("clock", size: .sm) })
            let large = try DrawnPixels.draw(KozmosBadge("New", size: size) { KozmosIcon("clock", size: .lg) })
            XCTAssertEqual(large.largestDifference(from: small), 0, "\(size)")
        }
    }

    @MainActor func testAtItsIconSizeItIsDrawnInTheWordsPlaceAndNamedByThem() async throws {
        let badge = KozmosBadge("Verified", size: .icon) { KozmosWholeIcon() }
        XCTAssertEqual(size(badge), CGSize(width: 32, height: 32))
        let want = try DrawnPixels.resolved(KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle, in: .light)
        XCTAssertEqual(try DrawnPixels.draw(badge.environment(\.colorScheme, .light)).boundingBox(in: CGRect(x: 4, y: 4, width: 24, height: 24), where: DrawnPixels.matches(want)),
                       CGRect(x: 8, y: 8, width: 16, height: 16))
        try await inspectAccessibility(badge) { window in
            XCTAssertTrue(try accessibilityElement(named: "Verified", in: window).accessibilityTraits.contains(.image))
        }
    }

    @MainActor func testItIsDecorationBesideTheWords() async throws {
        try await inspectAccessibility(KozmosBadge("New", counter: "2", showCounter: true) { KozmosIcon("check", size: .sm) }) { window in
            XCTAssertEqual(accessibilityElements(window).compactMap(\.accessibilityLabel), ["New", "2"], describeAccessibility(window))
        }
    }

    /// Right to left it is at the other end.
    @MainActor func testItIsBeforeTheWordsInEitherDirection() throws {
        let want = try DrawnPixels.resolved(KozmosColors.componentsPrimaryButtonsThemedButtonForegroundContentIdle, in: .light)
        let drawn = try DrawnPixels.draw(KozmosBadge("New") { KozmosWholeIcon() }.environment(\.layoutDirection, .rightToLeft).environment(\.colorScheme, .light))
        let icon = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: drawn.size.width - 25, y: 3, width: 22, height: 26), where: DrawnPixels.matches(want)))
        XCTAssertEqual(icon, CGRect(x: drawn.size.width - 24, y: 8, width: 16, height: 16))
    }

    @MainActor func testWithNoneItIsAsItWas() throws {
        let plain = try DrawnPixels.draw(KozmosBadge("New"))
        XCTAssertEqual(try DrawnPixels.draw(KozmosBadge("New") { EmptyView() }).largestDifference(from: plain), 0, "an empty slot leaves no room")
    }
}
#endif
