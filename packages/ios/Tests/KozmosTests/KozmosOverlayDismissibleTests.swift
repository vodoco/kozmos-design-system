import SwiftUI
import XCTest
@testable import Kozmos

/// Decision 273 (the owner's ruling of 20 Dec 2026, GAP-476): a KozmosDialog
/// or KozmosDrawer given `dismissible: false` refuses VoiceOver's escape (a
/// two-finger Z), as it refuses a tap on its scrim (InteractionTests), and
/// its close still closes it. The refusal still takes the escape, so it goes
/// no further, to a sheet the dialog sits in; and the same escape closes the
/// same overlay left dismissible, so an escape that reached nothing proves
/// nothing. Read on the simulator, where SwiftUI gives UIKit's tree the modal
/// trait and the escape.
final class KozmosOverlayDismissibleTests: XCTestCase {
    final class Shown { var value = true }

    #if os(iOS)
    /// Whether the overlay's modal took VoiceOver's escape.
    @MainActor private func escape<V: View>(_ view: V, _ what: String) async throws -> Bool {
        var taken = false
        try await inspectAccessibility(view) { window in
            let modal = try XCTUnwrap(
                accessibilityNodes(window).first { $0.accessibilityViewIsModal },
                "the \(what) is not a modal:\n\(describeAccessibility(window))"
            )
            taken = modal.accessibilityPerformEscape()
        }
        return taken
    }

    @MainActor private func dialog(dismissible: Bool) async throws -> (taken: Bool, shown: Bool) {
        let shown = Shown()
        let binding = Binding(get: { shown.value }, set: { shown.value = $0 })
        let taken = try await escape(KozmosDialog(isPresented: binding, title: "Route", dismissible: dismissible), "dialog")
        return (taken, shown.value)
    }

    @MainActor func testARefusedDialogStaysOpenOnVoiceOversEscape() async throws {
        let allowed = try await dialog(dismissible: true)
        XCTAssertTrue(allowed.taken, "the dismissible dialog did not take VoiceOver's escape")
        XCTAssertFalse(allowed.shown, "VoiceOver's escape did not close a dismissible dialog: it reached nothing")
        let refused = try await dialog(dismissible: false)
        XCTAssertTrue(refused.taken, "a dialog that refuses the escape let it pass on")
        XCTAssertTrue(refused.shown, "VoiceOver's escape closed a dialog that refuses it")
    }

    @MainActor private func fixedDrawer(dismissible: Bool) async throws -> (taken: Bool, shown: Bool) {
        let shown = Shown()
        let binding = Binding(get: { shown.value }, set: { shown.value = $0 })
        let taken = try await escape(KozmosDrawer(isPresented: binding, title: "Filters", dismissible: dismissible), "fixed drawer")
        return (taken, shown.value)
    }

    @MainActor func testARefusedFixedDrawerStaysOpenOnVoiceOversEscape() async throws {
        let allowed = try await fixedDrawer(dismissible: true)
        XCTAssertTrue(allowed.taken, "the dismissible fixed drawer did not take VoiceOver's escape")
        XCTAssertFalse(allowed.shown, "VoiceOver's escape did not close a dismissible fixed drawer: it reached nothing")
        let refused = try await fixedDrawer(dismissible: false)
        XCTAssertTrue(refused.taken, "a fixed drawer that refuses the escape let it pass on")
        XCTAssertTrue(refused.shown, "VoiceOver's escape closed a fixed drawer that refuses it")
    }

    /// Inline, the drawer is no modal; its panel takes the escape itself.
    @MainActor private func inlineDrawer(dismissible: Bool) async throws -> (taken: Bool, shown: Bool) {
        let shown = Shown()
        let binding = Binding(get: { shown.value }, set: { shown.value = $0 })
        var taken = false
        try await inspectAccessibility(
            KozmosDrawer(isPresented: binding, placement: .inline, title: "Filters", dismissible: dismissible)
        ) { window in
            // The first node that takes it, as VoiceOver offers the escape to
            // the focused element and then each of its containers.
            for node in accessibilityNodes(window) where !taken { taken = node.accessibilityPerformEscape() }
        }
        return (taken, shown.value)
    }

    @MainActor func testARefusedInlineDrawerStaysOpenOnVoiceOversEscape() async throws {
        let allowed = try await inlineDrawer(dismissible: true)
        XCTAssertTrue(allowed.taken, "no node of the dismissible inline drawer took VoiceOver's escape")
        XCTAssertFalse(allowed.shown, "VoiceOver's escape did not close a dismissible inline drawer: it reached nothing")
        let refused = try await inlineDrawer(dismissible: false)
        XCTAssertTrue(refused.taken, "an inline drawer that refuses the escape let it pass on")
        XCTAssertTrue(refused.shown, "VoiceOver's escape closed an inline drawer that refuses it")
    }
    #endif
}
