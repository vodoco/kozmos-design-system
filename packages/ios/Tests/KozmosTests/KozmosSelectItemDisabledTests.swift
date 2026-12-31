#if os(iOS)
import SwiftUI
import XCTest

@testable import Kozmos

/// GAP-451: an option that is listed and cannot be chosen, React's `disabled`.
/// Read outside a menu; the system's own menu is opened and pressed in the
/// interaction host.
final class KozmosSelectItemDisabledTests: XCTestCase {
    private final class App: ObservableObject {
        @Published var chosen = "first"
    }

    private struct Options: View {
        @ObservedObject var app: App
        var body: some View {
            VStack {
                KozmosSelectItem(value: "ground", label: "Ground", count: 3, selection: $app.chosen, disabled: true)
                KozmosSelectItem(value: "first", label: "First", selection: $app.chosen)
                KozmosSelectItem(value: "second", label: "Second", selection: $app.chosen, disabled: false)
            }
        }
    }

    @MainActor func testADisabledOptionIsSaidAndTakesNoPress() async throws {
        let app = App()
        try await inspectAccessibility(Options(app: app)) { window in
            let ground = try accessibilityElement(named: "Ground, 3", in: window), second = try accessibilityElement(named: "Second", in: window)
            XCTAssertTrue(ground.accessibilityTraits.contains(.notEnabled))
            XCTAssertFalse(second.accessibilityTraits.contains(.notEnabled))
            XCTAssertFalse(try accessibilityElement(named: "First", in: window).accessibilityTraits.contains(.notEnabled), "the default is what it was")
            _ = ground.accessibilityActivate()
            try await Task.sleep(nanoseconds: 50_000_000)
            XCTAssertEqual(app.chosen, "first")
            _ = second.accessibilityActivate()
            try await Task.sleep(nanoseconds: 50_000_000)
            XCTAssertEqual(app.chosen, "second", "the others are as they were")
        }
    }
}
#endif
