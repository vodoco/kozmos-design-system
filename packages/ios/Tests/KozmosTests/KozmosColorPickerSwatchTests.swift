import SwiftUI
import XCTest
@testable import Kozmos

/// The colour field's swatch is Figma's (decision 294), as React draws it: a
/// 24pt square with corners of 6, 10 from the field's start edge, filled with
/// the colour to its one ring, and the value 48 in. It was 32 with corners of
/// 10, 12 in.
///
/// Drawn without a window by `DrawnPixels`, so these run in `swift test` on a
/// Mac as well as on the simulator. The field alone is drawn, 44 tall and as
/// wide as the drawing.
final class KozmosColorPickerSwatchTests: XCTestCase {
    typealias Pixel = (r: UInt8, g: UInt8, b: UInt8, a: UInt8)

    private static func isRed(_ p: Pixel) -> Bool { p.r > 245 && p.g < 60 && p.b < 60 }
    private static func hex(_ p: Pixel) -> String { String(format: "#%02X%02X%02X", p.r, p.g, p.b) }

    /// What a colour draws in a scheme, so a wide-gamut device and a Mac each compare like with like.
    @MainActor private func drawn(_ color: Color, dark: Bool) throws -> Pixel {
        try DrawnPixels.draw(color.frame(width: 4, height: 4).environment(\.colorScheme, dark ? .dark : .light))
            .pixel(at: CGPoint(x: 2, y: 2))
    }

    private static func near(_ a: Pixel, _ b: Pixel, by most: Int = 6) -> Bool {
        abs(Int(a.r) - Int(b.r)) <= most && abs(Int(a.g) - Int(b.g)) <= most && abs(Int(a.b) - Int(b.b)) <= most
    }

    @MainActor func testTheSwatchIsFigmasSquareInOneRing() throws {
        for dark in [false, true] {
            for rtl in [false, true] {
                for readOnly in [false, true] {
                    let at = "\(dark ? "dark" : "light"), \(rtl ? "right to left" : "left to right"), read only \(readOnly)"
                    let width: CGFloat = 240
                    let pixels = try DrawnPixels.draw(
                        KozmosColorPicker(value: .constant("#FF0000"), readOnly: readOnly)
                            .frame(width: width)
                            .environment(\.layoutDirection, rtl ? .rightToLeft : .leftToRight)
                            .environment(\.colorScheme, dark ? .dark : .light)
                    )
                    XCTAssertEqual(pixels.size, CGSize(width: width, height: 44), at)
                    let square = CGRect(x: rtl ? width - 34 : 10, y: 10, width: 24, height: 24)
                    func pixel(_ x: CGFloat, _ y: CGFloat) -> Pixel { pixels.pixel(at: CGPoint(x: square.minX + x, y: square.minY + y)) }
                    let ring = try drawn(KozmosColors.semanticsBorderInput, dark: dark)
                    let field = pixels.pixel(at: CGPoint(x: width / 2, y: 6))

                    // The colour, to the ring and no further.
                    let red = pixels.boundingBox { Self.isRed(($0, $1, $2, $3)) }
                    XCTAssertEqual(red, square.insetBy(dx: 1, dy: 1), "\(at): the colour is drawn in \(String(describing: red))")
                    for (x, y) in [(0.25, 12), (0.75, 12), (23.25, 12), (23.75, 12), (12, 0.25), (12, 0.75), (12, 23.25), (12, 23.75)] as [(CGFloat, CGFloat)] {
                        XCTAssertTrue(Self.near(pixel(x, y), ring), "\(at): \(Self.hex(pixel(x, y))) at \(x), \(y), not the ring's \(Self.hex(ring))")
                    }
                    for (x, y) in [(-0.75, 12), (24.75, 12), (12, -0.75), (12, 24.75)] as [(CGFloat, CGFloat)] {
                        XCTAssertTrue(Self.near(pixel(x, y), field), "\(at): \(Self.hex(pixel(x, y))) at \(x), \(y), not the field's \(Self.hex(field))")
                    }
                    // Nothing inside the ring but the colour.
                    for y in stride(from: 1.25, to: 23, by: 0.5) {
                        for x in stride(from: 1.25, to: 23, by: 0.5) where hypot(max(6 - x, x - 18, 0), max(6 - y, y - 18, 0)) < 4 {
                            XCTAssertTrue(Self.isRed(pixel(x, y)), "\(at): \(Self.hex(pixel(x, y))) at \(x), \(y) inside the swatch")
                        }
                    }
                    // Corners of 6: a point 6.7 from a corner's centre is the
                    // field's, one 5.3 from it is not.
                    for (x, y) in [(0, 0), (1, 0), (0, 1), (1, 1)] as [(CGFloat, CGFloat)] {
                        let out = pixel(x == 0 ? 1.25 : 22.75, y == 0 ? 1.25 : 22.75)
                        let on = pixel(x == 0 ? 2.25 : 21.75, y == 0 ? 2.25 : 21.75)
                        XCTAssertTrue(Self.near(out, field), "\(at): a corner tighter than 6: \(Self.hex(out))")
                        XCTAssertFalse(Self.near(on, field, by: 24), "\(at): a corner rounder than 6: \(Self.hex(on))")
                    }

                    // The value, 48 in: a digit's own bearing is under 2.
                    let words = try XCTUnwrap(pixels.boundingBox(in: CGRect(x: 36, y: 6, width: width - 72, height: 32)) {
                        !Self.near(($0, $1, $2, $3), field, by: 60) && !Self.isRed(($0, $1, $2, $3))
                    }, at)
                    let start = rtl ? width - words.maxX : words.minX
                    XCTAssertTrue((48...50).contains(start), "\(at): the value starts \(start) in")
                }
            }
        }
    }
}
