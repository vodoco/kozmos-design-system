#if os(iOS)
import SwiftUI
import UIKit
import XCTest

@testable import Kozmos

/// GAP-445: React's `getValueLabel`, how far it has got in the product's
/// words, in every form a determinate Progress has.
final class KozmosProgressValueLabelTests: XCTestCase {
    private static let levels: (Double, Double) -> String = { "\(Int($0)) of \(Int($1))" }

    private func forms(_ value: Double, _ words: ((Double, Double) -> String)?) -> [(String, AnyView)] {
        [("a bar", AnyView(KozmosProgress(value: value, total: 15, accessibilityName: "Levels", getValueLabel: words))),
         ("a ring", AnyView(KozmosProgress(value: value, total: 15, shape: .circular, accessibilityName: "Levels", getValueLabel: words))),
         ("a ring with a label", AnyView(KozmosProgress(value: value, total: 15, shape: .circular, getValueLabel: words) { Text("Lots") }))]
    }

    @MainActor private func values(_ view: AnyView) async throws -> [String] {
        var found: [String] = []
        try await inspectAccessibility(view) { window in
            found = accessibilityElements(window).compactMap(\.accessibilityValue).filter { !$0.isEmpty }
        }
        return found
    }

    @MainActor func testItIsSaidInTheProductsWords() async throws {
        for (name, view) in forms(11, Self.levels) {
            let said = try await values(view)
            XCTAssertEqual(said, ["11 of 15"], name)
        }
    }

    @MainActor func testPastTheEndItIsGivenTheEnd() async throws {
        for (value, words) in [(16.0, "15 of 15"), (-1, "0 of 15"), (.nan, "0 of 15")] {
            for (name, view) in forms(value, Self.levels) {
                let said = try await values(view)
                XCTAssertEqual(said, [words], "\(name), \(value)")
            }
        }
    }

    @MainActor func testWithNoneItIsAPercentageAsItWas() async throws {
        for (name, view) in forms(11, nil) {
            let said = try await values(view)
            XCTAssertEqual(said, ["73%"], name)
        }
    }

    /// A lone block is the label, as it was, with nothing between it and the
    /// words' own closure.
    @MainActor func testALoneBlockIsTheLabel() {
        let ring = KozmosProgress(value: 11, total: 15, shape: .circular) { Text("11") }
        XCTAssertNil(ring.getValueLabel)
        XCTAssertEqual(ring.spokenValue, "73%")
    }
}
#endif
