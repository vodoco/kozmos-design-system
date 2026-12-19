import SwiftUI
import XCTest
@testable import Kozmos

/// React lists the files held 12 under the drop area or the button, 8 apart
/// (`FILE_UPLOAD_LIST_CLASS`), each a row at least 44 tall, edged 1 in the
/// container border on the card, at the container radius, 12 in from its
/// sides and 8 from its top and bottom, its children 12 apart
/// (`FILE_UPLOAD_ITEM_CLASS`): a 20 file icon in the theme colour, the name,
/// its size under it, muted, and the remove button.
///
/// SwiftUI drew each row 16 in on every side on background 100, at the
/// control radius, with no edge, its children 8 apart, the icon at the body
/// size and no size. Drawn on the Mac, where `ImageRenderer` draws it all;
/// the files are real, so their sizes are read as a pick's are.
final class KozmosFileUploadRowsTests: XCTestCase {
    private var folder: URL!

    override func setUpWithError() throws {
        folder = FileManager.default.temporaryDirectory.appendingPathComponent("kozmos-rows-\(UUID().uuidString)")
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    }

    override func tearDownWithError() throws {
        try? FileManager.default.removeItem(at: folder)
    }

    private func file(_ name: String, bytes: Int) throws -> URL {
        let url = folder.appendingPathComponent(name)
        try Data(repeating: 0x25, count: bytes).write(to: url)
        return url
    }

    private typealias Ink = (r: UInt8, g: UInt8, b: UInt8, a: UInt8)

    /// Whether a pixel has gone at least `share` of the way from `ground` to `ink`, on every channel.
    private func toward(_ ink: Ink, from ground: Ink, share: Double = 0.5) -> (UInt8, UInt8, UInt8, UInt8) -> Bool {
        { r, g, b, _ in
            let pairs = [(Double(r), Double(ground.r), Double(ink.r)), (Double(g), Double(ground.g), Double(ink.g)),
                         (Double(b), Double(ground.b), Double(ink.b))]
            guard let widest = pairs.max(by: { abs($0.2 - $0.1) < abs($1.2 - $1.1) }), abs(widest.2 - widest.1) > 8 else { return false }
            let t = (widest.0 - widest.1) / (widest.2 - widest.1)
            guard t >= share, t < 1.1 else { return false }
            return pairs.allSatisfy { abs($0.0 - ($0.1 + t * ($0.2 - $0.1))) <= 16 }
        }
    }

    /// Whether a pixel differs from `page` by more than `by` levels in any channel.
    private func differs(from page: Ink, by: Int = 6) -> (UInt8, UInt8, UInt8, UInt8) -> Bool {
        { r, g, b, _ in
            abs(Int(r) - Int(page.r)) > by || abs(Int(g) - Int(page.g)) > by || abs(Int(b) - Int(page.b)) > by
        }
    }

    /// The pixel inside `region` farthest from `page`: on a plain ground, the ink of the words drawn there.
    private func ink(_ drawn: DrawnPixels, in region: CGRect, page: Ink) -> Ink? {
        var found: Ink?
        var farthest = 0
        var y = region.minY
        while y < region.maxY {
            var x = region.minX
            while x < region.maxX {
                let p = drawn.pixel(at: CGPoint(x: x, y: y))
                let distance = abs(Int(p.r) - Int(page.r)) + abs(Int(p.g) - Int(page.g)) + abs(Int(p.b) - Int(page.b))
                if p.a > 240, distance > farthest { farthest = distance; found = p }
                x += 1 / drawn.scale
            }
            y += 1 / drawn.scale
        }
        return found
    }

