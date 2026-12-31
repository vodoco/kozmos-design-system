import XCTest
import SwiftUI
@testable import Kozmos

final class KozmosMapOverlayPlacementTests: XCTestCase {
    func testLogicalPositionsMirrorWithTheInterface() {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            XCTAssertEqual(KozmosOverlayPosition.bottomStart.alignment(in: direction), .bottomLeading)
            XCTAssertEqual(KozmosOverlayPosition.bottomEnd.alignment(in: direction), .bottomTrailing)
            XCTAssertEqual(KozmosOverlayPosition.topStart.alignment(in: direction), .topLeading)
            XCTAssertEqual(KozmosOverlayPosition.topEnd.alignment(in: direction), .topTrailing)
        }
    }
    func testPhysicalPositionsKeepTheirNamedEdge() {
        XCTAssertEqual(KozmosOverlayPosition.bottomLeft.alignment(in: .leftToRight), .bottomLeading)
        XCTAssertEqual(KozmosOverlayPosition.bottomLeft.alignment(in: .rightToLeft), .bottomTrailing)
        XCTAssertEqual(KozmosOverlayPosition.topRight.alignment(in: .rightToLeft), .topLeading)
    }

    // MARK: Where the content is drawn (GAP-553)

    private enum Edge { case left, middle, right }

    /// Each position and the side of the map it is drawn at, left to right and
    /// right to left.
    private static let sides: [(KozmosOverlayPosition, ltr: Edge, rtl: Edge)] = [
        (.topLeft, .left, .left), (.topRight, .right, .right), (.bottomLeft, .left, .left), (.bottomRight, .right, .right),
        (.topStart, .left, .right), (.topEnd, .right, .left), (.bottomStart, .left, .right), (.bottomEnd, .right, .left),
        (.topCenter, .middle, .middle), (.bottomCenter, .middle, .middle)
    ]

    /// Where `content` is drawn in every position, in a phone's width and a
    /// wide one, both directions: 16 from its side of the map and 16 from
    /// its top or its bottom, as wide as `width` says of the map's.
    @MainActor private func assertEveryPosition<V: View>(
        _ content: V, clear: KozmosMapCollisionInsets? = nil, width: (KozmosOverlayPosition, CGFloat) -> CGFloat
    ) throws {
        let extra = clear ?? .zero
        let height: CGFloat = 300
        for room in [360, 800] as [CGFloat] {
            for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                for (position, ltr, rtl) in Self.sides {
                    let drawn = try DrawnPixels.draw(
                        Group {
                            if let clear {
                                KozmosMapOverlay(position: position, collisionInsets: clear) { content }
                            } else {
                                KozmosMapOverlay(position: position) { content }
                            }
                        }
                            .frame(width: room, height: height)
                            .environment(\.layoutDirection, direction))
                    let what = "\(position), \(Int(room)) wide, \(direction)"
                    let box = try XCTUnwrap(drawn.boundingBox(where: { _, _, _, a in a > 200 }), "\(what): nothing drawn")
                    let wide = width(position, room)
                    let left: CGFloat
                    switch direction == .leftToRight ? ltr : rtl {
                    case .left: left = 16 + extra.left
                    case .middle: left = (room - wide) / 2
                    case .right: left = room - 16 - extra.right - wide
                    }
                    XCTAssertEqual(box.minX, left, accuracy: 0.5, what)
                    XCTAssertEqual(box.width, wide, accuracy: 0.5, what)
                    XCTAssertEqual(box.minY, String(describing: position).hasPrefix("top") ? 16 + extra.top : height - 16 - extra.bottom - 48, accuracy: 0.5, what)
                }
            }
        }
    }

    /// Content of its own width stands in its corner. The 384 frame took the
    /// width it was offered and centred the content in it, so a 48 control
    /// was drawn in the middle of a phone's map wherever it was asked for.
    @MainActor func testContentOfItsOwnWidthStandsInItsCorner() throws {
        try assertEveryPosition(Color.black.frame(width: 48, height: 48), width: { _, _ in 48 })
    }

    /// Content that fills still fills: the map's width less 16 at each side,
    /// and at most 384 with them.
    @MainActor func testContentThatFillsStillFillsTo384() throws {
        try assertEveryPosition(Color.black.frame(height: 48), width: { min($1, 384) - 32 })
    }

    /// GAP-436: each physical edge is added to the 16, left to right and right
    /// to left. In the middle the content stays centred on the map.
    @MainActor func testCollisionInsetsAreAddedToTheClearance() throws {
        try assertEveryPosition(Color.black.frame(width: 48, height: 48),
                                clear: KozmosMapCollisionInsets(top: 10, right: 20, bottom: 30, left: 40), width: { _, _ in 48 })
    }

    /// What fills is narrower by both sides', and still 352 at most.
    @MainActor func testWithCollisionInsetsWhatFillsIsNarrower() throws {
        try assertEveryPosition(Color.black.frame(height: 48), clear: KozmosMapCollisionInsets(top: 0, right: 20, bottom: 0, left: 40),
                                width: { min($1 - 60, 384) - 32 })
    }

    @MainActor func testAnInsetThatIsNoLengthIsNone() throws {
        try assertEveryPosition(Color.black.frame(width: 48, height: 48),
                                clear: KozmosMapCollisionInsets(top: 0, right: 0, bottom: 0, left: 0), width: { _, _ in 48 })
        let drawn = try DrawnPixels.draw(
            KozmosMapOverlay(collisionInsets: KozmosMapCollisionInsets(top: -40, right: .nan, bottom: .infinity, left: -.infinity)) {
                Color.black.frame(height: 48)
            }.frame(width: 360, height: 300))
        XCTAssertEqual(drawn.boundingBox(where: { _, _, _, a in a > 200 }), CGRect(x: 16, y: 16, width: 328, height: 48))
    }
}
