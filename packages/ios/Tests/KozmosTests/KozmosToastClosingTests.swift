#if os(iOS)
import SwiftUI
import UIKit
import XCTest

@testable import Kozmos

/// Decision 343: a toast closes when its time is over, and at no other time.
/// The app's binding says so. The touches are the interaction host's,
/// `InteractionTests`.
final class KozmosToastClosingTests: XCTestCase {
    private final class App: ObservableObject {
        @Published var shown = true
        @Published var time: TimeInterval?
        /// When it was closed, each time.
        var closed: [Date] = []
        init(time: TimeInterval?) { self.time = time }
    }

    private struct Page: View {
        @ObservedObject var app: App
        var body: some View {
            KozmosToast(isPresented: Binding(get: { app.shown }, set: { app.shown = $0; if !$0 { app.closed.append(Date()) } }),
                        title: "Saved", autoDismissAfter: app.time)
        }
    }

    private func wait(_ seconds: Double) async throws { try await Task.sleep(nanoseconds: UInt64(seconds * 1_000_000_000)) }

    @MainActor private func within(_ seconds: Double, _ done: () -> Bool) async throws -> Bool {
        let end = Date().addingTimeInterval(seconds)
        while !done(), Date() < end { try await wait(0.05) }
        return done()
    }

    @MainActor func testAToastClosesOnceItsTimeIsOver() async throws {
        let app = App(time: 1.5), from = Date()
        try await inspectAccessibility(Page(app: app)) { _ in
            let went = try await within(6) { !app.shown }
            XCTAssertTrue(went)
            XCTAssertGreaterThanOrEqual(try XCTUnwrap(app.closed.first).timeIntervalSince(from), 1.45)
            try await wait(1)
            XCTAssertEqual(app.closed.count, 1)
        }
    }

    /// The first one's timer closed the second.
    @MainActor func testAToastShownAgainInsideItsTimeHasTheWholeOfIt() async throws {
        let app = App(time: 3)
        try await inspectAccessibility(Page(app: app)) { _ in
            try await wait(1.5)
            app.shown = false
            try await wait(0.1)
            app.shown = true
            let from = Date()
            let went = try await within(8) { !app.shown }
            XCTAssertTrue(went)
            XCTAssertGreaterThanOrEqual(try XCTUnwrap(app.closed.first).timeIntervalSince(from), 2.9)
        }
    }

    /// As the web's in a window without the focus.
    @MainActor func testItsTimeStopsWhileTheAppIsNotInUse() async throws {
        let app = App(time: 1.5)
        let center = NotificationCenter.default
        try await inspectAccessibility(Page(app: app)) { _ in
            center.post(name: UIApplication.willResignActiveNotification, object: UIApplication.shared)
            try await wait(3)
            XCTAssertTrue(app.shown, "it went while nobody could see it")
            center.post(name: UIApplication.didBecomeActiveNotification, object: UIApplication.shared)
            let went = try await within(6) { !app.shown }
            XCTAssertTrue(went, "back, it never went")
        }
    }

    /// "Saving…" that stays becomes "Saved" that goes.
    @MainActor func testAToastGivenATimeWhileItShowsCloses() async throws {
        let app = App(time: nil)
        try await inspectAccessibility(Page(app: app)) { _ in
            try await wait(1)
            XCTAssertTrue(app.shown)
            app.time = 0.5
            let went = try await within(6) { !app.shown }
            XCTAssertTrue(went)
        }
    }

    /// A page put over its page does not keep it there for the way back.
    @MainActor func testAToastsTimeRunsOnUnderAnotherPage() async throws {
        let app = App(time: 2)
        let pages = UINavigationController(rootViewController: UIHostingController(rootView: Page(app: app)))
        let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 844))
        window.rootViewController = pages
        window.makeKeyAndVisible()
        defer { window.isHidden = true }
        try await wait(0.5)
        XCTAssertTrue(app.shown)
        pages.pushViewController(UIViewController(), animated: false)
        let went = try await within(6) { !app.shown }
        XCTAssertTrue(went)
    }
}
#endif
