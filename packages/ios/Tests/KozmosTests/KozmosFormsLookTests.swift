#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// How the form parts look, held to what the web and Figma draw: a radio
/// group's spacing and its disabled options, where a text area's words start,
/// the line round a panel, a list row's tick and which date field is open.
final class KozmosFormsLookTests: XCTestCase {
    private typealias Match = (UInt8, UInt8, UInt8) -> Bool

    @MainActor private func near(_ colour: Color, _ tolerance: Int = 3) throws -> Match {
        let want = try DrawnPixels.resolved(colour, in: .light)
        return { r, g, b in
            abs(Int(r) - Int(want.r)) <= tolerance && abs(Int(g) - Int(want.g)) <= tolerance && abs(Int(b) - Int(want.b)) <= tolerance
        }
    }

    @MainActor private func draw(_ view: some View, _ size: CGSize) async throws -> RenderedPixels {
        try await RenderedPixels.render(
            view.frame(width: size.width, height: size.height, alignment: .topLeading).background(Color.white).ignoresSafeArea()
                .environment(\.colorScheme, .light), size: size)
    }

    /// The tops of the marks down a column, one a run of matching pixels.
    private func tops(_ drawn: RenderedPixels, x: ClosedRange<CGFloat>, height: CGFloat, _ match: Match) -> [CGFloat] {
        var tops: [CGFloat] = [], inside = false
        for y in stride(from: CGFloat(0), to: height, by: 1 / drawn.scale) {
            let hit = drawn.count(in: CGRect(x: x.lowerBound, y: y + 0.05, width: x.upperBound - x.lowerBound, height: 1 / drawn.scale), where: match) > 0
            if hit && !inside { tops.append(y) }
            inside = hit
        }
        return tops
    }

    /// 44 and 8 from one option to the next, and 8 between two cards.
    @MainActor func testRadioOptionsAreEightApart() async throws {
        let size = CGSize(width: 320, height: 240), ring = try near(KozmosColors.primitivesColorsForeground500, 40)
        let rows = try await draw(KozmosRadioGroup {
            ForEach(["a", "b", "c"], id: \.self) { KozmosRadioGroupItem(value: $0, label: "", selection: .constant("")) }
        }, size)
        let marks = tops(rows, x: 0...20, height: size.height, ring)
        XCTAssertEqual(marks.count, 3)
        for (one, next) in zip(marks, marks.dropFirst()) { XCTAssertEqual(next - one, 52, accuracy: 0.4) }

        let edge = try near(KozmosColors.semanticsBorderSubtle)
        let cards = try await draw(KozmosRadioGroup {
            ForEach(["a", "b"], id: \.self) { KozmosRadioGroupItem(value: $0, label: "Card", variant: .card, selection: .constant("")) }
        }, size)
        // Top, bottom, top, bottom; a line's bottom edge is 1 under its top.
        let lines = tops(cards, x: 60...61, height: size.height, edge)
        XCTAssertEqual(lines.count, 4)
        if lines.count == 4 { XCTAssertEqual(lines[2] - lines[1] - 1, 8, accuracy: 0.4) }
    }

    /// A disabled group's options are drawn as a disabled option is, and
    /// take no tap.
    @MainActor func testADisabledGroupDisablesItsOptions() async throws {
        let size = CGSize(width: 320, height: 60)
        func option(_ disabled: Bool) -> some View {
            KozmosRadioGroupItem(value: "a", label: "Lift", selection: .constant("a"), disabled: disabled)
        }
        let group = try await draw(KozmosRadioGroup(disabled: true) { option(false) }, size)
        let alone = try await draw(KozmosRadioGroup { option(true) }, size)
        let usable = try await draw(KozmosRadioGroup { option(false) }, size)
        XCTAssertEqual(group.differingPixels(from: alone), 0, "a disabled group's option is a disabled option")
        XCTAssertGreaterThan(try XCTUnwrap(usable.differingPixels(from: alone)), 0)

        try await inspectAccessibility(KozmosRadioGroup(disabled: true) { option(false) }, size: size) { window in
            let lift = try self.accessibilityElement(named: "Lift", in: window)
            XCTAssertTrue(lift.accessibilityTraits.contains(.notEnabled), "it still takes a tap")
        }
    }

