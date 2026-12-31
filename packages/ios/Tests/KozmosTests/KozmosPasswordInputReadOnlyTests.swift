#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// GAP-639: a password that is only to be read can be read: the reveal works
/// in a read-only field, and is disabled in a disabled one.
final class KozmosPasswordInputReadOnlyTests: XCTestCase {
    @MainActor func testTheRevealWorksInAReadOnlyFieldAndNotInADisabledOne() async throws {
        try await inspectAccessibility(KozmosPasswordInput(text: .constant("hunter2"), label: "Password", readOnly: true)) { window in
            @MainActor func values() -> [String] { accessibilityElements(window).compactMap(\.accessibilityValue) }
            let show = try accessibilityElement(named: "Show password", in: window)
            XCTAssertFalse(show.accessibilityTraits.contains(.notEnabled), "the eye is dimmed")
            XCTAssertFalse(values().contains("hunter2"), "a hidden password is said")
            XCTAssertTrue(show.accessibilityActivate())
            try await Task.sleep(nanoseconds: 200_000_000)
            _ = try accessibilityElement(named: "Hide password", in: window)
            XCTAssertTrue(values().contains("hunter2"), describeAccessibility(window))
            let field = try XCTUnwrap(accessibilityElements(window).last { $0.accessibilityLabel == "Password" })
            XCTAssertTrue((field.accessibilityHint ?? "").contains("Read only"))
        }
        for field in [KozmosPasswordInput(text: .constant("hunter2"), label: "Password", disabled: true),
                      KozmosPasswordInput(text: .constant("hunter2"), label: "Password", disabled: true, readOnly: true)] {
            try await inspectAccessibility(field) { window in
                XCTAssertTrue(try accessibilityElement(named: "Show password", in: window).accessibilityTraits.contains(.notEnabled))
            }
        }
    }

    /// The dots of a password that can only be read are the system field's:
    /// as large, in the same places and in the same colour as those of one
    /// that can be edited, at every text size, right to left too, and with
    /// more of them than the field has room for. They were a bullet of the
    /// text's own, half as large and closer together.
    @MainActor func testItsDotsAreTheSystemFields() async throws {
        let sizes: [DynamicTypeSize] = [.xSmall, .large, .xxLarge, .accessibility1, .accessibility3, .accessibility5]
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            for size in sizes {
                for words in ["hunter2", String(repeating: "x", count: 60)] {
                    let edited = try await dots(readOnly: false, words, size, direction), read = try await dots(readOnly: true, words, size, direction)
                    XCTAssertGreaterThanOrEqual(edited.count, 7, "\(size): no dots to compare with")
                    XCTAssertEqual(read.count, edited.count, "\(direction), \(size), \(words.count) long")
                    // To a pixel: the edge of a dot is darker on the read-only fill.
                    let off = zip(read, edited).map { max(abs($0.minX - $1.minX), abs($0.maxX - $1.maxX), abs($0.minY - $1.minY), abs($0.maxY - $1.maxY)) }.max() ?? 0
                    XCTAssertLessThanOrEqual(off, 0.34, "\(direction), \(size), \(words.count) long: \(read.first ?? .null), \(edited.first ?? .null)")
                }
            }
        }
        for scheme in [ColorScheme.light, .dark] {
            let edited = try await draw(readOnly: false, "hunter2", .large, .leftToRight, scheme), read = try await draw(readOnly: true, "hunter2", .large, .leftToRight, scheme)
            let ink = try DrawnPixels.draw(Rectangle().fill(KozmosFieldLook.words(disabled: false)).frame(width: 4, height: 4).environment(\.colorScheme, scheme))
                .pixel(at: CGPoint(x: 2, y: 2))
            let inked = { (drawn: RenderedPixels) in
                drawn.count(in: Self.room(.leftToRight)) { abs(Int($0) - Int(ink.r)) <= 3 && abs(Int($1) - Int(ink.g)) <= 3 && abs(Int($2) - Int(ink.b)) <= 3 }
            }
            XCTAssertGreaterThan(inked(edited), 200, "\(scheme)")
            XCTAssertEqual(inked(read), inked(edited), "at full strength, \(scheme)")
        }
    }

    /// Between the field's edge and its button.
    private static func room(_ direction: LayoutDirection) -> CGRect { CGRect(x: direction == .leftToRight ? 8 : 52, y: 6, width: 268, height: 44) }

    @MainActor private func draw(
        readOnly: Bool, _ words: String, _ size: DynamicTypeSize, _ direction: LayoutDirection, _ scheme: ColorScheme
    ) async throws -> RenderedPixels {
        try await RenderedPixels.render(
            KozmosPasswordInput(text: .constant(words), readOnly: readOnly).frame(maxHeight: .infinity, alignment: .top)
                .background(KozmosColors.primitivesColorsBackground0)
                .environment(\.colorScheme, scheme).environment(\.dynamicTypeSize, size).environment(\.layoutDirection, direction),
            size: CGSize(width: 328, height: 100))
    }

    @MainActor private func dots(readOnly: Bool, _ words: String, _ size: DynamicTypeSize, _ direction: LayoutDirection) async throws -> [CGRect] {
        try await draw(readOnly: readOnly, words, size, direction, .light)
            .shapes(in: Self.room(direction)) { Int($0) + Int($1) + Int($2) < 560 }
            // Not the field's edge.
            .filter { $0.width < 100 }.sorted { $0.minX < $1.minX }
    }
}
#endif
