#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// The file upload's mark is the muted colour, foreground/400, as React's
/// (`FILE_UPLOAD_DROPZONE_ICON_CLASS`, `text-muted-foreground`) and
/// Compose's, and its words, the browse action, the foreground,
/// foreground/0, as React's `FILE_UPLOAD_DROPZONE_BROWSE_CLASS`
/// (`text-foreground`). SwiftUI left both to the button's default tint, the
/// system blue (owner, 24 Oct), then drew both muted.
///
/// Hosted, as an app shows it, so the button takes the tint a hosting
/// controller gives it; light and dark. Inside the drop area's edge, and
/// clear of its corners, the mark and the words are two runs of rows; each
/// one's ink is its pixel furthest from the page, a glyph's core, held to a
/// swatch of its token within 10 a channel.
final class KozmosFileUploadInkTests: XCTestCase {
    private let size = CGSize(width: 390, height: 200)

    @MainActor private func render<V: View>(_ view: V, _ scheme: ColorScheme) async throws -> RenderedPixels {
        try await RenderedPixels.render(
            view.padding(16)
                .frame(width: size.width, height: size.height, alignment: .topLeading)
                .background(KozmosColors.primitivesColorsBackground0)
                .environment(\.colorScheme, scheme),
            size: size)
    }

    private func hex(_ c: (r: UInt8, g: UInt8, b: UInt8)) -> String { String(format: "#%02X%02X%02X", c.r, c.g, c.b) }

    private func distance(_ a: (r: UInt8, g: UInt8, b: UInt8), _ b: (r: UInt8, g: UInt8, b: UInt8)) -> Int {
        max(abs(Int(a.r) - Int(b.r)), abs(Int(a.g) - Int(b.g)), abs(Int(a.b) - Int(b.b)))
    }

    @MainActor func testTheUploadMarkIsMutedAndTheWordsAreTheForeground() async throws {
        var wrong: [String] = []
        for scheme in [ColorScheme.light, .dark] {
            let muted = try await render(KozmosColors.primitivesColorsForeground400, scheme)
                .color(at: CGPoint(x: size.width / 2, y: size.height / 2))
            let foreground = try await render(KozmosColors.primitivesColorsForeground0, scheme)
                .color(at: CGPoint(x: size.width / 2, y: size.height / 2))
            let drawn = try await render(KozmosFileUpload(), scheme)
            let page = drawn.color(at: CGPoint(x: 2, y: 2))
            func colour(_ x: Int, _ y: Int) -> (r: UInt8, g: UInt8, b: UInt8) {
                drawn.color(at: CGPoint(x: (CGFloat(x) + 0.5) / drawn.scale, y: (CGFloat(y) + 0.5) / drawn.scale))
            }
            // The drop area is 144 tall from 16 down, its edge 1 in from its
            // box: these columns and rows are inside it, clear of its corners.
            let s = drawn.scale
            let columns = Int((16 + 24) * s)...Int((size.width - 16 - 24) * s)
            let rows = Int((16 + 4) * s)...Int((16 + 144 - 4) * s)
            var bands: [ClosedRange<Int>] = []
            for y in rows where columns.contains(where: { distance(colour($0, y), page) > 40 }) {
                if let last = bands.last, last.upperBound == y - 1 { bands[bands.count - 1] = last.lowerBound...y } else { bands.append(y...y) }
            }
            guard bands.count == 2 else {
                wrong.append("\(scheme): \(bands.count) runs of ink inside the drop area, its mark and its words' 2")
                continue
            }
            for (band, name, swatch, token) in [(bands[0], "mark", muted, "foreground/400"), (bands[1], "words", foreground, "foreground/0")] {
                var core = page
                var furthest = -1
                for y in band {
                    for x in columns {
                        let c = colour(x, y)
                        let depth = distance(c, page)
                        if depth > furthest { furthest = depth; core = c }
                    }
                }
                print("File upload iOS, \(scheme): the \(name) is \(hex(core)), \(token) \(hex(swatch))")
                if distance(core, swatch) > 10 {
                    wrong.append("\(scheme): the \(name) is \(hex(core)), not \(token) \(hex(swatch))")
                }
            }
        }
        XCTAssertEqual(wrong, [])
    }
}
#endif
