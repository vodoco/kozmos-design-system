import SwiftUI
import XCTest
@testable import Kozmos

/// GAP-412: what ends the search row while a category is chosen, in
/// `KozmosSearchBar`'s own row.
final class KozmosCategoryFieldTrailingTests: XCTestCase {
    private static let red = Color(red: 1, green: 0, blue: 0)
    private static let tint = KozmosCategoryTint(accent: Color(red: 0, green: 1, blue: 0), fill: KozmosInkedFill(fill: .black, ink: .white))
    private static func isRed(_ r: UInt8, _ g: UInt8, _ b: UInt8, _ a: UInt8) -> Bool { a > 200 && r > 200 && g < 60 && b < 60 }
    /// The field's edge, in the category's green.
    private static func isGreen(_ r: UInt8, _ g: UInt8, _ b: UInt8, _ a: UInt8) -> Bool { a > 200 && g > 200 && r < 60 && b < 60 }

    @MainActor private func draw<T: View>(_ direction: LayoutDirection = .leftToRight, @ViewBuilder _ trailing: () -> T) throws -> DrawnPixels {
        try DrawnPixels.draw(
            KozmosCategoryField(label: "Cafes", count: 3, tint: Self.tint, onClear: {}, trailing: trailing) { Color.clear }
                .frame(width: 358)
                .environment(\.layoutDirection, direction))
    }

    @MainActor func testTheFieldTakesWhatIsLeftOfTheRow() throws {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let drawn = try draw(direction) { Self.red.frame(width: 44, height: 44) }
            let field = try XCTUnwrap(drawn.boundingBox(where: Self.isGreen)), end = try XCTUnwrap(drawn.boundingBox(where: Self.isRed))
            let ltr = direction == .leftToRight
            XCTAssertEqual(field, CGRect(x: ltr ? 0 : 52, y: 0, width: 358 - 52, height: 48), "\(direction)")
            XCTAssertEqual(end, CGRect(x: ltr ? 314 : 0, y: 2, width: 44, height: 44), "\(direction): not at the row's end, on its middle line")
        }
    }

    /// Two things in the slot stand 8 apart, as the field and the first do.
    @MainActor func testItsOwnThingsAreEightApart() throws {
        let drawn = try draw { Self.red.frame(width: 44, height: 44); Color(red: 0, green: 0, blue: 1).frame(width: 40, height: 40) }
        let blue = try XCTUnwrap(drawn.boundingBox { r, g, b, a in a > 200 && b > 200 && r < 60 && g < 60 })
        XCTAssertEqual(try XCTUnwrap(drawn.boundingBox(where: Self.isRed)).minX, 358 - 40 - 8 - 44)
        XCTAssertEqual(blue, CGRect(x: 318, y: 4, width: 40, height: 40))
        XCTAssertEqual(try XCTUnwrap(drawn.boundingBox(where: Self.isGreen)).width, 358 - 100)
    }

    /// A slot whose `if` is false leaves the field the whole row, as it is with none.
    @MainActor func testWithNothingInTheSlotTheFieldHasTheRow() throws {
        let off = false
        let drawn = try draw { if off { Self.red.frame(width: 44, height: 44) } }
        XCTAssertEqual(try XCTUnwrap(drawn.boundingBox(where: Self.isGreen)), CGRect(x: 0, y: 0, width: 358, height: 48))
        let old = try DrawnPixels.draw(KozmosCategoryField(label: "Cafes", count: 3, tint: Self.tint, onClear: {}) { Color.clear }.frame(width: 358))
        XCTAssertEqual(try XCTUnwrap(old.boundingBox(where: Self.isGreen)), CGRect(x: 0, y: 0, width: 358, height: 48))
    }

    #if os(iOS)
    /// VoiceOver: the field's own, then what ends the row, which is not in the
    /// field's group.
    @MainActor func testWhatEndsTheRowIsHeardAfterTheField() async throws {
        let view = KozmosCategoryField(label: "Cafes", count: 3, onClear: {}, trailing: { Button("Ask") {} }) { KozmosIcon("coffee") }
        try await inspectAccessibility(view) { window in
            let words = self.accessibilityElements(window).compactMap(\.accessibilityLabel)
            XCTAssertEqual(words, ["Cafes", "3 places", "Clear category", "Ask"], self.describeAccessibility(window))
            let group = try XCTUnwrap(self.accessibilityNodes(window).first { $0.accessibilityLabel == "Cafes, 3 places" })
            XCTAssertFalse(self.accessibilityElements(group).contains { $0.accessibilityLabel == "Ask" })
        }
    }
    #endif
}
