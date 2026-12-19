import SwiftUI
import XCTest
@testable import Kozmos

/// The drop area is React's (`fileUploadDropzoneClass`), at rest and in each
/// status: at least 144 tall (`min-h-36`), rounded the container radius, 20
/// (`rounded-container`), filled background 0 (`bg-background`), edged 1 wide
/// in dashes of 5 (`border border-dashed`), `border-input` at rest and the
/// status's edge in a status, and padded 16 across and 24 down inside that
/// edge (`px-4 py-6`), so its words start 17 and 25 in from its outer edge,
/// as React's border-box sizing puts them. Its mark is 12 above its words
/// (`mb-3`), and its words, the browse action, are React's
/// `FILE_UPLOAD_DROPZONE_BROWSE_CLASS`, `font-semibold text-foreground`, at
/// `text-sm`, SwiftUI's subheadline semibold, as a field's label is.
/// SwiftUI drew it 120 tall, rounded 16, unfilled and unpadded, edged 2 wide
/// in foreground 400 at half, 8 between its mark and its words, which were
/// body and muted. Drawn on the Mac, at 2x.
final class KozmosFileUploadDropAreaTests: XCTestCase {
    private typealias Ink = (r: UInt8, g: UInt8, b: UInt8, a: UInt8)

    /// A page no token draws, to tell the drop area's fill from it.
    private let elsewhere = Color(.sRGB, red: 1, green: 0, blue: 1)

    /// Words that wrap at the padding, a word's width at most from it.
    private let long = Array(repeating: "aa", count: 120).joined(separator: " ")

    private let statuses: [(KozmosInputStatus, String)] = [(.default, "at rest"), (.error, "error"), (.warning, "warning"), (.success, "success")]

    private func distance(_ a: Ink, _ b: Ink) -> Int {
        max(abs(Int(a.r) - Int(b.r)), abs(Int(a.g) - Int(b.g)), abs(Int(a.b) - Int(b.b)))
    }

    /// `view` 24 in on a page of `page`, background 0 unless given, 360 wide.
    @MainActor private func draw<V: View>(_ view: V, in scheme: ColorScheme, page: Color? = nil) throws -> DrawnPixels {
        try DrawnPixels.draw(
            view
                .padding(24)
                .frame(width: 360, alignment: .topLeading)
                .background(page ?? KozmosColors.primitivesColorsBackground0)
                .environment(\.colorScheme, scheme)
        )
    }

    private func at(_ drawn: DrawnPixels, _ x: Int, _ y: Int) -> Ink {
        drawn.pixel(at: CGPoint(x: (CGFloat(x) + 0.5) / drawn.scale, y: (CGFloat(y) + 0.5) / drawn.scale))
    }

    /// The box, in pixels, of what `matches`.
    private func box(_ drawn: DrawnPixels, where matches: (Ink) -> Bool) -> (l: Int, t: Int, r: Int, b: Int)? {
        guard let bounds = drawn.boundingBox(where: { r, g, b, a in matches((r, g, b, a)) }) else { return nil }
        let s = drawn.scale
        return (Int((bounds.minX * s).rounded()), Int((bounds.minY * s).rounded()),
                Int((bounds.maxX * s).rounded()) - 1, Int((bounds.maxY * s).rounded()) - 1)
    }

    /// A corner's radius, in points, read from the silhouette: in each row 2
    /// to 8 points in from the corner, the first pixel well off the page lies
    /// on a circle of the radius r round (r, r), so r = x + y + √(2xy).
    private func radius(_ drawn: DrawnPixels, page: Ink, box: (l: Int, t: Int, r: Int, b: Int), topLeft: Bool) -> Double {
        let s = Int(drawn.scale)
        let estimates: [Double] = (2 * s...8 * s).compactMap { dy in
            let y = topLeft ? box.t + dy : box.b - dy
            let xs = topLeft ? Array(box.l...(box.l + 30 * s)) : Array(stride(from: box.r, through: box.r - 30 * s, by: -1))
            guard let x = xs.first(where: { distance(at(drawn, $0, y), page) > 64 }) else { return nil }
            let px = (Double(abs(x - (topLeft ? box.l : box.r))) + 0.5) / Double(s)
            let py = (Double(dy) + 0.5) / Double(s)
            return px + py + (2 * px * py).squareRoot()
        }.sorted()
        return estimates.isEmpty ? 0 : estimates[estimates.count / 2]
    }

