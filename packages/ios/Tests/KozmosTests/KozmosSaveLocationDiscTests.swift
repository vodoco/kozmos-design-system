import SwiftUI
import XCTest
@testable import Kozmos

/// A saved place's disc is the background, or the theme fill once saved, in
/// one point of the subtle border round it either way (decision 295), as
/// React's ring is: the disc is 48 and the ring outside it. The ring was
/// foreground/900 at 8 %, which no theme names, half of it on the disc.
///
/// Drawn without a window by `DrawnPixels`, so it runs in `swift test` on a
/// Mac as well as on the simulator.
final class KozmosSaveLocationDiscTests: XCTestCase {
    typealias Pixel = (r: UInt8, g: UInt8, b: UInt8, a: UInt8)

    private static func hex(_ p: Pixel) -> String { String(format: "#%02X%02X%02X", p.r, p.g, p.b) }

    @MainActor private func drawn(_ color: Color, dark: Bool) throws -> Pixel {
        try DrawnPixels.draw(color.frame(width: 4, height: 4).environment(\.colorScheme, dark ? .dark : .light))
            .pixel(at: CGPoint(x: 2, y: 2))
    }

    private static func near(_ a: Pixel, _ b: Pixel, by most: Int) -> Bool {
        abs(Int(a.r) - Int(b.r)) <= most && abs(Int(a.g) - Int(b.g)) <= most && abs(Int(a.b) - Int(b.b)) <= most
    }

    @MainActor func testTheDiscIsItsRolesInTheSubtleRing() throws {
        for dark in [false, true] {
            for saved in [false, true] {
                let at = "\(dark ? "dark" : "light"), saved \(saved)"
                let pixels = try DrawnPixels.draw(
                    KozmosSaveLocationCard(title: "Gate 12", description: "Terminal 2", isSaved: saved)
                        .frame(width: 320)
                        .environment(\.colorScheme, dark ? .dark : .light)
                )
                let ring = try drawn(KozmosColors.semanticsBorderSubtle, dark: dark)
                let fill = try drawn(saved ? KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle : KozmosColors.primitivesColorsBackground0, dark: dark)
                let card = try drawn(KozmosColors.primitivesColorsBackground0, dark: dark)
                // The disc is the card's padding, 16 inside its 1 edge, in and down.
                let disc = CGRect(x: 17, y: 17, width: 48, height: 48)
                // The card's shadow falls inside it too, from what it holds:
                // up to 17 a channel on the card and the disc, none on the
                // ring, which is drawn last. The ring is 46 and more from both.
                func read(_ point: CGPoint, _ want: Pixel, _ what: String, by most: Int = 20) {
                    let got = pixels.pixel(at: point)
                    XCTAssertTrue(Self.near(got, want, by: most), "\(at): \(Self.hex(got)) at \(point), not \(what), \(Self.hex(want))")
                }
                for (dx, dy) in [(-1, 0), (1, 0), (0, -1), (0, 1)] as [(CGFloat, CGFloat)] {
                    func point(_ fromCentre: CGFloat) -> CGPoint { CGPoint(x: disc.midX + dx * fromCentre, y: disc.midY + dy * fromCentre) }
                    // Clear of the curve: a pixel beside the axis is drawn whole.
                    read(point(25.75), card, "the card")
                    read(point(24.75), ring, "the subtle ring", by: 4)
                    read(point(24.25), ring, "the subtle ring", by: 4)
                    read(point(23.25), fill, "the disc's fill")
                }
            }
        }
    }
}
