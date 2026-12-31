#if os(iOS)
import SwiftUI
import XCTest

@testable import Kozmos

/// GAP-437: React's `disabled` on a menu's items and on its trigger. The rows
/// are read outside a menu; the system's own menu is opened and pressed in the
/// interaction host (testADisabledMenuItemTakesNoPress).
final class KozmosMenuDisabledTests: XCTestCase {
    private let items = [
        KozmosMenuItem(text: "Rename", isChecked: true, isSelected: true, submenuItems: ["Here"], disabled: true),
        KozmosMenuItem(text: "Delete", submenuItems: ["Now"]),
    ]

    /// One item is every kind of row, and each of them can be disabled.
    @MainActor func testADisabledItemOfAnyKindIsSaidAndTakesNoPress() async throws {
        for type in KozmosMenuContentType.allCases {
            var picked: [String] = []
            let rows = KozmosMenuRows(content: KozmosMenuContent(items: items, contentType: type)) { picked.append($0.text) }
            try await inspectAccessibility(VStack { rows }) { window in
                let rename = try accessibilityElement(named: "Rename", in: window), delete = try accessibilityElement(named: "Delete", in: window)
                XCTAssertTrue(rename.accessibilityTraits.contains(.notEnabled), "\(type)")
                XCTAssertFalse(delete.accessibilityTraits.contains(.notEnabled), "\(type): the default is what it was")
                // A submenu's row opens; it chooses nothing.
                guard type != .submenu else { return }
                _ = rename.accessibilityActivate()
                try await Task.sleep(nanoseconds: 50_000_000)
                XCTAssertEqual(picked, [], "\(type)")
                _ = delete.accessibilityActivate()
                try await Task.sleep(nanoseconds: 50_000_000)
                XCTAssertEqual(picked, ["Delete"], "\(type)")
            }
        }
    }

    /// Its title, in the disabled grey at full strength, and said to be dimmed.
    /// A `.disabled(true)` round the menu is what it was: dimmed, in the
    /// system's own grey.
    @MainActor func testADisabledMenusTitleIsInTheDisabledGrey() async throws {
        let content = KozmosMenuContent(items: items)
        let menus: [(name: String, view: AnyView, grey: Bool, disabled: Bool)] = [
            ("its own", AnyView(KozmosMenu(title: "Options", content: content, disabled: true)), true, true),
            ("of words", AnyView(KozmosMenu(title: "Options", items: ["One"], disabled: true, onSelect: { _ in })), true, true),
            ("from outside", AnyView(KozmosMenu(title: "Options", content: content).disabled(true)), false, true),
            ("as it was", AnyView(KozmosMenu(title: "Options", content: content)), false, false),
        ]
        for scheme in [ColorScheme.light, .dark] {
            let ground = KozmosColors.primitivesColorsBackground0
            let grey = try DrawnPixels.resolved(KozmosColors.semanticsDisabledForeground, in: scheme)
            for menu in menus {
                let drawn = try await RenderedPixels.render(
                    menu.view.padding().background(ground).environment(\.colorScheme, scheme), size: CGSize(width: 200, height: 80))
                let found = drawn.count(in: CGRect(x: 0, y: 0, width: 200, height: 80)) { r, g, b in
                    abs(Int(r) - Int(grey.r)) <= 3 && abs(Int(g) - Int(grey.g)) <= 3 && abs(Int(b) - Int(grey.b)) <= 3
                }
                if menu.grey {
                    XCTAssertGreaterThan(found, 60, "\(scheme), \(menu.name): its words are not the disabled grey")
                } else {
                    XCTAssertEqual(found, 0, "\(scheme), \(menu.name)")
                }
            }
        }
        for menu in menus {
            try await inspectAccessibility(menu.view) { window in
                let title = try accessibilityElement(named: "Options", in: window)
                XCTAssertEqual(title.accessibilityTraits.contains(.notEnabled), menu.disabled, menu.name)
            }
        }
    }
}
#endif
