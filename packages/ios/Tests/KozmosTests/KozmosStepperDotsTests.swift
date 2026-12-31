#if os(iOS)
import SwiftUI
import UIKit
import XCTest

@testable import Kozmos

/// GAP-457: React's Stepper `variant="dots"` and `positionLabel`.
final class KozmosStepperDotsTests: XCTestCase {
    private let steps = ["Welcome", "Location", "Done"]

    @MainActor func testTheCurrentDotIsTheLongOne() throws {
        for scheme in [ColorScheme.light, .dark] {
            let theme = DrawnPixels.matches(try DrawnPixels.resolved(KozmosColors.primitivesColorsTheme500, in: scheme), tolerance: 2)
            let rest = DrawnPixels.matches(try DrawnPixels.resolved(KozmosColors.primitivesColorsForeground500, in: scheme), tolerance: 2)
            // The current step, then how many are as far as it and its width.
            for (current, widths, done) in [(-1, [8, 8, 8], 0), (0, [20, 8, 8], 1), (1, [8, 20, 8], 2), (2, [8, 8, 20], 3), (3, [8, 8, 8], 3)] as [(Int, [CGFloat], Int)] {
                let drawn = try DrawnPixels.draw(KozmosStepper(steps: steps, currentStep: current, variant: .dots).environment(\.colorScheme, scheme))
                XCTAssertEqual(drawn.size, CGSize(width: widths.reduce(0, +) + 12, height: 8), "step \(current): 6 between them")
                var x: CGFloat = 0
                for (index, width) in widths.enumerated() {
                    let middle = drawn.pixel(at: CGPoint(x: x + width / 2, y: 4)), end = drawn.pixel(at: CGPoint(x: x + width - 0.75, y: 4))
                    let ink = index < done ? theme : rest
                    XCTAssertTrue(ink(middle.r, middle.g, middle.b, middle.a) && ink(end.r, end.g, end.b, end.a), "\(scheme), step \(current), dot \(index): \(middle)")
                    XCTAssertFalse(drawn.isDrawn(at: CGPoint(x: x + 0.25, y: 0.25)), "round")
                    if index < 2 { XCTAssertFalse(drawn.isDrawn(at: CGPoint(x: x + width + 3, y: 4)), "nothing between them") }
                    x += width + 6
                }
            }
        }
    }

    @MainActor func testTheGroupSaysWhereItIsAndEachDotItsStep() async throws {
        for (current, words, chosen) in [(1, "Step 2 of 3", ["Location"]), (3, "Step 3 of 3", []), (-1, "Step 1 of 3", [])] {
            try await inspectAccessibility(KozmosStepper(steps: steps, currentStep: current, variant: .dots)) { window in
                let group = accessibilityNodes(window).filter { $0.accessibilityLabel == words }
                XCTAssertEqual(group.count, 1, describeAccessibility(window))
                let dots = accessibilityElements(try XCTUnwrap(group.first))
                XCTAssertEqual(dots.compactMap(\.accessibilityLabel), self.steps)
                XCTAssertEqual(dots.filter { $0.accessibilityTraits.contains(.selected) }.compactMap(\.accessibilityLabel), chosen)
            }
        }
        let german = KozmosStepper(steps: steps, currentStep: 0, variant: .dots, positionLabel: { "Schritt \($0) von \($1)" })
        try await inspectAccessibility(german) { window in
            XCTAssertEqual(accessibilityNodes(window).filter { $0.accessibilityLabel == "Schritt 1 von 3" }.count, 1, describeAccessibility(window))
        }
    }

    /// None to count: nothing is drawn or named.
    @MainActor func testNoStepsAreNoDots() async throws {
        var asked = 0
        try await inspectAccessibility(KozmosStepper(steps: [], currentStep: 0, variant: .dots, positionLabel: { _, _ in asked += 1; return "none" })) { window in
            XCTAssertEqual(accessibilityElements(window).count, 0, describeAccessibility(window))
        }
        XCTAssertEqual(asked, 0)
    }

    @MainActor func testNumberedIsAsItWas() async throws {
        let old = KozmosStepper(steps: steps, currentStep: 1).frame(width: 360), new = KozmosStepper(steps: steps, currentStep: 1, variant: .numbered).frame(width: 360)
        XCTAssertLessThanOrEqual(try XCTUnwrap(DrawnPixels.draw(new).largestDifference(from: DrawnPixels.draw(old))), 2)
        XCTAssertEqual(DrawnTexts.read(old, width: 360, height: 90).map(\.words).filter { steps.contains($0) }, steps)
        try await inspectAccessibility(old) { window in
            XCTAssertEqual(accessibilityNodes(window).filter { $0.accessibilityLabel == "Step 2 of 3" }.count, 0, "it has no such name on the web either")
        }
    }
}
#endif
