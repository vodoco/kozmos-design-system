#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// GAP-462: a provider's theme held by the app or remembered where it says,
/// and the design settings the parts inside it draw by. As Compose's
/// `KozmosThemeOptionsTest`.
final class KozmosThemeOptionsTests: XCTestCase {
    private static let keys = ["selectedTheme", "kozmos-test-theme", "kozmos-test-config"]
    private var kept: [String: Any] = [:]

    override func setUp() {
        for key in Self.keys {
            kept[key] = UserDefaults.standard.object(forKey: key)
            UserDefaults.standard.removeObject(forKey: key)
        }
    }

    override func tearDown() {
        for key in Self.keys { UserDefaults.standard.set(kept[key], forKey: key) }
    }

    private func remembered(_ key: String = "selectedTheme") -> String? { UserDefaults.standard.string(forKey: key) }

    /// What a part inside a provider finds there.
    @MainActor private final class Found {
        var manager: KozmosThemeManager!
        var theme = "", config = KozmosDesignConfig(), scheme = ColorScheme.light, still = false, drawn = KozmosDesignConfig()
        /// How many times it was drawn.
        var times = 0
    }

    private struct Inside: View {
        let found: Found
        @EnvironmentObject private var manager: KozmosThemeManager
        @Environment(\.colorScheme) private var scheme
        @Environment(\.kozmosDesignConfig) private var drawn
        @KozmosReduceMotion private var still
        var body: some View {
            let _ = (found.manager = manager, found.theme = manager.selectedTheme, found.config = manager.config,
                     found.scheme = scheme, found.still = still, found.drawn = drawn, found.times += 1)
            Color.clear
        }
    }

    /// Hands its own `@State` down and reads none of it, as an app does.
    private struct Holder<Value, Content: View>: View {
        @State var value: Value
        let given: (Binding<Value>) -> Void
        @ViewBuilder let content: (Binding<Value>) -> Content
        var body: some View { content($value).onAppear { given($value) } }
    }