    /// The pixels `matches` picks in `region` of `drawn`, from their own top left, in pixels.
    private func shape(_ drawn: DrawnPixels, in region: CGRect, where matches: (UInt8, UInt8, UInt8, UInt8) -> Bool) -> Set<[Int]> {
        let part = drawn.cropped(to: region)
        guard let box = part.boundingBox(where: matches) else { return [] }
        let s = part.scale
        let x0 = Int((box.minX * s).rounded()), y0 = Int((box.minY * s).rounded())
        var found = Set<[Int]>()
        for y in y0..<Int((box.maxY * s).rounded()) {
            for x in x0..<Int((box.maxX * s).rounded()) {
                let p = part.pixel(at: CGPoint(x: (CGFloat(x) + 0.5) / s, y: (CGFloat(y) + 0.5) / s))
                if matches(p.r, p.g, p.b, p.a) { found.insert([x - x0, y - y0]) }
            }
        }
        return found
    }

    /// Pointr's file-01 drawn alone, as React's row draws `File01`: 20, in theme 600.
    @MainActor private func fileGlyph(in scheme: ColorScheme, theme: Ink, page: Ink) throws -> Set<[Int]> {
        let glyph = try XCTUnwrap(KozmosPointrIconPaths.part("File01").flatMap { KozmosPointrGlyph.outline($0.joined(separator: " ")) },
                                  "File01 is not among the part glyphs")
        let drawn = try DrawnPixels.draw(
            glyph.stroke(style: KozmosPointrGlyph.style(size: 20))
                .frame(width: 20, height: 20)
                .foregroundColor(KozmosColors.primitivesColorsTheme600)
                .padding(8)
                .background(KozmosColors.primitivesColorsBackground0)
                .environment(\.colorScheme, scheme)
        )
        return shape(drawn, in: CGRect(origin: .zero, size: drawn.size), where: toward(theme, from: page))
    }

