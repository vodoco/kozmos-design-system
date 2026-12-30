#if os(iOS)
import SwiftUI
import UIKit
import XCTest
@testable import Kozmos

/// A quick pair of taps is timed by its touches, however late the app comes to
/// them (GAP-569). XCUITest makes the real ones (`testADoubleTapOnABusyApp…`);
/// it cannot make two slow taps while the app is busy, so these are made here.
@MainActor
final class KozmosTouchClockTests: XCTestCase {
    private final class Finger: UITouch {
        var at: TimeInterval = 0
        var stage = UITouch.Phase.began
        override var timestamp: TimeInterval { at }
        override var phase: UITouch.Phase { stage }
    }

    private func watch(_ window: UIWindow) throws -> KozmosTouchWatch {
        try XCTUnwrap(window.gestureRecognizers?.compactMap { $0 as? KozmosTouchWatch }.first)
    }

    /// Runs `press` as the finger that lifted at `time` does: in the same turn.
    private func tap(at time: TimeInterval, in window: UIWindow, _ press: () -> Void) throws {
        let finger = Finger()
        let watch = try watch(window)
        watch.touchesBegan([finger], with: UIEvent())
        finger.at = time
        finger.stage = .ended
        watch.touchesEnded([finger], with: UIEvent())
        press()
    }

    private func settle() async throws { try await Task.sleep(nanoseconds: 20_000_000) }

    private func read(_ clock: KozmosTouchClock) async throws -> UIWindow {
        let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 100, height: 100))
        window.rootViewController = UIHostingController(rootView: Color.clear.readsTouches(with: clock))
        window.isHidden = false
        try await settle()
        return window
    }

    func testTwoTapsAreTimedByTheirTouches() async throws {
        let clock = KozmosTouchClock()
        let window = try await read(clock)
        defer { window.isHidden = true }
        var gate = KozmosDoubleTapGate()
        var heard: [KozmosDoubleTapGate.Outcome] = []
        let now = ProcessInfo.processInfo.systemUptime
        // Both reached together, apart by their touches: two taps.
        try tap(at: now - 2, in: window) { heard.append(gate.press("gate", at: clock.time())) }
        try tap(at: now - 1.4, in: window) { heard.append(gate.press("gate", at: clock.time())) }
        XCTAssertEqual(heard, [.select, .select], "two taps 0.6 apart")
        // The second reached half a second late: one double tap.
        heard = []
        try tap(at: now, in: window) { heard.append(gate.press("gate", at: clock.time())) }
        try await Task.sleep(nanoseconds: 500_000_000)
        try tap(at: now + 0.07, in: window) { heard.append(gate.press("gate", at: clock.time())) }
        XCTAssertEqual(heard, [.select, .open], "two taps 0.07 apart")
    }

    /// A key or VoiceOver has no touch, and a touch that pressed nothing is
    /// not lent to it.
    func testAPressWithNoTouchIsTimedAsItIsHandled() async throws {
        let clock = KozmosTouchClock()
        let window = try await read(clock)
        defer { window.isHidden = true }
        let now = ProcessInfo.processInfo.systemUptime
        XCTAssertEqual(clock.time(), now, accuracy: 1, "no touch")
        try tap(at: now - 5, in: window) {}
        XCTAssertEqual(clock.time(), now - 5, "its touch")
        XCTAssertEqual(clock.time(), now, accuracy: 1, "one press to a touch")
        try tap(at: now - 5, in: window) {}
        try await settle()
        XCTAssertEqual(clock.time(), now, accuracy: 1, "a touch that pressed nothing")
    }

    /// An app that makes a map's picture of a pin gets the pin alone:
    /// `ImageRenderer` draws a sign where a UIKit view is.
    func testAPinThatOpensIsDrawnAsOneThatDoesNot() throws {
        func drawn(_ onOpen: (() -> Void)?) throws -> [Int] {
            let view = KozmosLocationPin(label: "Gate 12", number: 12, onSelect: {}, onOpen: onOpen).padding(20).background(Color.white)
            let pixels = try DrawnPixels.draw(view.environment(\.colorScheme, .light), scale: 2)
            return stride(from: 1, to: 70, by: 2).flatMap { y in stride(from: 1, to: 80, by: 2).map { x in
                let pixel = pixels.pixel(at: CGPoint(x: x, y: y))
                return Int(pixel.r) << 16 | Int(pixel.g) << 8 | Int(pixel.b)
            } }
        }
        let plain = try drawn(nil)
        XCTAssertGreaterThan(Set(plain).count, 2, "a pin is drawn")
        XCTAssertEqual(try drawn {}, plain)
    }

    /// One recogniser a window however many parts read it, gone with the last,
    /// and none where nothing opens.
    func testTheWindowHasOneWatchWhileAPartReadsIt() async throws {
        final class Shown: ObservableObject { @Published var count = 2 }
        struct Host: View {
            @ObservedObject var shown: Shown
            @State private var clocks = (0..<2).map { _ in KozmosTouchClock() }
            var body: some View {
                ForEach(0..<shown.count, id: \.self) { Color.clear.readsTouches(with: clocks[$0]) }
                Color.clear.readsTouches(with: clocks[0], when: false)
            }
        }
        let shown = Shown()
        let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 100, height: 100))
        window.rootViewController = UIHostingController(rootView: Host(shown: shown))
        window.isHidden = false
        defer { window.isHidden = true }
        func watches() -> Int { window.gestureRecognizers?.filter { $0 is KozmosTouchWatch }.count ?? 0 }
        try await settle()
        XCTAssertEqual(watches(), 1, "two parts")
        shown.count = 1
        try await settle()
        XCTAssertEqual(watches(), 1, "one part")
        shown.count = 0
        try await settle()
        XCTAssertEqual(watches(), 0, "none")
    }
}
#endif
