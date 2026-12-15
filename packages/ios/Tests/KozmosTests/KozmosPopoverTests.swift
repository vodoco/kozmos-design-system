import SwiftUI
import XCTest
#if os(iOS)
import UIKit
#elseif os(macOS)
import AppKit
#endif
@testable import Kozmos

final class KozmosPopoverTests: XCTestCase {
    func testGenericInitializerPreservesCustomContentContract() {
        let modifier = KozmosPopover(isPresented: .constant(true), side: .right) {
            Text("Custom popover content")
        }

        XCTAssertEqual(modifier.side, .right)
        XCTAssertNil(modifier.title)
        XCTAssertNil(modifier.description)
    }

    func testStructuredInitializerMapsPopoverAnatomy() {
        let modifier: KozmosPopover<EmptyView> = KozmosPopover(
            isPresented: .constant(true),
            side: .bottom,
            title: "Transit filters",
            description: "Choose which route details are visible."
        )

        XCTAssertEqual(modifier.side, .bottom)
        XCTAssertEqual(modifier.title, "Transit filters")
        XCTAssertEqual(modifier.description, "Choose which route details are visible.")
    }

    // MARK: The side it opens on (GAP-384)

    #if os(iOS)
    /// React's `side` is the side of its anchor the popover opens on, and it
    /// is physical (Radix): `right` is the right in either direction. UIKit
    /// is asked for the popover's arrow, which points from the popover at
    /// its anchor: a popover on top has its arrow pointing down. Until 15
    /// Dec 2026 the side was passed on as SwiftUI's arrow edge, which on iOS
    /// names the arrow, so from iOS 18.1, which keeps a popover on the one
    /// side asked, `top` opened below its anchor and `bottom` above (GAP-384).
    /// Read here as UIKit is asked, left to right and right to left, set as
    /// an app in Arabic has it (the window's traits) and by SwiftUI's
    /// environment alone; where UIKit then puts it is read in the
    /// interaction host's app (`InteractionTests`, "GAP-384").
    @MainActor func testEachSideAsksUIKitForReactsSide() async throws {
        let arrows: [(KozmosPopoverSide, UIPopoverArrowDirection)] = [
            (.top, .down), (.bottom, .up), (.left, .right), (.right, .left),
        ]
        let directions: [(String, rightToLeftTraits: Bool, environment: LayoutDirection?)] = [
            ("left to right", false, nil),
            ("right to left", true, nil),
            ("right to left in SwiftUI's environment only", false, .rightToLeft),
        ]
        for (name, rightToLeftTraits, environment) in directions {
            for (side, arrow) in arrows {
                let asked = try await arrowAsked(side: side, rightToLeftTraits: rightToLeftTraits, environment: environment)
                XCTAssertEqual(asked.rawValue, arrow.rawValue,
                               "\(side), \(name): UIKit asked for arrow \(asked.rawValue), not \(arrow.rawValue)")
            }
        }
    }

