import XCTest
import SwiftUI
@testable import Kozmos

/// The names `KozmosIcon` draws, each Kozmos's own artwork, the one React
/// draws from `@kozmos-ds/icons` (decision 299): Pointr's outline, its
/// wayfinding artwork or a solid mark. A name it does not know draws nothing.
///
/// Drawn without a window by `DrawnPixels`, so these run in `swift test` on a
/// Mac as well as on a simulator.
final class KozmosIconTests: XCTestCase {
    @MainActor func testNavigationPointerUsesTheUnfilledNortheastPointrOutline() throws {
        XCTAssertNotNil(KozmosPointrGlyph.named("navigation-pointer-01"))
        let size = KozmosIconSize.xl.pointSize
        let drawn = try DrawnPixels.draw(KozmosIcon("navigation-pointer-01", size: .xl), scale: 3)
        XCTAssertTrue(drawn.isDrawn(at: onTheGrid(20.5, 3.5, size: size)))
        XCTAssertFalse(drawn.isDrawn(at: onTheGrid(16, 8, size: size)), "Pointer interior must remain unfilled")
        let rtl = try DrawnPixels.draw(KozmosIcon("navigation-pointer-01", size: .xl).environment(\.layoutDirection, .rightToLeft), scale: 3)
        XCTAssertEqual(drawn.largestDifference(from: rtl), 0, "Go is a location pointer, not a logical forward arrow")
    }
    /// A point on Pointr's 24 grid, at an icon's size.
    private func onTheGrid(_ x: CGFloat, _ y: CGFloat, size: CGFloat) -> CGPoint {
        CGPoint(x: x * size / 24, y: y * size / 24)
    }

    /// bluetooth-off, which the map status pill's No Bluetooth draws, is
    /// Pointr's outline: its strike runs corner
    /// to corner and its B stands on the middle line.
    @MainActor func testBluetoothOffIsPointrsOutline() throws {
        let size = KozmosIconSize.xl.pointSize
        let drawn = try DrawnPixels.draw(KozmosIcon("bluetooth-off", size: .xl, color: .destructive), scale: 3)

        // The destructive colour, the danger role (decision 256).
        let danger = try DrawnPixels.resolved(KozmosColors.semanticsEmotionDangerText, in: .light)
        let isInk = DrawnPixels.matches(danger, tolerance: 12)
        // M21 21L3 3, the strike; and the B's spine, M12 7V2 and 12 12V22.
        for (x, y) in [(5.0, 5.0), (19.0, 19.0), (12.0, 4.0), (12.0, 20.0)] {
            let point = onTheGrid(x, y, size: size)
            let pixel = drawn.pixel(at: point)
            XCTAssertTrue(isInk(pixel.r, pixel.g, pixel.b, pixel.a),
                          "(\(x), \(y)) on the grid is not inked in the destructive colour: \(pixel)")
        }
        // Clear of every line by more than its half-width.
        for (x, y) in [(20.0, 4.0), (4.0, 20.0)] {
            XCTAssertFalse(drawn.isDrawn(at: onTheGrid(x, y, size: size)), "(\(x), \(y)) on the grid is drawn on")
        }
    }

    /// The warning colour (GAP-531) is the alert emotion's text, light and
    /// dark, and no other colour's place in the type moved for it.
    @MainActor func testTheWarningColourIsTheAlertInk() throws {
        for scheme in [ColorScheme.light, .dark] {
            let ink = DrawnPixels.matches(try DrawnPixels.resolved(KozmosColors.semanticsEmotionAlertText, in: scheme), tolerance: 2)
            let drawn = try DrawnPixels.draw(KozmosIcon("alert-triangle", size: .xl, color: .warning)
                .environment(\.colorScheme, scheme), scale: 3)
            XCTAssertNotNil(drawn.boundingBox(where: ink), "\(scheme): no pixel is the alert ink")
            // Every whole pixel of the mark is that ink.
            XCTAssertNil(drawn.boundingBox { r, g, b, a in a == 255 && !ink(r, g, b, a) }, "\(scheme): another ink is drawn")
        }
    }

    /// Pointr's outlines are stroked at 2 on the 24 grid, so a line is
    /// 2 × size / 24 across at any size, as React draws it: 2.67 at 32.
    @MainActor func testBluetoothOffIsStrokedAtTwoOnTheGridAtAnySize() throws {
        let size = KozmosIconSize.xl.pointSize
        let drawn = try DrawnPixels.draw(KozmosIcon("bluetooth-off", size: .xl, color: .destructive), scale: 3)
        // Across the spine, x = 12, at y = 19 on the grid, from 10.5 to 13.5:
        // clear of the strike (at 19) and of the B's lower arm (at 15.6).
        let row = CGRect(x: onTheGrid(10.5, 19, size: size).x, y: onTheGrid(0, 19, size: size).y,
                         width: 3 * size / 24, height: 1 / drawn.scale)
        let spine = try XCTUnwrap(drawn.boundingBox(in: row, where: { _, _, _, a in a > 128 }), "no spine was drawn")
        XCTAssertEqual(spine.width, 2 * size / 24, accuracy: 0.5, "the spine is \(spine.width) across at \(size)")
    }

