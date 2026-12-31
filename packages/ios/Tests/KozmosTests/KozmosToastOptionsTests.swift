import SwiftUI
import XCTest
@testable import Kozmos

/// GAP-464: a toast can be said politely, says what its action does in other
/// words, and has its action and its close disabled, as React's toast has.
final class KozmosToastOptionsTests: XCTestCase {
    func testAPoliteOneWaitsAndTheActionsWordsAreSaidLast() {
        func said(_ live: KozmosToastLive = .assertive, _ alt: String? = nil, _ description: String? = "Your route") -> KozmosToastAnnouncement {
            KozmosToast.announcement(title: "Saved", description: description, actionAltText: alt, live: live)
        }
        XCTAssertEqual(said(), KozmosToastAnnouncement(message: "Saved\nYour route", queued: false), "the default is what it was")
        XCTAssertEqual(said(.polite), KozmosToastAnnouncement(message: "Saved\nYour route", queued: true))
        XCTAssertEqual(said(.assertive, "Undo it in Favourites"), KozmosToastAnnouncement(message: "Saved\nYour route\nUndo it in Favourites", queued: false))
        XCTAssertEqual(said(.polite, "Undo it in Favourites", nil), KozmosToastAnnouncement(message: "Saved\nUndo it in Favourites", queued: true))
    }

    #if os(iOS)
    @MainActor private func shown(_ toast: KozmosToast, _ act: (UIWindow) async throws -> Void = { _ in }) async throws -> [KozmosToastAnnouncement] {
        var posted: [KozmosToastAnnouncement] = []
        let original = KozmosToast.post
        KozmosToast.post = { posted.append($0) }
        defer { KozmosToast.post = original }
        try await inspectAccessibility(ZStack { Color.clear; toast }) { window in
            try await Task.sleep(nanoseconds: 300_000_000)
            try await act(window)
        }
        return posted
    }

    /// What it posts as it appears; the button keeps its own words as its name.
    @MainActor func testItIsAnnouncedSo() async throws {
        let polite = KozmosToast(isPresented: .constant(true), title: "Saved", actionTitle: "Undo", autoDismissAfter: nil, live: .polite, actionAltText: "Undo it in Favourites") {}
        let said = try await shown(polite) { window in
            _ = try accessibilityElement(named: "Undo", in: window)
            XCTAssertFalse(accessibilityElements(window).contains { ($0.accessibilityLabel ?? "").contains("Favourites") })
        }
        XCTAssertEqual(said, [KozmosToastAnnouncement(message: "Saved\nUndo it in Favourites", queued: true)])
        // With no action there is no button to say it for.
        let alone = try await shown(KozmosToast(isPresented: .constant(true), title: "Saved", autoDismissAfter: nil, actionAltText: "Undo it in Favourites"))
        XCTAssertEqual(alone, [KozmosToastAnnouncement(message: "Saved", queued: false)])
    }

    /// Each is dimmed and does nothing, and neither is the other's.
    @MainActor func testADisabledActionOrCloseTakesNoPress() async throws {
        for (action, close) in [(false, false), (true, false), (false, true)] {
            var pressed = 0, open = true
            let toast = KozmosToast(isPresented: Binding(get: { open }, set: { open = $0 }), title: "Saved", actionTitle: "Undo", autoDismissAfter: nil,
                                    actionDisabled: action, closeDisabled: close) { pressed += 1 }
            _ = try await shown(toast) { window in
                let undo = try accessibilityElement(named: "Undo", in: window), cross = try accessibilityElement(named: "Dismiss notification", in: window)
                XCTAssertEqual(undo.accessibilityTraits.contains(.notEnabled), action)
                XCTAssertEqual(cross.accessibilityTraits.contains(.notEnabled), close)
                if close { _ = cross.accessibilityActivate() } else { _ = undo.accessibilityActivate() }
                try await Task.sleep(nanoseconds: 100_000_000)
                XCTAssertEqual(pressed, action || close ? 0 : 1)
                if close { XCTAssertTrue(open, "a disabled close closed it") }
            }
        }
    }

    /// The disabled grey for the action's words and for the cross, at full
    /// strength; the action's edge is as it was. The cross is that grey at
    /// rest too: Foreground/400, every close's and Figma's (decision 245).
    @MainActor func testEachIsDrawnInTheDisabledGrey() async throws {
        let size = CGSize(width: 390, height: 200)
        for scheme in [ColorScheme.light, .dark] {
            let grey = try DrawnPixels.resolved(KozmosColors.semanticsDisabledForeground, in: scheme)
            func draw(action: Bool, close: Bool) async throws -> RenderedPixels {
                try await RenderedPixels.render(
                    KozmosToast(isPresented: .constant(true), title: "Saved", actionTitle: "Undo", autoDismissAfter: nil, actionDisabled: action, closeDisabled: close) {}
                        .frame(width: size.width, height: size.height).background(KozmosColors.primitivesColorsBackground0).environment(\.colorScheme, scheme), size: size)
            }
            func greys(_ drawn: RenderedPixels, _ region: CGRect) -> Int {
                drawn.count(in: region) { r, g, b in abs(Int(r) - Int(grey.r)) <= 3 && abs(Int(g) - Int(grey.g)) <= 3 && abs(Int(b) - Int(grey.b)) <= 3 }
            }
            let cross = CGRect(x: 390 - 16 - 60, y: 0, width: 60, height: 200), before = CGRect(x: 0, y: 0, width: 390 - 76, height: 200)
            let plain = try await draw(action: false, close: false), action = try await draw(action: true, close: false), close = try await draw(action: false, close: true)
            XCTAssertEqual(greys(plain, before), 0, "\(scheme)")
            XCTAssertGreaterThan(greys(action, before), 40, "\(scheme): the action's words")
            XCTAssertEqual(greys(action, cross), greys(plain, cross), "\(scheme): the close is not the action's")
            XCTAssertGreaterThan(greys(plain, cross), 20, "\(scheme): the cross")
            XCTAssertEqual(greys(close, cross), greys(plain, cross), "\(scheme): the cross, disabled")
            XCTAssertEqual(greys(close, before), 0, "\(scheme): the action is not the close's")
        }
    }
    #endif
}
