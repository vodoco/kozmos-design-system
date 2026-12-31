#if os(macOS)
import AppKit
import SwiftUI
import XCTest
@testable import Kozmos

/// GAP-574: on a Mac a button takes a click where its label is drawn, and a
/// button with no fill draws only its icon's lines, so a click between them
/// went through. The whole button takes it, as a finger does on an iPhone.
///
/// Clicked for real, in a window on a Mac, so `swift test` runs it.
final class KozmosIconButtonClickTests: XCTestCase {
    private static let windowSize = CGSize(width: 120, height: 120)

    @MainActor func testTheWholeButtonTakesAClickWhateverItsVariant() async throws {
        for variant in [KozmosIconButtonVariant.ghost, .link, .outline, .default, .glass] {
            for (size, side) in [(KozmosIconButtonSize.sm, 44.0), (.default, 44), (.lg, 48)] {
                try await checkClicks("\(variant) \(size)", CGSize(width: side, height: side)) { press in
                    KozmosIconButton(iconName: "plus", variant: variant, size: size, action: press)
                }
            }
        }
    }

    /// A Button's words are padded: the room round them is the button's too.
    @MainActor func testAButtonWithoutAFillTakesAClickRoundItsWords() async throws {
        for variant in [KozmosButtonVariant.ghost, .link, .outline] {
            try await checkClicks("\(variant)", CGSize(width: 100, height: 44)) { press in
                KozmosButton("i", variant: variant, fillsWidth: true, action: press).frame(width: 100)
            }
        }
    }

    /// Clicks a button of `size` in the window's middle: in its own middle, 2
    /// and 8 inside each edge, and 2 outside each, where it hears nothing.
    @MainActor private func checkClicks<Drawn: View>(
        _ name: String, _ size: CGSize, _ button: (@escaping () -> Void) -> Drawn
    ) async throws {
        var pressed = 0
        let window = try await host(button { pressed += 1 })
        defer { window.close() }
        func presses(_ x: CGFloat, _ y: CGFloat) -> Bool {
            pressed = 0
            for type in [NSEvent.EventType.leftMouseDown, .leftMouseUp] {
                // AppKit's window coordinates start at the bottom.
                let event = NSEvent.mouseEvent(
                    with: type, location: CGPoint(x: x, y: Self.windowSize.height - y), modifierFlags: [],
                    timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: window.windowNumber,
                    context: nil, eventNumber: 0, clickCount: 1, pressure: 1)
                if let event { window.sendEvent(event) }
            }
            return pressed == 1
        }
        let middle = CGPoint(x: Self.windowSize.width / 2, y: Self.windowSize.height / 2)
        XCTAssertTrue(presses(middle.x, middle.y), "\(name): its middle")
        for (x, y) in [(-1.0, 0.0), (1, 0), (0, -1), (0, 1)] {
            func at(_ inside: CGFloat) -> Bool {
                presses(middle.x + x * (size.width / 2 - inside), middle.y + y * (size.height / 2 - inside))
            }
            XCTAssertTrue(at(2), "\(name): 2 inside its edge at \(x), \(y)")
            XCTAssertTrue(at(8), "\(name): 8 inside its edge at \(x), \(y)")
            XCTAssertFalse(at(-2), "\(name): 2 outside it at \(x), \(y)")
        }
    }

    @MainActor private func host(_ button: some View) async throws -> NSWindow {
        let hosting = NSHostingView(rootView: button
            .frame(width: Self.windowSize.width, height: Self.windowSize.height)
            .environment(\.colorScheme, .light))
        let window = NSWindow(contentRect: CGRect(origin: .zero, size: Self.windowSize),
                              styleMask: [.borderless], backing: .buffered, defer: false)
        window.isReleasedWhenClosed = false
        window.contentView = hosting
        window.orderFront(nil)
        for _ in 0..<3 {
            hosting.layoutSubtreeIfNeeded()
            try await Task.sleep(nanoseconds: 30_000_000)
        }
        return window
    }
}
#endif
