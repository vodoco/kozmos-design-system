import SwiftUI
import XCTest
@testable import Kozmos

/// Decision 283 (GAP-243): behind a header on a map, whole for 55 % of its
/// height and clear at its foot. The system draws the blur itself only in a
/// running app, where `InteractionTests` looks at it; here its shape is read
/// from the plain fade that stands in for it with transparency reduced.
final class KozmosMapHeaderScrimTests: XCTestCase {
    /// How much of a red map shows at each point down the middle, 0 to 1.
    @MainActor private func shown(_ scrim: KozmosMapHeaderScrim = KozmosMapHeaderScrim(), at ys: [CGFloat], in scheme: ColorScheme,
                                  inset: CGFloat = 0, alignment: Alignment = .center,
                                  config: KozmosDesignConfig = KozmosDesignConfig(reduceTransparency: true)) throws -> [Double] {
        let map = ZStack(alignment: alignment) { Color(red: 1, green: 0, blue: 0); scrim }
            .frame(width: 120, height: 400)
            .environment(\.kozmosDesignConfig, config)
            .environment(\.kozmosMapTopInset, inset)
            .environment(\.colorScheme, scheme)
        let pixels = try DrawnPixels.draw(map), ground = try DrawnPixels.resolved(KozmosColors.semanticsSurface0, in: scheme)
        // Surface/0 is white or black: what is left of the red, by the green
        // it lacks on white and the red it has on black.
        return ys.map { y in
            let p = pixels.pixel(at: CGPoint(x: 60, y: y))
            return ground.g > 128 ? 1 - Double(p.g) / 255 : Double(p.r) / 255
        }
    }

    /// 180 tall: whole to 99, half at 139.5, and nothing at its foot, at the
    /// top of the box whatever the stack aligns.
    @MainActor func testItIsWholeTo99AndClearAt180FromTheTop() throws {
        for scheme in [ColorScheme.light, .dark] {
            for alignment in [Alignment.center, .bottom] {
                let map = try shown(at: [1, 50, 98, 139.5, 179, 182, 390], in: scheme, alignment: alignment)
                for (index, expected) in [0, 0, 0, 0.5, 1, 1, 1].enumerated() {
                    XCTAssertEqual(map[index], expected, accuracy: 0.03, "\(scheme), \(alignment), point \(index): \(map)")
                }
            }
        }
    }

    /// Another height keeps the shape.
    @MainActor func testATallerOneKeepsItsShape() throws {
        let map = try shown(KozmosMapHeaderScrim(height: 300), at: [1, 163, 232.5, 299, 302], in: .light)
        for (index, expected) in [0, 0, 0.5, 1, 1].enumerated() {
            XCTAssertEqual(map[index], expected, accuracy: 0.03, "point \(index): \(map)")
        }
    }

    /// In a map shell the map's box starts at the screen's edge, so it is as
    /// much taller as the status bar, and as whole under the words.
    @MainActor func testInAMapShellTheStatusBarIsCoveredAndItsHeightStartsBelowIt() throws {
        let map = try shown(at: [1, 60 + 98, 60 + 139.5, 60 + 179], in: .light, inset: 60)
        for (index, expected) in [0, 0, 0.5, 1].enumerated() {
            XCTAssertEqual(map[index], expected, accuracy: 0.03, "point \(index): \(map)")
        }
    }

    /// With glass off it is the fade too.
    @MainActor func testWithGlassOffItIsThePlainFade() throws {
        let map = try shown(at: [50, 139.5], in: .dark, config: KozmosDesignConfig(glassEnabled: false))
        XCTAssertEqual(map[0], 0, accuracy: 0.03)
        XCTAssertEqual(map[1], 0.5, accuracy: 0.03)
    }

    #if os(iOS)
    @MainActor func testVoiceOverNeverMeetsIt() async throws {
        let map = ZStack { Color.red.accessibilityLabel("Map"); KozmosMapHeaderScrim(); Text("Installation") }
        try await inspectAccessibility(map) { window in
            XCTAssertEqual(accessibilityElements(window).compactMap(\.accessibilityLabel).sorted(), ["Installation", "Map"])
        }
    }
    #endif
}
