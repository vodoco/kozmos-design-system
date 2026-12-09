import XCTest
import SwiftUI
@testable import Kozmos

/// The island's sizes are Apple's (decision 240, 9 Dec 2026: GAP-343,
/// GAP-346), as React, Vue and Compose draw them: a 240 × 36.67 capsule; a
/// minimal 36.67 tall and as wide as its content from 36.67 to 45; an
/// expanded card its container less 11 at each side, at most 408, and as
/// tall as its content from 84 to 160. Until 9 Dec it was 240 × 44, a 56
/// circle and a 360 × 160 card; until 2026-09-22 SwiftUI drew the capsule 36
/// high and as wide as its container, and the circle at 48.
final class KozmosDynamicIslandTests: XCTestCase {
    /// GAP-344: under Reduce Motion the island changes state with no
    /// animation; otherwise with its spring.
    func testReduceMotionStopsTheIslandsMotion() {
        typealias Island = KozmosDynamicIsland<EmptyView, EmptyView, EmptyView, EmptyView>
        XCTAssertNil(Island.stateAnimation(reduceMotion: true), "the island moves under Reduce Motion")
        XCTAssertEqual(
            Island.stateAnimation(reduceMotion: false),
            .spring(response: 0.3, dampingFraction: 0.7, blendDuration: 0),
            "the island lost its spring")
    }

    func testTheCompactGlyphInsetIsDerivedFromTheHeight() {
        XCTAssertEqual(KozmosDynamicIslandMetrics.compactGlyphInset, (36.67 - 16) / 2, accuracy: 0.001)
    }

    #if os(iOS)
    private static func isIsland(_ r: UInt8, _ g: UInt8, _ b: UInt8) -> Bool { r < 40 && g < 40 && b < 40 }

    /// The black an island draws, on white, in points, in a `window` wide box.
    @MainActor private func islandBox<V: View>(
        _ island: V, window: CGFloat = 440, _ what: String
    ) async throws -> CGRect {
        let size = CGSize(width: window, height: 400)
        let pixels = try await RenderedPixels.render(ZStack { Color.white; island }, size: size)
        return try XCTUnwrap(
            pixels.boundingBox(in: CGRect(origin: .zero, size: size), where: Self.isIsland),
            "no island drawn: \(what)"
        )
    }

    private enum State { case compact, expanded, minimal }

    /// An island of clear content: `expandedHeight` of it expanded, and
    /// `minimalWidth` minimal.
    private func island(
        _ state: State,
        expandedHeight: CGFloat = 10,
        minimalWidth: CGFloat = 10
    ) -> some View {
        KozmosDynamicIsland(
            state: state == .compact ? .compact : state == .expanded ? .expanded : .minimal,
            expandedContent: { Color.clear.frame(height: expandedHeight) },
            compactLeading: { Color.clear },
            compactTrailing: { Color.clear },
            minimalContent: { Color.clear.frame(width: minimalWidth, height: 10) }
        )
    }

    @MainActor func testTheCompactIslandIsA240By36_67Capsule() async throws {
        let box = try await islandBox(island(.compact), "compact")
        XCTAssertEqual(box.width, 240, accuracy: 1, "the compact island is not 240 wide: \(box)")
        XCTAssertEqual(box.height, 36.67, accuracy: 0.5, "the compact island is not 36.67 high: \(box)")
    }

    @MainActor func testTheMinimalIslandHugsItsContentFrom36_67To45() async throws {
        for (content, width) in [(CGFloat(10), CGFloat(36.67)), (40, 40), (45, 45), (60, 45)] {
            let box = try await islandBox(island(.minimal, minimalWidth: content), "minimal around \(content)")
            XCTAssertEqual(box.width, width, accuracy: 0.5,
                           "minimal around a \(content) wide content is \(box.width) wide, not \(width)")
            XCTAssertEqual(box.height, 36.67, accuracy: 0.5, "the minimal island is not 36.67 high: \(box)")
        }
    }

    @MainActor func testTheExpandedIslandIsItsWindowLess11AtEachSideUpTo408() async throws {
        for (window, width) in [(CGFloat(393), CGFloat(371)), (430, 408), (440, 408)] {
            let box = try await islandBox(island(.expanded), window: window, "expanded in \(window)")
            XCTAssertEqual(box.width, width, accuracy: 0.5, "expanded in a \(window) window is \(box.width) wide, not \(width)")
            XCTAssertEqual(box.midX, window / 2, accuracy: 0.5, "expanded is not centred in a \(window) window: \(box)")
        }
    }

    @MainActor func testTheExpandedIslandIsAsTallAsItsContentFrom84To160() async throws {
        // The content and its 16 above and below.
        for (content, height) in [(CGFloat(20), CGFloat(84)), (52, 84), (100, 132), (128, 160), (300, 160)] {
            let box = try await islandBox(island(.expanded, expandedHeight: content), window: 393, "expanded around \(content)")
            XCTAssertEqual(box.height, height, accuracy: 0.5,
                           "expanded around \(content) of content is \(box.height) tall, not \(height)")
        }
    }

