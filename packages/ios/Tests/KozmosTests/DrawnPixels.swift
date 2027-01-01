import SwiftUI
import XCTest

/// What a view draws, read back in points — with no window and no simulator.
///
/// `RenderedPixels` hosts a view in UIKit, so it is iOS-only and only runs
/// where someone points xcodebuild at a simulator. `ImageRenderer` draws on a
/// Mac as well, so a test built on this runs in `swift test`, which is what CI
/// runs. It draws only what SwiftUI draws itself — shapes, text, plain
/// buttons — which is all a placeholder or a floor's marker is. Where nothing
/// is drawn the pixel is clear, so a shape's corners can be told from its body.
struct DrawnPixels {
    let width: Int
    let height: Int
    let scale: CGFloat
    private let rgba: [UInt8]

    @MainActor
    static func draw<V: View>(_ view: V, scale: CGFloat = 2) throws -> DrawnPixels {
        let renderer = ImageRenderer(content: view)
        renderer.scale = scale
        let image = try XCTUnwrap(renderer.cgImage, "nothing was drawn")
        return try DrawnPixels(image, scale: scale)
    }

    init(_ image: CGImage, scale: CGFloat) throws {
        self.scale = scale
        width = image.width
        height = image.height
        var buffer = [UInt8](repeating: 0, count: width * height * 4)
        let context = try XCTUnwrap(CGContext(
            data: &buffer, width: width, height: height, bitsPerComponent: 8, bytesPerRow: width * 4,
            space: CGColorSpaceCreateDeviceRGB(),
            bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue | CGBitmapInfo.byteOrder32Big.rawValue))
        context.draw(image, in: CGRect(x: 0, y: 0, width: width, height: height))
        rgba = buffer
    }

    private init(width: Int, height: Int, scale: CGFloat, rgba: [UInt8]) {
        self.width = width
        self.height = height
        self.scale = scale
        self.rgba = rgba
    }

    /// What is drawn inside `region` (in points, to the nearest pixel), as a
    /// drawing of its own: a part's icon, to compare with the icon drawn alone.
    func cropped(to region: CGRect) -> DrawnPixels {
        let x0 = min(max(0, Int((region.minX * scale).rounded())), width)
        let x1 = min(max(x0, Int((region.maxX * scale).rounded())), width)
        let y0 = min(max(0, Int((region.minY * scale).rounded())), height)
        let y1 = min(max(y0, Int((region.maxY * scale).rounded())), height)
        var part: [UInt8] = []
        part.reserveCapacity((x1 - x0) * (y1 - y0) * 4)
        for y in y0..<y1 {
            let start = (y * width + x0) * 4
            part.append(contentsOf: rgba[start..<start + (x1 - x0) * 4])
        }
        return DrawnPixels(width: x1 - x0, height: y1 - y0, scale: scale, rgba: part)
    }

    /// The drawing's size, in points.
    var size: CGSize { CGSize(width: CGFloat(width) / scale, height: CGFloat(height) / scale) }

    /// The colour and coverage drawn at a point, in points.
    func pixel(at point: CGPoint) -> (r: UInt8, g: UInt8, b: UInt8, a: UInt8) {
        let x = min(max(Int(point.x * scale), 0), width - 1)
        let y = min(max(Int(point.y * scale), 0), height - 1)
        let i = (y * width + x) * 4
        return (rgba[i], rgba[i + 1], rgba[i + 2], rgba[i + 3])
    }

    /// Whether something covers the point, rather than the clear it started as.
    func isDrawn(at point: CGPoint) -> Bool { pixel(at: point).a > 200 }

    /// The bounding box, in points, of the pixels that match; nil when none does.
    func boundingBox(where matches: (UInt8, UInt8, UInt8, UInt8) -> Bool) -> CGRect? {
        var minX = Int.max, minY = Int.max, maxX = -1, maxY = -1
        for y in 0..<height {
            for x in 0..<width {
                let i = (y * width + x) * 4
                if matches(rgba[i], rgba[i + 1], rgba[i + 2], rgba[i + 3]) {
                    minX = min(minX, x); maxX = max(maxX, x); minY = min(minY, y); maxY = max(maxY, y)
                }
            }
        }
        guard maxX >= 0 else { return nil }
        return CGRect(x: CGFloat(minX) / scale, y: CGFloat(minY) / scale,
                      width: CGFloat(maxX - minX + 1) / scale, height: CGFloat(maxY - minY + 1) / scale)
    }