    /// 12 from the edge, as Input's words above it.
    @MainActor func testATextAreasWordsStartWhereAnInputsDo() async throws {
        let size = CGSize(width: 320, height: 90), ink = try near(KozmosInk.default, 60)
        let room = CGRect(x: 6, y: 6, width: 300, height: 60)
        let area = try await draw(KozmosTextarea(text: .constant("HHH")), size)
        let hint = try await draw(KozmosTextarea(text: .constant(""), placeholder: "HHH"), size)
        let input = try await draw(KozmosInput(text: .constant("HHH")), size)
        let start = try XCTUnwrap(area.boundingBox(in: room, where: ink), "no words").minX
        XCTAssertEqual(start, try XCTUnwrap(input.boundingBox(in: room, where: ink)).minX, accuracy: 0.7, "the words")
        let muted = try near(KozmosColors.primitivesColorsForeground400, 60)
        XCTAssertEqual(try XCTUnwrap(hint.boundingBox(in: room, where: muted)).minX, start, accuracy: 0.7, "the placeholder, on the words")
    }

    /// A panel over the page has the subtle border; the input border is a
    /// field's own.
    @MainActor func testAPanelsLineIsTheSubtleBorder() async throws {
        let size = CGSize(width: 320, height: 640)
        let input = try near(KozmosColors.semanticsBorderInput), subtle = try near(KozmosColors.semanticsBorderSubtle)
        let parts: [(String, AnyView, CGFloat)] = [
            ("Combobox's No results", AnyView(KozmosCombobox(inputValue: .constant("zz"), options: [], defaultOpen: true)), 50),
            ("MultiSelect's No results", AnyView(KozmosMultiSelect(options: [], defaultOpen: true)), 50),
            ("ColorPicker's panel", AnyView(KozmosColorPicker(presets: [], defaultOpen: true)), 50),
        ]
        for (name, part, below) in parts {
            let drawn = try await draw(part, size)
            // The leading edge under the field, clear of the corners: 1 wide.
            let edge = CGRect(x: 0, y: below, width: 1, height: size.height - below)
            XCTAssertEqual(drawn.count(in: edge, where: input), 0, "\(name): the dark line")
            XCTAssertGreaterThan(drawn.count(in: edge, where: subtle), 3, "\(name): the subtle border")
        }
    }

    /// The tick is on the row's middle, with a description or without.
    @MainActor func testAListRowsTickIsCentred() async throws {
        let size = CGSize(width: 320, height: 80), theme = try near(KozmosColors.primitivesColorsTheme600, 40)
        for description in [nil, "Level 2"] {
            let drawn = try await draw(KozmosListbox(options: [KozmosListboxOption(value: "a", label: "Gate", description: description)],
                                                     selectedValues: .constant(["a"]), embedded: true), size)
            let tick = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 240, y: 0, width: 80, height: 80), where: theme), "no tick")
            let row = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 100, y: 0, width: 20, height: 80)) { r, g, b in !(r > 252 && g > 252 && b > 252) }, "no row")
            XCTAssertEqual(tick.midY, row.midY, accuracy: 0.7, "description \(description ?? "none"): tick \(tick), row \(row)")
        }
    }

    /// Only the end being chosen is drawn open.
    @MainActor func testOnlyTheDateFieldPressedIsDrawnOpen() async throws {
        let size = CGSize(width: 360, height: 90), day = Date(timeIntervalSince1970: 1_790_000_000)
        let theme = try near(KozmosTemporalFieldColors.border(status: .default, open: true))
        let drawn = try await draw(KozmosDateRangePicker(startDate: .constant(day), endDate: .constant(day), open: .constant(true)), size)
        XCTAssertGreaterThan(drawn.count(in: CGRect(x: 0, y: 0, width: 170, height: 90), where: theme), 100, "the start's field is not open")
        XCTAssertEqual(drawn.count(in: CGRect(x: 190, y: 0, width: 170, height: 90), where: theme), 0, "the end's field is drawn open too")
    }
}
#endif
