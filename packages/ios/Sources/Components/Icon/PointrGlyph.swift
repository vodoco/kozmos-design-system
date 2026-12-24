import SwiftUI

/// Kozmos's own artwork: a Pointr Icon Library outline, drawn from Pointr's
/// own path on the icons' 24 grid, or a solid shape (Pointr's wayfinding
/// artwork from Pointr Maps - Express, and this system's own marks), which
/// `painted(size:)` fills where it strokes an outline. The paths are the ones
/// React draws, generated from packages/icons.
struct KozmosPointrGlyph: Shape {
    /// The artwork on the 24 grid.
    let canonicalPath: Path
    /// A solid shape, filled with the nonzero rule as React fills it, rather
    /// than an outline stroked 2 on the grid.
    var isFilled = false

    /// Draws nothing.
    static let empty = KozmosPointrGlyph(canonicalPath: Path())

    /// The glyph a name the web registry knows draws, but for a wayfinding
    /// one, which `navigationArtwork` draws: generated from packages/icons
    /// into PointrIcons.generated.swift, never copied by hand (decision 299).
    static func named(_ name: String) -> KozmosPointrGlyph? {
        read("name \(name)") {
            if let data = KozmosPointrIconPaths.data(name) { return outline(data.joined(separator: " ")) }
            return KozmosPointrIconPaths.symbol(name).flatMap { symbol in
                solid(symbol.paths.joined(separator: " "), x: symbol.x, y: symbol.y, side: symbol.side)
            }
        }
    }

    /// The outline a part draws by its export's name, as React's part imports
    /// it, under no name `KozmosIcon` takes (decision 121).
    static func part(_ component: String) -> KozmosPointrGlyph? {
        read("part \(component)") {
            KozmosPointrIconPaths.part(component).flatMap { outline($0.joined(separator: " ")) }
        }
    }

    /// A glyph read once: a row of a long list asks for its mark each time it
    /// is drawn, and the path is a string to read.
    private static func read(_ key: String, _ glyph: () -> KozmosPointrGlyph?) -> KozmosPointrGlyph? {
        if let kept = readGlyphs.object(forKey: key as NSString) { return kept.glyph }
        guard let glyph = glyph() else { return nil }
        readGlyphs.setObject(ReadGlyph(glyph), forKey: key as NSString)
        return glyph
    }

    private final class ReadGlyph {
        let glyph: KozmosPointrGlyph
        init(_ glyph: KozmosPointrGlyph) { self.glyph = glyph }
    }

    private static let readGlyphs = NSCache<NSString, ReadGlyph>()

    /// A solid mark from its path data on its own squared viewBox, fitted to
    /// the 24 grid and filled with the nonzero rule, as React fills a taxonomy
    /// symbol.
    static func solid(_ data: String, x: Double, y: Double, side: Double) -> KozmosPointrGlyph? {
        guard side > 0, let path = outline(data)?.canonicalPath else { return nil }
        let fit = CGAffineTransform(translationX: -x, y: -y).concatenating(CGAffineTransform(scaleX: 24 / side, y: 24 / side))
        return KozmosPointrGlyph(canonicalPath: path.applying(fit), isFilled: true)
    }

    /// Pointr's wayfinding artwork, by its kind in the generated paths:
    /// filled when the source draws it solid, as all the Express glyphs are.
    static func wayfinding(_ kind: String) -> KozmosPointrGlyph? {
        guard let path = KozmosNavigationGlyphPaths.path(kind) else { return nil }
        return KozmosPointrGlyph(canonicalPath: path, isFilled: KozmosNavigationGlyphPaths.filled.contains(kind))
    }

    /// The wayfinding artwork a product draws by name: the kebab case of the
    /// names `@kozmos-ds/icons` exports it under, as the web and Compose take
    /// it. The directions draw fifteen of the 23.
    static func navigationArtwork(_ name: String) -> KozmosPointrGlyph? {
        KozmosPointrIconPaths.wayfinding(name).flatMap(wayfinding)
    }