    /// Runs of pixel rows with ink in the region, top to bottom.
    private func bands(_ drawn: DrawnPixels, page: Ink, l: Int, t: Int, r: Int, b: Int) -> [ClosedRange<Int>] {
        var runs: [ClosedRange<Int>] = []
        for y in t...b where (l...r).contains(where: { distance(at(drawn, $0, y), page) > 40 }) {
            if let last = runs.last, last.upperBound == y - 1 { runs[runs.count - 1] = last.lowerBound...y } else { runs.append(y...y) }
        }
        return runs
    }

    /// The ink of `rows` in columns `l...r`, the pixel furthest from the
    /// page, and its pixels half way to it, from their own top left.
    private func mark(_ drawn: DrawnPixels, page: Ink, l: Int, r: Int, rows: ClosedRange<Int>) -> (Ink, Set<[Int]>) {
        let points = (l...r).flatMap { x in rows.map { (x, $0) } }
        let ink = points.map { at(drawn, $0.0, $0.1) }.max { distance($0, page) < distance($1, page) }!
        let reach = distance(ink, page)
        let mask = points.filter { distance(at(drawn, $0.0, $0.1), page) * 2 >= reach }
        let left = mask.map(\.0).min() ?? 0, top = mask.map(\.1).min() ?? 0
        return (ink, Set(mask.map { [$0.0 - left, $0.1 - top] }))
    }

    /// How much ink the rows `rows` of columns `l...r` hold, in square
    /// points, each pixel counted by its share of the way from the page to
    /// `ink`, and the box, in points, of its pixels half way or more: the
    /// words' weight and size, wherever they fall on the pixel grid.
    private func weigh(_ drawn: DrawnPixels, page: Ink, ink: Ink, l: Int, r: Int, rows: ClosedRange<Int>) -> (mass: Double, width: Double, height: Double) {
        let reach = Double(max(distance(ink, page), 1))
        var mass = 0.0
        var xs: [Int] = [], ys: [Int] = []
        for x in l...r {
            for y in rows {
                let share = min(1, Double(distance(at(drawn, x, y), page)) / reach)
                mass += share
                if share >= 0.5 { xs.append(x); ys.append(y) }
            }
        }
        let s = Double(drawn.scale)
        guard let x0 = xs.min(), let x1 = xs.max(), let y0 = ys.min(), let y1 = ys.max() else { return (0, 0, 0) }
        return (mass / (s * s), Double(x1 - x0 + 1) / s, Double(y1 - y0 + 1) / s)
    }

    private func browseWords(_ words: String) -> some View {
        Text(verbatim: words)
            .font(KozmosTypography.subheadline.weight(.semibold))
            .foregroundColor(KozmosColors.primitivesColorsForeground0)
    }

