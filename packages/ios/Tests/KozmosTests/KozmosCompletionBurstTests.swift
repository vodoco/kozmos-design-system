import SwiftUI
import XCTest
@testable import Kozmos

/// Decision 283 (GAP-244): a mark of 96 at the foot of a box of 260 by 168,
/// and sparks that fly out from it once. Drawn by `DrawnPixels`, which draws
/// it landed.
final class KozmosCompletionBurstTests: XCTestCase {
    private static let centre = CGPoint(x: 130, y: 120)

    @MainActor private func draw<V: View>(_ burst: V, in scheme: ColorScheme, still: Bool = true, _ direction: LayoutDirection = .leftToRight,
                                          text: DynamicTypeSize = .large) throws -> DrawnPixels {
        try DrawnPixels.draw(burst.environment(\.kozmosDesignConfig, KozmosDesignConfig(reduceMotion: still))
            .environment(\.layoutDirection, direction).dynamicTypeSize(text).environment(\.colorScheme, scheme), scale: 3)
    }

    @MainActor private func isColour(_ colour: Color, _ x: CGFloat, _ y: CGFloat, in pixels: DrawnPixels, _ scheme: ColorScheme) throws -> Bool {
        let p = pixels.pixel(at: CGPoint(x: Self.centre.x + x, y: Self.centre.y + y))
        return DrawnPixels.matches(try DrawnPixels.resolved(colour, in: scheme), tolerance: 6)(p.r, p.g, p.b, p.a)
    }

    /// The mark: a disc 96 across in the success surface, the tick at 32 in
    /// its text colour.
    @MainActor func testTheMarkIsADiscOf96WithATickOf32AtTheFootOfItsBox() throws {
        for scheme in [ColorScheme.light, .dark] {
            let pixels = try draw(KozmosCompletionBurst(), in: scheme)
            XCTAssertEqual(pixels.size, CGSize(width: 260, height: 168))
            // No spark comes this near.
            let near = CGRect(x: 60, y: 60, width: 140, height: 108)
            let surface = DrawnPixels.matches(try DrawnPixels.resolved(KozmosColors.semanticsEmotionSuccessSurface, in: scheme))
            let all = try XCTUnwrap(pixels.boundingBox(in: near, where: surface), "\(scheme): no disc")
            XCTAssertEqual(all.width, 96, accuracy: 0.7, "\(scheme)")
            XCTAssertEqual(all.midX, 130, accuracy: 0.3, "\(scheme)")
            XCTAssertEqual(all.maxY, 168, accuracy: 0.3, "\(scheme): not at the foot")
            XCTAssertTrue(try isColour(KozmosColors.semanticsEmotionSuccessSurface, 0, 40, in: pixels, scheme), "\(scheme): the disc")
            let tick = ZStack {
                Rectangle().fill(KozmosColors.semanticsEmotionSuccessSurface)
                KozmosPointrGlyph.named("check")?.painted(size: 32).foregroundColor(KozmosColors.semanticsEmotionSuccessText).frame(width: 32, height: 32)
            }.frame(width: 36, height: 36)
            let apart = pixels.cropped(to: CGRect(x: 112, y: 102, width: 36, height: 36)).largestDifference(from: try draw(tick, in: scheme))
            XCTAssertLessThanOrEqual(try XCTUnwrap(apart), 6, "\(scheme): not the tick at 32")
        }
    }