    /// An outline from Pointr's path data, copied as `icons.generated.ts`
    /// spells it: absolute M, L, H, V, C and Z. Any other command gives nil,
    /// so an outline that needs one fails its test instead of drawing wrong.
    static func outline(_ data: String) -> KozmosPointrGlyph? {
        var commands: [(command: Character, values: [CGFloat])] = []
        var number = ""
        func flush() -> Bool {
            defer { number = "" }
            guard !number.isEmpty else { return true }
            guard let value = Double(number), !commands.isEmpty else { return false }
            commands[commands.count - 1].values.append(CGFloat(value))
            return true
        }
        for character in data {
            if character.isLetter {
                guard flush() else { return nil }
                commands.append((character, []))
            } else if character == " " || character == "," {
                guard flush() else { return nil }
            } else if character == "-" {
                // A minus starts the next number: "1-2" is two.
                guard flush() else { return nil }
                number = "-"
            } else {
                number.append(character)
            }
        }
        guard flush() else { return nil }

        var path = Path()
        var start = CGPoint.zero
        var current = CGPoint.zero
        for (command, values) in commands {
            let arity: Int
            switch command {
            case "M", "L": arity = 2
            case "H", "V": arity = 1
            case "C": arity = 6
            case "Z": arity = 0
            default: return nil
            }
            if arity == 0 {
                guard values.isEmpty else { return nil }
                path.closeSubpath()
                current = start
                continue
            }
            guard !values.isEmpty, values.count % arity == 0 else { return nil }
            for index in stride(from: 0, to: values.count, by: arity) {
                let v = Array(values[index..<index + arity])
                switch command {
                case "M" where index == 0:
                    current = CGPoint(x: v[0], y: v[1])
                    start = current
                    path.move(to: current)
                case "M", "L":
                    // Pairs after a move's first are lines, as SVG reads them.
                    current = CGPoint(x: v[0], y: v[1])
                    path.addLine(to: current)
                case "H":
                    current = CGPoint(x: v[0], y: current.y)
                    path.addLine(to: current)
                case "V":
                    current = CGPoint(x: current.x, y: v[0])
                    path.addLine(to: current)
                default:
                    current = CGPoint(x: v[4], y: v[5])
                    path.addCurve(to: current, control1: CGPoint(x: v[0], y: v[1]), control2: CGPoint(x: v[2], y: v[3]))
                }
            }
        }
        return KozmosPointrGlyph(canonicalPath: path)
    }

    func path(in rect: CGRect) -> Path {
        let scale = min(rect.width, rect.height) / 24
        return canonicalPath.applying(CGAffineTransform(a: scale, b: 0, c: 0, d: scale, tx: rect.minX, ty: rect.minY))
    }

    /// Pointr's artwork is physical, as React's is: an arrow up and to the
    /// right points there in every language. `KozmosIcon` and
    /// `KozmosDirectionGlyph` draw it in a left-to-right environment; this
    /// says the same of the shape, which SwiftUI would otherwise mirror right
    /// to left in an app that deploys to iOS 17 or later.
    @available(iOS 17.0, macOS 14.0, *)
    var layoutDirectionBehavior: LayoutDirectionBehavior { .fixed }

    /// The glyph as its artwork is drawn at a size: a solid shape filled, an
    /// outline stroked 2 on the grid.
    @ViewBuilder func painted(size: CGFloat) -> some View {
        if isFilled {
            fill()
        } else {
            stroke(style: Self.style(size: size))
        }
    }

    /// Stroke 2 on the 24 grid, with round caps and joins, as every Pointr
    /// outline is: 2 × size / 24 at any size.
    static func style(size: CGFloat) -> StrokeStyle {
        StrokeStyle(lineWidth: KozmosDimensions.primitivesIconStrokeMd * size / 24, lineCap: .round, lineJoin: .round)
    }
}
