import SwiftUI
import XCTest
@testable import Kozmos

/// GAP-458: a table's numbers stand at their column's end, a column's name can
/// ask for it to be sorted, and a row's checkbox and the one that selects every
/// row can be disabled; and GAP-601: the first words are 16 after a checkbox,
/// as on Compose, where they were 40.
final class KozmosTableSortingTests: XCTestCase {
    private struct Floor: Identifiable {
        let name: String
        let pois: String
        var id: String { name }
    }

    private let floors = [Floor(name: "Roof", pois: "3"), Floor(name: "Ground", pois: "1,204")]

    @MainActor private func draw<V: View>(_ view: V, width: CGFloat = 320, _ scheme: ColorScheme = .light, _ direction: LayoutDirection = .leftToRight) throws -> DrawnPixels {
        try DrawnPixels.draw(view.frame(width: width).background(KozmosColors.primitivesColorsBackground0)
            .environment(\.colorScheme, scheme).environment(\.layoutDirection, direction), scale: 3)
    }

    /// The box round what is drawn in `region` that is not the ground.
    private func ink(_ drawn: DrawnPixels, _ region: CGRect, tolerance: Int = 24) throws -> CGRect {
        let ground = drawn.pixel(at: CGPoint(x: region.minX, y: region.minY))
        return try XCTUnwrap(drawn.boundingBox(in: region) { r, g, b, _ in
            abs(Int(r) - Int(ground.r)) > tolerance || abs(Int(g) - Int(ground.g)) > tolerance || abs(Int(b) - Int(ground.b)) > tolerance
        }, "nothing is drawn in \(region)")
    }

    // MARK: - Numbers