    /// Runs of pixel rows holding a match, top to bottom, each the bounding
    /// box of its matches in points: the lines of drawn text, when nothing
    /// else is drawn.
    func bands(where matches: (UInt8, UInt8, UInt8, UInt8) -> Bool) -> [CGRect] {
        var bands: [CGRect] = []
        var run: (minX: Int, maxX: Int, minY: Int, maxY: Int)?
        func close() {
            guard let r = run else { return }
            bands.append(CGRect(x: CGFloat(r.minX) / scale, y: CGFloat(r.minY) / scale,
                                width: CGFloat(r.maxX - r.minX + 1) / scale, height: CGFloat(r.maxY - r.minY + 1) / scale))
            run = nil
        }
        for y in 0..<height {
            var rowMin = Int.max, rowMax = -1
            for x in 0..<width {
                let i = (y * width + x) * 4
                if matches(rgba[i], rgba[i + 1], rgba[i + 2], rgba[i + 3]) { rowMin = min(rowMin, x); rowMax = max(rowMax, x) }
            }
            if rowMax < 0 { close(); continue }
            if let r = run {
                run = (min(r.minX, rowMin), max(r.maxX, rowMax), r.minY, y)
            } else {
                run = (rowMin, rowMax, y, y)
            }
        }
        close()
        return bands
    }

    /// The bounding box, in points, of the pixels inside `region` (in points)
    /// that match; nil when none does.
    func boundingBox(in region: CGRect, where matches: (UInt8, UInt8, UInt8, UInt8) -> Bool) -> CGRect? {
        let x0 = max(0, Int(region.minX * scale)), x1 = min(width, Int(region.maxX * scale))
        let y0 = max(0, Int(region.minY * scale)), y1 = min(height, Int(region.maxY * scale))
        guard x0 < x1, y0 < y1 else { return nil }
        var minX = Int.max, minY = Int.max, maxX = -1, maxY = -1
        for y in y0..<y1 {
            for x in x0..<x1 {
                let i = (y * width + x) * 4
                if matches(rgba[i], rgba[i + 1], rgba[i + 2], rgba[i + 3]) {
                    minX = min(minX, x); maxX = max(maxX, x); minY = min(minY, y); maxY = max(maxY, y)
                }
            }
        }
        guard maxX >= 0 else { return nil }
        return CGRect(x: CGFloat(minX) / scale, y: CGFloat(minY) / scale,
                      width: CGFloat(maxX - minX + 1) / scale, height: CGFloat(maxY - minY + 1) / scale)
    }

    /// The darkest opaque pixel inside `region` (in points): on a plain fill,
    /// the colour of the text drawn on it, where a stroke covers a pixel whole.
    func darkest(in region: CGRect) -> (r: UInt8, g: UInt8, b: UInt8, a: UInt8)? {
        let x0 = max(0, Int(region.minX * scale)), x1 = min(width, Int(region.maxX * scale))
        let y0 = max(0, Int(region.minY * scale)), y1 = min(height, Int(region.maxY * scale))
        var found: (r: UInt8, g: UInt8, b: UInt8, a: UInt8)?
        var lightest = Int.max
        for y in y0..<y1 {
            for x in x0..<x1 {
                let i = (y * width + x) * 4
                guard rgba[i + 3] > 240 else { continue }
                let lightness = Int(rgba[i]) + Int(rgba[i + 1]) + Int(rgba[i + 2])
                if lightness < lightest {
                    lightest = lightness
                    found = (rgba[i], rgba[i + 1], rgba[i + 2], rgba[i + 3])
                }
            }
        }
        return found
    }

    /// How many pixels inside `region` (in points) match.
    func count(in region: CGRect, where matches: (UInt8, UInt8, UInt8, UInt8) -> Bool) -> Int {
        let x0 = max(0, Int(region.minX * scale)), x1 = min(width, Int(region.maxX * scale))
        let y0 = max(0, Int(region.minY * scale)), y1 = min(height, Int(region.maxY * scale))
        guard x0 < x1, y0 < y1 else { return 0 }
        var found = 0
        for y in y0..<y1 {
            for x in x0..<x1 {
                let i = (y * width + x) * 4
                if matches(rgba[i], rgba[i + 1], rgba[i + 2], rgba[i + 3]) { found += 1 }
            }
        }
        return found
    }

