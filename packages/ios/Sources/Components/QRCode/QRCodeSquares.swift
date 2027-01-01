import CoreImage
import Foundation

/// How much of a code can be covered or dirty and still be read: about 7, 15,
/// 25 and 30 %. More of it makes a denser code.
public enum KozmosQRErrorCorrection: CaseIterable, Sendable {
    case low
    case medium
    case quartile
    case high

    /// Its name to Core Image.
    fileprivate var letter: String {
        switch self {
        case .low: return "L"
        case .medium: return "M"
        case .quartile: return "Q"
        case .high: return "H"
        }
    }
}

/// A QR code's squares, from its text, as Core Image draws them (decision 276).
/// React, Vue and Compose encode the text themselves and are held to the same
/// squares (`packages/react/src/recipes/qr-code.fixtures.json`).
struct QRCodeSquares: Equatable {
    /// How many squares the code is wide and tall.
    let size: Int
    private let dark: [Bool]

    /// The smallest code that holds `text` at `level`, or nil when none does:
    /// over 2,953 bytes at `.low`, or 2,331 at `.medium`.
    init?(_ text: String, level: KozmosQRErrorCorrection = .medium) {
        guard let filter = CIFilter(name: "CIQRCodeGenerator") else { return nil }
        filter.setValue(Data(text.utf8), forKey: "inputMessage")
        filter.setValue(level.letter, forKey: "inputCorrectionLevel")
        guard let image = filter.outputImage else { return nil }
        // One pixel a square, inside one light pixel all round.
        let squares = image.extent.insetBy(dx: 1, dy: 1)
        let size = Int(squares.width)
        var pixels = [UInt8](repeating: 0, count: size * size * 4)
        Self.context.render(
            image,
            toBitmap: &pixels,
            rowBytes: size * 4,
            bounds: squares,
            format: .RGBA8,
            colorSpace: CGColorSpaceCreateDeviceRGB()
        )
        self.size = size
        self.dark = stride(from: 0, to: pixels.count, by: 4).map { pixels[$0] < 128 }
    }

    func isDark(x: Int, y: Int) -> Bool {
        dark[y * size + x]
    }

    private static let context = CIContext(options: [.useSoftwareRenderer: true, .cacheIntermediates: false])
}
