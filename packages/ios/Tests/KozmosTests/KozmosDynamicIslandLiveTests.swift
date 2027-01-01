#if os(iOS)
import SwiftUI
import UIKit
import XCTest

@testable import Kozmos

/// GAP-333: the island stands away from VoiceOver's focus, so a new state is
/// said, politely and once, as the web's polite region says what is added to
/// it: the words that come in, and never words that change in place.
final class KozmosDynamicIslandLiveTests: XCTestCase {
    private enum State { case compact, expanded, minimal }
    private final class App: ObservableObject {
        @Published var state = State.compact
        @Published var distance = "300 ft"
    }
    private struct Screen: View {
        @ObservedObject var app: App
        var live = true
        var icon = false

        var body: some View {
            ZStack(alignment: .top) {
                // A map's pin, under the island in every state.
                Button("Gate 12") {}.frame(width: 100, height: 36)
                if icon {
                    KozmosDynamicIsland(state: app.state == .compact ? .compact : .expanded, compactLeadingIcon: "arrow-right", live: live,
                                        expandedContent: { Text("Turn right on Main St") }, compactTrailing: { Text(app.distance) },
                                        minimalContent: { EmptyView() })
                } else {
                    KozmosDynamicIsland(
                        state: app.state == .compact ? .compact : app.state == .expanded ? .expanded : .minimal,
                        live: live,
                        expandedContent: {
                            VStack {
                                Text("In \(app.distance)")
                                Text("Turn right on Main St")
                                KozmosIcon("arrow-right")
                            }
                        },
                        compactLeading: { KozmosIcon("arrow-right") },
                        compactTrailing: { Text(app.distance) },
                        minimalContent: { KozmosIcon("arrow-right") }
                    )
                }
            }
        }
    }

    private struct Card: View {
        @ObservedObject var app: App
        let content: AnyView

        var body: some View {
            ZStack(alignment: .top) {
                Button("Gate 12") {}.frame(width: 100, height: 36)
                KozmosDynamicIsland(state: app.state == .expanded ? .expanded : .compact, expandedContent: { content },
                                    compactLeading: { EmptyView() }, compactTrailing: { EmptyView() }, minimalContent: { EmptyView() })
            }
        }
    }

    /// What VoiceOver is given to say while `script` runs, "at once: " before
    /// what does not wait its turn.
    @MainActor private func said(
        _ screen: (App) -> some View, on: Bool = true, _ script: (App, () -> [String]) async throws -> Void
    ) async throws -> [String] {
        var said: [String] = []
        let says = KozmosVoiceOver.say, speaks = KozmosVoiceOver.speaks, windows = KozmosVoiceOver.windows
        KozmosVoiceOver.say = { said.append($1 ? $0 : "at once: \($0)") }
        KozmosVoiceOver.speaks = { on }
        defer { (KozmosVoiceOver.say, KozmosVoiceOver.speaks, KozmosVoiceOver.windows) = (says, speaks, windows) }
        let app = App()
        try await inspectAccessibility(screen(app)) { window in
            KozmosVoiceOver.windows = { [window] }
            try await script(app) { said }
            // The mark an island reads its words by is not left on them, or
            // VoiceOver would offer it as more content.
            for element in accessibilityElements(window) {
                XCTAssertEqual(accessibilityCustomContent(of: element).map(\.value), [], element.accessibilityLabel ?? "")
            }
        }
        return said
    }

    /// Waits until `count` things are said, 5 s at most, and then for as long
    /// as another would take to be.
    @MainActor private func hear(_ count: Int, _ said: () -> [String]) async throws {
        let limit = Date().addingTimeInterval(5)
        while said().count < count, Date() < limit { try await Task.sleep(nanoseconds: 20_000_000) }
        try await Task.sleep(nanoseconds: 400_000_000)
    }

    @MainActor func testANewStateIsSaidOnce() async throws {
        let said = try await said({ Screen(app: $0) }) { app, said in
            try await hear(0, said)
            XCTAssertEqual(said(), [], "what it appears with is no news")
            app.state = .expanded
            try await hear(1, said)
            app.distance = "250 ft"
            app.distance = "200 ft"
            try await hear(1, said)
            app.state = .compact
            try await hear(2, said)
        }
        XCTAssertEqual(said, ["In 300 ft\nTurn right on Main St", "200 ft"])
    }

    /// A card that is one group to VoiceOver, or one element, is said as well,
    /// a control's value too, and nothing of the map it stands over.
    @MainActor func testAGroupsWordsAreSaid() async throws {
        let card = VStack {
            Text("Turn right on Main St")
            Color.red.frame(width: 20, height: 8).accessibilityElement()
                .accessibilityLabel("Along the way").accessibilityValue("50%")
            Toggle("Mute", isOn: .constant(true))
        }
        for (name, content, words) in [
            ("contained", AnyView(card.accessibilityElement(children: .contain)), "Turn right on Main St\nAlong the way, 50%\nMute"),
            ("combined", AnyView(Text("Turn right").accessibilityElement(children: .combine)), "Turn right"),
        ] {
            let said = try await said({ Card(app: $0, content: content) }) { app, said in
                app.state = .expanded
                try await hear(1, said)
            }
            XCTAssertEqual(said, [words], name)
        }
    }

    /// Asked not to, hidden from VoiceOver, or with VoiceOver off, it says nothing.
    @MainActor func testAnAppThatSaysItsTurnsTurnsItOff() async throws {
        func quiet(_ screen: (App) -> some View, on: Bool = true, _ why: String) async throws {
            let said = try await said(screen, on: on) { app, said in
                app.state = .expanded
                try await hear(0, said)
            }
            XCTAssertEqual(said, [], why)
        }
        try await quiet({ Screen(app: $0, live: false) }, "live is off")
        try await quiet({ Screen(app: $0, live: false, icon: true) }, "live is off, with a named icon")
        try await quiet({ Screen(app: $0).accessibilityHidden(true) }, "it is hidden")
        try await quiet({ Screen(app: $0) }, on: false, "VoiceOver is off")
    }

    @MainActor func testAStateWithNoWordsSaysNothing() async throws {
        let said = try await said({ Screen(app: $0) }) { app, said in
            app.state = .minimal
            try await hear(0, said)
        }
        XCTAssertEqual(said, [])
    }
}
#endif