    /// The pixels inside `region` (in points) that are neither `ground`, nor
    /// one of `inks`, nor an edge blending one into the ground: anything else
    /// drawn there, a bezel's grey or a greyed label. Each is where it is, in
    /// points, and its colour. Opaque grounds only: a blend is read as how far
    /// a pixel has gone from the ground toward an ink, in the channel they
    /// differ most in, and the other two must have gone as far, within
    /// `tolerance` levels.
    func strays(in region: CGRect, ground: (r: UInt8, g: UInt8, b: UInt8, a: UInt8),
                inks: [(r: UInt8, g: UInt8, b: UInt8, a: UInt8)], tolerance: Double = 10)
        -> [(point: CGPoint, colour: (r: UInt8, g: UInt8, b: UInt8, a: UInt8))] {
        let x0 = max(0, Int(region.minX * scale)), x1 = min(width, Int(region.maxX * scale))
        let y0 = max(0, Int(region.minY * scale)), y1 = min(height, Int(region.maxY * scale))
        guard x0 < x1, y0 < y1 else { return [] }
        let from = [Double(ground.r), Double(ground.g), Double(ground.b)]
        func blends(_ p: [Double], toward ink: (r: UInt8, g: UInt8, b: UInt8, a: UInt8)) -> Bool {
            let to = [Double(ink.r), Double(ink.g), Double(ink.b)]
            let widest = (0..<3).max { abs(to[$0] - from[$0]) < abs(to[$1] - from[$1]) }!
            guard abs(to[widest] - from[widest]) > 0 else { return zip(p, from).allSatisfy { abs($0 - $1) <= tolerance } }
            let t = (p[widest] - from[widest]) / (to[widest] - from[widest])
            guard t > -0.05, t < 1.05 else { return false }
            return (0..<3).allSatisfy { abs(p[$0] - (from[$0] + t * (to[$0] - from[$0]))) <= tolerance }
        }
        var found: [(point: CGPoint, colour: (r: UInt8, g: UInt8, b: UInt8, a: UInt8))] = []
        // Most of a drawing is a few flat colours: each is read once.
        var known: [UInt32: Bool] = [:]
        for y in y0..<y1 {
            for x in x0..<x1 {
                let i = (y * width + x) * 4
                let colour = UInt32(rgba[i]) << 16 | UInt32(rgba[i + 1]) << 8 | UInt32(rgba[i + 2])
                let isKnown = known[colour] ?? {
                    let p = [Double(rgba[i]), Double(rgba[i + 1]), Double(rgba[i + 2])]
                    let blended = inks.contains { blends(p, toward: $0) }
                    known[colour] = blended
                    return blended
                }()
                if isKnown { continue }
                found.append((CGPoint(x: (CGFloat(x) + 0.5) / scale, y: (CGFloat(y) + 0.5) / scale),
                              (rgba[i], rgba[i + 1], rgba[i + 2], rgba[i + 3])))
            }
        }
        return found
    }

    /// The largest difference, in any channel of any pixel, between two
    /// drawings of one size; nil when their sizes differ. Two renders of the
    /// same view are not bit-for-bit alike once anything else has been drawn:
    /// shadows and antialiased edges move by a level or two, so a comparison
    /// allows that much and no more.
    func largestDifference(from other: DrawnPixels) -> Int? {
        guard width == other.width, height == other.height else { return nil }
        var largest = 0
        for i in rgba.indices {
            largest = max(largest, abs(Int(rgba[i]) - Int(other.rgba[i])))
        }
        return largest
    }

    /// A token as it resolves in a colour scheme: drawn as a swatch and read
    /// back, so a test compares against the token and never against a copy of
    /// its hex. One that is seen through is read `over` what is under it.
    @MainActor
    static func resolved(_ color: Color, in scheme: ColorScheme, over page: Color = .clear) throws -> (r: UInt8, g: UInt8, b: UInt8, a: UInt8) {
        let swatch = try draw(Rectangle().fill(color).background(page).frame(width: 4, height: 4).environment(\.colorScheme, scheme))
        return swatch.pixel(at: CGPoint(x: 2, y: 2))
    }

    /// Opaque and close to a colour, channel by channel.
    static func matches(_ colour: (r: UInt8, g: UInt8, b: UInt8, a: UInt8), tolerance: Int = 6)
        -> (UInt8, UInt8, UInt8, UInt8) -> Bool {
        { r, g, b, a in
            a > 240
                && abs(Int(r) - Int(colour.r)) <= tolerance
                && abs(Int(g) - Int(colour.g)) <= tolerance
                && abs(Int(b) - Int(colour.b)) <= tolerance
        }
    }
}

extension XCTestCase {
    /// Whether `drawn` draws as `expected` does, light and dark. A catalog
    /// colour is a new value each time it is read, so `==` never holds
    /// between two reads of one token: what they draw is compared instead.
    /// Both nil holds too; `.clear` is compared as itself, since a swatch of
    /// it draws nothing to read.
    @MainActor func assertSameColour(
        _ drawn: Color?, _ expected: Color?, _ message: String,
        file: StaticString = #filePath, line: UInt = #line
    ) throws {
        guard let drawn, let expected else {
            XCTAssertTrue(drawn == nil && expected == nil, "\(message): one is nil", file: file, line: line)
            return
        }
        if expected == .clear || drawn == .clear {
            XCTAssertEqual(drawn, expected, message, file: file, line: line)
            return
        }
        for scheme in [ColorScheme.light, .dark] {
            let a = try DrawnPixels.resolved(drawn, in: scheme), b = try DrawnPixels.resolved(expected, in: scheme)
            XCTAssertTrue(a == b, "\(message), \(scheme): \(a), not \(b)", file: file, line: line)
        }
    }
}

/// Two views drawn alike, but for one shade: a view drawn twice is a shade out
/// at a few points of its letters now and then, and a look that changed is
/// more.
func assertDrawnAlike(_ one: DrawnPixels, _ other: DrawnPixels, _ message: String = "", file: StaticString = #filePath, line: UInt = #line) {
    guard let apart = one.largestDifference(from: other) else { return XCTFail("not the same size. \(message)", file: file, line: line) }
    XCTAssertLessThanOrEqual(apart, 1, message, file: file, line: line)
}
