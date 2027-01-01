#if os(macOS)
import AppKit
import SwiftUI
import XCTest

@testable import Kozmos

/// Decision 343 on a Mac: a toast is swiped with the pointer, its buttons still
/// take their clicks, and its time stands still while one of them has the
/// keyboard's focus.
final class KozmosToastPointerTests: XCTestCase {
    private static let size = CGSize(width: 500, height: 300)

    /// A test's process is never the active app, and SwiftUI gives focus in a
    /// key window alone.
    private final class KeyWindow: NSWindow {
        override var isKeyWindow: Bool { true }
        override var isMainWindow: Bool { true }
    }

    private final class App: ObservableObject {
        @Published var shown = true
        var undone = 0
    }

    private struct Page: View {
        @ObservedObject var app: App
        let time: TimeInterval?
        var body: some View {
            Button("Before") {}
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
                .overlay { KozmosToast(isPresented: $app.shown, title: "Saved", actionTitle: "Undo", autoDismissAfter: time) { app.undone += 1 } }
        }
    }

    /// With a title bar the window can have the keyboard, and the first click
    /// in one that is not in use is the window's and not the toast's.
    @MainActor private func show(_ app: App, time: TimeInterval? = nil, titled: Bool = false,
                                 _ direction: LayoutDirection = .leftToRight) async throws -> NSWindow {
        _ = NSApplication.shared
        let window = KeyWindow(contentRect: CGRect(origin: .zero, size: Self.size), styleMask: titled ? [.titled] : [.borderless], backing: .buffered, defer: false)
        window.isReleasedWhenClosed = false
        window.contentView = NSHostingView(rootView: Page(app: app, time: time).environment(\.layoutDirection, direction))
        window.orderFrontRegardless()
        NotificationCenter.default.post(name: NSWindow.didBecomeKeyNotification, object: window)
        try await settle()
        return window
    }

    private func settle(_ seconds: Double = 0.3) async throws { try await Task.sleep(nanoseconds: UInt64(seconds * 1_000_000_000)) }

    /// Presses at `from` and lifts at `to`, held there, as far from the toast's
    /// foot as its words are.
    @MainActor private func drag(_ window: NSWindow, from: CGFloat, to: CGFloat) async throws {
        func send(_ type: NSEvent.EventType, _ x: CGFloat) throws {
            // The window's coordinates start at the bottom: 16, and half the toast.
            window.sendEvent(try XCTUnwrap(NSEvent.mouseEvent(
                with: type, location: CGPoint(x: x, y: 16 + 34), modifierFlags: [], timestamp: ProcessInfo.processInfo.systemUptime,
                windowNumber: window.windowNumber, context: nil, eventNumber: 0, clickCount: 1, pressure: 1)))
        }
        try send(.leftMouseDown, from)
        for step in 1...10 where from != to {
            try send(.leftMouseDragged, from + (to - from) * CGFloat(step) / 10)
            try await settle(0.02)
        }
        if from != to {
            // It lies still before it is let go: no fling.
            for _ in 0..<5 { try await settle(0.05); try send(.leftMouseDragged, to) }
        }
        try send(.leftMouseUp, to)
        try await settle()
    }

    /// The toast is 420 wide in the middle of 500: its words 64 from its side
    /// of the window, its action some 110 from the other.
    @MainActor func testASwipeWithThePointerSendsAToastAwayAndItsButtonsStillClick() async throws {
        for (direction, end) in [(LayoutDirection.leftToRight, CGFloat(1)), (.rightToLeft, -1)] {
            func at(_ x: CGFloat) -> CGFloat { end > 0 ? x : Self.size.width - x }
            let app = App(), window = try await show(app, direction)
            defer { window.close() }
            try await drag(window, from: at(80), to: at(200))
            XCTAssertTrue(app.shown, "\(direction): a short drag sent it away")
            try await drag(window, from: at(300), to: at(60))
            XCTAssertTrue(app.shown, "\(direction): the other way sent it away")
            try await drag(window, from: at(370), to: at(370))
            XCTAssertEqual(app.undone, 1, "\(direction): its action, clicked")
            try await drag(window, from: at(370), to: at(430))
            XCTAssertEqual(app.undone, 1, "\(direction): a drag from its action pressed it")
            XCTAssertTrue(app.shown, "\(direction)")
            try await drag(window, from: at(80), to: at(320))
            XCTAssertFalse(app.shown, "\(direction): past half its width it is still there")
        }
    }

    @MainActor func testAToastsTimeStopsWhileItsActionHasTheKeyboardsFocus() async throws {
        let was = UserDefaults.standard.volatileDomain(forName: UserDefaults.argumentDomain)
        UserDefaults.standard.setVolatileDomain(was.merging(["AppleKeyboardUIMode": 2]) { $1 }, forName: UserDefaults.argumentDomain)
        defer { UserDefaults.standard.setVolatileDomain(was, forName: UserDefaults.argumentDomain) }
        _ = NSApplication.shared
        try XCTSkipUnless(NSApp.isFullKeyboardAccessEnabled, "this Mac takes no keyboard navigation for one process")
        let app = App(), window = try await show(app, time: 2, titled: true)
        defer { window.close() }
        /// What has the focus, by how far it is from the window's start.
        func tab() async throws -> CGFloat? {
            window.selectNextKeyView(nil)
            try await settle(0.1)
            return (window.firstResponder as? NSView).map { $0.convert($0.bounds, to: window.contentView).minX }
        }
        var stops: [CGFloat] = []
        for _ in 0..<4 where !stops.contains(where: { $0 > 300 }) { if let stop = try await tab() { stops.append(stop) } }
        try XCTSkipIf(stops.isEmpty, "SwiftUI gave this window no focus")
        XCTAssertTrue(stops.contains { $0 > 300 }, "Tab reaches the toast's action: \(stops)")
        try await settle(4)
        XCTAssertTrue(app.shown, "it went with the keyboard's focus in it")
        window.makeFirstResponder(nil)
        for _ in 0..<60 where app.shown { try await settle(0.1) }
        XCTAssertFalse(app.shown, "without it, it never went")
    }
}
#endif
