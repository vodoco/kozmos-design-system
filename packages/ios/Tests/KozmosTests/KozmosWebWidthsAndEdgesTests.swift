import XCTest
import SwiftUI
@testable import Kozmos

/// Three places SwiftUI laid out or edged a part another way than the web:
/// a result card's breakdown (GAP-554), an empty state's description (GAP-555)
/// and the search bar's outline (GAP-556).
///
/// Drawn without a window by `DrawnPixels`, so these run in `swift test` on a
/// Mac as well as on a simulator.
final class KozmosWebWidthsAndEdgesTests: XCTestCase {
    private func inked(_ r: UInt8, _ g: UInt8, _ b: UInt8, _ a: UInt8) -> Bool { a > 128 && Int(r) + Int(g) + Int(b) < 450 }

    /// GAP-554: a breakdown is as wide as its words, to 128 at most, and the
    /// place's name takes the rest of the row. A short one held all 128, so
    /// the name was cut that much short.
    @MainActor func testAShortBreakdownLeavesTheRowToTheName() throws {
        func card(_ breakdown: String) -> some View {
            KozmosPOIResultCard(
                poi: KozmosPOIPresentation(id: "a", name: "Harbour Coffee Company and Bakery by the North Entrance", floorLabel: "Level 1"),
                result: KozmosPOIResultPresentation(poiId: "a", resultIndex: 0, travelEstimate: KozmosTravelEstimatePresentation(
                    durationSeconds: 360, durationLabel: "6 min", breakdown: [.init(kind: .securityQueue, durationSeconds: 480, label: breakdown)])),
                onSelect: { _ in })
                .frame(width: 390).background(Color.white).environment(\.colorScheme, .light)
        }
        // The name is one line, cut where its column ends.
        let short = try DrawnPixels.draw(card("Lift"))
        let name = try XCTUnwrap(short.boundingBox(in: CGRect(x: 0, y: 0, width: 330, height: short.size.height), where: inked))
        XCTAssertGreaterThan(name.maxX, 260, "the name ends at \(name.maxX) of 390, beside a breakdown of four letters")

        // The guard: long words still wrap at 128, so the name is cut nearer.
        let long = try DrawnPixels.draw(card("Includes security, about eight minutes"))
        let cut = try XCTUnwrap(long.boundingBox(in: CGRect(x: 0, y: 0, width: 330, height: 30), where: inked))
        XCTAssertGreaterThan(cut.maxX, 200, "a long breakdown took more than 128")
        XCTAssertLessThan(cut.maxX, 250, "a long breakdown did not wrap, or took no room")
    }

    /// GAP-555: an empty state's description is at most 280 wide, in the
    /// middle, however wide the state is.
    @MainActor func testAnEmptyStatesDescriptionIsAtMost280Wide() throws {
        let words = "Try another name, or look through the categories to find a shop, a cafe or a gate near you."
        let drawn = try DrawnPixels.draw(
            KozmosEmptyState(title: "No results", description: words, icon: { EmptyView() }, action: { EmptyView() })
                .frame(width: 420).background(Color.white).environment(\.colorScheme, .light))
        // The title is the first line and the narrowest.
        let ink = try XCTUnwrap(drawn.boundingBox(where: { r, g, b, a in a > 128 && Int(r) + Int(g) + Int(b) < 600 }))
        XCTAssertLessThanOrEqual(ink.width, 280, "the description is \(ink.width) wide")
        XCTAssertGreaterThan(ink.width, 200, "the description is \(ink.width) wide, so it did not need the room")
        XCTAssertEqual(ink.midX, 210, accuracy: 8, "the description is not in the middle")
    }

    /// GAP-556: the search bar has the web's outline, `border-input`, on all
    /// four sides, in light and dark: on a dark sheet its shadow does not show.
    @MainActor func testTheSearchBarIsOutlined() throws {
        for scheme in [ColorScheme.light, .dark] {
            // Room round it for its shadow, which the edge is read inside of.
            let drawn = try DrawnPixels.draw(
                KozmosSearchBar(text: .constant(""), placeholder: "Search").frame(width: 240).padding(20)
                    .background(KozmosColors.primitivesColorsBackground0).environment(\.colorScheme, scheme), scale: 4)
            let height = drawn.size.height
            let edge = try DrawnPixels.resolved(KozmosColors.semanticsBorderInput, in: scheme)
            let isEdge = DrawnPixels.matches(edge, tolerance: 24)
            for (side, point) in [("left", CGPoint(x: 20.5, y: height / 2)), ("right", CGPoint(x: 259.5, y: height / 2)),
                                  ("top", CGPoint(x: 140, y: 20.5)), ("bottom", CGPoint(x: 140, y: height - 20.5))] {
                let pixel = drawn.pixel(at: point)
                XCTAssertTrue(isEdge(pixel.r, pixel.g, pixel.b, pixel.a), "the \(side) edge is \(pixel), not \(edge) (\(scheme))")
            }
        }
    }
}
