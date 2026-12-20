import SwiftUI
import XCTest
@testable import Kozmos

/// Decision 273 (the owner's ruling of 20 Dec 2026, GAP-476): a KozmosDialog
/// or KozmosDrawer given `dismissible: false` refuses VoiceOver's escape (a
/// two-finger Z), as it refuses a tap on its scrim (InteractionTests), and
/// its close still closes it. Read on the simulator, where SwiftUI gives
/// UIKit's tree the modal trait and the escape.
final class KozmosOverlayDismissibleTests: XCTestCase {
    final class Shown { var value = true }

    #if os(iOS)
    @MainActor private func escape<V: View>(_ view: V, _ what: String) async throws {
        try await inspectAccessibility(view) { window in
            let modal = try XCTUnwrap(
                accessibilityNodes(window).first { $0.accessibilityViewIsModal },
                "the \(what) is not a modal:\n\(describeAccessibility(window))"
            )
            _ = modal.accessibilityPerformEscape()
        }
    }

    @MainActor func testARefusedDialogStaysOpenOnVoiceOversEscape() async throws {
        let shown = Shown()
        let binding = Binding(get: { shown.value }, set: { shown.value = $0 })
        try await escape(KozmosDialog(isPresented: binding, title: "Route", dismissible: false), "dialog")
        XCTAssertTrue(shown.value, "VoiceOver's escape closed a dialog that refuses it")
    }

    @MainActor func testARefusedFixedDrawerStaysOpenOnVoiceOversEscape() async throws {
        let shown = Shown()
        let binding = Binding(get: { shown.value }, set: { shown.value = $0 })
        try await escape(KozmosDrawer(isPresented: binding, title: "Filters", dismissible: false), "fixed drawer")
        XCTAssertTrue(shown.value, "VoiceOver's escape closed a fixed drawer that refuses it")
    }

    /// Inline, the drawer is no modal; its panel takes the escape itself.
    @MainActor func testARefusedInlineDrawerStaysOpenOnVoiceOversEscape() async throws {
        let shown = Shown()
        let binding = Binding(get: { shown.value }, set: { shown.value = $0 })
        try await inspectAccessibility(
            KozmosDrawer(isPresented: binding, placement: .inline, title: "Filters", dismissible: false)
        ) { window in
            for node in accessibilityNodes(window) where shown.value { _ = node.accessibilityPerformEscape() }
        }
        XCTAssertTrue(shown.value, "VoiceOver's escape closed an inline drawer that refuses it")
    }
    #endif
}