    /// Landed: each spark where the web's is and in its colour, read at its
    /// middle, and all of them inside the box.
    @MainActor func testEachSparkLandsWhereTheWebsDoesInItsColour() throws {
        let success: [(CGFloat, CGFloat)] = [(-93, 0), (-26, -96.5), (81, -47), (-111, -30), (0, -114), (111, -30)]
        let themed: [(CGFloat, CGFloat)] = [(-94, -43.5), (-64.5, -77), (17, -95.5), (61, -87.5), (103, -9), (94.5, 34), (-63, -109), (63, -109), (124, 22)]
        for scheme in [ColorScheme.light, .dark] {
            // Right to left it is the same drawing.
            for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                let pixels = try draw(KozmosCompletionBurst(), in: scheme, direction)
                for (x, y) in success {
                    XCTAssertTrue(try isColour(KozmosColors.semanticsEmotionSuccessText, x, y, in: pixels, scheme), "\(scheme), \(direction): \(x), \(y)")
                }
                for (x, y) in themed {
                    XCTAssertTrue(try isColour(KozmosColors.semanticsEmotionThemedText, x, y, in: pixels, scheme), "\(scheme), \(direction): \(x), \(y)")
                }
                let all = try XCTUnwrap(pixels.boundingBox(where: { _, _, _, a in a > 60 }))
                XCTAssertEqual(all.minX, 130 - 116, accuracy: 0.4, "the left dot, 10 across")
                XCTAssertEqual(all.maxX, 130 + 127.5, accuracy: 0.4, "the right dot, 7 across")
                XCTAssertEqual(all.minY, 1, accuracy: 0.4, "the top dot")
            }
        }
    }

    /// They start small and clear round the mark's middle.
    @MainActor func testTheSparksStartClear() throws {
        let box = KozmosBurstSparks.box, ink: (UInt8, UInt8, UInt8, UInt8) -> Bool = { _, _, _, a in a > 8 }
        let start = KozmosCompletionBurst<EmptyView>.sparks(flown: false).frame(width: box.width, height: box.height)
        let end = KozmosCompletionBurst<EmptyView>.sparks(flown: true).frame(width: box.width, height: box.height)
        XCTAssertNil(try draw(start, in: .light).boundingBox(where: ink))
        XCTAssertNotNil(try draw(end, in: .light).boundingBox(where: ink))
    }

    /// The app's icon is drawn at 32 in the mark's ink, whatever its own size;
    /// and at twice the text size the whole is the size it was.
    @MainActor func testAnIconOfTheAppsAndTheLargestText() throws {
        for scheme in [ColorScheme.light, .dark] {
            let drawn = try [KozmosIconSize.sm, .xl].map { size in
                try draw(KozmosCompletionBurst { KozmosIcon("heart", size: size) }, in: scheme, text: .accessibility3)
            }
            XCTAssertEqual(drawn[0].size, CGSize(width: 260, height: 168))
            XCTAssertLessThanOrEqual(try XCTUnwrap(drawn[0].largestDifference(from: drawn[1])), 2, "\(scheme): its own size shows")
            let middle = CGRect(x: 110, y: 100, width: 40, height: 40)
            let ink = DrawnPixels.matches(try DrawnPixels.resolved(KozmosColors.semanticsEmotionSuccessText, in: scheme))
            let heart = try XCTUnwrap(drawn[0].boundingBox(in: middle, where: ink), "\(scheme): not in the success text")
            XCTAssertEqual(heart.width, 32 * 22 / 24, accuracy: 2, "\(scheme): not at 32")
            let tick = try draw(KozmosCompletionBurst(), in: scheme, text: .accessibility3)
            XCTAssertGreaterThan(try XCTUnwrap(drawn[0].largestDifference(from: tick)), 100, "\(scheme): the tick is drawn")
        }
    }

    #if os(iOS)
    /// They fly in the deliberate time, once; with motion reduced nothing of
    /// the burst moves.
    @MainActor func testItFliesInTheDeliberateTimeAndNotWithMotionReduced() async throws {
        for (still, expected) in [(false, ["\(KozmosMotion.deliberate)"]), (true, [])] {
            var seen: [String] = []
            let burst = KozmosCompletionBurst().transaction { if let animation = $0.animation { seen.append("\(animation)") } }
            try await inspectAccessibility(burst.environment(\.kozmosDesignConfig, KozmosDesignConfig(reduceMotion: still))) { _ in }
            XCTAssertEqual(Array(Set(seen)), expected, "motion reduced: \(still)")
        }
    }

    @MainActor func testVoiceOverNeverMeetsIt() async throws {
        // An icon of the app's that has a name of its own isn't read either.
        let named = KozmosCompletionBurst { Circle().frame(width: 32, height: 32).accessibilityLabel("Medal") }
        try await inspectAccessibility(VStack { KozmosCompletionBurst(); named; Text("All 24 beacons installed") }) { window in
            XCTAssertEqual(accessibilityElements(window).compactMap(\.accessibilityLabel), ["All 24 beacons installed"])
        }
    }
    #endif
}