    @MainActor func testTheDropAreaIsReactsBoxAtRestAndInEachStatus() throws {
        var wrong: [String] = []
        for scheme in [ColorScheme.light, .dark] {
            let page = (r: UInt8(255), g: UInt8(0), b: UInt8(255), a: UInt8(255))
            let fill = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground0, in: scheme)
            for (status, name) in statuses {
                let at = "\(name), \(scheme)"
                let drawn = try draw(KozmosFileUpload(status: status), in: scheme, page: elsewhere)
                guard let box = box(drawn, where: { self.distance($0, page) > 6 }) else {
                    wrong.append("\(at): no drop area drawn")
                    continue
                }
                let s = drawn.scale
                let height = CGFloat(box.b - box.t + 1) / s
                if abs(height - 144) > 0.5 { wrong.append("\(at): it is \(height) tall, React's min-h-36 144") }
                for topLeft in [true, false] {
                    let round = radius(drawn, page: page, box: box, topLeft: topLeft)
                    if abs(round - 20) > 0.75 {
                        wrong.append("\(at): its \(topLeft ? "top left" : "bottom right") corner is rounded \(round), React's rounded-container 20")
                    }
                }
                for x in [box.l + 8 * Int(s), box.r - 8 * Int(s)] {
                    let inside = self.at(drawn, x, (box.t + box.b) / 2)
                    if distance(inside, fill) > 3 {
                        wrong.append("\(at): it is filled \(inside) \(CGFloat(x - box.l) / s) in, React's bg-background, background 0 \(fill)")
                    }
                }
            }
        }
        XCTAssertEqual(wrong, [], "drop areas that are not React's box")
    }

    /// Along its straight runs, the edge is dashes of 5 with gaps of 5, 1
    /// wide, the gaps showing the fill: `border-input` at rest, the status's
    /// edge in a status.
    @MainActor func testTheDropAreasEdgeIsDashedAtRestAndInEachStatus() throws {
        var wrong: [String] = []
        for scheme in [ColorScheme.light, .dark] {
            let page = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground0, in: scheme)
            for (status, name) in statuses {
                let at = "\(name), \(scheme)"
                let edge = try DrawnPixels.resolved(status.fieldEdge ?? KozmosColors.semanticsBorderInput, in: scheme)
                let drawn = try draw(KozmosFileUpload(status: status), in: scheme)
                guard let box = box(drawn, where: { self.distance($0, page) > 6 }) else {
                    wrong.append("\(at): no drop area drawn")
                    continue
                }
                let s = Int(drawn.scale)
                let runs: [(String, [(Int, Int)], (Int, Int))] = [
                    ("top", ((box.l + 24 * s)...(box.r - 24 * s)).map { ($0, box.t) }, (0, 1)),
                    ("left side", ((box.t + 24 * s)...(box.b - 24 * s)).map { (box.l, $0) }, (1, 0)),
                ]
                for (side, points, inward) in runs {
                    var edged = 0, filled = 0, turns = 0, thick = 0
                    var last: Bool?
                    for (x, y) in points {
                        let ink = self.at(drawn, x, y)
                        let onEdge = distance(ink, edge) <= 24
                        let onFill = distance(ink, page) <= 6
                        if onEdge {
                            edged += 1
                            // 1 wide: a point in, it is the fill.
                            if distance(self.at(drawn, x + inward.0 * s, y + inward.1 * s), page) > 6 { thick += 1 }
                        }
                        if onFill { filled += 1 }
                        if onEdge || onFill {
                            if let last, last != onEdge { turns += 1 }
                            last = onEdge
                        }
                    }
                    let length = Double(points.count)
                    if Double(filled) / length < 0.3 { wrong.append("\(at): the \(side)'s gaps show the fill on \(Int(Double(filled) / length * 100))% of it, a dashed edge's some 50%") }
                    if Double(edged) / length < 0.3 { wrong.append("\(at): the \(side) draws its edge on \(Int(Double(edged) / length * 100))% of it, a dashed edge's some 50%") }
                    let expected = length / Double(5 * s)
                    if Double(turns) < expected * 0.7 || Double(turns) > expected * 1.3 {
                        wrong.append("\(at): the \(side) turns between edge and fill \(turns) times over \(points.count) pixels, dashes of 5's some \(Int(expected))")
                    }
                    if thick > edged / 10 { wrong.append("\(at): the \(side)'s edge is more than 1 wide at \(thick) of its \(edged) pixels") }
                }
            }
        }
        XCTAssertEqual(wrong, [], "drop areas whose edge is not React's dashed 1")
    }

    @MainActor func testTheDropAreasWordsAreReactsBrowseAction() throws {
        var wrong: [String] = []
        for scheme in [ColorScheme.light, .dark] {
            let page = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground0, in: scheme)
            let alone = try draw(browseWords("Tap to upload file"), in: scheme)
            let aloneBox = try XCTUnwrap(box(alone, where: { self.distance($0, page) > 6 }))
            let (wordsInk, _) = mark(alone, page: page, l: aloneBox.l, r: aloneBox.r, rows: aloneBox.t...aloneBox.b)
            let expected = weigh(alone, page: page, ink: wordsInk, l: aloneBox.l, r: aloneBox.r, rows: aloneBox.t...aloneBox.b)
            let drawn = try draw(KozmosFileUpload(), in: scheme)
            let box = try XCTUnwrap(box(drawn, where: { self.distance($0, page) > 6 }))
            let s = Int(drawn.scale)
            // Inside the edge, and clear of its corners across.
            let (l, t, r, b) = (box.l + 24 * s, box.t + 4 * s, box.r - 24 * s, box.b - 4 * s)
            let lines = bands(drawn, page: page, l: l, t: t, r: r, b: b)
            guard lines.count == 2 else {
                wrong.append("\(scheme): \(lines.count) runs of ink inside it, its mark and its words' 2")
                continue
            }
            let (ink, _) = mark(drawn, page: page, l: l, r: r, rows: lines[1])
            if distance(ink, wordsInk) > 10 { wrong.append("\(scheme): its words are \(ink), React's text-foreground, foreground 0 \(wordsInk)") }
            let words = weigh(drawn, page: page, ink: wordsInk, l: l, r: r, rows: lines[1])
            if abs(words.mass / expected.mass - 1) > 0.04 {
                wrong.append("\(scheme): its words hold \(Int(words.mass)) square points of ink, React's text-sm font-semibold \(Int(expected.mass))")
            }
            if abs(words.width - expected.width) > 1 || abs(words.height - expected.height) > 0.5 {
                wrong.append("\(scheme): its words are \(words.width) by \(words.height), React's text-sm font-semibold \(expected.width) by \(expected.height)")
            }
        }
        XCTAssertEqual(wrong, [], "drop area words that are not React's browse action")
    }

    @MainActor func testTheDropAreaIsPaddedAsReacts() throws {
        var wrong: [String] = []
        for scheme in [ColorScheme.light, .dark] {
            let page = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground0, in: scheme)
            let magenta = (r: UInt8(255), g: UInt8(0), b: UInt8(255), a: UInt8(255))
            // The references first: the mark's ink in its 28 box, and the
            // words' ink on their line, each drawn alone.
            let icon = try draw(KozmosFileUpload.uploadGlyph.stroke(style: KozmosPointrGlyph.style(size: 28)).frame(width: 28, height: 28)
                .foregroundColor(KozmosColors.primitivesColorsForeground400), in: scheme)
            let iconInk = try XCTUnwrap(box(icon, where: { self.distance($0, page) > 6 }))
            let s = Int(icon.scale)
            let iconAbove = iconInk.t - 24 * s
            let iconBelow = (24 + 28) * s - 1 - iconInk.b
            let line = try draw(browseWords("aa").background(KozmosColors.primitivesColorsBackground0), in: scheme, page: elsewhere)
            let lineBox = try XCTUnwrap(box(line, where: { self.distance($0, magenta) > 6 }))
            let lineInk = try XCTUnwrap(box(line, where: { self.distance($0, magenta) > 6 && self.distance($0, page) > 40 }))
            let wordsAbove = lineInk.t - lineBox.t
            let wordsBelow = lineBox.b - lineInk.b

            let drawn = try draw(KozmosFileUpload(browseLabel: long), in: scheme)
            let box = try XCTUnwrap(box(drawn, where: { self.distance($0, page) > 6 }))
            let runs = bands(drawn, page: page, l: box.l + 24 * s, t: box.t + 4 * s, r: box.r - 24 * s, b: box.b - 4 * s)
            guard runs.count >= 3 else {
                wrong.append("\(scheme): \(runs.count) runs of ink inside it, its mark and its words' lines")
                continue
            }
            func points(_ pixels: Int) -> Double { Double(pixels) / Double(s) }
            let above = points(runs[0].lowerBound - iconAbove - box.t)
            if abs(above - 25) > 0.5 { wrong.append("\(scheme): its mark's box is \(above) under its outer edge, React's border 1 and py-6 24") }
            let under = points((runs[1].lowerBound - wordsAbove) - (runs[0].upperBound + iconBelow + 1))
            if abs(under - 12) > 0.5 { wrong.append("\(scheme): its words are \(under) under its mark, React's mb-3 12") }
            let below = points(box.b - (runs[runs.count - 1].upperBound + wordsBelow))
            if abs(below - 25) > 0.5 { wrong.append("\(scheme): its words end \(below) over its outer edge, React's py-6 24 and border 1") }
            let words = runs.dropFirst()
            let columns = ((box.l + 4 * s)...(box.r - 4 * s)).filter { x in
                words.contains { rows in rows.contains { distance(at(drawn, x, $0), page) > 40 } }
            }
            let fromLeft = points(columns.first! - box.l), fromRight = points(box.r - columns.last!)
            if fromLeft < 17 || fromRight < 17 {
                wrong.append("\(scheme): its words reach \(fromLeft) and \(fromRight) from its sides, inside React's border 1 and px-4 16")
            }
            if fromLeft > 17 + 24 || fromRight > 17 + 24 {
                wrong.append("\(scheme): its words wrap \(fromLeft) and \(fromRight) from its sides, a word past React's border 1 and px-4 16")
            }
        }
        XCTAssertEqual(wrong, [], "drop areas not padded as React's")
    }
}
