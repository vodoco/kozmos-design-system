import SwiftUI
import XCTest
@testable import Kozmos

/// Decisions 251 and 253 (GAP-372) on SwiftUI: Drawer's and Dialog's close
/// draws Figma's close, Pointr's `x-close`, as `@kozmos-ds/icons` exports it
/// and React and Vue draw it: the 16 icon, its cross 6 to 18 on the 24 grid,
/// stroked 2 × 16 / 24 with round caps, so 8 + 1⅓, about 9.3 across, centred
/// in a 44 target. It was SF Symbols' `xmark` at 14 semibold, about 11
/// across, and then Pointr's `x`, 7 to 17, 8 across, until decision 253.
///
/// Drawn without a window by `DrawnPixels`, so these run in `swift test` on a
/// Mac as well as on the simulator. Plain, so a Mac draws no push-button bezel
/// of its own under the glyph, as iOS draws none.
final class KozmosModalCloseTests: XCTestCase {
    private let window = CGSize(width: 600, height: 640)

    @MainActor private func draw<V: View>(_ view: V) throws -> DrawnPixels {
        try DrawnPixels.draw(
            view
                .buttonStyle(.plain)
                .frame(width: window.width, height: window.height)
                .environment(\.colorScheme, .light),
            scale: 2
        )
    }

    /// The close's 44 target, 24 inside the surface's top and end edges, and
    /// the box of what is drawn in it that is not the surface: the glyph,
    /// counting a pixel at a quarter of the glyph's ink or more.
    @MainActor private func close(in drawn: DrawnPixels, _ name: String) throws -> (glyph: CGRect, target: CGRect) {
        let fill = try DrawnPixels.resolved(KozmosColors.semanticsSurface0, in: .light)
        let surface = try XCTUnwrap(drawn.boundingBox(where: DrawnPixels.matches(fill)), "\(name): no surface drawn")
        let target = CGRect(x: surface.maxX - 24 - 44, y: surface.minY + 24, width: 44, height: 44)
        let glyph = try XCTUnwrap(
            drawn.boundingBox(in: target) { r, g, b, a in !DrawnPixels.matches(fill, tolerance: 40)(r, g, b, a) },
            "\(name): no close drawn in \(target) of \(surface)"
        )
        return (glyph, target)
    }

    /// x-close's 16 icon across and tall: 12 of the grid's 24, and a stroke.
    static let across: CGFloat = 12 * 16 / 24 + 2 * 16 / 24

    /// The cross is about 9.3 across and 9.3 tall, x-close's and not `x`'s 8,
    /// centred in the 44 target, and muted grey, Foreground/400, as decision
    /// 245 made it.
    @MainActor private func assertXCloseAtSixteen(_ view: some View, _ name: String) throws {
        let drawn = try draw(view)
        let (glyph, target) = try close(in: drawn, name)
        print("Decision 253 iOS: \(name) cross \(glyph.width) by \(glyph.height)")
        XCTAssertEqual(glyph.width, Self.across, accuracy: 0.6, "\(name): the close's cross is x-close's 16 icon, about 9.3 across: \(glyph)")
        XCTAssertEqual(glyph.height, Self.across, accuracy: 0.6, "\(name): the close's cross is x-close's 16 icon, about 9.3 tall: \(glyph)")
        XCTAssertEqual(glyph.midX, target.midX, accuracy: 1.5, "\(name): the cross is not centred in its 44 target: \(glyph) in \(target)")
        XCTAssertEqual(glyph.midY, target.midY, accuracy: 1.5, "\(name): the cross is not centred in its 44 target: \(glyph) in \(target)")
        let muted = try DrawnPixels.resolved(KozmosColors.primitivesColorsForeground400, in: .light)
        let ink = try XCTUnwrap(drawn.darkest(in: target), "\(name): no close drawn")
        for (read, token) in [(ink.r, muted.r), (ink.g, muted.g), (ink.b, muted.b)] {
            XCTAssertEqual(Int(read), Int(token), accuracy: 12, "\(name): the cross is Foreground/400: read \(ink), token \(muted)")
        }
    }

    @MainActor func testTheFixedDrawersCloseIsXCloseAtSixteen() throws {
        try assertXCloseAtSixteen(KozmosDrawer(isPresented: .constant(true), title: "Filters"), "fixed drawer")
    }

    @MainActor func testTheInlineDrawersCloseIsXCloseAtSixteen() throws {
        try assertXCloseAtSixteen(
            KozmosDrawer(isPresented: .constant(true), placement: .inline, title: "Filters"),
            "inline drawer"
        )
    }

    @MainActor func testTheDialogsCloseIsXCloseAtSixteen() throws {
        try assertXCloseAtSixteen(KozmosDialog(isPresented: .constant(true), title: "Route"), "dialog")
    }
}
