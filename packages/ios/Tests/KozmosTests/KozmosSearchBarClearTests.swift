#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// GAP-521: SearchBar's clear is React's muted pair, a 24 disc in the muted
/// fill (`bg-muted`, background/100) with its X in the muted foreground
/// (foreground/400), in light and dark. SwiftUI's disc was background/300,
/// darker than React's in both.
///
/// The bar is drawn with its query and again empty, so the pixels that differ
/// at its end are the clear's: the colour most of them share is the disc's,
/// and the one furthest from it, the X's core.
final class KozmosSearchBarClearTests: XCTestCase {
    private let size = CGSize(width: 320, height: 76)
    private typealias RGB = (r: UInt8, g: UInt8, b: UInt8)

    private func bar(_ text: String, _ scheme: ColorScheme) -> some View {
        KozmosSearchBar(text: .constant(text), placeholder: "Search")
            .padding(16)
            .background(KozmosColors.primitivesColorsBackground0)
            .environment(\.colorScheme, scheme)
    }

    private static func distance(_ a: RGB, _ b: RGB) -> Int {
        abs(Int(a.r) - Int(b.r)) + abs(Int(a.g) - Int(b.g)) + abs(Int(a.b) - Int(b.b))
    }

    @MainActor private func swatch(_ color: Color, _ scheme: ColorScheme) async throws -> RGB {
        try await RenderedPixels.render(color.environment(\.colorScheme, scheme), size: CGSize(width: 8, height: 8))
            .color(at: CGPoint(x: 4, y: 4))
    }

    /// The clear's disc and X, as drawn in `scheme`.
    @MainActor private func clear(_ scheme: ColorScheme) async throws -> (disc: RGB, mark: RGB)? {
        let filled = try await RenderedPixels.render(bar("sta", scheme), size: size)
        let empty = try await RenderedPixels.render(bar("", scheme), size: size)
        var counts: [Int: (RGB, Int)] = [:]
        var differing: [RGB] = []
        // The last 76 points: the 44 clear, the bar's end and the padding.
        for py in 0..<filled.height {
            for px in Int((size.width - 76) * filled.scale)..<filled.width {
                let point = CGPoint(x: (CGFloat(px) + 0.5) / filled.scale, y: (CGFloat(py) + 0.5) / filled.scale)
                let (a, b) = (filled.color(at: point), empty.color(at: point))
                guard Self.distance(a, b) > 6 else { continue }
                differing.append(a)
                let key = Int(a.r) << 16 | Int(a.g) << 8 | Int(a.b)
                counts[key] = (a, (counts[key]?.1 ?? 0) + 1)
            }
        }
        guard let disc = counts.values.max(by: { $0.1 < $1.1 })?.0,
              let mark = differing.max(by: { Self.distance($0, disc) < Self.distance($1, disc) })
        else { return nil }
        return (disc, mark)
    }

    @MainActor func testTheClearIsReactsMutedPairInBothAppearances() async throws {
        var wrong: [String] = []
        for scheme in [ColorScheme.light, .dark] {
            guard let drawn = try await clear(scheme) else {
                wrong.append("\(scheme): no clear drawn")
                continue
            }
            let fill = try await swatch(KozmosColors.primitivesColorsBackground100, scheme)
            let old = try await swatch(KozmosColors.primitivesColorsBackground300, scheme)
            let ink = try await swatch(KozmosColors.primitivesColorsForeground400, scheme)
            if Self.distance(drawn.disc, fill) > 6 || Self.distance(drawn.disc, fill) >= Self.distance(drawn.disc, old) {
                wrong.append("\(scheme): the disc is (\(drawn.disc.r), \(drawn.disc.g), \(drawn.disc.b)), not background/100 (\(fill.r), \(fill.g), \(fill.b))")
            }
            if Self.distance(drawn.mark, ink) > 24 {
                wrong.append("\(scheme): the X's core is (\(drawn.mark.r), \(drawn.mark.g), \(drawn.mark.b)), not foreground/400 (\(ink.r), \(ink.g), \(ink.b))")
            }
        }
        XCTAssertTrue(wrong.isEmpty, wrong.joined(separator: "\n"))
    }
}
#endif
