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
}
#endif
