import SwiftUI
import XCTest
@testable import Kozmos

/// A chart as it is drawn, in points from its own corner: 40 of the page is
/// round it, for what stands past it.
@MainActor
struct ChartDrawing {
    private static let page: CGFloat = 40
    let pixels: DrawnPixels
    let size: CGSize
    private var scale: CGFloat { pixels.scale }

    init<V: View>(_ chart: V, width: CGFloat = 300, rightToLeft: Bool = false, dark: Bool = false) throws {
        pixels = try Self.draw(
            chart.frame(width: width).padding(Self.page).background(KozmosColors.primitivesColorsBackground0)
                .environment(\.layoutDirection, rightToLeft ? .rightToLeft : .leftToRight)
                .environment(\.locale, Locale(identifier: "en_US"))
                .environment(\.colorScheme, dark ? .dark : .light)
        )
        size = CGSize(width: width, height: pixels.size.height - 2 * Self.page)
    }

    /// In a window where there is one: a chart being read has a view of UIKit's
    /// behind it, which `ImageRenderer` fills with yellow.
    private static func draw<V: View>(_ page: V) throws -> DrawnPixels {
        #if os(iOS)
        let host = UIHostingController(rootView: page)
        if #available(iOS 16.4, *) { host.safeAreaRegions = [] }
        let size = host.sizeThatFits(in: CGSize(width: 2000, height: 2000)), window = UIWindow(frame: CGRect(origin: .zero, size: size))
        window.rootViewController = host
        window.isHidden = false
        defer { window.isHidden = true }
        window.layoutIfNeeded()
        RunLoop.main.run(until: Date().addingTimeInterval(0.05))
        // As the phone draws it: a window's views stand on its own pixels.
        let format = UIGraphicsImageRendererFormat()
        format.scale = window.screen.scale
        let image = UIGraphicsImageRenderer(size: size, format: format).image { host.view.layer.render(in: $0.cgContext) }
        return try DrawnPixels(try XCTUnwrap(image.cgImage), scale: format.scale)
        #else
        return try DrawnPixels.draw(page)
        #endif
    }

    /// The box round everything in a colour, there or in a part of the chart.
    /// A pixel alone in its row is another colour's soft edge.
    func box(_ colour: Color, in part: CGRect? = nil, file: StaticString = #filePath, line: UInt = #line) throws -> CGRect {
        let name = try Self.hex(colour)
        return try XCTUnwrap(box(try matcher(colour), in: part), "nothing is \(name) there", file: file, line: line)
    }

    /// The box round everything drawn in a part of the page that is not the page.
    func ink(in part: CGRect, file: StaticString = #filePath, line: UInt = #line) throws -> CGRect {
        try XCTUnwrap(box({ x, y in
            let at = pixels.pixel(at: CGPoint(x: CGFloat(x) / scale, y: CGFloat(y) / scale))
            return at.r < 200 && at.g < 200
        }, in: part), "nothing is drawn there", file: file, line: line)
    }

    private func box(_ `is`: (Int, Int) -> Bool, in part: CGRect?) -> CGRect? {
        let part = part ?? CGRect(origin: .zero, size: size).insetBy(dx: -Self.page, dy: -Self.page)
        let (left, right) = (Int(((part.minX + Self.page) * scale).rounded()), Int(((part.maxX + Self.page) * scale).rounded()))
        let (top, bottom) = (Int(((part.minY + Self.page) * scale).rounded()), Int(((part.maxY + Self.page) * scale).rounded()))
        var found: (left: Int, right: Int, top: Int, bottom: Int)?
        for y in max(0, top)..<min(pixels.height, bottom) {
            for x in max(0, left)..<min(pixels.width, right) where `is`(x, y) && (`is`(x - 1, y) || `is`(x + 1, y)) {
                found = found.map { (min($0.left, x), max($0.right, x), min($0.top, y), max($0.bottom, y)) } ?? (x, x, y, y)
            }
        }
        guard let box = found else { return nil }
        return CGRect(x: CGFloat(box.left) / scale - Self.page, y: CGFloat(box.top) / scale - Self.page, width: CGFloat(box.right - box.left + 1) / scale, height: CGFloat(box.bottom - box.top + 1) / scale)
    }

    /// How far a colour goes both ways from a point of it, along or down.
    func run(_ colour: Color, _ x: CGFloat, _ y: CGFloat, down: Bool = false, file: StaticString = #filePath, line: UInt = #line) throws -> ClosedRange<CGFloat> {
        let `is` = try matcher(colour)
        let (column, row) = (Int(((x + Self.page) * scale).rounded()), Int(((y + Self.page) * scale).rounded()))
        let on = { (at: Int) in down ? `is`(column, at) : `is`(at, row) }
        let from = down ? row : column
        guard on(from) else {
            XCTFail("\(hex(x, y)) at \(x), \(y), not \(try Self.hex(colour))", file: file, line: line)
            return 0...0
        }
        var (first, last) = (from, from)
        while on(first - 1) { first -= 1 }
        while on(last + 1) { last += 1 }
        return CGFloat(first) / scale - Self.page...CGFloat(last + 1) / scale - Self.page
    }

    /// The first point along a row in a colour, from a point on: forward, or back.
    func meets(_ colour: Color, from x: CGFloat, _ y: CGFloat, back: Bool = false, file: StaticString = #filePath, line: UInt = #line) throws -> CGFloat {
        let `is` = try matcher(colour), name = try Self.hex(colour), row = Int(((y + Self.page) * scale).rounded()), start = Int(((x + Self.page) * scale).rounded())
        let at = try XCTUnwrap((back ? Array((0..<start).reversed()) : Array(start..<pixels.width)).first { `is`($0, row) }, "no \(name) from \(x)", file: file, line: line)
        return CGFloat(back ? at + 1 : at) / scale - Self.page
    }

    /// What is drawn at a point, as `#RRGGBB`.
    func hex(_ x: CGFloat, _ y: CGFloat) -> String {
        let at = pixels.pixel(at: CGPoint(x: x + Self.page, y: y + Self.page))
        return String(format: "#%02X%02X%02X", at.r, at.g, at.b)
    }

    /// A colour as it is on the light page.
    static func hex(_ colour: Color) throws -> String {
        let at = try onPage(colour)
        return String(format: "#%02X%02X%02X", at.r, at.g, at.b)
    }

    private static func onPage(_ colour: Color) throws -> (r: UInt8, g: UInt8, b: UInt8, a: UInt8) {
        try DrawnPixels.resolved(colour, in: .light, over: KozmosColors.primitivesColorsBackground0)
    }

    private func matcher(_ colour: Color) throws -> (Int, Int) -> Bool {
        let matches = DrawnPixels.matches(try Self.onPage(colour), tolerance: 4)
        return { x, y in
            guard (0..<pixels.width).contains(x), (0..<pixels.height).contains(y) else { return false }
            let at = pixels.pixel(at: CGPoint(x: CGFloat(x) / scale, y: CGFloat(y) / scale))
            return matches(at.r, at.g, at.b, at.a)
        }
    }
}
