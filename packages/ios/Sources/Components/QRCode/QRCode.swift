import os
import SwiftUI

/// A text, usually a web address, as a code to scan (GAP-126), as React's
/// `QRCode` draws it: black squares on a white tile in every theme, never
/// mirrored, every square the same whole number of the screen's pixels. Smart
/// Invert leaves it as it is. It is an image, not a control.
///
/// Keep `value` short: a longer one makes more and smaller squares. `label` says
/// what the code opens, in your words: "Opens the route on your phone".
/// VoiceOver finds one image with that name. `size` is the whole tile's, and
/// `errorCorrection` how much of the code can be covered or dirty and still be
/// read.
///
/// With no text nothing is drawn. Nor is it for one no code can hold (over 2,331
/// bytes, or 1,273 to 2,953 by `errorCorrection`), which a debug build logs.
public struct KozmosQRCode: View {
    let value: String
    let label: String
    let size: CGFloat
    let errorCorrection: KozmosQRErrorCorrection

    public init(
        value: String,
        label: String,
        size: CGFloat = 132,
        errorCorrection: KozmosQRErrorCorrection = .medium
    ) {
        self.value = value
        self.label = label
        self.size = size
        self.errorCorrection = errorCorrection
    }

    public var body: some View {
        if !value.isEmpty {
            if let squares = QRCodeSquares(value, level: errorCorrection) {
                QRCodeTile(squares: squares, size: size)
                    .accessibilityElement(children: .ignore)
                    .accessibilityLabel(label)
                    .accessibilityAddTraits(.isImage)
                    .accessibilityIgnoresInvertColors()
            } else {
                let _ = Self.report("KozmosQRCode draws nothing. A QR code can't hold this text: \(value.count) characters at \(errorCorrection) error correction.")
            }
        }
    }

    #if DEBUG
    /// Where a problem's words go; a test puts its own here.
    static var log: (String) -> Void = { message in
        Logger(subsystem: "com.kozmos", category: "content").warning("\(message, privacy: .public)")
    }
    #endif

    private static func report(_ problem: String) {
        #if DEBUG
        log(problem)
        #endif
    }
}

/// The tile and the squares on it. A square is the most of the screen's pixels
/// that fit with four light squares on every side; what is left over widens the
/// light edge. Where not one pixel fits, the squares are part of one.
private struct QRCodeTile: View {
    let squares: QRCodeSquares
    let size: CGFloat
    @Environment(\.displayScale) private var displayScale

    var body: some View {
        let pixels = size * displayScale
        let fits = pixels / CGFloat(squares.size + 8)
        let square = fits >= 1 ? fits.rounded(.down) : fits
        let edge = (pixels - CGFloat(squares.size) * square) / 2
        let start = fits >= 1 ? edge.rounded(.down) : edge
        // The tile's corner never reaches a square.
        RoundedRectangle(cornerRadius: min(8, edge / displayScale))
            .fill(KozmosColors.primitivesColorsWhite)
            .overlay {
                QRCodeInk(squares: squares, start: start / displayScale, square: square / displayScale)
                    .fill(Color.black, style: FillStyle(antialiased: false))
            }
            .frame(width: size, height: size)
    }
}

/// The dark squares as one path of whole runs: squares drawn one by one can show
/// the tile between them.
private struct QRCodeInk: Shape {
    let squares: QRCodeSquares
    let start: CGFloat
    let square: CGFloat

    func path(in rect: CGRect) -> Path {
        Path { path in
            for y in 0..<squares.size {
                var x = 0
                while x < squares.size {
                    let from = x
                    while x < squares.size, squares.isDark(x: x, y: y) { x += 1 }
                    if x > from {
                        path.addRect(CGRect(
                            x: rect.minX + start + CGFloat(from) * square,
                            y: rect.minY + start + CGFloat(y) * square,
                            width: CGFloat(x - from) * square,
                            height: square
                        ))
                    }
                    x += 1
                }
            }
        }
    }

    /// A code is never mirrored.
    @available(iOS 17.0, macOS 14.0, *)
    var layoutDirectionBehavior: LayoutDirectionBehavior { .fixed }
}

#Preview {
    KozmosQRCode(value: "https://example.com/r/4x9k2", label: "Opens the route on your phone")
        .padding()
}
