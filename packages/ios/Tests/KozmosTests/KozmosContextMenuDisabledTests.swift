#if os(iOS)
import SwiftUI
import XCTest

@testable import Kozmos

/// GAP-419: React's `disabled` on a context menu's trigger: there is no menu
/// on the view, and the view is as it was. A finger held on it is the
/// interaction host's (testADisabledContextMenuDoesNotOpen).
final class KozmosContextMenuDisabledTests: XCTestCase {
    private final class App: ObservableObject {
        @Published var off = false
        var presses = 0
    }

    private struct Row: View {
        @ObservedObject var app: App
        var body: some View {
            Counting(app: app).kozmosContextMenu(KozmosMenuContent(items: [KozmosMenuItem(text: "Copy gate")]), disabled: app.off) { _ in }
        }
    }

    /// Something with a state of its own, to see that the switch keeps it.
    private struct Counting: View {
        let app: App
        @State private var count = 0
        var body: some View {
            Button("Gate A12, \(count)") { count += 1; app.presses += 1 }
        }
    }

    /// What is in the view keeps its presses, its name and its state as the
    /// menu is turned off and on.
    @MainActor func testWhatIsInTheViewIsNotDisabledAndKeepsItsState() async throws {
        let app = App()
        try await inspectAccessibility(Row(app: app)) { window in
            @MainActor func press() async throws {
                let row = try XCTUnwrap(accessibilityElements(window).first)
                XCTAssertFalse(row.accessibilityTraits.contains(.notEnabled))
                _ = row.accessibilityActivate()
                try await Task.sleep(nanoseconds: 80_000_000)
            }
            try await press()
            app.off = true
            try await Task.sleep(nanoseconds: 80_000_000)
            try await press()
            app.off = false
            try await Task.sleep(nanoseconds: 80_000_000)
            try await press()
            XCTAssertEqual(app.presses, 3)
            XCTAssertEqual(accessibilityElements(window).first?.accessibilityLabel, "Gate A12, 3", "its state went with the menu")
        }
    }

    /// Off, there are no rows for the system to show.
    @MainActor func testADisabledMenuHasNoRows() {
        let content = KozmosMenuContent(items: [KozmosMenuItem(text: "Copy gate")])
        XCTAssertNil(KozmosContextMenuModifier(content: content, disabled: true, onItemSelect: { _ in }).shownRows)
        XCTAssertEqual(KozmosContextMenuModifier(content: content, onItemSelect: { _ in }).shownRows?.content, content, "the default is what it was")
    }
}
#endif
