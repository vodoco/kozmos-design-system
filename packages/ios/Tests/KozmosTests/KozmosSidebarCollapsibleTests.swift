#if os(iOS)
import SwiftUI
import XCTest

@testable import Kozmos

/// GAP-453: React's `collapsible`. At rest a sidebar is the same with it and
/// without; its movement is the interaction host's
/// (testACollapsibleSidebarsWidthMoves), as a hosted window has none.
final class KozmosSidebarCollapsibleTests: XCTestCase {
    private final class App: ObservableObject {
        @Published var collapsible = false
        @Published var rail = false
    }

    private struct Page: View {
        @ObservedObject var app: App
        var body: some View {
            // In the header, which does not scroll: a hosted window tells
            // nothing of what is in a scroll view.
            KozmosSidebar(variant: app.rail ? .rail : .expanded, collapsible: app.collapsible) { Counting() } navigation: { EmptyView() } tools: { EmptyView() } footer: { EmptyView() }
        }
    }

    private struct Counting: View {
        @State private var count = 0
        var body: some View {
            Button("Pressed \(count)") { count += 1 }
        }
    }

    @MainActor func testAtRestItIsTheSidebarItWas() async throws {
        for variant in [KozmosSidebarVariant.expanded, .rail] {
            for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                func draw(_ collapsible: Bool?) async throws -> RenderedPixels {
                    let content = Color.red.frame(height: 40)
                    let sidebar = collapsible.map { KozmosSidebar(variant: variant, collapsible: $0) { content } } ?? KozmosSidebar(variant: variant) { content }
                    return try await RenderedPixels.render(sidebar.environment(\.layoutDirection, direction).environment(\.colorScheme, .light), size: CGSize(width: 320, height: 200))
                }
                let was = try await draw(nil)
                for collapsible in [false, true] {
                    let now = try await draw(collapsible)
                    XCTAssertEqual(now.differingPixels(from: was), 0, "\(variant), \(direction), \(collapsible)")
                }
            }
        }
    }

    /// What it holds keeps its state as it folds, and as the option is turned
    /// on.
    @MainActor func testWhatItHoldsKeepsItsState() async throws {
        let app = App()
        try await inspectAccessibility(Page(app: app)) { window in
            // Named, and walked by its places: CI's Xcode 26.6 cannot work out
            // a list of closures inside the loop's own pattern.
            let changes: [@MainActor () -> Void] = [
                { app.collapsible = true },
                { app.rail = true },
                { app.rail = false }
            ]
            for step in changes.indices {
                let button = try accessibilityElement(named: "Pressed \(step)", in: window)
                _ = button.accessibilityActivate()
                try await Task.sleep(nanoseconds: 80_000_000)
                changes[step]()
                try await Task.sleep(nanoseconds: 80_000_000)
            }
            XCTAssertNoThrow(try accessibilityElement(named: "Pressed 3", in: window))
        }
    }
}
#endif
