import SwiftUI
import XCTest
@testable import Kozmos

/// Decision 245 (GAP-360) on SwiftUI: KozmosDialog's close is Drawer's, a
/// borderless 44 target with its glyph in Foreground/400, muted grey, and
/// `showsCloseButton: false` draws none.
///
/// Drawn without a window by `DrawnPixels`, in a 360 by 640 frame, as
/// KozmosDialogFullAndMediaTests draws, so these run in `swift test` on a Mac
/// as well as on the simulator.
final class KozmosDialogCloseTests: XCTestCase {
    private let window = CGSize(width: 360, height: 640)

    @MainActor private func draw<V: View>(_ dialog: V) throws -> DrawnPixels {
        try DrawnPixels.draw(
            dialog
                .frame(width: window.width, height: window.height)
                .environment(\.colorScheme, .light),
            scale: 2
        )
    }

    @MainActor private func surface(_ drawn: DrawnPixels) throws -> CGRect {
        let fill = try DrawnPixels.resolved(KozmosColors.semanticsSurface0, in: .light)
        return try XCTUnwrap(drawn.boundingBox(where: DrawnPixels.matches(fill)), "no surface drawn")
    }

    /// The close's 44 target, 24 inside the surface's top and end edges,
    /// no lower than the 24 of padding over the dialog's bottom edge.
    private func closeRegion(in dialog: CGRect) -> CGRect {
        CGRect(
            x: dialog.maxX - 24 - 44,
            y: dialog.minY + 24,
            width: 44,
            height: max(0, min(44, dialog.height - 48))
        )
    }

    @MainActor func testTheCloseIsDrawersMutedGreyGlyph() throws {
        let drawn = try draw(KozmosDialog(isPresented: .constant(true), title: "Route"))
        let dialog = try surface(drawn)
        let muted = try DrawnPixels.resolved(KozmosColors.primitivesColorsForeground400, in: .light)
        let glyph = try XCTUnwrap(drawn.darkest(in: closeRegion(in: dialog)), "no close drawn")
        for (read, token) in [(glyph.r, muted.r), (glyph.g, muted.g), (glyph.b, muted.b)] {
            XCTAssertEqual(Int(read), Int(token), accuracy: 12, "the glyph is Foreground/400: read \(glyph), token \(muted)")
        }
    }

    /// Over media, in the padding or bled, the close sits on the dialog's
    /// surface, a 44 circle with no edge: just inside the circle reads the
    /// surface, where #684 drew a Border/Subtle ring, and just outside it the
    /// media shows.
    @MainActor func testOverMediaTheCloseSitsOnTheSurfaceWithNoEdge() throws {
        // Plain, so a Mac draws no push-button bezel of its own under the
        // glyph, as iOS draws none: the circle is the dialog's, outside it.
        let drawn = try draw(
            KozmosDialog(isPresented: .constant(true), title: "Interested in Analytics?")
                .media { Color(red: 1, green: 0, blue: 0).frame(height: 80) }
                .buttonStyle(.plain)
        )
        let dialog = try surface(drawn)
        let fill = try DrawnPixels.resolved(KozmosColors.semanticsSurface0, in: .light)
        // The close is inscribed in the media's top end corner, both 24 in:
        // the media is round it toward the start and the bottom. The circle
        // is what is not media there.
        let region = closeRegion(in: dialog)
        let around = CGRect(x: region.minX - 6, y: region.minY, width: region.width + 6, height: region.height + 6)
        let circle = try XCTUnwrap(
            drawn.boundingBox(in: around) { r, g, b, a in !(a > 240 && r > 220 && g < 40 && b < 40) },
            "no close drawn over the media"
        )
        XCTAssertEqual(circle.width, 44, accuracy: 1.5, "the close is a 44 circle: \(circle)")
        XCTAssertEqual(circle.height, 44, accuracy: 1.5, "the close is a 44 circle: \(circle)")
        let centre = CGPoint(x: circle.midX, y: circle.midY)
        let radius = circle.width / 2
        // Four directions toward the start and the bottom, clear of the glyph:
        // 1.25 inside the circle reads the surface, where a 1 edge would read
        // Border/Subtle, and 1.5 outside it the media.
        for step in [3.0, 5, 7, 9] {
            let angle = step * .pi / 8
            func at(_ r: Double) -> CGPoint {
                CGPoint(x: centre.x + r * cos(angle), y: centre.y + r * sin(angle))
            }
            let inside = drawn.pixel(at: at(radius - 1.25))
            for (read, token) in [(inside.r, fill.r), (inside.g, fill.g), (inside.b, fill.b)] {
                XCTAssertEqual(Int(read), Int(token), accuracy: 8, "just inside the close's circle at \(at(radius - 1.25)) reads the surface, no edge: \(inside)")
            }
            let outside = drawn.pixel(at: at(radius + 1.5))
            XCTAssertTrue(outside.r > 220 && outside.g < 40 && outside.b < 40, "the media shows just outside the close at \(at(radius + 1.5)): \(outside)")
        }
    }

    @MainActor func testShowsCloseButtonFalseDrawsNoClose() throws {
        let drawn = try draw(KozmosDialog(isPresented: .constant(true), title: "Route", showsCloseButton: false))
        let dialog = try surface(drawn)
        let fill = try DrawnPixels.resolved(KozmosColors.semanticsSurface0, in: .light)
        let region = closeRegion(in: dialog)
        let painted = drawn.count(in: region) { r, g, b, a in
            !DrawnPixels.matches(fill)(r, g, b, a)
        }
        XCTAssertEqual(painted, 0, "nothing drawn where the close would be: \(painted) pixels in \(region) of \(dialog)")
    }
}
