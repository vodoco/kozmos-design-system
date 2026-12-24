import SwiftUI

/// A mark with tones of its own, the web's `createSymbolIcon`: each layer is
/// drawn at one strength of the foreground colour, and what overlaps inside a
/// layer does not read darker. Its canvas is wider than the icon grid, the
/// pointer in the middle 24 of 36, so at one and a half times the size of the
/// icons beside it its pointer lines up with theirs.
struct KozmosLayeredGlyph {
    /// A solid shape, or a line of its own width, dashed or not.
    struct Mark {
        let data: String
        let line: CGFloat?
        let dashes: [CGFloat]

        init(_ data: String, line: CGFloat? = nil, dashes: [CGFloat] = []) {
            self.data = data
            self.line = line
            self.dashes = dashes
        }
    }

    struct Layer {
        let opacity: Double
        let marks: [Mark]
    }

    let side: CGFloat
    let layers: [Layer]

    /// The mark with its canvas at `size`.
    func painted(size: CGFloat) -> some View {
        ZStack {
            ForEach(layers.indices, id: \.self) { index in
                ZStack {
                    ForEach(layers[index].marks.indices, id: \.self) { mark in
                        painted(layers[index].marks[mark], size: size)
                    }
                }
                .compositingGroup()
                .opacity(layers[index].opacity)
            }
        }
        .frame(width: size, height: size)
        .environment(\.layoutDirection, .leftToRight)
        .accessibilityHidden(true)
    }

    @ViewBuilder private func painted(_ mark: Mark, size: CGFloat) -> some View {
        let unit = size / side
        if let path = KozmosPointrGlyph.outline(mark.data)?.canonicalPath {
            let glyph = KozmosPointrGlyph(canonicalPath: path.applying(CGAffineTransform(scaleX: 24 / side, y: 24 / side)),
                                          isFilled: true)
            if let line = mark.line {
                glyph.stroke(style: StrokeStyle(lineWidth: line * unit, lineCap: .round, lineJoin: .round,
                                                dash: mark.dashes.map { $0 * unit }))
            } else {
                glyph.fill()
            }
        }
    }
}