    /// Content taller than 160 is clipped, as iOS clips it: a red band past
    /// 160 is not drawn, one inside it is.
    @MainActor func testTheExpandedIslandClipsContentBeyond160() async throws {
        let size = CGSize(width: 393, height: 400)
        let pixels = try await RenderedPixels.render(ZStack(alignment: .top) {
            Color.white
            KozmosDynamicIsland(
                state: .expanded,
                expandedContent: {
                    VStack(spacing: 0) {
                        Color.clear.frame(height: 100)
                        Color(red: 0, green: 0, blue: 1).frame(height: 20)
                        Color.clear.frame(height: 60)
                        Color(red: 1, green: 0, blue: 0).frame(height: 40)
                    }
                },
                compactLeading: { EmptyView() },
                compactTrailing: { EmptyView() },
                minimalContent: { EmptyView() })
        }, size: size)
        let all = CGRect(origin: .zero, size: size)
        XCTAssertNotNil(pixels.boundingBox(in: all) { r, g, b in b > 200 && r < 60 && g < 60 }, "content inside 160 is not drawn")
        XCTAssertNil(pixels.boundingBox(in: all) { r, g, b in r > 200 && g < 60 && b < 60 }, "content past 160 is drawn")
        let card = try XCTUnwrap(pixels.boundingBox(in: all, where: Self.isIsland))
        XCTAssertEqual(card.height, 160, accuracy: 0.5)
    }

    /// ActivityKit's regions: leading and trailing at the ends of a top row,
    /// center under them, bottom across the full width, last; 16 inside the
    /// card and 8 between rows.
    @MainActor func testTheExpandedRegionsSitWhereActivityKitPutsThem() async throws {
        let size = CGSize(width: 393, height: 400)
        let pixels = try await RenderedPixels.render(ZStack(alignment: .top) {
            Color.white
            KozmosDynamicIsland(
                state: .expanded,
                expandedLeading: { Color(red: 1, green: 0, blue: 0).frame(width: 24, height: 24) },
                expandedTrailing: { Color(red: 0, green: 1, blue: 0).frame(width: 40, height: 20) },
                expandedCenter: { Color(red: 0, green: 0, blue: 1).frame(width: 100, height: 20) },
                expandedBottom: { Color(red: 1, green: 1, blue: 0).frame(height: 16) },
                compactLeading: { EmptyView() },
                compactTrailing: { EmptyView() },
                minimalContent: { EmptyView() })
        }, size: size)
        let all = CGRect(origin: .zero, size: size)
        let card = try XCTUnwrap(pixels.boundingBox(in: all, where: Self.isIsland))
        let leading = try XCTUnwrap(pixels.boundingBox(in: all) { r, g, b in r > 200 && g < 60 && b < 60 }, "no leading region")
        let trailing = try XCTUnwrap(pixels.boundingBox(in: all) { r, g, b in g > 200 && r < 60 && b < 60 }, "no trailing region")
        let center = try XCTUnwrap(pixels.boundingBox(in: all) { r, g, b in b > 200 && r < 60 && g < 60 }, "no center region")
        let bottom = try XCTUnwrap(pixels.boundingBox(in: all) { r, g, b in r > 200 && g > 200 && b < 60 }, "no bottom region")
        let a = 0.5
        XCTAssertEqual(leading.minX - card.minX, 16, accuracy: a, "leading is not at the start: \(leading) in \(card)")
        XCTAssertEqual(leading.minY - card.minY, 16, accuracy: a, "leading is not at the top: \(leading) in \(card)")
        XCTAssertEqual(card.maxX - trailing.maxX, 16, accuracy: a, "trailing is not at the end: \(trailing) in \(card)")
        XCTAssertEqual(trailing.midY, leading.midY, accuracy: a, "trailing is not in leading's row")
        XCTAssertEqual(center.minY - leading.maxY, 8, accuracy: a, "center is not 8 under the top row")
        XCTAssertEqual(center.midX, card.midX, accuracy: a, "center is not centred")
        XCTAssertEqual(bottom.minY - center.maxY, 8, accuracy: a, "bottom is not 8 under center")
        XCTAssertEqual(bottom.minX - card.minX, 16, accuracy: a, "bottom does not start 16 in")
        XCTAssertEqual(card.maxX - bottom.maxX, 16, accuracy: a, "bottom does not run to 16 from the end")
        // 16 + 24 + 8 + 20 + 8 + 16 + 16 = 108.
        XCTAssertEqual(card.height, 108, accuracy: a, "the card is not as tall as its regions")
    }

    /// A region left out, as `EmptyView`, takes no room: center alone sits 16
    /// from the top.
    @MainActor func testAnExpandedRegionLeftOutTakesNoRoom() async throws {
        let size = CGSize(width: 393, height: 400)
        let pixels = try await RenderedPixels.render(ZStack(alignment: .top) {
            Color.white
            KozmosDynamicIsland(
                state: .expanded,
                expandedLeading: { EmptyView() },
                expandedTrailing: { EmptyView() },
                expandedCenter: { Color(red: 0, green: 0, blue: 1).frame(width: 100, height: 20) },
                expandedBottom: { EmptyView() },
                compactLeading: { EmptyView() },
                compactTrailing: { EmptyView() },
                minimalContent: { EmptyView() })
        }, size: size)
        let all = CGRect(origin: .zero, size: size)
        let card = try XCTUnwrap(pixels.boundingBox(in: all, where: Self.isIsland))
        let center = try XCTUnwrap(pixels.boundingBox(in: all) { r, g, b in b > 200 && r < 60 && g < 60 })
        XCTAssertEqual(center.minY - card.minY, 16, accuracy: 0.5, "a left-out top row takes room: \(center) in \(card)")
        XCTAssertEqual(card.height, 84, accuracy: 0.5)
    }
    #endif
}
