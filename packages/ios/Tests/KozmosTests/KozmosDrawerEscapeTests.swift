import SwiftUI
import XCTest
#if os(macOS)
import AppKit
#endif
@testable import Kozmos

/// A fixed KozmosDrawer is a modal over its scrim, as KozmosDialog is:
/// VoiceOver's escape (a two-finger Z) closes it, so a drawer drawn with no
/// close (`showsCloseButton: false`) still has a way out that is not a tap
/// on the scrim. The inline drawer, a panel beside the page, already took
/// the escape; the fixed one did not (review of decision 245).
///
/// The macOS half hosts the drawer in a window and reads what VoiceOver for
/// the Mac is given, so `swift test` runs it. The iOS half reads the modal
/// trait, which SwiftUI gives only UIKit's tree, on the simulator.
final class KozmosDrawerEscapeTests: XCTestCase {
    /// Whether the drawer is shown, read after an action closes it.
    final class Shown { var value = true }

    #if os(macOS)
    /// Hosts `view` in a window, with the tree an assistive app would ask
    /// for, which SwiftUI builds only once one asks.
    @MainActor private func host<V: View>(_ view: V) async throws -> (NSWindow, NSHostingView<some View>) {
        let hosting = NSHostingView(rootView: view.frame(width: 360, height: 640))
        let window = NSWindow(contentRect: CGRect(x: 0, y: 0, width: 360, height: 640),
                              styleMask: [.borderless], backing: .buffered, defer: false)
        window.isReleasedWhenClosed = false
        window.contentView = hosting
        NSApplication.shared.setValue(true, forKey: "accessibilityEnhancedUserInterface")
        window.makeKeyAndOrderFront(nil)
        for _ in 0..<6 {
            hosting.layoutSubtreeIfNeeded()
            try await Task.sleep(nanoseconds: 100_000_000)
        }
        return (window, hosting)
    }

    /// Every node under `node`: SwiftUI's own nodes answer the informal
    /// accessibility methods, not the Swift protocol.
    @MainActor private func nodes(_ node: Any) -> [NSObject] {
        guard let object = node as? NSObject else { return [] }
        let children = object.responds(to: NSSelectorFromString("accessibilityChildren"))
            ? (object.value(forKey: "accessibilityChildren") as? [Any]) ?? []
            : []
        return [object] + children.flatMap { nodes($0) }
    }

    @MainActor func testVoiceOversEscapeClosesTheDrawerFixedOrInlineEvenWithNoClose() async throws {
        defer { NSApplication.shared.setValue(false, forKey: "accessibilityEnhancedUserInterface") }
        for placement in [KozmosDrawerPlacement.fixed, .inline] {
            let shown = Shown()
            let binding = Binding(get: { shown.value }, set: { shown.value = $0 })
            let (window, hosting) = try await host(
                KozmosDrawer(isPresented: binding, placement: placement, title: "Filters",
                             showsCloseButton: false)
            )
            defer { window.orderOut(nil) }
            let found = nodes(hosting).dropFirst()
            XCTAssertFalse(found.isEmpty, "SwiftUI built no accessibility tree for the \(placement) drawer")
            // The escape is the drawer's: some node of it takes it and closes it.
            for node in found where shown.value {
                _ = node.perform(NSSelectorFromString("accessibilityPerformCancel"))
            }
            XCTAssertFalse(shown.value, "no node of the \(placement) drawer takes VoiceOver's escape, so a drawer with no close cannot be left without a tap on the scrim")
        }
    }
    #endif

    #if os(iOS)
    /// On iOS the fixed drawer's panel is a modal, so VoiceOver stays in it
    /// rather than reading the page under the scrim, and its escape closes it.
    @MainActor func testTheFixedDrawerIsAModalThatVoiceOversEscapeCloses() async throws {
        let shown = Shown()
        let binding = Binding(get: { shown.value }, set: { shown.value = $0 })
        try await inspectAccessibility(
            KozmosDrawer(isPresented: binding, title: "Filters", showsCloseButton: false)
        ) { window in
            let modal = try XCTUnwrap(
                accessibilityNodes(window).first { $0.accessibilityViewIsModal },
                "the fixed drawer is not a modal:\n\(describeAccessibility(window))"
            )
            XCTAssertTrue(modal.accessibilityPerformEscape(), "the fixed drawer does not take VoiceOver's escape")
            XCTAssertFalse(shown.value, "VoiceOver's escape did not close the fixed drawer")
        }
    }
    #endif
}
