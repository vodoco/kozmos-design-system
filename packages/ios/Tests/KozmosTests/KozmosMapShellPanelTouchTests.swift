#if os(macOS)
import AppKit
import SwiftUI
import XCTest
@testable import Kozmos

/// Content taller than the map shell's side panel is cut to the panel's
/// shape. What is cut takes no touch either: clipping alone leaves it, unseen,
/// in the way of the map under the panel. Clicked for real, on a Mac.
final class KozmosMapShellPanelTouchTests: XCTestCase {
    @MainActor func testWhatThePanelCutsTakesNoTouch() async throws {
        let size = CGSize(width: 1000, height: 700)
        for surface in [KozmosSurfaceStyle.solid, .glass] {
            var heard: [String] = []
            let shell = KozmosAdaptiveMapShell(
                panelDetent: .constant(.medium), panelSurface: surface, panelPresentation: .side,
                map: { Color.green.onTapGesture { heard.append("map") } },
                panel: { Color.red.frame(height: 2000).onTapGesture { heard.append("panel") } })
                .frame(width: size.width, height: size.height)
            let window = NSWindow(contentRect: CGRect(origin: .zero, size: size), styleMask: [.borderless], backing: .buffered, defer: false)
            window.isReleasedWhenClosed = false
            window.contentView = NSHostingView(rootView: shell)
            window.orderFrontRegardless()
            defer { window.close() }
            for _ in 0..<10 { try await Task.sleep(nanoseconds: 30_000_000) }

            func click(_ x: CGFloat, _ y: CGFloat) throws -> String {
                heard = []
                for type in [NSEvent.EventType.leftMouseDown, .leftMouseUp] {
                    // AppKit's window coordinates start at the bottom.
                    window.sendEvent(try XCTUnwrap(NSEvent.mouseEvent(
                        with: type, location: CGPoint(x: x, y: size.height - y), modifierFlags: [],
                        timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: window.windowNumber,
                        context: nil, eventNumber: 0, clickCount: 1, pressure: 1)))
                }
                return heard.last ?? "none"
            }
            XCTAssertEqual(try click(200, 350), "panel", "\(surface): in the panel")
            XCTAssertEqual(try click(200, size.height - 8), "map", "\(surface): under the panel")
            XCTAssertEqual(try click(800, 350), "map", "\(surface): beside the panel")
        }
    }
}
#endif
