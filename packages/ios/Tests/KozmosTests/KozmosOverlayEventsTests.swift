#if os(iOS)
import SwiftUI
import XCTest

@testable import Kozmos

/// GAP-648: a dialog, a drawer and a bottom sheet say they were closed when the
/// visitor closes them, by the close or VoiceOver's escape here and by the
/// scrim, a drag or `dismiss` in InteractionTests, once and before the app is
/// asked, as React's and Compose's do. What the app opens or closes by itself
/// sends nothing.
final class KozmosOverlayEventsTests: XCTestCase {
    /// Whether it is shown, and what was heard: each event, and "asked" where
    /// the part asked the app to close it, in their order.
    @MainActor private final class App: ObservableObject {
        @Published var shown: Bool
        /// False keeps it open whatever the part asks.
        var lets = true
        var heard: [String] = []
        init(shown: Bool) { self.shown = shown }

        var binding: Binding<Bool> {
            Binding(get: { self.shown }, set: { next in
                self.heard.append("asked")
                if self.lets { self.shown = next }
            })
        }
    }

    private enum Overlay: String, CaseIterable {
        case dialog, drawer, inline = "drawer in place", sheet

        var close: String {
            switch self {
            case .dialog: return "Close dialog"
            case .drawer, .inline: return "Close drawer"
            case .sheet: return "Close bottom sheet"
            }
        }

        var told: String { self == .dialog ? "Dialog dialog_closed" : "Drawer drawer_closed" }
    }

    private struct Page: View {
        @ObservedObject var app: App
        let overlay: Overlay
        let dismissible: Bool

        var body: some View {
            ZStack {
                Text("Departures")
                switch overlay {
                case .dialog: KozmosDialog(isPresented: app.binding, title: "Leave the route?", dismissible: dismissible)
                case .drawer: KozmosDrawer(isPresented: app.binding, title: "Filters", dismissible: dismissible) { Text("Levels") }
                case .inline: KozmosDrawer(isPresented: app.binding, placement: .inline, title: "Filters", dismissible: dismissible) { Text("Levels") }
                case .sheet:
                    Color.clear.kozmosBottomSheet(isPresented: app.binding, dismissible: dismissible, title: "Places", showsCloseButton: true) { Text("Levels") }
                }
            }
            .environment(\.kozmosAnalytics) { app.heard.append(SentEvents.line($0)) }
        }
    }

    /// The overlay in a window, open unless `shown` is false, then `act` on
    /// where it is; and what was heard.
    @MainActor private func heard(
        _ overlay: Overlay, dismissible: Bool = true, shown: Bool = true, lets: Bool = true, act: (NSObject, App) async throws -> Void
    ) async throws -> [String] {
        // A window with no scene shows a sheet that was open from the start
        // late: it is opened once the page is there.
        let app = App(shown: shown && overlay != .sheet)
        app.lets = lets
        try await inspectAccessibility(Page(app: app, overlay: overlay, dismissible: dismissible)) { window in
            var place: NSObject = window
            if shown, overlay == .sheet {
                app.shown = true
                place = try await KozmosPresentedSheet.show(in: window).view
            }
            app.heard = []
            try await act(place, app)
            try await Task.sleep(nanoseconds: 150_000_000)
        }
        return app.heard
    }

    @MainActor private func pressClose(_ overlay: Overlay, in place: NSObject) throws {
        let close = try XCTUnwrap(
            accessibilityElements(place).first { $0.accessibilityLabel == overlay.close }, "\(overlay.rawValue) has no close")
        XCTAssertTrue(close.accessibilityActivate(), "\(overlay.rawValue)'s close takes no press")
    }

    /// As VoiceOver offers it: to an element and then to each of its containers.
    @MainActor private func escape(_ place: NSObject) -> Bool {
        accessibilityNodes(place).contains { $0.accessibilityPerformEscape() }
    }

    @MainActor func testWhatTheVisitorClosesSaysSoOnceAndBeforeTheApp() async throws {
        for overlay in Overlay.allCases {
            let once = [overlay.told, "asked"]
            let closed = try await heard(overlay) { place, _ in try pressClose(overlay, in: place) }
            XCTAssertEqual(closed, once, "\(overlay.rawValue), by its close")
            let escaped = try await heard(overlay) { place, _ in XCTAssertTrue(escape(place), overlay.rawValue) }
            XCTAssertEqual(escaped, once, "\(overlay.rawValue), by VoiceOver's escape")
        }
    }

    /// As the web's, which says what was asked for: an app that keeps it open
    /// is told of each time.
    @MainActor func testOneTheAppKeepsOpenSaysSoEachTime() async throws {
        for overlay in Overlay.allCases {
            let kept = try await heard(overlay, lets: false) { place, _ in
                for _ in 0..<2 { try pressClose(overlay, in: place); try await Task.sleep(nanoseconds: 50_000_000) }
            }
            XCTAssertEqual(kept, [overlay.told, "asked", overlay.told, "asked"], overlay.rawValue)
        }
    }

    /// A second press as it leaves is not a second closing.
    @MainActor func testOneThatIsLeavingSaysNothingMore() async throws {
        for overlay in Overlay.allCases {
            let twice = try await heard(overlay) { place, _ in
                let close = try XCTUnwrap(accessibilityElements(place).first { $0.accessibilityLabel == overlay.close })
                _ = close.accessibilityActivate()
                _ = close.accessibilityActivate()
            }
            XCTAssertEqual(twice, [overlay.told, "asked"], overlay.rawValue)
        }
    }

    /// What the app opens or closes by itself, and an escape one refuses.
    @MainActor func testTheAppsOwnOpeningAndClosingSendNothing() async throws {
        for overlay in Overlay.allCases {
            let opened = try await heard(overlay, shown: false) { _, app in app.shown = true }
            XCTAssertEqual(opened, [], "\(overlay.rawValue), opened")
            let closed = try await heard(overlay) { _, app in app.shown = false }
            XCTAssertEqual(closed, [], "\(overlay.rawValue), closed by the app")
            let refused = try await heard(overlay, dismissible: false) { place, _ in _ = escape(place) }
            XCTAssertEqual(refused, [], "\(overlay.rawValue), which refuses the escape")
            let asked = try await heard(overlay, dismissible: false) { place, _ in try pressClose(overlay, in: place) }
            XCTAssertEqual(asked, [overlay.told, "asked"], "\(overlay.rawValue), which refuses the escape, by its close")
        }
    }

    /// The dialog's action is the app's: its press is a button's, and what the
    /// app does next is not the visitor's closing.
    @MainActor func testADialogsActionIsItsButtonsAlone() async throws {
        let app = App(shown: true)
        let sent = try await eventsSent(
            by: KozmosDialog(isPresented: app.binding, title: "Leave the route?", primaryActionTitle: "Leave", onPrimaryAction: { app.shown = false }),
            pressing: ["Leave"])
        XCTAssertEqual(sent.map { $0?.count }, [1])
        XCTAssertEqual(sent.first??.first?.hasPrefix("Button button_clicked"), true, "\(sent)")
        XCTAssertEqual(app.heard, [])
        XCTAssertFalse(app.shown)
    }
}
#endif
