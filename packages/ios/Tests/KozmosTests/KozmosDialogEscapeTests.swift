import SwiftUI
import XCTest
#if os(macOS)
import AppKit
#endif
@testable import Kozmos

/// KozmosDialog is a modal, as Drawer's panel is a region: VoiceOver's escape
/// (a two-finger Z) closes it, so a dialog drawn with no close
/// (`showsCloseButton: false`, decision 245) still has a way out that is not
/// a tap on the scrim; and its close is named by `closeLabel`, "Close dialog"
/// by default, as React's and Drawer's are named.
///
/// The macOS half hosts the dialog in a window and reads what VoiceOver for
/// the Mac is given, so `swift test` runs it. The iOS half reads the modal
/// trait, which SwiftUI gives only UIKit's tree, on the simulator.
final class KozmosDialogEscapeTests: XCTestCase {
    /// Whether the dialog is shown, read after an action closes it.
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

    @MainActor private func label(_ node: NSObject) -> String? {
        node.responds(to: NSSelectorFromString("accessibilityLabel"))
            ? node.value(forKey: "accessibilityLabel") as? String
            : nil
    }

    @MainActor func testVoiceOversEscapeClosesTheDialogEvenWithNoClose() async throws {
        let shown = Shown()
        let binding = Binding(get: { shown.value }, set: { shown.value = $0 })
        let (window, hosting) = try await host(
            KozmosDialog(isPresented: binding, title: "Route", showsCloseButton: false)
        )
        defer {
            window.orderOut(nil)
            NSApplication.shared.setValue(false, forKey: "accessibilityEnhancedUserInterface")
        }
        let found = nodes(hosting).dropFirst()
        XCTAssertFalse(found.isEmpty, "SwiftUI built no accessibility tree")
        // The escape is the dialog's: some node of it takes it and closes it.
        for node in found where shown.value {
            _ = node.perform(NSSelectorFromString("accessibilityPerformCancel"))
        }
        XCTAssertFalse(shown.value, "no node of the dialog takes VoiceOver's escape, so a dialog with no close cannot be left without a tap on the scrim")
    }

    @MainActor func testTheCloseIsNamedByCloseLabelCloseDialogByDefault() async throws {
        for (dialog, name) in [
            (KozmosDialog<EmptyView>(isPresented: .constant(true), title: "Route"), "Close dialog"),
            (KozmosDialog<EmptyView>(isPresented: .constant(true), title: "Itinéraire", closeLabel: "Fermer"), "Fermer"),
        ] {
            let (window, hosting) = try await host(dialog)
            defer { window.orderOut(nil) }
            let labels = nodes(hosting).compactMap { label($0) }
            XCTAssertTrue(labels.contains(name), "the close is not named \"\(name)\": \(labels)")
        }
        NSApplication.shared.setValue(false, forKey: "accessibilityEnhancedUserInterface")
        XCTAssertEqual(KozmosDialog<EmptyView>(isPresented: .constant(true), title: "Route").closeLabel, "Close dialog")
    }
    #endif

    #if os(iOS)
    /// On iOS the surface is a modal, so VoiceOver stays in it, and its
    /// escape closes it.
    @MainActor func testTheDialogIsAModalThatVoiceOversEscapeCloses() async throws {
        let shown = Shown()
        let binding = Binding(get: { shown.value }, set: { shown.value = $0 })
        try await inspectAccessibility(KozmosDialog(isPresented: binding, title: "Route", showsCloseButton: false)) { window in
            let modal = try XCTUnwrap(
                accessibilityNodes(window).first { $0.accessibilityViewIsModal },
                "the dialog is not a modal:\n\(describeAccessibility(window))"
            )
            XCTAssertTrue(modal.accessibilityPerformEscape(), "the dialog does not take VoiceOver's escape")
            XCTAssertFalse(shown.value, "VoiceOver's escape did not close the dialog")
        }
    }
    #endif
}
