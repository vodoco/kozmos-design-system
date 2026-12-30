#if os(iOS)
import SwiftUI
import XCTest

@testable import Kozmos

/// GAP-446: the label and the error React's RadioGroup takes. As Compose's
/// `KozmosRadioGroupWordsTest`.
final class KozmosRadioGroupWordsTests: XCTestCase {
    private final class App: ObservableObject {
        @Published var wrong: String?
        @Published var mixed = false
        var made = 0
    }

    private func options() -> some View {
        ForEach(["Ground", "First"], id: \.self) { KozmosRadioGroupItem(value: $0, label: $0, selection: .constant("Ground")) }
    }

    @MainActor private func count(_ colour: Color, in drawn: RenderedPixels, _ box: CGRect, _ scheme: ColorScheme) throws -> Int {
        let want = try DrawnPixels.draw(Rectangle().fill(colour).frame(width: 4, height: 4).environment(\.colorScheme, scheme)).pixel(at: CGPoint(x: 2, y: 2))
        return drawn.count(in: box) { r, g, b in
            abs(Int(r) - Int(want.r)) <= 3 && abs(Int(g) - Int(want.g)) <= 3 && abs(Int(b) - Int(want.b)) <= 3
        }
    }

    @MainActor func testTheLabelIsOverTheOptionsAndTheErrorUnderThem() async throws {
        for scheme in [ColorScheme.light, .dark] {
            func draw(_ error: Bool, _ message: String?) async throws -> RenderedPixels {
                let group = KozmosRadioGroup(label: "Floor", error: error, errorMessage: message) { options() }
                return try await RenderedPixels.render(group.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                    .background(KozmosColors.primitivesColorsBackground0).environment(\.colorScheme, scheme), size: CGSize(width: 240, height: 180))
            }
            let label = CGRect(x: 0, y: 0, width: 60, height: 20), under = CGRect(x: 0, y: 26 + 96 + 6, width: 240, height: 20)
            let plain = try await draw(false, nil)
            XCTAssertGreaterThan(try count(KozmosInk.default, in: plain, label, scheme), 20)
            for (error, message) in [(true, nil), (false, "Choose the floor.")] as [(Bool, String?)] {
                let wrong = try await draw(error, message)
                XCTAssertGreaterThan(try count(KozmosColors.semanticsEmotionDangerText, in: wrong, label, scheme), 20, "\(scheme)")
                XCTAssertEqual(try count(KozmosInk.default, in: wrong, label, scheme), 0, "\(scheme)")
                let words = try count(KozmosColors.semanticsEmotionDangerText, in: wrong, under, scheme)
                XCTAssertEqual(words > 20, message != nil, "6 under the last option: \(words), \(scheme)")
            }
        }
    }

    /// As the web's order: the group's name, its options, then what is wrong.
    @MainActor func testVoiceOverHearsTheNameOnceThenTheOptionsThenTheError() async throws {
        let group = KozmosRadioGroup(required: true, label: "Floor", errorMessage: "Choose the floor.") { options() }
        try await inspectAccessibility(group.frame(maxHeight: .infinity, alignment: .top)) { window in
            XCTAssertEqual(accessibilityElements(window).compactMap(\.accessibilityLabel), ["Ground", "First", "Choose the floor."])
            let named = accessibilityNodes(window).filter { $0.accessibilityLabel == "Floor" }
            XCTAssertEqual(named.count, 1, "the group is named, once")
            XCTAssertEqual(named.first.map { accessibilityElements($0).compactMap(\.accessibilityLabel) }, ["Ground", "First"])
            let first = try accessibilityElement(named: "First", in: window), ground = try accessibilityElement(named: "Ground", in: window)
            XCTAssertEqual(first.accessibilityFrame.minY - ground.accessibilityFrame.minY, 52, accuracy: 0.5, "44 and 8 apart, as they were")
        }
    }

    @MainActor func testARequiredGroupDrawsItsMark() {
        func words(_ required: Bool) -> [String] { DrawnTexts.read(KozmosRadioGroup(required: required, label: "Floor") { options() }).map(\.words) }
        XCTAssertEqual(words(true).filter { $0 != "First" && $0 != "Ground" }.joined(separator: " ").replacingOccurrences(of: " ", with: ""), "Floor*")
        XCTAssertEqual(words(false), ["Floor", "Ground", "First"])
    }

    /// The options are the same views as an error comes and goes, and as the
    /// group turns mixed and back: what one holds stays, the focus with it.
    @MainActor func testTheOptionsStayAsTheGroupsWordsComeAndGo() async throws {
        struct Option: View {
            let app: App
            var body: some View { Color.clear.frame(width: 44, height: 44).onAppear { app.made += 1 } }
        }
        struct Host: View {
            @ObservedObject var app: App
            var body: some View { KozmosRadioGroup(mixed: app.mixed, errorMessage: app.wrong) { Option(app: app) } }
        }
        let app = App()
        try await inspectAccessibility(Host(app: app)) { window in
            app.wrong = "Choose the floor."
            try await Task.sleep(nanoseconds: 100_000_000)
            XCTAssertTrue(accessibilityElements(window).contains { $0.accessibilityLabel == "Choose the floor." })
            app.mixed = true
            try await Task.sleep(nanoseconds: 100_000_000)
            app.mixed = false
            app.wrong = nil
            try await Task.sleep(nanoseconds: 100_000_000)
            XCTAssertEqual(app.made, 1, "made once")
        }
    }

    /// With no words of its own it is what it was: a column of its options, and no name.
    @MainActor func testWithoutWordsItIsTheColumnItWas() async throws {
        let size = UIHostingController(rootView: KozmosRadioGroup { options() }).sizeThatFits(in: CGSize(width: 200, height: 1000))
        XCTAssertEqual(size.height, 2 * 44 + 8, accuracy: 0.5)
        XCTAssertLessThan(size.width, 120, "as wide as its options")
        try await inspectAccessibility(KozmosRadioGroup { options() }) { window in
            XCTAssertEqual(accessibilityElements(window).compactMap(\.accessibilityLabel), ["Ground", "First"])
        }
    }
}
#endif
