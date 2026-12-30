#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// A list that stands in a page, `KozmosList(scrolls: false)`, in React's
/// frame, and a table whose columns have names, `KozmosTable(…, header:)`.
final class KozmosFramedListAndHeaderTests: XCTestCase {
    private static let magenta = Color(.sRGB, red: 1, green: 0, blue: 1, opacity: 1)
    private typealias Match = (UInt8, UInt8, UInt8, UInt8) -> Bool

    @MainActor private func role(_ colour: Color, _ scheme: ColorScheme, tolerance: Int = 4) throws -> Match {
        DrawnPixels.matches(try DrawnPixels.resolved(colour, in: scheme), tolerance: tolerance)
    }

    /// 16 in from the corner of a page of a colour Kozmos has none near.
    @MainActor private func page(_ view: some View, _ scheme: ColorScheme, _ direction: LayoutDirection = .leftToRight) -> some View {
        view.padding(16).frame(width: 352, height: 320, alignment: .topLeading).background(Self.magenta).ignoresSafeArea()
            .environment(\.colorScheme, scheme).environment(\.layoutDirection, direction)
    }
    @MainActor private func draw(_ view: some View, _ scheme: ColorScheme, _ direction: LayoutDirection = .leftToRight) async throws -> DrawnPixels {
        let drawn = try await RenderedPixels.render(page(view, scheme, direction), size: CGSize(width: 352, height: 320))
        return try DrawnPixels(XCTUnwrap(drawn.image.cgImage), scale: drawn.scale)
    }

    // MARK: The list

    private struct Places: View {
        var body: some View {
            KozmosList(scrolls: false) {
                KozmosListItem("Reception")
                KozmosListItem("Atrium Café", selected: true)
                KozmosListItem("Gate 14")
            }
        }
    }

