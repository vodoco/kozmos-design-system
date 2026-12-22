import SwiftUI
import XCTest
@testable import Kozmos

/// Decision 284 (the owner's ruling of 20 Dec 2026; GAP-520): the default
/// ink is foreground/0, black in light and white in dark, as React's
/// `text-foreground`, Text's default (`.kozmos-text-default`) and a field's
/// label (`.kozmos-field-label`) draw it. SwiftUI's default KozmosText, its
/// default KozmosHeading and KozmosInput's label drew foreground/100
/// (#17191c and #e8e6e3).
///
/// Each part is drawn on the page, background/0, and again with its words as
/// spaces, which lay out as they do and draw nothing, so the pixels that
/// differ are its glyphs. Their core, the pixel furthest in luminance from
/// what lies behind it, is the words' colour as drawn, and it must be React's
/// foreground/0, read as a swatch of the token, light and dark. Drawn by
/// `ImageRenderer`, so it runs in `swift test` on the Mac.
final class KozmosDefaultInkTests: XCTestCase {
    private typealias Pixel = (r: UInt8, g: UInt8, b: UInt8, a: UInt8)
    private typealias Part = (String) -> AnyView
    private let words = "Floor plan"

    private static func luminance(_ p: Pixel) -> Double {
        0.2126 * Double(p.r) + 0.7152 * Double(p.g) + 0.0722 * Double(p.b)
    }

    @MainActor private func draw(_ part: Part, _ text: String, _ scheme: ColorScheme) throws -> DrawnPixels {
        try DrawnPixels.draw(
            part(text)
                .padding(8)
                .frame(width: 320, alignment: .leading)
                .background(KozmosColors.primitivesColorsBackground0)
                .environment(\.colorScheme, scheme))
    }

    /// The words' colour at their glyphs' core, and how many pixels differ.
    @MainActor private func core(_ part: Part, _ scheme: ColorScheme) throws -> (ink: Pixel, glyphs: Int)? {
        let drawn = try draw(part, words, scheme)
        let blank = try draw(part, String(repeating: " ", count: words.count), scheme)
        guard drawn.width == blank.width, drawn.height == blank.height else { return nil }
        var best: (ink: Pixel, away: Double)?
        var glyphs = 0
        for py in 0..<drawn.height {
            for px in 0..<drawn.width {
                let point = CGPoint(x: (CGFloat(px) + 0.5) / drawn.scale, y: (CGFloat(py) + 0.5) / drawn.scale)
                let (a, b) = (drawn.pixel(at: point), blank.pixel(at: point))
                let away = abs(Self.luminance(a) - Self.luminance(b))
                guard away > 24 else { continue }
                glyphs += 1
                if best == nil || away > best!.away { best = (a, away) }
            }
        }
        guard let best else { return nil }
        return (best.ink, glyphs)
    }

    @MainActor private func assertDrawsForeground0(_ name: String, _ part: Part,
                                                   file: StaticString = #filePath, line: UInt = #line) throws {
        var wrong: [String] = []
        for scheme in [ColorScheme.light, .dark] {
            let ink = try DrawnPixels.resolved(KozmosColors.primitivesColorsForeground0, in: scheme)
            guard let read = try core(part, scheme) else {
                wrong.append("\(name), \(scheme): drew no words, or laid them out differently as spaces")
                continue
            }
            let matches = DrawnPixels.matches(ink, tolerance: 2)(read.ink.r, read.ink.g, read.ink.b, read.ink.a)
            if read.glyphs < 20 || !matches {
                wrong.append("\(name), \(scheme): its words are (\(read.ink.r), \(read.ink.g), \(read.ink.b)) "
                    + "over \(read.glyphs) pixels, not React's foreground/0 (\(ink.r), \(ink.g), \(ink.b))")
            }
        }
        XCTAssertTrue(wrong.isEmpty, wrong.joined(separator: "\n"), file: file, line: line)
    }

    @MainActor func testTheDefaultTextIsForeground0() throws {
        let text: Part = { AnyView(KozmosText($0)) }
        try assertDrawsForeground0("KozmosText", text)
    }

    @MainActor func testTheDefaultHeadingIsForeground0() throws {
        let heading: Part = { AnyView(KozmosHeading($0, level: .h2)) }
        try assertDrawsForeground0("KozmosHeading", heading)
    }

    @MainActor func testAFieldsLabelIsForeground0() throws {
        let label: Part = { AnyView(KozmosInput(text: .constant(""), label: $0)) }
        try assertDrawsForeground0("KozmosInput's label", label)
    }
}
