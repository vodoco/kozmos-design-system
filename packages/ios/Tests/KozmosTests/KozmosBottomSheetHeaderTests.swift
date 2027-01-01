#if os(iOS)
import SwiftUI
import XCTest

@testable import Kozmos

/// GAP-409: a bottom sheet's title, drawn and heard as its name, and its
/// close, as React's `BottomSheetTitle`, `showClose` and `closeLabel` draw
/// them, by the corner rule (decisions 313 and 316).
final class KozmosBottomSheetHeaderTests: XCTestCase {
    private static let size = CGSize(width: 390, height: 874)
    /// Inside the line of a sheet at half of that.
    private static let top: CGFloat = 438
    private typealias Look = (sheet: UIView, texts: [DrawnText], pixels: RenderedPixels)

    @MainActor private func present<V: View>(_ host: V, at textSize: DynamicTypeSize = .large, _ direction: LayoutDirection = .leftToRight,
                                             check: (UIWindow, Look) async throws -> Void) async throws {
        try await inspectAccessibility(host.environment(\.layoutDirection, direction), size: Self.size) { window in
            window.overrideUserInterfaceStyle = .light
            let sheet = try await KozmosPresentedSheet.show(in: window, at: textSize).view!
            let image = UIGraphicsImageRenderer(bounds: sheet.bounds).image { sheet.layer.render(in: $0.cgContext) }
            try await check(window, (sheet, DrawnTexts.read(layersOf: window), RenderedPixels(image, pointWidth: Self.size.width)))
        }
    }

    private var block: some View { Color(.sRGB, red: 0, green: 0, blue: 1, opacity: 1).frame(height: 40) }

    /// Where the contents start, from the sheet's top.
    private func top(_ look: Look) throws -> CGFloat {
        try XCTUnwrap(look.pixels.boundingBox(in: CGRect(origin: .zero, size: Self.size)) { r, g, b in r < 20 && g < 20 && b > 235 }, "no contents").minY - Self.top
    }

