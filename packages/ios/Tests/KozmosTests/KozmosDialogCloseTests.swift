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
