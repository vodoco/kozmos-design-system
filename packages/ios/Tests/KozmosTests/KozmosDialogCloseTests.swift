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

    /// The close's 44 target, 8 inside the surface's top and end edges
    /// (decision 313), no lower than the 16 of padding over the bottom one.
    private func closeRegion(in dialog: CGRect) -> CGRect {
        CGRect(
            x: dialog.maxX - 8 - 44,
            y: dialog.minY + 8,
            width: 44,
            height: max(0, min(44, dialog.height - 24))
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
        let drawn = try draw(
            KozmosDialog(isPresented: .constant(true), title: "Interested in Analytics?")
                .media { Color(red: 1, green: 0, blue: 0).frame(height: 80) }
        )
        let dialog = try surface(drawn)
        let fill = try DrawnPixels.resolved(KozmosColors.semanticsSurface0, in: .light)
        // The close is in the dialog's corner and the media 16 in, so it lies
        // half over the media's top end corner, on the surface there: a 44
        // square of 16 corners, read where the media is round it, toward the
        // start and the bottom.
        let close = closeRegion(in: dialog)
        func at(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: close.minX + x, y: close.minY + y) }
        // Its start side, its foot and the corner between them, where a 16
        // corner's curve is 4.7 in along the diagonal: 1.25 inside reads the
        // surface, where a 1 edge would read Border/Subtle, and 1.5 outside
        // the media.
        let curve = 16 * (1 - 0.5.squareRoot())
        for (inside, outside) in [
            (at(1.25, 22), at(-1.5, 22)), (at(20, 44 - 1.25), at(20, 44 + 1.5)),
            (at(curve + 1.25, 44 - curve - 1.25), at(curve - 1.5, 44 - curve + 1.5)),
        ] {
            let on = drawn.pixel(at: inside)
            for (read, token) in [(on.r, fill.r), (on.g, fill.g), (on.b, fill.b)] {
                XCTAssertEqual(Int(read), Int(token), accuracy: 8, "just inside the close at \(inside) reads the surface, no edge: \(on)")
            }
            let off = drawn.pixel(at: outside)
            XCTAssertTrue(off.r > 220 && off.g < 40 && off.b < 40, "the media shows just outside the close at \(outside): \(off)")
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