    @MainActor func testTheFilesHeldAreReactsRows() throws {
        let site = try file("Lageplan.pdf", bytes: 2048)
        let plan = try file("Grundriss Ebene 2.pdf", bytes: 1_536_000)
        var wrong: [String] = []
        for scheme in [ColorScheme.light, .dark] {
            let page = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground0, in: scheme)
            let border = try DrawnPixels.resolved(KozmosColors.semanticsBorderSubtle, in: scheme)
            let theme = try DrawnPixels.resolved(KozmosColors.primitivesColorsTheme600, in: scheme)
            let words = try DrawnPixels.resolved(KozmosColors.primitivesColorsForeground100, in: scheme)
            let muted = try DrawnPixels.resolved(KozmosColors.primitivesColorsForeground400, in: scheme)
            for variant in [KozmosFileUploadVariant.dropzone, .button] {
                let at = "\(variant), \(scheme)"
                @MainActor func drawing(_ files: [URL]) throws -> DrawnPixels {
                    try DrawnPixels.draw(
                        KozmosFileUpload(holding: files, variant: variant, label: "Floor plans",
                                         errorMessage: "Upload the signed plans.")
                            .frame(width: 320)
                            .padding(8)
                            .background(KozmosColors.primitivesColorsBackground0)
                            .environment(\.colorScheme, scheme)
                    )
                }
                let drawn = try drawing([site, plan])
                // Label, part, row, row, message: the rows are the two runs
                // of drawn pixel rows before the last.
                let all = drawn.bands(where: differs(from: page))
                guard all.count >= 4 else {
                    wrong.append("\(at): \(all.count) runs drawn, \(all)")
                    continue
                }
                let rows = Array(all[(all.count - 3)..<(all.count - 1)])
                func near(_ what: String, _ actual: CGFloat, _ expected: CGFloat, _ tolerance: CGFloat = 0.5) {
                    if abs(actual - expected) > tolerance { wrong.append("\(at): \(what) is \(actual), React's \(expected)") }
                }
                // The part's own edge is stroked on its box's line, so the
                // list's distance under it is read from what the list adds:
                // the gap under the part, the rows and the gap between them.
                let added = drawn.size.height - (try drawing([])).size.height
                near("the list's distance under the part", added - rows[0].height - rows[1].height - (rows[1].minY - rows[0].maxY), 12)
                near("the second row's distance under the first", rows[1].minY - rows[0].maxY, 8)
                for (index, row) in rows.enumerated() {
                    let r = "row \(index + 1)"
                    near("\(r)'s height", row.height, 62)
                    near("\(r)'s left", row.minX, 8)
                    near("\(r)'s right", row.maxX, 328)
                    // The edge: 1 wide, in the container border.
                    let top = drawn.pixel(at: CGPoint(x: row.midX, y: row.minY + 0.25))
                    if !DrawnPixels.matches(border, tolerance: 6)(top.r, top.g, top.b, top.a) {
                        wrong.append("\(at): \(r)'s top edge is \(top), the container border \(border)")
                    }
                    let under = drawn.pixel(at: CGPoint(x: row.midX, y: row.minY + 1.25))
                    if !DrawnPixels.matches(page, tolerance: 6)(under.r, under.g, under.b, under.a) {
                        wrong.append("\(at): \(r)'s edge is more than 1 wide, or not on the card: \(under) under it")
                    }
                    // The container radius, 20, continuous as SwiftUI's
                    // corners are: the top edge starts some 18 in from the
                    // side, where a 12 radius starts it some 11 in.
                    if let edge = drawn.boundingBox(in: CGRect(x: row.minX, y: row.minY, width: row.width / 2, height: 0.5),
                                                    where: toward(border, from: page, share: 0.3)) {
                        let cut = edge.minX - row.minX
                        if cut < 16 || cut > 20 { wrong.append("\(at): \(r)'s top edge starts \(cut) in from its side, a 20 radius's some 18") }
                    } else {
                        wrong.append("\(at): \(r) draws no top edge")
                    }
                    // The icon: 20, its box 13 in from the side, in theme 600:
                    // Pointr's file-01, as React's `File01`, its glyph some 18
                    // tall in its 20 box. SwiftUI drew SF Symbols' doc.fill.
                    let iconRegion = CGRect(x: row.minX, y: row.minY, width: 45, height: row.height)
                    if let icon = drawn.boundingBox(in: iconRegion, where: toward(theme, from: page)) {
                        near("\(r)'s icon's middle, from its side", icon.midX - row.minX, 23, 1)
                        near("\(r)'s icon's middle, from its top", icon.midY - row.minY, 31, 1)
                        near("\(r)'s icon's height", icon.height, 18, 1)
                        let drawnShape = shape(drawn, in: iconRegion, where: toward(theme, from: page))
                        let file = try fileGlyph(in: scheme, theme: theme, page: page)
                        let shared = Double(drawnShape.intersection(file).count) / Double(max(drawnShape.union(file).count, 1))
                        if shared < 0.85 { wrong.append("\(at): \(r)'s icon is not Pointr's file-01: \(Int(shared * 100))% of their pixels shared") }
                    } else {
                        wrong.append("\(at): \(r) draws no icon in theme 600")
                    }
                    // The name and its size: two lines of words, 12 after the
                    // icon, the size in foreground 400.
                    let text = CGRect(x: row.minX + 34, y: row.minY + 1, width: row.width - 34 - 58, height: row.height - 2)
                    let lines = drawn.cropped(to: text).bands(where: differs(from: page, by: 40))
                    if lines.count != 2 {
                        wrong.append("\(at): \(r) draws \(lines.count) lines of words, React's name and size")
                    } else {
                        near("\(r)'s name's distance from its side", text.minX + lines[0].minX - row.minX, 45.5, 1)
                        if let size = ink(drawn, in: lines[1].offsetBy(dx: text.minX, dy: text.minY), page: page),
                           !DrawnPixels.matches(muted, tolerance: 10)(size.r, size.g, size.b, size.a) {
                            wrong.append("\(at): \(r)'s size is \(size), foreground 400 \(muted)")
                        }
                        if let name = ink(drawn, in: lines[0].offsetBy(dx: text.minX, dy: text.minY), page: page),
                           !DrawnPixels.matches(words, tolerance: 10)(name.r, name.g, name.b, name.a) {
                            wrong.append("\(at): \(r)'s name is \(name), foreground 100 \(words)")
                        }
                    }
                }
            }
        }
        XCTAssertEqual(wrong, [], "files held that are not React's rows")
    }
}
