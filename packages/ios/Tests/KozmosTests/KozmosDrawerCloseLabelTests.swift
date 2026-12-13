import SwiftUI
import XCTest
#if os(macOS)
import AppKit
#endif
@testable import Kozmos

/// KozmosDrawer's close is named by `closeLabel`, "Close drawer" by default,
/// fixed or inline, as KozmosDialog's is named by its `closeLabel` and React's
/// and Vue's Drawer by theirs (GAP-372). It was a fixed "Close drawer", so a
/// product could not say it in its own language.
///
/// Hosts the drawer in a window and reads what VoiceOver for the Mac is given,
/// so `swift test` runs it, as KozmosDialogEscapeTests reads the dialog's.
final class KozmosDrawerCloseLabelTests: XCTestCase {
    func testCloseLabelIsCloseDrawerByDefault() {
        XCTAssertEqual(KozmosDrawer<EmptyView>(isPresented: .constant(true), title: "Filters").closeLabel, "Close drawer")
        XCTAssertEqual(KozmosDrawer(isPresented: .constant(true), label: "Layers") { EmptyView() }.closeLabel, "Close drawer")
        XCTAssertEqual(
            KozmosDrawer(isPresented: .constant(true), title: "Filters", closeLabel: "Fermer") { EmptyView() }.closeLabel,
            "Fermer"
        )
    }

    #if os(macOS)
    /// Hosts `view` in a window, with the tree an assistive app would ask
    /// for, which SwiftUI builds only once one asks.
    @MainActor private func host<V: View>(_ view: V) async throws -> (NSWindow, NSHostingView<some View>) {
        let hosting = NSHostingView(rootView: view.frame(width: 600, height: 640))
        let window = NSWindow(contentRect: CGRect(x: 0, y: 0, width: 600, height: 640),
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

    @MainActor func testTheCloseIsNamedByCloseLabelFixedOrInline() async throws {
        defer { NSApplication.shared.setValue(false, forKey: "accessibilityEnhancedUserInterface") }
        for placement in [KozmosDrawerPlacement.fixed, .inline] {
            let drawers: [(AnyView, String)] = [
                (AnyView(KozmosDrawer<EmptyView>(isPresented: .constant(true), placement: placement, title: "Filters")),
                 "Close drawer"),
                (AnyView(KozmosDrawer<EmptyView>(isPresented: .constant(true), placement: placement, title: "Filtres",
                                                 closeLabel: "Fermer le panneau")),
                 "Fermer le panneau"),
                (AnyView(KozmosDrawer(isPresented: .constant(true), placement: placement, label: "Calques",
                                      closeLabel: "Fermer les calques") { Text("Body") }),
                 "Fermer les calques"),
            ]
            for (drawer, name) in drawers {
                let (window, hosting) = try await host(drawer)
                defer { window.orderOut(nil) }
                let labels = nodes(hosting).compactMap { label($0) }
                XCTAssertTrue(labels.contains(name), "the \(placement) drawer's close is not named \"\(name)\": \(labels)")
            }
        }
    }
    #endif
}