    @MainActor private func host<V: View>(_ view: V, _ body: @MainActor () async throws -> Void) async throws {
        let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 200, height: 200))
        window.rootViewController = UIHostingController(rootView: view)
        window.makeKeyAndVisible()
        defer { window.isHidden = true; window.rootViewController = nil }
        try await settle()
        try await body()
    }

    @MainActor private func settle() async throws { try await Task.sleep(nanoseconds: 200_000_000) }

    // MARK: The theme

    /// A provider given its content alone is what it was: the phone's theme,
    /// until something inside it sets another, which is remembered.
    @MainActor func testAProviderGivenItsContentAloneRemembersAsItDid() async throws {
        let found = Found()
        try await host(KozmosThemeProvider { Inside(found: found) }) {
            XCTAssertEqual(found.theme, "system")
            XCTAssertEqual(found.config, KozmosDesignConfig())
            XCTAssertNil(remembered())
            found.manager.selectedTheme = "dark"
            try await settle()
            XCTAssertEqual(found.theme, "dark")
            XCTAssertEqual(remembered(), "dark")
        }
        let next = Found()
        try await host(KozmosThemeProvider { Inside(found: next) }) { XCTAssertEqual(next.theme, "dark", "remembered") }
    }

    /// What is drawn is the app's, something inside only asks, and nothing is
    /// remembered.
    @MainActor func testAThemeTheAppHoldsIsAskedForAndNotRemembered() async throws {
        let found = Found()
        UserDefaults.standard.set("light", forKey: "selectedTheme")
        var held: Binding<KozmosThemeMode>!
        try await host(Holder(value: KozmosThemeMode.dark, given: { held = $0 }) { mode in KozmosThemeProvider(theme: mode) { Inside(found: found) } }) {
            XCTAssertEqual(found.theme, "dark")
            held.wrappedValue = .light
            try await settle()
            XCTAssertEqual(found.theme, "light", "the app's is followed")
            found.manager.selectedTheme = "system"
            try await settle()
            XCTAssertEqual(held.wrappedValue, .system, "asked for")
            XCTAssertEqual(found.theme, "system")
            XCTAssertEqual(remembered(), "light", "what was remembered is as it was")
        }
    }

    /// An app that does not act on what it is asked keeps its theme, is not
    /// told of the theme it has, and not of a word that is no theme.
    @MainActor func testAnAppIsToldOfAnotherThemeOnly() async throws {
        let found = Found()
        var asked: [KozmosThemeMode] = []
        let theme = Binding(get: { KozmosThemeMode.dark }, set: { asked.append($0) })
        try await host(KozmosThemeProvider(theme: theme) { Inside(found: found) }) {
            for word in ["dark", "sepia", "light"] { found.manager.selectedTheme = word }
            try await settle()
            XCTAssertEqual(asked, [.light])
            XCTAssertEqual(found.theme, "dark")
        }
    }

    @MainActor func testTheThemeIsRememberedWhereTheAppSays() async throws {
        let found = Found()
        try await host(KozmosThemeProvider(storageKey: "kozmos-test-theme") { Inside(found: found) }) {
            found.manager.selectedTheme = "dark"
            try await settle()
            XCTAssertEqual(found.theme, "dark")
            XCTAssertEqual(remembered("kozmos-test-theme"), "dark")
            XCTAssertNil(remembered(), "and nowhere else")
        }
    }

    @MainActor func testWithNoKeyTheThemeIsNotRemembered() async throws {
        let found = Found()
        UserDefaults.standard.set("light", forKey: "selectedTheme")
        try await host(KozmosThemeProvider(storageKey: nil) { Inside(found: found) }) {
            XCTAssertEqual(found.theme, "system")
            found.manager.selectedTheme = "dark"
            try await settle()
            XCTAssertEqual(found.theme, "dark")
            XCTAssertEqual(remembered(), "light")
        }
    }

    @MainActor func testTwoProvidersWithOneKeyFollowEachOther() async throws {
        let one = Found(), other = Found()
        try await host(VStack {
            KozmosThemeProvider(storageKey: "kozmos-test-theme") { Inside(found: one) }
            KozmosThemeProvider(storageKey: "kozmos-test-theme") { Inside(found: other) }
        }) {
            one.manager.selectedTheme = "dark"
            try await settle()
            XCTAssertEqual(other.theme, "dark")
        }
    }

    // MARK: The design settings

    /// The settings a provider starts with reach the parts, and one that
    /// something inside sets is drawn.
    @MainActor func testTheFirstSettingsReachThePartsAndCanBeSetInside() async throws {
        let found = Found()
        try await host(KozmosThemeProvider(initialConfig: KozmosDesignConfig(reduceMotion: true)) { Inside(found: found) }) {
            XCTAssertTrue(found.still)
            XCTAssertEqual(found.drawn, KozmosDesignConfig(reduceMotion: true))
            found.manager.config.reduceMotion = false
            found.manager.config.glassEnabled = false
            try await settle()
            XCTAssertFalse(found.still)
            XCTAssertEqual(found.drawn, KozmosDesignConfig(glassEnabled: false))
        }
    }

    @MainActor func testSettingsTheAppHoldsAreAskedFor() async throws {
        let found = Found()
        var held: Binding<KozmosDesignConfig>!
        try await host(Holder(value: KozmosDesignConfig(), given: { held = $0 }) { config in KozmosThemeProvider(config: config) { Inside(found: found) } }) {
            held.wrappedValue.reduceMotion = true
            try await settle()
            XCTAssertTrue(found.still, "the app's are followed")
            XCTAssertTrue(found.config.reduceMotion)
            found.manager.config.reduceTransparency = true
            try await settle()
            XCTAssertEqual(held.wrappedValue, KozmosDesignConfig(reduceMotion: true, reduceTransparency: true), "asked for")
        }
        var asked: [KozmosDesignConfig] = []
        let refusing = Binding(get: { KozmosDesignConfig() }, set: { asked.append($0) })
        try await host(KozmosThemeProvider(config: refusing) { Inside(found: found) }) {
            found.manager.config = KozmosDesignConfig()
            found.manager.config.glassEnabled = false
            try await settle()
            XCTAssertEqual(asked, [KozmosDesignConfig(glassEnabled: false)], "of others only")
            XCTAssertTrue(found.drawn.glassEnabled)
        }
    }

    /// Each setting that was kept stands over the first ones.
    @MainActor func testSettingsAreRememberedWhereTheAppSays() async throws {
        let found = Found()
        try await host(KozmosThemeProvider(persistKey: "kozmos-test-config") { Inside(found: found) }) {
            XCTAssertNil(remembered("kozmos-test-config"))
            found.manager.config.reduceMotion = true
            try await settle()
        }
        let next = Found()
        try await host(KozmosThemeProvider(initialConfig: KozmosDesignConfig(glassEnabled: false), persistKey: "kozmos-test-config") { Inside(found: next) }) {
            XCTAssertEqual(next.config, KozmosDesignConfig(reduceMotion: true))
        }
        UserDefaults.standard.set(#"{"reduceTransparency":true}"#, forKey: "kozmos-test-config")
        try await host(KozmosThemeProvider(initialConfig: KozmosDesignConfig(glassEnabled: false), persistKey: "kozmos-test-config") { Inside(found: next) }) {
            XCTAssertEqual(next.config, KozmosDesignConfig(glassEnabled: false, reduceTransparency: true), "one alone")
        }
        UserDefaults.standard.set("not JSON", forKey: "kozmos-test-config")
        try await host(KozmosThemeProvider(persistKey: "kozmos-test-config") { Inside(found: next) }) {
            XCTAssertEqual(next.config, KozmosDesignConfig())
        }
    }

    /// A provider given none has the settings of the one round it, to read and
    /// to set; one with its own has its own, but is still where the one round
    /// it is.
    @MainActor func testAProviderInsideAnother() async throws {
        let plain = Found(), own = Found()
        try await host(KozmosThemeProvider(initialConfig: KozmosDesignConfig(glassEnabled: false, reduceMotion: true)) {
            KozmosThemeProvider { Inside(found: plain) }
            KozmosThemeProvider(initialConfig: KozmosDesignConfig()) { Inside(found: own) }
        }) {
            XCTAssertEqual(plain.config, KozmosDesignConfig(glassEnabled: false, reduceMotion: true))
            XCTAssertEqual(plain.drawn, plain.config)
            XCTAssertTrue(own.drawn.glassEnabled)
            XCTAssertTrue(own.still)
            plain.manager.config.reduceMotion = false
            try await settle()
            XCTAssertFalse(plain.still, "set on the one round it")
            XCTAssertFalse(plain.config.reduceMotion)
            XCTAssertFalse(own.still)
        }
    }

    // MARK: What each does

    /// Glass over black and white: with it off, or transparency reduced, the
    /// ground alone, and the glass's edge kept, where the solid surface's is
    /// another.
    @MainActor func testGlassThatIsOffIsWholeAndKeepsItsEdge() async throws {
        @MainActor func draw(_ config: KozmosDesignConfig?, _ variant: KozmosSurfaceStyle = .glass) async throws -> RenderedPixels {
            let surface = KozmosSurface(variant: variant, shape: Rectangle()) { Color.clear.frame(width: 80, height: 60) }
            return try await RenderedPixels.render(
                Group { if let config { KozmosThemeProvider(initialConfig: config) { surface } } else { surface } }
                    .padding(20).background(Color.black).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                    .environment(\.colorScheme, .light),
                size: CGSize(width: 140, height: 120))
        }
        func text(_ pixels: RenderedPixels, _ x: CGFloat, _ y: CGFloat) -> String { "\(pixels.color(at: CGPoint(x: x, y: y)))" }
        let glass = try await draw(nil), solid = try await draw(nil, .solid), ground = text(solid, 60, 50)
        let same = try await draw(KozmosDesignConfig())
        XCTAssertEqual(text(same, 60, 50), text(glass, 60, 50), "as it was, with the settings it starts with")
        XCTAssertNotEqual(text(glass, 60, 50), ground, "glass lets the black through")
        for config in [KozmosDesignConfig(glassEnabled: false), KozmosDesignConfig(reduceTransparency: true)] {
            let whole = try await draw(config)
            XCTAssertEqual(text(whole, 60, 50), ground, "\(config)")
            XCTAssertNotEqual(text(whole, 60, 20.2), text(solid, 60, 20.2), "\(config): the glass's own edge")
        }
    }

    /// A part that would move is still: the location's ring, whose pulse goes
    /// by the clock, is the same however often it is drawn.
    @MainActor func testAPartIsStillWhereTheSettingsAsk() async throws {
        @MainActor func looks(_ config: KozmosDesignConfig?) async throws -> Int {
            var seen: Set<String> = []
            let marker = KozmosUserLocationMarker(showHeading: false)
            for _ in 0..<4 {
                let drawn = try await RenderedPixels.render(
                    Group { if let config { KozmosThemeProvider(initialConfig: config) { marker } } else { marker } }
                        .environment(\._accessibilityReduceMotion, false).environment(\.colorScheme, .light),
                    size: CGSize(width: 64, height: 64))
                // Clear of the dot, inside the ring at its smallest and by its edge at its largest.
                seen.insert([13, 20.5].map { "\(drawn.color(at: CGPoint(x: 32 + $0, y: 32)))" }.joined())
                try await Task.sleep(nanoseconds: 220_000_000)
            }
            return seen.count
        }
        let plain = try await looks(nil), asked = try await looks(KozmosDesignConfig()), still = try await looks(KozmosDesignConfig(reduceMotion: true))
        XCTAssertGreaterThan(plain, 1)
        XCTAssertGreaterThan(asked, 1, "as it was, with the settings it starts with")
        XCTAssertEqual(still, 1)
    }

    /// No part reads the phone's setting alone: each reads `KozmosReduceMotion`.
    func testEveryPartThatMovesReadsTheSettings() throws {
        let sources = URL(fileURLWithPath: #filePath).deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent().appendingPathComponent("Sources")
        let files = try XCTUnwrap(FileManager.default.enumerator(at: sources, includingPropertiesForKeys: nil)).compactMap { $0 as? URL }.filter { $0.pathExtension == "swift" }
        XCTAssertGreaterThan(files.count, 100)
        let alone = try files.filter { try String(contentsOf: $0, encoding: .utf8).contains(#"\.accessibilityReduceMotion"#) }.map(\.lastPathComponent)
        XCTAssertEqual(alone, ["DesignConfig.swift"])
    }
}
#endif