    /// The title is 18 on 24, semibold, its first line in the middle of the
    /// close's 44, which is 8 from the top and the end; the contents start
    /// where the title ends. It reads the way the app does where the sheet is
    /// asked for, which a presentation does not take over by itself.
    @MainActor func testTheTitleIsLevelWithTheCloseInTheSheetsCorner() async throws {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            try await present(Color.white.kozmosBottomSheet(isPresented: .constant(true), title: "Reception", showsCloseButton: true) { self.block }, direction) { window, look in
                let close = try self.accessibilityElement(named: "Close bottom sheet", in: window).accessibilityFrame
                XCTAssertEqual(close.size, CGSize(width: 44, height: 44))
                XCTAssertEqual(close.minY - Self.top, 8, accuracy: 0.5)
                XCTAssertEqual(direction == .leftToRight ? Self.size.width - close.maxX : close.minX, 8, accuracy: 0.5, "\(direction)")
                let title = try XCTUnwrap(look.texts.first { $0.words == "Reception" }, "\(look.texts)")
                XCTAssertEqual(title.size, 18)
                XCTAssertEqual(title.weight, 600)
                let box = try self.accessibilityElement(named: "Reception", in: window).accessibilityFrame
                XCTAssertEqual(box.midY, close.midY, accuracy: 0.6, "level with the close")
                XCTAssertEqual(direction == .leftToRight ? box.minX : Self.size.width - box.maxX, 16, accuracy: 0.6, "\(direction)")
                XCTAssertEqual(try self.top(look), 42, accuracy: 0.6, "the contents start where the title ends")
            }
        }
    }

    /// With no close the title is where it was with one; a long one wraps, and
    /// ends 12 before the close.
    @MainActor func testTheTitleStandsAloneAndWrapsBeforeTheClose() async throws {
        try await present(Color.white.kozmosBottomSheet(isPresented: .constant(true), title: "Reception") { self.block }) { window, look in
            XCTAssertEqual(try self.accessibilityElement(named: "Reception", in: window).accessibilityFrame.midY - Self.top, 30, accuracy: 0.6)
            XCTAssertEqual(try self.top(look), 42, accuracy: 0.6)
            XCTAssertFalse(self.accessibilityElements(window).contains { $0.accessibilityTraits.contains(.button) }, "no close was asked for")
        }
        let long = "Everything on the ground floor of the north building this week"
        try await present(Color.white.kozmosBottomSheet(isPresented: .constant(true), title: long, showsCloseButton: true) { self.block }) { window, look in
            let title = try self.accessibilityElement(named: long, in: window).accessibilityFrame
            let close = try self.accessibilityElement(named: "Close bottom sheet", in: window).accessibilityFrame
            XCTAssertGreaterThan(title.height, 40, "two lines")
            XCTAssertLessThanOrEqual(title.maxX, close.minX - 12 + 0.5)
            XCTAssertEqual(try self.top(look), 66, accuracy: 0.6)
        }
    }

    /// With no title the close has a row of its own, and nothing is under it.
    @MainActor func testACloseAloneHasARowOfItsOwn() async throws {
        try await present(Color.white.kozmosBottomSheet(isPresented: .constant(true), showsCloseButton: true) { self.block }) { window, look in
            XCTAssertEqual(try self.accessibilityElement(named: "Close bottom sheet", in: window).accessibilityFrame,
                           CGRect(x: Self.size.width - 52, y: Self.top + 8, width: 44, height: 44))
            XCTAssertEqual(try self.top(look), 52, accuracy: 0.6)
        }
    }

    /// The title is a heading and the sheet's name; `label` is the name alone,
    /// and what is heard for the sheet beside a title.
    @MainActor func testTheSheetIsNamedByItsTitleOrItsLabel() async throws {
        let states: [(name: String, title: String?, label: String?, heard: String, headings: [String])] = [
            ("a title", "Reception", nil, "Reception", ["Reception h2"]),
            ("a label", nil, "Reception desk", "Reception desk", []),
            ("both", "Reception", "Reception desk", "Reception desk", ["Reception h2"]),
        ]
        for state in states {
            try await present(Color.white.kozmosBottomSheet(isPresented: .constant(true), title: state.title, label: state.label) { Text("Open until six") }) { window, look in
                XCTAssertTrue(self.accessibilityNodes(window).contains { !$0.isAccessibilityElement && $0.accessibilityLabel == state.heard },
                              "\(state.name): the sheet is not named\n\(self.describeAccessibility(window))")
                XCTAssertEqual(self.accessibilityHeadings(window), state.headings, state.name)
                XCTAssertEqual(look.texts.map(\.words), [state.title, "Open until six"].compactMap { $0 }, "\(state.name): what is drawn")
            }
        }
    }

    private final class App: ObservableObject {
        @Published var shown = true
    }

    private struct Page: View {
        @ObservedObject var app: App
        var body: some View {
            KozmosBottomSheet(isPresented: $app.shown, dismissible: false, title: "Reception", showsCloseButton: true, closeLabel: "Schließen") { Text("Open") }
        }
    }

    /// The close is named by the app and closes the sheet, one that refuses
    /// every other dismissal too.
    @MainActor func testTheCloseClosesTheSheet() async throws {
        let app = App()
        try await present(Page(app: app)) { window, _ in
            _ = try self.accessibilityElement(named: "Schließen", in: window).accessibilityActivate()
            try await Task.sleep(nanoseconds: 100_000_000)
            XCTAssertFalse(app.shown)
        }
    }

    /// A title that loads late keeps its room, and the contents their place.
    @MainActor func testAnEmptyTitleKeepsItsRoom() async throws {
        try await present(Color.white.kozmosBottomSheet(isPresented: .constant(true), title: "") { self.block }) { window, look in
            XCTAssertEqual(try self.top(look), 42, accuracy: 0.6)
            XCTAssertEqual(self.accessibilityElements(window).filter { $0.accessibilityTraits.contains(.header) }.count, 0, "nothing to land on")
        }
    }

    /// The largest text: the title is whole, clear of the close, and over the
    /// contents.
    @MainActor func testTheLargestTextIsDrawnWhole() async throws {
        try await present(Color.white.kozmosBottomSheet(isPresented: .constant(true), title: "Reception desk", showsCloseButton: true) { self.block }, at: .accessibility5) { window, look in
            let title = try self.accessibilityElement(named: "Reception desk", in: window).accessibilityFrame
            let close = try self.accessibilityElement(named: "Close bottom sheet", in: window).accessibilityFrame
            XCTAssertGreaterThan(title.height, 60)
            XCTAssertLessThanOrEqual(title.maxX, close.minX - 11.5)
            XCTAssertGreaterThanOrEqual(title.minY - Self.top, 7.5)
            XCTAssertEqual(try self.top(look), title.maxY - Self.top, accuracy: 3, "the line's own room under the words")
        }
    }

    /// A sheet with none of these holds what the app gave and nothing more.
    @MainActor func testASheetWithNoneOfThemIsAsItWas() async throws {
        try await present(Color.white.kozmosBottomSheet(isPresented: .constant(true)) { self.block }) { window, look in
            XCTAssertEqual(try self.top(look), 0, accuracy: 0.6)
            XCTAssertEqual(self.accessibilityElements(window).filter { $0.accessibilityTraits.contains(.button) }.count, 0)
            XCTAssertEqual(look.texts.map(\.words), [])
        }
    }
}
#endif
