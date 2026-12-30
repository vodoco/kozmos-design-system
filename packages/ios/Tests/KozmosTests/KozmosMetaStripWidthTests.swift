#if os(iOS)
import SwiftUI
import XCTest

@testable import Kozmos

/// The facts share a strip with room to spare, as the web's do, and scroll when it has none.
final class KozmosMetaStripWidthTests: XCTestCase {
    /// Where the lines between the facts stand, and where each fact's words do.
    @MainActor private func strip(_ width: CGFloat, _ values: [String], _ direction: LayoutDirection = .leftToRight) async throws -> (lines: [CGFloat], drawn: RenderedPixels) {
        let view = KozmosMetaStrip("About Gate 4", items: values.map { .init(label: $0, value: $0) }).frame(width: width).environment(\.layoutDirection, direction)
        let drawn = try await RenderedPixels.render(view, size: CGSize(width: width, height: 64))
        let line = try DrawnPixels.resolved(KozmosColors.semanticsBorderSubtle, in: .light)
        // Over the words, under the strip's own top line.
        var lines: [CGFloat] = [], last = -9.0
        for x in stride(from: CGFloat(0.25), to: width, by: 0.5) {
            let c = drawn.color(at: CGPoint(x: x, y: 6))
            guard abs(Int(c.r) - Int(line.r)) + abs(Int(c.g) - Int(line.g)) + abs(Int(c.b) - Int(line.b)) < 12 else { continue }
            if x - last > 0.6 { lines.append(x - 0.25) }
            last = x
        }
        return (lines, drawn)
    }

    private func dark(_ r: UInt8, _ g: UInt8, _ b: UInt8) -> Bool { Int(r) + Int(g) + Int(b) < 200 }

    @MainActor func testTwoFactsShareTheStripBetweenThem() async throws {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let (lines, drawn) = try await strip(297, ["4.5", "4 min"], direction)
            XCTAssertEqual(lines.count, 1, "\(direction)")
            XCTAssertEqual(try XCTUnwrap(lines.first), 148, accuracy: 0.6, "\(direction): the line in the middle")
            for half in [CGRect(x: 1, y: 12, width: 146, height: 40), CGRect(x: 150, y: 12, width: 146, height: 40)] {
                XCTAssertEqual(try XCTUnwrap(drawn.boundingBox(in: half, where: dark)).midX, half.midX, accuracy: 1.2, "\(direction): the words in the middle of their half")
            }
        }
    }

    @MainActor func testALongFactKeepsItsWordsOnALineAndTheOtherTakesTheRest() async throws {
        let (lines, drawn) = try await strip(320, ["Open until midnight", "4.5"])
        let line = try XCTUnwrap(lines.first)
        XCTAssertEqual(lines.count, 1)
        XCTAssertGreaterThan(line, 161, "wider than half of it")
        XCTAssertLessThan(line, 190, "and no wider than its words and 16 at each side")
        let long = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 1, y: 12, width: line - 2, height: 40), where: dark))
        XCTAssertEqual(long.minX, 16, accuracy: 2)
        XCTAssertEqual(line - long.maxX, 16, accuracy: 2)
        XCTAssertLessThan(long.height, 20, "on one line")
        let rest = CGRect(x: line + 2, y: 12, width: 318 - line, height: 40)
        XCTAssertEqual(try XCTUnwrap(drawn.boundingBox(in: rest, where: dark)).midX, rest.midX, accuracy: 1.2, "the short one in the middle of the rest")
    }

    @MainActor func testFactsWithNoRoomToShareKeepTheirWidthAndScroll() async throws {
        let (lines, _) = try await strip(296, ["4.5", "4 min", "210 m"])
        XCTAssertEqual(lines.count, 2)
        XCTAssertEqual(try XCTUnwrap(lines.first), 128, accuracy: 0.6)
        XCTAssertEqual(try XCTUnwrap(lines.last), 257, accuracy: 0.6)
    }
}
#endif