    /// Pointr's entry, exit and diagonal arrows stay names a product can
    /// draw, each Pointr's own outline, though no direction draws them now.
    @MainActor func testPointrsEntryExitAndDiagonalArrowsStayIconsByName() throws {
        for name in ["log-in-01", "log-out-01", "arrow-up-right", "arrow-down-right"] {
            XCTAssertNotNil(KozmosPointrGlyph.named(name), "\(name) is not drawn from Pointr's outline")
            let drawn = try DrawnPixels.draw(KozmosIcon(name, size: .xl), scale: 3)
            XCTAssertNotNil(drawn.boundingBox(where: { _, _, _, a in a > 128 }), "\(name) draws nothing")
        }
    }

    /// A name nobody knows draws nothing and takes no room, as the web's
    /// `Icon` returns nothing for one: a row with one in it is the row without
    /// it, and `KozmosIcon.image` is clear all through. It was the system's
    /// question mark.
    @MainActor func testAnUnknownNameDrawsNothingAndTakesNoRoom() throws {
        func row(_ name: String?) throws -> DrawnPixels {
            try DrawnPixels.draw(HStack(spacing: 8) {
                Rectangle().frame(width: 10, height: 10)
                if let name { KozmosIcon(name, size: .xl, accessibilityLabel: "Lift") }
                Rectangle().frame(width: 10, height: 10)
            }, scale: 3)
        }
        let without = try row(nil), known = try row("check"), unknown = try row("no-such-kozmos-name")
        XCTAssertEqual(without.width, 28 * 3)
        XCTAssertEqual(known.width, (28 + 32 + 8) * 3, "a known name takes no room, so this proves nothing")
        XCTAssertEqual([unknown.width, unknown.height], [without.width, without.height], "an unknown name takes room")
        XCTAssertEqual(unknown.largestDifference(from: without), 0, "an unknown name draws a mark")

        for (name, draws) in [("check", true), ("no-such-kozmos-name", false)] {
            let image = try DrawnPixels.draw(KozmosIcon.image(name, size: .lg).frame(width: 24, height: 24).background(Color.white), scale: 3)
            XCTAssertEqual(image.boundingBox(where: { r, _, _, _ in r < 128 }) != nil, draws, "KozmosIcon.image(\"\(name)\")")
        }
    }

    /// One glyph of the wayfinding artwork, as navigation-glyphs.json lists it.
    struct WayfindingGlyph: Decodable {
        let name: String
        let kind: String
        let paint: String
        /// False for a glyph no name draws: decision 237's walk cycle and
        /// wheelchair, drawn only by the route rail.
        let byName: Bool?
    }

    /// The wayfinding artwork's source, found by walking up from this file to
    /// the repository: `@kozmos-ds/icons` exports each glyph under `name`, and
    /// the Compose suite reads the same file.
    static func wayfindingGlyphs() throws -> [WayfindingGlyph] {
        struct Source: Decodable { let glyphs: [WayfindingGlyph] }
        var directory = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
        var found: URL?
        while directory.path != "/" {
            let candidate = directory.appendingPathComponent("packages/icons/src/owned/navigation-glyphs.json")
            if FileManager.default.fileExists(atPath: candidate.path) {
                found = candidate
                break
            }
            directory.deleteLastPathComponent()
        }
        let source = try XCTUnwrap(found, "no navigation-glyphs.json above \(#filePath)")
        return try JSONDecoder().decode(Source.self, from: Data(contentsOf: source)).glyphs
            .filter { $0.byName != false }
    }

    /// The name a glyph is drawn by: its export name in kebab case,
    /// ElevatorUpAndDown as elevator-up-and-down.
    static func iconName(_ exportName: String) -> String {
        var name = ""
        for (index, character) in exportName.enumerated() {
            if character.isUppercase && index > 0 { name.append("-") }
            name.append(contentsOf: character.lowercased())
        }
        return name
    }

    /// Pointr's wayfinding artwork from Pointr Maps - Express is drawn by
    /// name, filled in the icon's colour, never mirrored: the fifteen the
    /// directions draw (the lifts, escalators, stairs and ramps, route-enter,
    /// route-exit, hard-left, hard-right, turn-back, follow-the-line and
    /// arriving) and the eight only a name draws. Every glyph in the shared
    /// source has its name, so a glyph added there without one fails here
    /// and in the Compose suite alike.
    @MainActor func testTheWayfindingArtworkIsDrawnFilledByName() throws {
        let glyphs = try Self.wayfindingGlyphs()
        XCTAssertEqual(glyphs.count, 23, "the Express wayfinding set is 23 glyphs")
        let size = KozmosIconSize.xl.pointSize
        for glyph in glyphs {
            let name = Self.iconName(glyph.name)
            XCTAssertEqual(glyph.paint, "fill", "\(glyph.name) is not solid artwork")
            // The name belongs to no other icon.
            XCTAssertNil(KozmosPointrGlyph.named(name), "\(name) is already a Pointr outline's name")

            let artwork = try XCTUnwrap(KozmosNavigationGlyphPaths.path(glyph.kind), "no artwork for \(glyph.kind)")
            let expected = try DrawnPixels.draw(
                ExpressArtwork(path: artwork).fill()
                    .foregroundColor(KozmosInk.default).frame(width: size, height: size), scale: 3)
            let drawn = try DrawnPixels.draw(KozmosIcon(name, size: .xl), scale: 3)
            XCTAssertEqual(drawn.largestDifference(from: expected), 0, "\(name) is not the \(glyph.kind) artwork, filled")
            let rtl = try DrawnPixels.draw(KozmosIcon(name, size: .xl).environment(\.layoutDirection, .rightToLeft), scale: 3)
            XCTAssertEqual(drawn.largestDifference(from: rtl), 0, "\(name) mirrors right to left")
        }
    }
}
