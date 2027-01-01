#if os(iOS)
import SwiftUI
import UIKit
import XCTest

@testable import Kozmos

/// GAP-406: React's AvatarFallback `delayMs` and AvatarImage
/// `onLoadingStatusChange`.
final class KozmosAvatarLoadingTests: XCTestCase {
    /// Answers `http://avatar.test`: `/good` a picture and `/bad` none, each
    /// a tenth of a second after it is asked, and anything else never.
    private final class Pictures: URLProtocol {
        private static let png = UIGraphicsImageRenderer(size: CGSize(width: 8, height: 8)).pngData { context in
            UIColor.red.setFill()
            context.fill(CGRect(x: 0, y: 0, width: 8, height: 8))
        }
        private var stopped = false

        override class func canInit(with request: URLRequest) -> Bool { request.url?.host == "avatar.test" }
        override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }
        override func stopLoading() { stopped = true }
        override func startLoading() {
            guard let url = request.url, ["/good", "/bad"].contains(url.path) else { return }
            Thread.sleep(forTimeInterval: 0.1)
            guard !stopped else { return }
            guard url.path == "/good" else {
                client?.urlProtocol(self, didFailWithError: URLError(.fileDoesNotExist))
                return
            }
            let head = HTTPURLResponse(url: url, statusCode: 200, httpVersion: nil, headerFields: ["Content-Type": "image/png"])!
            client?.urlProtocol(self, didReceive: head, cacheStoragePolicy: .notAllowed)
            client?.urlProtocol(self, didLoad: Self.png)
            client?.urlProtocolDidFinishLoading(self)
        }
    }

    private final class App: ObservableObject {
        @Published var url: URL?
        @Published var wait: Int?
        var told: [KozmosAvatarLoadingStatus] = []
        init(_ path: String?, wait: Int? = nil) { url = path.flatMap(KozmosAvatarLoadingTests.url); self.wait = wait }
    }
    private struct Screen: View {
        @ObservedObject var app: App
        var body: some View {
            KozmosAvatar(imageURL: app.url, fallbackText: "PC", delayMs: app.wait) { app.told.append($0) }
        }
    }

    /// One of its own each time: a picture that was drawn is kept.
    private static func url(_ path: String) -> URL? { URL(string: "http://avatar.test/\(path)?\(UUID().uuidString)") }

    override func setUp() { URLProtocol.registerClass(Pictures.self) }
    override func tearDown() { URLProtocol.unregisterClass(Pictures.self) }

    @MainActor private func initials(_ window: UIWindow) -> Bool {
        accessibilityElements(window).contains { $0.accessibilityLabel == "PC" }
    }

    private func wait(_ seconds: Double) async throws { try await Task.sleep(nanoseconds: UInt64(seconds * 1_000_000_000)) }

    /// Waits for `happened`, twenty seconds at most: a busy machine takes several.
    @MainActor private func until(_ happened: () -> Bool) async throws {
        let latest = Date().addingTimeInterval(20)
        while !happened(), Date() < latest { try await wait(0.05) }
    }

    @MainActor func testTheInitialsWaitAsLongAsTheyAreTold() async throws {
        let start = Date()
        try await inspectAccessibility(Screen(app: App("never", wait: 1500))) { window in
            let early = initials(window)
            if Date().timeIntervalSince(start) < 1.5 { XCTAssertFalse(early, "a third of a second in") }
            try await until { initials(window) }
            XCTAssertTrue(initials(window), "past the time")
            XCTAssertGreaterThanOrEqual(Date().timeIntervalSince(start), 1.5)
        }
        try await inspectAccessibility(Screen(app: App("never"))) { XCTAssertTrue(initials($0), "with no wait, as it was") }
    }

    @MainActor func testTheyWaitNoLongerOnceTheWaitIsTakenAway() async throws {
        let app = App("never", wait: 60_000)
        try await inspectAccessibility(Screen(app: app)) { window in
            XCTAssertFalse(initials(window))
            app.wait = nil
            try await until { initials(window) }
            XCTAssertTrue(initials(window))
        }
    }

    @MainActor func testAPictureThatComesInTimeNeverShowsThem() async throws {
        // Longer than a busy machine takes over the picture.
        let app = App("good", wait: 60_000)
        try await inspectAccessibility(Screen(app: app)) { window in
            try await until { XCTAssertFalse(initials(window)); return app.told.last == .loaded }
            XCTAssertEqual(app.told, [.loading, .loaded])
            XCTAssertFalse(initials(window))
        }
    }

    /// The disc is the initials' ground, as the web's is its fallback's.
    @MainActor func testNothingIsDrawnWhileTheyWait() throws {
        let anything = { (_: UInt8, _: UInt8, _: UInt8, a: UInt8) in a > 0 }
        XCTAssertNil(try DrawnPixels.draw(KozmosAvatar(imageURL: nil, fallbackText: "PC", delayMs: 400)).boundingBox(where: anything))
        XCTAssertNotNil(try DrawnPixels.draw(KozmosAvatar(imageURL: nil, fallbackText: "PC", delayMs: 0)).boundingBox(where: anything))
    }

    @MainActor func testTheAppIsToldHowEachPictureIsDoing() async throws {
        let app = App(nil)
        try await inspectAccessibility(Screen(app: app)) { window in
            XCTAssertEqual(app.told, [], "no picture, nothing to tell")
            for (path, end) in [("good", KozmosAvatarLoadingStatus.loaded), ("bad", .error), ("good", .loaded)] {
                app.told = []
                app.url = Self.url(path)
                try await until { app.told.last == end }
                try await wait(0.1)
                XCTAssertEqual(app.told, [.loading, end], path)
                XCTAssertEqual(initials(window), end == .error, "\(path): the initials stand in for one that is not to be had")
            }
        }
    }
}
#endif
