import SwiftUI
import XCTest
@testable import Kozmos

/// GAP-126: what is drawn of a code, pixel by pixel, and what VoiceOver finds.
final class KozmosQRCodeTests: XCTestCase {
    private static let route = "https://example.com/r/4x9k2"
    private static let opens = "Opens the route on your phone"

    /// `view` as it is painted on the page: a row of the screen's pixels to a
    /// string, black `#`, white `.`, and anything else `?`.
    @MainActor private func painted<V: View>(_ view: V, scale: CGFloat = 2, _ scheme: ColorScheme = .light,
                                             _ direction: LayoutDirection = .leftToRight) throws -> [String] {
        marks(try DrawnPixels.draw(view.background(KozmosColors.primitivesColorsBackground50)
            .environment(\.layoutDirection, direction).environment(\.colorScheme, scheme), scale: scale))
    }

    private func marks(_ drawn: DrawnPixels) -> [String] {
        (0..<drawn.height).map { y in
            String((0..<drawn.width).map { x -> Character in
                let p = drawn.pixel(at: CGPoint(x: (CGFloat(x) + 0.5) / drawn.scale, y: (CGFloat(y) + 0.5) / drawn.scale))
                switch (p.r, p.g, p.b, p.a) {
                case (0, 0, 0, 255): return "#"
                case (255, 255, 255, 255): return "."
                default: return "?"
                }
            })
        }
    }

    /// The code inside its light edge, and how wide that is: top, left, bottom, right.
    private func inside(_ tile: [String]) throws -> (squares: [String], edges: [Int]) {
        let rows = tile.map(Array.init)
        let dark = rows.indices.filter { rows[$0].contains("#") }
        let top = try XCTUnwrap(dark.first, "no code is drawn"), bottom = try XCTUnwrap(dark.last)
        let left = try XCTUnwrap(dark.compactMap { rows[$0].firstIndex(of: "#") }.min())
        let right = try XCTUnwrap(dark.compactMap { rows[$0].lastIndex(of: "#") }.max())
        return (rows[top...bottom].map { String($0[left...right]) }, [top, left, rows.count - 1 - bottom, rows[0].count - 1 - right])
    }

    /// Every pixel the code should have: each of the encoder's squares as
    /// `square` by `square` of them.
    private func wanted(_ square: Int, _ level: KozmosQRErrorCorrection = .medium) throws -> [String] {
        let squares = try XCTUnwrap(QRCodeSquares(Self.route, level: level))
        return (0..<squares.size * square).map { y in
            String((0..<squares.size * square).map { x in squares.isDark(x: x / square, y: y / square) ? "#" : "." })
        }
    }

    private static func code(_ size: CGFloat = 132, _ level: KozmosQRErrorCorrection = .medium) -> KozmosQRCode {
        KozmosQRCode(value: route, label: opens, size: size, errorCorrection: level)
    }

