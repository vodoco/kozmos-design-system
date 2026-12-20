import SwiftUI
import XCTest
@testable import Kozmos

/// React's MapView `variant` (GAP-187): `.framed`, the default, a map in a
/// page with rounded corners, a hairline edge and a 400 floor; `.fill`, a map
/// edge to edge in its container, with none of the three.
final class KozmosMapViewTests: XCTestCase {
    @MainActor func testTheDefaultIsFramedAndFillDropsTheCornersTheEdgeAndTheFloor() throws {
        XCTAssertEqual(KozmosMapViewVariant.allCases, [.framed, .fill])
        let framed = KozmosMapView()
        XCTAssertEqual(framed.variant, .framed)
        XCTAssertEqual(framed.cornerRadius, KozmosDimensions.semanticsRadiusControl)
        try assertSameColour(framed.edgeColor, KozmosColors.primitivesColorsBackground300, "the framed edge")
        XCTAssertEqual(framed.minHeight, 400)
        let fill = KozmosMapView(variant: .fill)
        XCTAssertEqual(fill.cornerRadius, 0)
        try assertSameColour(fill.edgeColor, .clear, "the filling edge")
        XCTAssertNil(fill.minHeight)
    }

    /// Drawn on magenta, a filling map is its fill to its very corner and its
    /// very edge; a framed one shows the magenta past its rounded corner.
    @MainActor func testAFillMapIsItsFillToItsCornersAndEdges() throws {
        func drawn(_ variant: KozmosMapViewVariant) throws -> DrawnPixels {
            try DrawnPixels.draw(
                KozmosMapView(variant: variant)
                    .frame(width: 200, height: 400)
                    .background(Color(red: 1, green: 0, blue: 1))
                    .environment(\.colorScheme, .light)
            )
        }
        let fill = try drawn(.fill)
        let middle = fill.pixel(at: CGPoint(x: 100, y: 200))
        for (name, point) in [("top start corner", CGPoint(x: 0.5, y: 0.5)), ("bottom end corner", CGPoint(x: 199.5, y: 399.5)),
                              ("start edge", CGPoint(x: 0.25, y: 200)), ("top edge", CGPoint(x: 100, y: 0.25))] {
            let pixel = fill.pixel(at: point)
            XCTAssertTrue(abs(Int(pixel.r) - Int(middle.r)) <= 8 && abs(Int(pixel.g) - Int(middle.g)) <= 8
                          && abs(Int(pixel.b) - Int(middle.b)) <= 8,
                          "fill, \(name): \(pixel), not the fill's \(middle)")
        }
        let framed = try drawn(.framed)
        let corner = framed.pixel(at: CGPoint(x: 0.5, y: 0.5))
        XCTAssertTrue(corner.r > 240 && corner.g < 20 && corner.b > 240,
                      "framed: its corner drew \(corner), not the magenta past its curve")
    }

    /// With room to grow, a filling map is as tall as what it holds; a framed
    /// one is 400 tall holding the same.
    @MainActor func testAFillMapHasNoFourHundredFloor() throws {
        let holding = { Color.clear.frame(width: 200, height: 120) }
        let fill = try DrawnPixels.draw(KozmosMapView(variant: .fill, content: holding).fixedSize())
        XCTAssertEqual(fill.size.height, 120, accuracy: 0.5, "the filling map is not as tall as what it holds")
        let framed = try DrawnPixels.draw(KozmosMapView(content: holding).fixedSize())
        XCTAssertEqual(framed.size.height, 400, accuracy: 0.5, "the framed map has lost its 400 floor")
    }
}
