#if os(iOS)
import SwiftUI
import UIKit
import XCTest

@testable import Kozmos

/// GAP-466: React's Tooltip `open` and `onOpenChange`, and TooltipContent's
/// `aria-label`. A finger, a pointer and a key are the interaction host's to
/// prove: `testATooltipTellsItsAppAsItOpensAndCloses` there.
final class KozmosTooltipOpenChangeTests: XCTestCase {
    private final class App: ObservableObject {
        @Published var shown: Bool { didSet { written.append(shown) } }
        var written: [Bool] = []
        var told: [Bool] = []
        var obeys = true
        init(_ shown: Bool) { self.shown = shown; written = [] }
    }
    private struct Screen: View {
        @ObservedObject var app: App
        var body: some View {
            Color.gray.frame(width: 60, height: 44)
                .kozmosTooltip("Centre map", isPresented: Binding(get: { app.shown }, set: { if app.obeys { app.shown = $0 } else { app.written.append($0) } })) { app.told.append($0) }
        }
    }

    @MainActor private func outside(_ window: UIWindow) -> [KozmosPressOutsideView] {
        func find(_ view: UIView) -> [KozmosPressOutsideView] { ((view as? KozmosPressOutsideView).map { [$0] } ?? []) + view.subviews.flatMap(find) }
        return find(window)
    }
    private func pause() async throws { try await Task.sleep(nanoseconds: 300_000_000) }

    @MainActor func testTheAppShowsItAndHidesIt() throws {
        func draw(_ shown: Bool) throws -> [String] {
            DrawnTexts.read(Color.gray.frame(width: 60, height: 44).kozmosTooltip("Centre map", isPresented: .constant(shown)).padding(80), width: 260, height: 220).map(\.words)
        }
        XCTAssertEqual(try draw(true), ["Centre map"])
        XCTAssertEqual(try draw(false), [])
    }

    @MainActor func testAPressAnywhereElseClosesItOnce() async throws {
        let app = App(false)
        try await inspectAccessibility(Screen(app: app)) { window in
            XCTAssertEqual(self.outside(window).count, 0, "nothing listens while it is hidden")
            app.shown = true
            try await self.pause()
            XCTAssertEqual(app.told, [], "what the app does it knows")
            let view = try XCTUnwrap(self.outside(window).first)
            view.pressed(at: CGPoint(x: view.bounds.midX, y: view.bounds.midY))
            try await self.pause()
            XCTAssertTrue(app.shown, "a press on the view is its own gestures' to answer")
            view.pressed(at: CGPoint(x: -20, y: -20))
            view.pressed(at: CGPoint(x: -20, y: -20))
            try await self.pause()
            XCTAssertFalse(app.shown)
            XCTAssertEqual(app.told, [false])
            XCTAssertEqual(app.written, [true, false], "through the binding, once")
            XCTAssertEqual(self.outside(window).count, 0)
        }
    }

    /// The app's word is the last: one it keeps open is asked again.
    @MainActor func testOneItsAppKeepsOpenIsAskedAgain() async throws {
        let app = App(true)
        app.obeys = false
        try await inspectAccessibility(Screen(app: app)) { window in
            let view = try XCTUnwrap(self.outside(window).first)
            view.pressed(at: CGPoint(x: -20, y: -20))
            try await self.pause()
            view.pressed(at: CGPoint(x: -20, y: -20))
            XCTAssertEqual(app.told, [false, false])
            XCTAssertTrue(app.shown)
        }
    }

    /// One the app does not hold is as it was: nothing listens round it.
    @MainActor func testOneTheAppDoesNotHoldWatchesNothing() async throws {
        let old = Color.gray.frame(width: 60, height: 44).modifier(KozmosTooltip(text: "Centre map", side: .top, isAccessibilityHint: true, isPresented: true))
        try await inspectAccessibility(old) { XCTAssertEqual(self.outside($0).count, 0) }
    }

    @MainActor func testVoiceOverReadsItsOwnNameWhereItHasOne() async throws {
        let buttons = VStack {
            Button("Map") {}.kozmosTooltip("Centre map", accessibilityLabel: "Centres the map on you")
            Button("Floor") {}.kozmosTooltip("2F")
            Button("Search") {}.kozmosTooltip("Search", isAccessibilityHint: false, accessibilityLabel: "Searches")
        }
        try await inspectAccessibility(buttons) { window in
            XCTAssertEqual(try accessibilityElement(named: "Map", in: window).accessibilityHint, "Centres the map on you")
            XCTAssertEqual(try accessibilityElement(named: "Floor", in: window).accessibilityHint, "2F", "its words, as it was")
            XCTAssertNil(try accessibilityElement(named: "Search", in: window).accessibilityHint, "it is not the hint")
        }
        let shown = Text("Map").kozmosTooltip("Centre map", isPresented: .constant(true), accessibilityLabel: "Centres the map on you").padding(80)
        XCTAssertTrue(DrawnTexts.read(shown, width: 260, height: 220).map(\.words).contains("Centre map"), "what is drawn is its words")
    }
}
#endif