    /// Two columns of 320: each is (320 - 32 - 8) / 2 = 140. The first ends at
    /// 156 and the second begins at 164, so a number in the first ends at 132, 32
    /// before it;
    /// one in the last column ends on the row's edge, 304. Right to left it is
    /// all the other way round.
    @MainActor func testANumberEndsAtItsColumnsEnd() throws {
        func row(first: Bool, last: Bool) -> some View { KozmosTableRow { KozmosTableCell("1,204", numeric: first); KozmosTableCell("88", numeric: last) } }
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let flipped = direction == .rightToLeft
            func span(_ x: CGFloat, _ width: CGFloat) -> CGRect { CGRect(x: flipped ? 320 - x - width : x, y: 1, width: width, height: 50) }
            func end(_ box: CGRect) -> CGFloat { flipped ? 320 - box.minX : box.maxX }
            func start(_ box: CGRect) -> CGFloat { flipped ? 320 - box.maxX : box.minX }
            let plain = try draw(row(first: false, last: false), direction), numbers = try draw(row(first: true, last: true), direction)
            XCTAssertEqual(start(try ink(plain, span(0, 160))), 16, accuracy: 2, "\(direction)")
            XCTAssertEqual(start(try ink(plain, span(160, 160))), 164, accuracy: 2, "\(direction)")
            XCTAssertEqual(end(try ink(numbers, span(0, 160))), 132, accuracy: 2, "\(direction): 32 before the next column, as the web's")
            XCTAssertEqual(end(try ink(numbers, span(160, 160))), 304, accuracy: 1.5, "\(direction): the last column's is on the row's edge")
            XCTAssertEqual(numbers.size.height, plain.size.height, "\(direction): the row changed its height")
        }
    }

    @MainActor private func draw<V: View>(_ view: V, _ direction: LayoutDirection) throws -> DrawnPixels { try draw(view, .light, direction) }

    /// The room before the next column goes before a number is broken.
    @MainActor func testALongNumberTakesTheRoomBeforeTheNextColumn() throws {
        // Two columns of (114 - 32 - 8) / 2 = 37: the number is wider than the 13
        // that would leave 32, and no wider than the 37.
        let cell = try DrawnPixels.draw(Text("1204").kozmosFont(.small).monospacedDigit().fixedSize(), scale: 3).size
        XCTAssertGreaterThan(cell.width, 13)
        XCTAssertLessThan(cell.width, 37)
        let row = try draw(KozmosTableRow { KozmosTableCell("1204", numeric: true); KozmosTableCell("A") }, width: 114)
        XCTAssertEqual(row.size.height, 52, accuracy: 0.5, "the number was broken over two lines")
        XCTAssertEqual(try ink(row, CGRect(x: 0, y: 1, width: 55, height: 50)).minX, 16, accuracy: 2)
    }

    /// A row with no number in it is the stack it was, whatever stands in it: a
    /// divider stands up between two cells, a spacer pushes and a priority wins.
    /// And a divider beside a number is as tall as the row.
    @MainActor func testARowWithNoNumberIsTheStackItWas() throws {
        @ViewBuilder func mixed() -> some View {
            Text("A name that takes two lines of its own here"); Spacer(); Divider(); Text("Level 1").layoutPriority(1); Image(systemName: "star")
        }
        @ViewBuilder func cells() -> some View { KozmosTableCell("Pharmacy"); KozmosButton("Go", variant: .outline) {}; KozmosTableCell("A longer name of a level") }
        func same<V: View>(_ content: V, _ name: String) throws {
            for (direction, height) in [(LayoutDirection.leftToRight, CGFloat?.none), (.rightToLeft, nil), (.leftToRight, 140)] {
                func drawn<R: View>(_ row: R) throws -> DrawnPixels { try draw(row.frame(height: height), direction) }
                let row = try drawn(KozmosTableRow { content }), stack = try drawn(HStack { content }.padding(.horizontal).padding(.vertical, 16))
                XCTAssertEqual(row.size, stack.size, "\(name), \(direction)")
                XCTAssertEqual(row.largestDifference(from: stack), 0, "\(name), \(direction), \(String(describing: height))")
            }
        }
        try same(mixed(), "a divider and a spacer")
        try same(cells(), "cells")
        for height in [CGFloat?.none, 140] {
            let row = try draw(KozmosTableRow { KozmosTableCell("Gate"); Color.red.frame(width: 1); KozmosTableCell("88", numeric: true) }.frame(height: height))
            let red = try XCTUnwrap(row.boundingBox { r, g, _, _ in r > 200 && g < 90 })
            XCTAssertEqual(red.height, row.size.height - 32, accuracy: 0.7, "beside a number, \(String(describing: height))")
            let divided = try draw(KozmosTableRow { KozmosTableCell("Gate"); Divider(); KozmosTableCell("88", numeric: true) }.frame(height: height))
            XCTAssertEqual(try ink(divided, CGRect(x: 120, y: 1, width: 60, height: divided.size.height - 2), tolerance: 8).width, 0.5, accuracy: 0.7, "a divider lies down beside a number")
        }
    }

    /// A name over a column of numbers ends where they do.
    @MainActor func testItsNameEndsWithIt() throws {
        let table = KozmosTable(floors) { floor in
            KozmosTableRow { KozmosTableCell(floor.pois, numeric: true); KozmosTableCell(floor.name) }
        } header: {
            KozmosTableRow { KozmosTableHeaderCell("POIs", numeric: true); KozmosTableHeaderCell("Floor") }
        }
        let drawn = try draw(table)
        for (y, height) in [(2.0, 44.0), (52, 48), (105, 48)] {
            XCTAssertEqual(try ink(drawn, CGRect(x: 2, y: y, width: 156, height: height)).maxX, 132, accuracy: 1.5, "at \(y)")
        }
    }

    /// Every figure is as wide as every other, so a column of them lines up.
    @MainActor func testItsFiguresAreOfOneWidth() throws {
        func width(_ words: String, numeric: Bool) throws -> CGFloat {
            try ink(draw(KozmosTableRow { KozmosTableCell(words, numeric: numeric) }), CGRect(x: 0, y: 1, width: 320, height: 50)).width
        }
        // Between the two commas nothing differs but the figures.
        XCTAssertEqual(try width(",1111,", numeric: true), try width(",8888,", numeric: true), accuracy: 0.4)
        XCTAssertGreaterThan(try width(",8888,", numeric: false) - width(",1111,", numeric: false), 1, "the default's figures are its own")
    }

    // MARK: - Sorting

    private func header(_ direction: KozmosTableSortDirection, numeric: Bool = false, _ name: String = "Floor", sorts: Bool = true) -> some View {
        KozmosTableRow { KozmosTableHeaderCell(name, numeric: numeric, sortDirection: direction, onSort: sorts ? {} : nil) }
    }

    /// The words stand where they stood, 4 before an arrow of 16; over numbers
    /// the arrow is before the words; and the header is no taller for either.
    @MainActor func testTheArrowIsAfterTheWordsAndBeforeANumbersOnes() throws {
        let words = try DrawnPixels.draw(Text("Floor").kozmosFont(.caption, weight: .medium).fixedSize(), scale: 3).size.width
        let whole = CGRect(x: 0, y: 1, width: 320, height: 46)
        let plain = try draw(header(.none, sorts: false)), read = try ink(plain, whole)
        for direction in KozmosTableSortDirection.allCases {
            let start = try draw(header(direction)), end = try draw(header(direction, numeric: true))
            XCTAssertEqual(start.size, plain.size, "\(direction): the header is taller")
            XCTAssertEqual(try ink(start, CGRect(x: 0, y: 1, width: 16 + words + 2, height: 46)).minX, read.minX, accuracy: 0.4, "\(direction): the words moved")
            let mark = try ink(start, CGRect(x: 16 + words + 3, y: 1, width: 40, height: 46))
            XCTAssertEqual(mark.midX, 16 + words + 4 + 8, accuracy: 0.7, "\(direction)")
            XCTAssertEqual(mark.midY, 24, accuracy: 0.7, "\(direction)")
            XCTAssertLessThanOrEqual(mark.height, 16)
            XCTAssertEqual(try ink(end, whole).maxX, 304, accuracy: 1.5, "\(direction): the words end on the edge")
            XCTAssertEqual(try ink(end, CGRect(x: 304 - words - 4 - 17, y: 1, width: 18, height: 46)).midX, 304 - words - 4 - 8, accuracy: 0.7, "\(direction)")
        }
        // Without onSort the direction is not read.
        XCTAssertEqual(try draw(header(.ascending, sorts: false)).largestDifference(from: plain), 0)
    }

    /// Sorted, the words and the arrow are in full ink; not sorted, both are in
    /// the muted grey and the arrow is dimmed.
    @MainActor func testTheSortedNameIsInFullInk() throws {
        let words = try DrawnPixels.draw(Text("Floor").kozmosFont(.caption, weight: .medium).fixedSize(), scale: 3).size.width
        for scheme in [ColorScheme.light, .dark] {
            let full = try DrawnPixels.resolved(KozmosInk.default, in: scheme), muted = try DrawnPixels.resolved(KozmosColors.primitivesColorsForeground400, in: scheme)
            func strongest(_ drawn: DrawnPixels, _ region: CGRect) throws -> Int {
                let ground = Int(drawn.pixel(at: CGPoint(x: 1, y: 1)).r)
                return try XCTUnwrap((0...255).last { far in drawn.count(in: region) { r, _, _, _ in abs(Int(r) - ground) >= far } > 2 })
            }
            func reach(_ colour: (r: UInt8, g: UInt8, b: UInt8, a: UInt8), _ drawn: DrawnPixels) -> Int { abs(Int(colour.r) - Int(drawn.pixel(at: CGPoint(x: 1, y: 1)).r)) }
            let name = CGRect(x: 14, y: 10, width: words + 3, height: 28), arrow = CGRect(x: 16 + words + 3, y: 10, width: 20, height: 28)
            for direction in KozmosTableSortDirection.allCases {
                let drawn = try draw(header(direction), scheme), sorted = direction != .none
                XCTAssertEqual(try strongest(drawn, name), reach(sorted ? full : muted, drawn), accuracy: 12, "\(scheme), \(direction): the words")
                XCTAssertEqual(try strongest(drawn, arrow), sorted ? reach(full, drawn) : reach(muted, drawn) * 6 / 10, accuracy: 12, "\(scheme), \(direction): the arrow")
            }
        }
    }

    @MainActor private func draw<V: View>(_ view: V, _ scheme: ColorScheme) throws -> DrawnPixels { try draw(view, width: 320, scheme) }

    func testTheOrderIsSaidInWords() {
        XCTAssertEqual(KozmosTableSortDirection.allCases.map(KozmosTableSortDirection.label), ["Sorted ascending", "Sorted descending", "Not sorted"])
    }

    // MARK: - Checkboxes

    /// The box is 16 in and the first words 16 after it, in the rows and in the
    /// header: 40 before (GAP-601).
    @MainActor func testTheFirstWordsAreSixteenAfterTheCheckbox() throws {
        let table = KozmosTable(floors, selection: .constant([])) { floor in
            KozmosTableRow { KozmosTableCell("H" + floor.name); KozmosTableCell(floor.pois) }
        } header: {
            KozmosTableRow { KozmosTableHeaderCell("Hall"); KozmosTableHeaderCell("POIs") }
        }
        let drawn = try draw(table)
        XCTAssertEqual(drawn.size.height, 49 + 2 * 53, accuracy: 0.5, "the rows changed their height")
        for y in [2.0, 52, 105] {
            let box = try ink(drawn, CGRect(x: 12, y: y, width: 28, height: 40)), words = try ink(drawn, CGRect(x: 40, y: y, width: 100, height: 40))
            XCTAssertEqual(box.minX, 16, accuracy: 0.5, "at \(y)")
            XCTAssertEqual(box.maxX, 36, accuracy: 0.5, "at \(y)")
            // An H begins a point in.
            XCTAssertEqual(words.minX, 52, accuracy: 1.5, "at \(y)")
        }
    }

    /// A disabled row's box is a disabled checkbox's; its words are as they were.
    @MainActor func testADisabledRowsBoxAloneIsDrawnDisabled() throws {
        func table(_ off: Bool) -> some View {
            KozmosTable(floors, selection: .constant(["Roof"]), rowSelectDisabled: { off && $0.name == "Roof" }) { floor in KozmosTableRow { KozmosTableCell(floor.name) } }
        }
        for scheme in [ColorScheme.light, .dark] {
            let on = try draw(table(false), scheme), off = try draw(table(true), scheme)
            let row = CGRect(x: 2, y: 46, width: 316, height: 50), box = CGRect(x: 14, y: 46, width: 24, height: 50)
            XCTAssertGreaterThan(try XCTUnwrap(off.cropped(to: box).largestDifference(from: on.cropped(to: box))), 60, "\(scheme): its box is not drawn disabled")
            let words = CGRect(x: box.maxX, y: row.minY, width: row.maxX - box.maxX, height: row.height)
            XCTAssertEqual(off.cropped(to: words).largestDifference(from: on.cropped(to: words)), 0, "\(scheme): its words changed")
            let below = CGRect(x: 2, y: 100, width: 316, height: 50)
            XCTAssertEqual(off.cropped(to: below).largestDifference(from: on.cropped(to: below)), 0, "\(scheme): another row changed")
        }
    }

    #if os(iOS)
    private struct Floors: View {
        @State var selection: Set<String> = []
        @State var direction = KozmosTableSortDirection.none
        let allDisabled: Bool
        let floors: [Floor]
        let label: (KozmosTableSortDirection) -> String

        var body: some View {
            KozmosTable(floors, selection: $selection, rowSelectLabel: { "Select \($0.name)" }, rowSelectDisabled: { $0.name == "Roof" }, selectAllDisabled: allDisabled) { floor in
                KozmosTableRow { KozmosTableCell(floor.name); KozmosTableCell(floor.pois, numeric: true) }
            } header: {
                KozmosTableRow {
                    KozmosTableHeaderCell("Floor")
                    KozmosTableHeaderCell("POIs", numeric: true, sortDirection: direction, sortLabel: label) { direction = direction == .ascending ? .descending : .ascending }
                }
            }
        }
    }

    /// The name is a heading and a button; its order is its value, and follows
    /// a press. A name that does not sort is a heading alone.
    @MainActor func testVoiceOverHearsTheOrderAndCanChangeIt() async throws {
        for (label, words) in [(KozmosTableSortDirection.label, ["Not sorted", "Sorted ascending", "Sorted descending"]), ({ "[\($0.rawValue)]" }, ["[none]", "[ascending]", "[descending]"])] {
            try await inspectAccessibility(Floors(allDisabled: false, floors: floors, label: label)) { window in
                let floor = try accessibilityElement(named: "Floor", in: window)
                XCTAssertFalse(floor.accessibilityTraits.contains(.button))
                XCTAssertTrue(floor.accessibilityTraits.contains(.header))
                for (press, expected) in words.enumerated() {
                    if press > 0 {
                        XCTAssertTrue(try accessibilityElement(named: "POIs", in: window).accessibilityActivate())
                        try await Task.sleep(nanoseconds: 200_000_000)
                    }
                    let name = try accessibilityElement(named: "POIs", in: window)
                    XCTAssertEqual(name.accessibilityValue, expected)
                    XCTAssertTrue(name.accessibilityTraits.contains(.button))
                    XCTAssertTrue(name.accessibilityTraits.contains(.header))
                }
            }
        }
    }

    /// The boxes are dimmed to VoiceOver; the one that selects every row takes
    /// one whose own box is disabled, as the web's does.
    @MainActor func testADisabledBoxIsDimmedAndSelectAllStillTakesItsRow() async throws {
        try await inspectAccessibility(Floors(allDisabled: false, floors: floors, label: KozmosTableSortDirection.label)) { window in
            let roof = try accessibilityElement(named: "Select Roof", in: window), all = try accessibilityElement(named: "Select all rows", in: window)
            XCTAssertTrue(roof.accessibilityTraits.contains(.notEnabled))
            XCTAssertFalse(try accessibilityElement(named: "Select Ground", in: window).accessibilityTraits.contains(.notEnabled))
            XCTAssertFalse(all.accessibilityTraits.contains(.notEnabled))
            _ = roof.accessibilityActivate()
            try await Task.sleep(nanoseconds: 200_000_000)
            XCTAssertEqual(try accessibilityElement(named: "Select Roof", in: window).accessibilityValue, "Unchecked", "a disabled box was pressed")
            XCTAssertTrue(all.accessibilityActivate())
            try await Task.sleep(nanoseconds: 200_000_000)
            XCTAssertEqual(try accessibilityElement(named: "Select all rows", in: window).accessibilityValue, "2 rows selected")
            XCTAssertEqual(try accessibilityElement(named: "Select Roof", in: window).accessibilityValue, "Checked")
        }
        try await inspectAccessibility(Floors(allDisabled: true, floors: floors, label: KozmosTableSortDirection.label)) { window in
            XCTAssertTrue(try accessibilityElement(named: "Select all rows", in: window).accessibilityTraits.contains(.notEnabled))
        }
        // And without a header, where its words are drawn.
        let own = KozmosTable(floors, selection: .constant([]), selectAllDisabled: true) { floor in KozmosTableRow { KozmosTableCell(floor.name) } }
        try await inspectAccessibility(own) { window in
            XCTAssertTrue(try accessibilityElement(named: "Select all rows", in: window).accessibilityTraits.contains(.notEnabled))
        }
    }
    #endif
}