    @MainActor func testAListInAPageHasTheWebsFrame() async throws {
        for scheme in [ColorScheme.light, .dark] {
            for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                let name = "\(scheme), \(direction)"
                let drawn = try await draw(Places(), scheme, direction)
                let isPage: Match = { r, g, b, _ in r > 250 && g < 5 && b > 250 }
                let box = try XCTUnwrap(drawn.boundingBox { !isPage($0, $1, $2, $3) }, "\(name): no list")
                // Three rows of 48 in a line of 1.
                XCTAssertEqual(box.minX, 16, accuracy: 0.4, name)
                XCTAssertEqual(box.width, 320, accuracy: 0.4, "\(name): it fills its room")
                XCTAssertEqual(box.height, 3 * 48 + 2, accuracy: 0.4, "\(name): as tall as its rows")
                XCTAssertTrue(isPage(255, 0, 255, 255) && isPage(drawn.pixel(at: CGPoint(x: 17, y: 17)).r, drawn.pixel(at: CGPoint(x: 17, y: 17)).g, drawn.pixel(at: CGPoint(x: 17, y: 17)).b, 255),
                              "\(name): a round corner")
                // The frame's two sides, and a line under each row but the last.
                let line = try role(KozmosColors.semanticsBorderSubtle, scheme)
                let lines = drawn.cropped(to: CGRect(x: 160, y: 0, width: 20, height: 320)).bands(where: line)
                XCTAssertEqual(lines.map { ($0.midY - box.minY).rounded(.down) }, [0, 48, 96, 145], "\(name): \(lines)")
                for each in lines { XCTAssertEqual(each.height, 1, accuracy: 0.1, "\(name): 1 thick") }
                // A line goes from side to side, over a tinted row's ground too.
                let under = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 0, y: box.minY + 47.5, width: 352, height: 1.5), where: line))
                XCTAssertEqual(under.width, 320, accuracy: 0.4, "\(name): from side to side")
                let tint = try XCTUnwrap(drawn.boundingBox(where: try role(KozmosColors.primitivesColorsTheme0, scheme, tolerance: 1)), "\(name): no tint")
                XCTAssertEqual(tint.width, 318, accuracy: 0.7, "\(name): the tint fills the row")
                XCTAssertEqual(tint.height, 47, accuracy: 0.7, "\(name): the tint fills the row")
            }
        }
    }

    /// Its words start 16 in, and a row grows with them.
    @MainActor func testAFramedRowsWordsHaveTheirRoom() throws {
        let texts = DrawnTexts.read(page(Places(), .light), width: 352, height: 320)
        XCTAssertEqual(texts.map(\.words), ["Reception", "Atrium Café", "Gate 14"])
        for text in texts { XCTAssertEqual(text.x, 16 + 1 + 16, accuracy: 0.4, text.words) }
        for (size, least) in [(DynamicTypeSize.large, CGFloat(146)), (.accessibility3, 200)] {
            let height = UIHostingController(rootView: Places().dynamicTypeSize(size)).sizeThatFits(in: CGSize(width: 320, height: 2000)).height
            XCTAssertGreaterThanOrEqual(height, least - 0.1, "\(size)")
        }
        // A description, a mark and a control keep their places in it.
        let slotted = KozmosList(scrolls: false) {
            KozmosListItem("Explore the map", description: "Pan and zoom.").leading { KozmosListItemStatus(.done) }
        }
        XCTAssertEqual(UIHostingController(rootView: slotted).sizeThatFits(in: CGSize(width: 320, height: 2000)).height, 2 + 24 + 42, accuracy: 0.4)
    }

    /// The system's list stays the system's.
    @MainActor func testAListScrollsByItselfUnlessToldNotTo() {
        XCTAssertTrue(KozmosList { KozmosListItem("Reception") }.scrolls)
        XCTAssertFalse(KozmosList(scrolls: false) { KozmosListItem("Reception") }.scrolls)
    }

    // MARK: The table

    private struct Person: Identifiable {
        let name: String, role: String
        var id: String { name }
    }
    private static let people = [Person(name: "Ada", role: "Admin"), Person(name: "Grace", role: "Editor")]

    private struct Users: View {
        @State var selection: Set<String> = ["Ada"]
        var selects = true
        var body: some View {
            if selects {
                KozmosTable(people, selection: $selection, rowSelectLabel: { "Select \($0.name)" }) { row($0) } header: { names }
            } else {
                KozmosTable(people) { row($0) } header: { names }
            }
        }
        private func row(_ person: Person) -> some View { KozmosTableRow { KozmosTableCell(person.name); KozmosTableCell(person.role) } }
        private var names: some View { KozmosTableRow { KozmosTableHeaderCell("Name"); KozmosTableHeaderCell("Role") } }
    }

    @MainActor func testAColumnStandsUnderItsName() async throws {
        for selects in [true, false] {
            for size in [DynamicTypeSize.large, .accessibility1] {
                let texts = DrawnTexts.read(page(Users(selects: selects), .light), width: 352, height: 320, at: size)
                func x(_ words: String) throws -> CGFloat { try XCTUnwrap(texts.first { $0.words == words }, "\(words) is not drawn: \(texts)").x }
                XCTAssertEqual(try x("Name"), try x("Ada"), accuracy: 0.4, "\(selects), \(size)")
                XCTAssertEqual(try x("Role"), try x("Admin"), accuracy: 0.4, "\(selects), \(size)")
                XCTAssertNil(texts.first { $0.words.contains("Select") }, "what the box is for is heard, not drawn: \(texts)")
            }
        }
        for scheme in [ColorScheme.light, .dark] {
            for selects in [true, false] {
                let drawn = try await draw(Users(selection: [], selects: selects), scheme)
                let lines = drawn.cropped(to: CGRect(x: 150, y: 0, width: 8, height: 320)).bands(where: try role(KozmosColors.semanticsBorderSubtle, scheme))
                // The frame's top is drawn over the header's first point.
                XCTAssertGreaterThan(lines.count, 1)
                if lines.count > 1 { XCTAssertEqual(lines[1].minY - 16, 48, accuracy: 0.4, "\(scheme), \(selects): the header is 48 tall") }
            }
        }
    }

    /// The box that selects every row is in the header, with its name and the
    /// count, and a column's name is a heading.
    @MainActor func testVoiceOverHearsTheHeader() async throws {
        try await inspectAccessibility(Users()) { window in
            let all = try accessibilityElement(named: "Select all rows", in: window)
            XCTAssertEqual(all.accessibilityValue, "1 row selected")
            for name in ["Name", "Role"] {
                XCTAssertTrue(try accessibilityElement(named: name, in: window).accessibilityTraits.contains(.header), name)
            }
            XCTAssertTrue(all.accessibilityActivate())
            try await Task.sleep(nanoseconds: 300_000_000)
            XCTAssertEqual(try accessibilityElement(named: "Select all rows", in: window).accessibilityValue, "2 rows selected")
        }
    }
}
#endif
