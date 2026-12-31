import SwiftUI
import XCTest

@testable import Kozmos

/// GAP-439: how many options React's MultiSelect takes, and which it lists.
/// As Compose's `KozmosMultiSelectLimitTest`; the rows are pressed in the
/// interaction host.
final class KozmosMultiSelectLimitTests: XCTestCase {
    private let options = ["Lift", "Ramp", "Shower", "Desk"].map { KozmosListboxOption(value: $0.lowercased(), label: $0, disabled: $0 == "Desk") }

    private func listed(_ field: KozmosMultiSelect) -> [String] {
        field.listedOptions.map { $0.label + ($0.disabled ? ", disabled" : "") }
    }

    @MainActor func testAtTheLimitTheOthersAreDisabledUntilOneIsLetGo() {
        func field(_ chosen: [String], _ most: Int?) -> [String] {
            listed(KozmosMultiSelect(selectedValues: .constant(chosen), options: options, maxSelected: most))
        }
        XCTAssertEqual(field(["lift"], 2), ["Lift", "Ramp", "Shower", "Desk, disabled"])
        XCTAssertEqual(field(["lift", "ramp"], 2), ["Lift", "Ramp", "Shower, disabled", "Desk, disabled"])
        XCTAssertEqual(field(["lift", "ramp", "shower"], 2), ["Lift", "Ramp", "Shower", "Desk, disabled"], "past it, each can still be let go")
        XCTAssertEqual(field(["lift", "ramp"], nil), ["Lift", "Ramp", "Shower", "Desk, disabled"], "no limit, as it was")
    }

    /// What is typed is given as it stands.
    @MainActor func testTheAppsOwnFilterDecidesTheList() {
        var asked: Set<String> = []
        let own = KozmosMultiSelect(searchValue: .constant(" R"), options: options, filterOption: { option, typed in
            asked.insert(typed)
            return option.value.count == 4
        })
        XCTAssertEqual(listed(own), ["Lift", "Ramp", "Desk, disabled"])
        XCTAssertEqual(asked, [" R"])
        XCTAssertEqual(listed(KozmosMultiSelect(searchValue: .constant(" R"), options: options)), ["Ramp", "Shower"], "without one, the part's own")
    }

    /// A lone trailing closure is the reset still.
    @MainActor func testACallThatWasIsTheCallItWas() {
        var resets = 0
        let field = KozmosMultiSelect(options: options, mixed: true) { resets += 1 }
        field.onResetMixed?()
        XCTAssertEqual(resets, 1)
        XCTAssertNil(field.maxSelected)
        XCTAssertNil(field.filterOption)
    }

    #if os(iOS)
    private final class App: ObservableObject {
        @Published var chosen: [String]
        @Published var most: Int?
        @Published var words: (Int) -> String = { "Limit of \($0) reached" }
        init(_ chosen: [String], _ most: Int?) { self.chosen = chosen; self.most = most }
    }

    private struct Host: View {
        @ObservedObject var app: App
        let options: [KozmosListboxOption]
        var body: some View {
            KozmosMultiSelect(selectedValues: $app.chosen, options: options, defaultOpen: true, maxSelected: app.most, maxSelectedLabel: app.words)
        }
    }

    @MainActor func testReachingTheLimitIsSaidOnceAndNotAsTheFieldAppears() async throws {
        var said: [String] = []
        let was = KozmosVoiceOver.say
        KozmosVoiceOver.say = { words, queued in said.append(queued ? words : "at once: \(words)") }
        defer { KozmosVoiceOver.say = was }
        let app = App(["lift", "ramp"], 2)
        @MainActor func heard(_ change: () -> Void) async throws -> [String] {
            said = []
            change()
            try await Task.sleep(nanoseconds: 100_000_000)
            return said
        }
        try await inspectAccessibility(Host(app: app, options: options)) { _ in
            XCTAssertEqual(said, [], "full from the start, nothing has happened")
            var now = try await heard { app.chosen = ["lift"] }
            XCTAssertEqual(now, [])
            now = try await heard { app.chosen = ["lift", "desk"] }
            XCTAssertEqual(now, ["Limit of 2 reached"], "politely")
            now = try await heard { app.chosen = ["lift", "ramp", "desk"] }
            XCTAssertEqual(now, [], "past it is no news")
            now = try await heard { app.words = { "Höchstens \($0)" } }
            XCTAssertEqual(now, ["Höchstens 2"], "its new words are")
            now = try await heard { app.chosen = [] }
            XCTAssertEqual(now, [])
            now = try await heard { app.most = nil; app.chosen = ["lift"] }
            XCTAssertEqual(now, [], "no limit")
            now = try await heard { app.most = 1 }
            XCTAssertEqual(now, [], "a limit set where the choice already is")
            now = try await heard { app.most = 2 }
            XCTAssertEqual(now, [])
            now = try await heard { app.most = 1 }
            XCTAssertEqual(now, ["Höchstens 1"], "reached by the limit coming down")
        }
    }

    @MainActor func testAnOptionPastTheLimitIsTheDisabledGrey() async throws {
        for scheme in [ColorScheme.light, .dark] {
            let drawn = try await RenderedPixels.render(
                KozmosMultiSelect(selectedValues: .constant(["lift"]), options: options, defaultOpen: true, maxSelected: 1)
                    .frame(maxHeight: .infinity, alignment: .top).background(KozmosColors.primitivesColorsBackground0).environment(\.colorScheme, scheme),
                size: CGSize(width: 328, height: 300))
            let grey = try DrawnPixels.draw(Rectangle().fill(KozmosDisabledLook.ink).frame(width: 4, height: 4).environment(\.colorScheme, scheme))
                .pixel(at: CGPoint(x: 2, y: 2))
            // The list starts 6 under a field of 44; a row is 44, 2 apart, 12 in.
            func greys(_ row: CGFloat) -> Int {
                drawn.count(in: CGRect(x: 24, y: 62 + row * 46 + 8, width: 60, height: 28)) { r, g, b in
                    abs(Int(r) - Int(grey.r)) <= 3 && abs(Int(g) - Int(grey.g)) <= 3 && abs(Int(b) - Int(grey.b)) <= 3
                }
            }
            XCTAssertGreaterThan(greys(1), 20, "\(scheme)")
            XCTAssertLessThan(greys(0), 5, "the chosen one's words are not, \(scheme)")
        }
    }
    #endif
}