    /// The arrow UIKit is asked for when `side`'s popover opens, in a window
    /// whose traits, or whose SwiftUI environment, may run right to left.
    /// The package's tests run in no app, where a presentation starts but
    /// never finishes: what is asked is read from the controller presented.
    @MainActor private func arrowAsked(
        side: KozmosPopoverSide, rightToLeftTraits: Bool, environment: LayoutDirection?
    ) async throws -> UIPopoverArrowDirection {
        let anchor = Text("Anchor").frame(width: 80, height: 40)
            .kozmosPopover(isPresented: .constant(true), side: side) { Text("Body").frame(width: 120, height: 60) }
        let root = Group {
            if let environment {
                anchor.environment(\.layoutDirection, environment)
            } else {
                anchor
            }
        }
        let controller = UIHostingController(rootView: root.frame(maxWidth: .infinity, maxHeight: .infinity))
        if rightToLeftTraits {
            guard #available(iOS 17, *) else { throw XCTSkip("trait overrides need iOS 17") }
            controller.traitOverrides.layoutDirection = .rightToLeft
        }
        let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 844))
        window.rootViewController = controller
        window.makeKeyAndVisible()
        defer { window.isHidden = true }
        let deadline = Date().addingTimeInterval(5)
        while controller.presentedViewController == nil, Date() < deadline {
            try await Task.sleep(nanoseconds: 50_000_000)
        }
        let popover = try XCTUnwrap(controller.presentedViewController?.popoverPresentationController,
                                    "\(side): no popover asked for")
        return popover.permittedArrowDirections
    }
    #endif

    #if os(macOS)
    /// On a Mac SwiftUI's arrow edge is the anchor's edge the popover opens
    /// by (NSPopover's preferred edge), and leading and trailing stay left
    /// and right whichever way the view runs: each side opens on React's
    /// side as it is. Read off the screen: the popover's window beyond the
    /// anchor's edge on its side, centred on it on the other axis, left to
    /// right and right to left (the hosting view's and SwiftUI's).
    @MainActor func testOnAMacEachSideOpensOnReactsSide() async throws {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            for side in KozmosPopoverSide.allCases {
                let (anchor, popover) = try await opened(side: side, direction: direction)
                let name = "\(side), \(direction): the popover at \(popover) by the anchor at \(anchor)"
                // AppKit's y runs up the screen.
                switch side {
                case .top:
                    XCTAssertGreaterThan(popover.midY, anchor.maxY, name)
                    XCTAssertEqual(popover.midX, anchor.midX, accuracy: 2, name)
                case .bottom:
                    XCTAssertLessThan(popover.midY, anchor.minY, name)
                    XCTAssertEqual(popover.midX, anchor.midX, accuracy: 2, name)
                case .left:
                    XCTAssertLessThan(popover.midX, anchor.minX, name)
                    XCTAssertEqual(popover.midY, anchor.midY, accuracy: 2, name)
                case .right:
                    XCTAssertGreaterThan(popover.midX, anchor.maxX, name)
                    XCTAssertEqual(popover.midY, anchor.midY, accuracy: 2, name)
                }
            }
        }
    }

    /// `side`'s popover opened by an 80 by 40 anchor in the middle of a 600
    /// square window: the anchor's and the popover window's frames on the
    /// screen.
    @MainActor private func opened(side: KozmosPopoverSide, direction: LayoutDirection) async throws -> (CGRect, CGRect) {
        let isPopover: (NSWindow) -> Bool = { $0.isVisible && String(describing: type(of: $0)).contains("Popover") }
        let earlier = Set(NSApplication.shared.windows.filter(isPopover).map(ObjectIdentifier.init))
        let view = Text("Anchor").frame(width: 80, height: 40)
            .kozmosPopover(isPresented: .constant(true), side: side) { Text("Body").frame(width: 120, height: 60) }
            .frame(width: 600, height: 600)
            .environment(\.layoutDirection, direction)
        let hosting = NSHostingView(rootView: view)
        hosting.frame = CGRect(x: 0, y: 0, width: 600, height: 600)
        hosting.userInterfaceLayoutDirection = direction == .rightToLeft ? .rightToLeft : .leftToRight
        let screen = NSScreen.main?.visibleFrame ?? CGRect(x: 0, y: 0, width: 1280, height: 800)
        let window = NSWindow(contentRect: CGRect(x: screen.midX - 300, y: screen.midY - 300, width: 600, height: 600),
                              styleMask: [.borderless], backing: .buffered, defer: false)
        window.isReleasedWhenClosed = false
        window.contentView = hosting
        window.makeKeyAndOrderFront(nil)
        defer { window.close() }
        var popover: NSWindow?
        let deadline = Date().addingTimeInterval(5)
        while popover == nil, Date() < deadline {
            try await Task.sleep(nanoseconds: 50_000_000)
            popover = NSApplication.shared.windows.first { isPopover($0) && !earlier.contains(ObjectIdentifier($0)) }
        }
        let shown = try XCTUnwrap(popover, "\(side), \(direction): no popover opened")
        let content = window.frame
        return (CGRect(x: content.midX - 40, y: content.midY - 20, width: 80, height: 40), shown.frame)
    }
    #endif
}
