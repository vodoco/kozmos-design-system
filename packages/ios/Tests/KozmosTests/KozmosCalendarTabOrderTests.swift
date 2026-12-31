#if os(macOS)
import AppKit
import SwiftUI
import XCTest

@testable import Kozmos

/// GAP-386: the calendar's Tab order is React's. Each month's header comes
/// before its grid, so Tab reaches Previous month, Next month and the grid,
/// whose one stop is the keyboard's day; the grid has the keys while it has the
/// focus. Read from a Mac's keyboard navigation, which this process alone turns
/// on for itself; an iPhone's Full Keyboard Access cannot be driven by a test.
final class KozmosCalendarTabOrderTests: XCTestCase {
    /// A test's process is never the active app, and SwiftUI gives focus in a
    /// key window alone.
    private final class KeyWindow: NSWindow {
        override var isKeyWindow: Bool { true }
        override var isMainWindow: Bool { true }
    }

    private final class App: ObservableObject {
        @Published var day: Date?
        @Published var month: Date
        init(_ month: Date) { self.month = month }
    }

    private struct Screen: View {
        @ObservedObject var app: App
        let months: Int
        let today: Date

        var body: some View {
            VStack(spacing: 20) {
                Button("Before") {}
                KozmosCalendar(selection: $app.day, months: months, month: $app.month, today: today)
                Button("After") {}
            }
            .padding(20)
            .environment(\.locale, Locale(identifier: "en_GB"))
        }
    }

    @MainActor private final class Keyboard {
        let window: KeyWindow, hosting: NSView
        init(_ screen: some View) {
            let hosting = NSHostingView(rootView: screen)
            window = KeyWindow(contentRect: CGRect(x: 0, y: 0, width: 800, height: 520), styleMask: [.titled], backing: .buffered, defer: false)
            window.isReleasedWhenClosed = false
            window.contentView = hosting
            self.hosting = hosting
            window.orderFront(nil)
            NotificationCenter.default.post(name: NSWindow.didBecomeKeyNotification, object: window)
        }

        func settle() async throws {
            for _ in 0..<4 { hosting.layoutSubtreeIfNeeded(); try await Task.sleep(nanoseconds: 50_000_000) }
        }

        /// Tab, as AppKit makes it, and the box of what has the focus.
        func tab() async throws -> CGRect? {
            window.selectNextKeyView(nil)
            try await settle()
            return focused
        }

        var focused: CGRect? { (window.firstResponder as? NSView).map { $0.convert($0.bounds, to: hosting) } }

        func press(_ characters: String, _ code: UInt16) async throws {
            for type in [NSEvent.EventType.keyDown, .keyUp] {
                window.sendEvent(try XCTUnwrap(NSEvent.keyEvent(
                    with: type, location: .zero, modifierFlags: [], timestamp: ProcessInfo.processInfo.systemUptime,
                    windowNumber: window.windowNumber, context: nil, characters: characters,
                    charactersIgnoringModifiers: characters, isARepeat: false, keyCode: code)))
            }
            try await settle()
        }
    }

    private func day(_ month: Int, _ day: Int) -> Date {
        DateComponents(calendar: Calendar(identifier: .gregorian), year: 2026, month: month, day: day, hour: 12).date!
    }

    private func names(_ date: Date?) -> String {
        date.map { let c = Calendar(identifier: .gregorian).dateComponents([.month, .day], from: $0); return "\(c.month!)-\(c.day!)" } ?? "none"
    }

    @MainActor private func withKeyboard(months: Int, _ body: (App, Keyboard) async throws -> Void) async throws {
        let was = UserDefaults.standard.volatileDomain(forName: UserDefaults.argumentDomain)
        UserDefaults.standard.setVolatileDomain(was.merging(["AppleKeyboardUIMode": 2]) { $1 }, forName: UserDefaults.argumentDomain)
        defer { UserDefaults.standard.setVolatileDomain(was, forName: UserDefaults.argumentDomain) }
        _ = NSApplication.shared
        try XCTSkipUnless(NSApp.isFullKeyboardAccessEnabled, "this Mac takes no keyboard navigation for one process")
        let app = App(day(5, 10))
        let keyboard = Keyboard(Screen(app: app, months: months, today: day(5, 10)))
        defer { keyboard.window.close() }
        try await keyboard.settle()
        try XCTSkipIf(keyboard.focused == nil, "SwiftUI gave this window no focus")
        try await body(app, keyboard)
    }

    /// What Tab reaches from the button before the calendar, each by its width:
    /// 32 a month button, 276 a month's grid.
    @MainActor private func stops(_ count: Int, _ keyboard: Keyboard) async throws -> [CGRect] {
        var stops: [CGRect] = []
        for _ in 0..<count { stops.append(try await keyboard.tab() ?? .null) }
        return stops
    }

    @MainActor func testTabReachesTheMonthButtonsThenTheGridOnce() async throws {
        try await withKeyboard(months: 1) { app, keyboard in
            let stops = try await self.stops(4, keyboard)
            XCTAssertEqual(stops.prefix(3).map(\.width), [32, 32, 276], "Previous month, Next month, the grid: \(stops)")
            XCTAssertLessThan(stops[0].minX, stops[1].minX, "Previous month first")
            XCTAssertGreaterThan(stops[3].minY, stops[2].maxY, "after the grid, what follows the calendar, not its days: \(stops)")
        }
    }

    @MainActor func testTheGridTakesTheKeysWhileItHasTheFocus() async throws {
        try await withKeyboard(months: 1) { app, keyboard in
            for _ in 0..<4 { if try await keyboard.tab()?.width == 276 { break } }
            XCTAssertEqual(keyboard.focused?.width, 276, "the grid has the focus")
            try await keyboard.press("\u{F703}", 124)
            try await keyboard.press(" ", 49)
            XCTAssertEqual(self.names(app.day), "5-11", "the arrow, then Space")
        }
    }

    /// Two months, the keyboard's day in the first: its grid, then the last
    /// month's buttons. The focus goes with the day to the other month.
    @MainActor func testWithTwoMonthsTheGridWithTheDayIsTheStop() async throws {
        try await withKeyboard(months: 2) { app, keyboard in
            let stops = try await self.stops(4, keyboard)
            XCTAssertEqual(stops.prefix(3).map(\.width), [276, 32, 32], "the first month's grid, Previous month, Next month: \(stops)")
            XCTAssertGreaterThan(stops[3].minY, stops[0].maxY, "then what follows the calendar: \(stops)")
        }
        try await withKeyboard(months: 2) { app, keyboard in
            for _ in 0..<4 { if try await keyboard.tab()?.width == 276 { break } }
            for _ in 0..<4 { try await keyboard.press("\u{F701}", 125) }
            try await keyboard.press(" ", 49)
            XCTAssertEqual(self.names(app.day), "6-7", "four weeks on, chosen in the other month, whose grid has the keys")
        }
    }
}
#endif
