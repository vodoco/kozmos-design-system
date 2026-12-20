import SwiftUI
import XCTest
@testable import Kozmos

/// The drop area and the button draw Pointr's upload-01, as React's draw
/// `Upload01` (`FILE_UPLOAD_DROPZONE_ICON_CLASS`, 28, and
/// `FILE_UPLOAD_BUTTON_ICON_CLASS`, 16). SwiftUI drew SF Symbols'
/// arrow.up.doc, a page with an arrow, at the title 2 size on the drop area,
/// and the registry's upload-01, SF Symbols' arrow.up.to.line, at 20 on the
/// button. Each mark is compared, pixel by pixel, with upload-01 drawn alone
/// at React's size in the mark's own ink. Drawn on the Mac, at 2x.
final class KozmosFileUploadMarkTests: XCTestCase {
    private typealias Ink = (r: UInt8, g: UInt8, b: UInt8, a: UInt8)

    private func distance(_ a: Ink, _ b: Ink) -> Int {
        max(abs(Int(a.r) - Int(b.r)), abs(Int(a.g) - Int(b.g)), abs(Int(a.b) - Int(b.b)))
    }

    @MainActor private func draw<V: View>(_ view: V, in scheme: ColorScheme) throws -> DrawnPixels {
        try DrawnPixels.draw(
            view
                .padding(24)
                .frame(width: 360, alignment: .topLeading)
                .background(KozmosColors.primitivesColorsBackground0)
                .environment(\.colorScheme, scheme)
        )
    }

    /// The pixel at pixel column `x`, row `y`.
    private func at(_ drawn: DrawnPixels, _ x: Int, _ y: Int) -> Ink {
        drawn.pixel(at: CGPoint(x: (CGFloat(x) + 0.5) / drawn.scale, y: (CGFloat(y) + 0.5) / drawn.scale))
    }

    /// The box, in pixels, of what is not the page, inset by `inset` points:
    /// 12 is clear of a 16 corner's edge drawn 2 wide.
    private func box(_ drawn: DrawnPixels, page: Ink, inset: CGFloat) -> (Int, Int, Int, Int)? {
        guard let bounds = drawn.boundingBox(where: { r, g, b, a in self.distance((r, g, b, a), page) > 6 }) else { return nil }
        let s = drawn.scale
        return (Int(((bounds.minX + inset) * s).rounded()), Int(((bounds.minY + inset) * s).rounded()),
                Int(((bounds.maxX - inset) * s).rounded()) - 1, Int(((bounds.maxY - inset) * s).rounded()) - 1)
    }

    /// The first run of rows (`byRows`) or columns with ink in `region`, and
    /// its pixels at least half way from the page to the ink, from their own
    /// top left: the mark, above the drop area's words or before the button's.
    private func firstMark(_ drawn: DrawnPixels, page: Ink, region: (Int, Int, Int, Int), byRows: Bool) -> (Ink, Set<[Int]>) {
        let (l, t, r, b) = region
        func inked(_ x: Int, _ y: Int) -> Bool { distance(at(drawn, x, y), page) > 40 }
        let lines = byRows ? Array(t...b) : Array(l...r)
        let hit = Set(lines.filter { line in (byRows ? Array(l...r) : Array(t...b)).contains { byRows ? inked($0, line) : inked(line, $0) } })
        guard let first = lines.first(where: { hit.contains($0) }) else { return (page, []) }
        var last = first
        while hit.contains(last + 1) { last += 1 }
        let points: [(Int, Int)] = byRows
            ? (l...r).flatMap { x in (first...last).map { (x, $0) } }
            : (first...last).flatMap { x in (t...b).map { (x, $0) } }
        let ink = points.map { at(drawn, $0.0, $0.1) }.max { distance($0, page) < distance($1, page) }!
        let reach = distance(ink, page)
        let mask = points.filter { distance(at(drawn, $0.0, $0.1), page) * 2 >= reach }
        let left = mask.map(\.0).min() ?? 0, top = mask.map(\.1).min() ?? 0
        return (ink, Set(mask.map { [$0.0 - left, $0.1 - top] }))
    }

    /// upload-01 drawn alone at `size` in `ink`.
    @MainActor private func upload01(size: CGFloat, ink: Ink, in scheme: ColorScheme, page: Ink) throws -> Set<[Int]> {
        let glyph = try XCTUnwrap(KozmosPointrIconPaths.part("Upload01").flatMap { KozmosPointrGlyph.outline($0.joined(separator: " ")) },
                                  "Upload01 is not among the part glyphs")
        let colour = Color(.sRGB, red: Double(ink.r) / 255, green: Double(ink.g) / 255, blue: Double(ink.b) / 255)
        let drawn = try draw(glyph.stroke(style: KozmosPointrGlyph.style(size: size)).frame(width: size, height: size).foregroundColor(colour),
                             in: scheme)
        let region = try XCTUnwrap(box(drawn, page: page, inset: 0))
        return firstMark(drawn, page: page, region: region, byRows: true).1
    }

    private func shared(_ a: Set<[Int]>, _ b: Set<[Int]>) -> Double {
        Double(a.intersection(b).count) / Double(max(a.union(b).count, 1))
    }

    @MainActor func testTheDropAreaAndTheButtonDrawUpload01AtReactsSizes() throws {
        var wrong: [String] = []
        for scheme in [ColorScheme.light, .dark] {
            let page = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground0, in: scheme)
            // The drop area: its mark is the first ink inside its edge, above its words.
            let area = try draw(KozmosFileUpload(), in: scheme)
            let areaBox = try XCTUnwrap(box(area, page: page, inset: 12))
            let (areaInk, areaMark) = firstMark(area, page: page, region: areaBox, byRows: true)
            let areaShared = shared(areaMark, try upload01(size: 28, ink: areaInk, in: scheme, page: page))
            if areaShared < 0.85 {
                wrong.append("the drop area, \(scheme): its mark is not Pointr's upload-01 at 28: \(Int(areaShared * 100))% of their pixels shared")
            }
            // The button: its mark is the first ink inside its outline, before its words.
            let button = try draw(KozmosFileUpload(variant: .button), in: scheme)
            let buttonBox = try XCTUnwrap(box(button, page: page, inset: 12))
            let (buttonInk, buttonMark) = firstMark(button, page: page, region: buttonBox, byRows: false)
            let buttonShared = shared(buttonMark, try upload01(size: 16, ink: buttonInk, in: scheme, page: page))
            if buttonShared < 0.85 {
                wrong.append("the button, \(scheme): its mark is not Pointr's upload-01 at 16: \(Int(buttonShared * 100))% of their pixels shared")
            }
        }
        XCTAssertEqual(wrong, [], "FileUpload marks that are not React's upload-01")
    }
}
