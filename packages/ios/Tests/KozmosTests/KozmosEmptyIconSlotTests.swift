import SwiftUI
import XCTest
@testable import Kozmos

/// An icon slot with nothing in it is no icon: a part draws as it does with
/// no slot at all. `KozmosChip(text:) {}` gives its empty closure to `icon:`,
/// and the chip kept an icon's room for it, 8 before its words and not 12.
final class KozmosEmptyIconSlotTests: XCTestCase {
    @MainActor private func draw(_ view: some View) throws -> DrawnPixels {
        try DrawnPixels.draw(view.fixedSize().background(Color.white).environment(\.colorScheme, .light), scale: 3)
    }

    /// Both drawn the same, pixel for pixel.
    @MainActor private func assertSame(_ empty: some View, _ without: some View, _ name: String,
                                       file: StaticString = #filePath, line: UInt = #line) throws {
        let empty = try draw(empty), without = try draw(without)
        XCTAssertEqual(empty.size, without.size, "\(name): its size", file: file, line: line)
        guard empty.size == without.size else { return }
        var different = 0
        for y in stride(from: 0.17, to: empty.size.height, by: 1 / 3) {
            for x in stride(from: 0.17, to: empty.size.width, by: 1 / 3) {
                let a = empty.pixel(at: CGPoint(x: x, y: y)), b = without.pixel(at: CGPoint(x: x, y: y))
                if abs(Int(a.r) - Int(b.r)) + abs(Int(a.g) - Int(b.g)) + abs(Int(a.b) - Int(b.b)) > 12 { different += 1 }
            }
        }
        XCTAssertEqual(different, 0, "\(name): pixels that differ", file: file, line: line)
    }

    @MainActor func testAChipsWordsStandInItsMiddle() throws {
        for size in [KozmosChipSize.sm, .default, .lg] {
            try assertSame(KozmosChip(text: "Cafe", size: size, icon: {}), KozmosChip(text: "Cafe", size: size), "\(size)")
        }
        try assertSame(KozmosChip(text: "Cafe", onRemove: {}, icon: {}), KozmosChip(text: "Cafe", onRemove: {}), "with its remove")
        try assertSame(KozmosChip(text: "Cafe") {}, KozmosChip(text: "Cafe"), "a closure with nothing in it")
    }
}