    @MainActor func testEveryPixelIsTheEncodersInLightAndDarkAndRightToLeft() throws {
        for (scale, square) in [(2, 7), (3, 10)] {
            for scheme in [ColorScheme.light, .dark] {
                for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                    let name = "\(scale)x, \(scheme), \(direction)"
                    let tile = try painted(Self.code(), scale: CGFloat(scale), scheme, direction)
                    XCTAssertEqual(tile.count, 132 * scale, name)
                    let (squares, edges) = try inside(tile)
                    XCTAssertTrue(squares == (try wanted(square)), "\(name): not the encoder's squares, \(square) by \(square)")
                    XCTAssertTrue(edges.allSatisfy { $0 >= 4 * square }, "\(name): not four light squares on every side: \(edges)")
                }
            }
        }
    }

    @MainActor func testTheTileIsWhiteToItsEdgesInDarkButForItsCorners() throws {
        let tile = try painted(Self.code(), .dark).map(Array.init)
        XCTAssertEqual(tile.count, 264)
        // A corner of 8: the dark at its very tip, and white 3 in from both edges.
        for (x, y) in [(0, 0), (263, 0), (0, 263), (263, 263)] { XCTAssertEqual(tile[y][x], "?", "\(x), \(y)") }
        for (x, y) in [(6, 6), (257, 6), (6, 257), (257, 257)] { XCTAssertEqual(tile[y][x], ".", "\(x), \(y)") }
        // A smooth corner of 8 is 12.2 along each edge.
        for along in 25..<239 {
            XCTAssertEqual(String([tile[0][along], tile[263][along], tile[along][0], tile[along][263]]), "....", "\(along)")
        }
    }

    @MainActor func testEachLevelIsItsOwnCode() throws {
        for level in KozmosQRErrorCorrection.allCases {
            let across = try XCTUnwrap(QRCodeSquares(Self.route, level: level)).size
            let (squares, _) = try inside(painted(Self.code(132, level)))
            XCTAssertTrue(squares == (try wanted(264 / (across + 8), level)), "\(level)")
        }
    }

    /// 37 squares in 32 pixels.
    @MainActor func testWhereNotOnePixelFitsASquareTheCodeIsStillInsideItsTile() throws {
        let tile = try painted(Self.code(16))
        let (squares, edges) = try inside(tile)
        XCTAssertTrue(edges.allSatisfy { (2...4).contains($0) }, "no edge on every side: \(edges)")
        XCTAssertFalse(squares.contains { $0.contains("?") }, "grey between squares")
    }

    @MainActor func testNoTextAndOneNoCodeHoldsDrawNothingAndTheLogSaysWhy() throws {
        let log = KozmosQRCode.log
        defer { KozmosQRCode.log = log }
        var said: [String] = []
        KozmosQRCode.log = { said.append($0) }
        for text in ["", String(repeating: "x", count: 2332)] {
            let drawn = try painted(ZStack { Color.clear; KozmosQRCode(value: text, label: Self.opens) }.frame(width: 20, height: 20))
            XCTAssertFalse(drawn.contains { $0.contains("#") || $0.contains(".") }, "\(text.count)")
        }
        XCTAssertEqual(Set(said), ["KozmosQRCode draws nothing. A QR code can't hold this text: 2332 characters at medium error correction."])
    }

    #if os(iOS)
    /// Hosted, half a pixel off the screen's own: it is moved onto them.
    @MainActor func testBetweenTheScreensPixelsItIsMovedOntoThem() async throws {
        for (scheme, direction) in [(ColorScheme.light, LayoutDirection.leftToRight), (.dark, .rightToLeft)] {
            let page = ZStack { KozmosColors.primitivesColorsBackground50; Self.code() }
                .environment(\.layoutDirection, direction).environment(\.colorScheme, scheme)
            let hosted = try await RenderedPixels.render(page, size: CGSize(width: 161, height: 161))
            let off = (161 - 132) / 2 * hosted.scale
            XCTAssertNotEqual(off, off.rounded(), "the tile stands on a whole pixel")
            let (squares, _) = try inside(marks(DrawnPixels(XCTUnwrap(hosted.image.cgImage), scale: hosted.scale)))
            XCTAssertTrue(squares == (try wanted(Int(132 * hosted.scale) / 37)), "\(scheme), \(direction): not the encoder's squares")
        }
    }

    @MainActor func testVoiceOverFindsOneImageWithTheName() async throws {
        try await inspectAccessibility(Self.code()) { window in
            let found = accessibilityElements(window)
            XCTAssertEqual(found.map { $0.accessibilityLabel ?? "" }, [Self.opens])
            let element = try XCTUnwrap(found.first)
            XCTAssertTrue(element.accessibilityTraits.contains(.image), "not an image")
            XCTAssertFalse(element.accessibilityTraits.contains(.button), "a button")
            XCTAssertEqual(element.accessibilityFrame.size, CGSize(width: 132, height: 132), "not the whole tile")
        }
    }
    #endif
}
