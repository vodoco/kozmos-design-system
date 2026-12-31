import SwiftUI
import XCTest
@testable import Kozmos

/// GAP-503: a compact table pads a cell by 8 above and below its words, not
/// 16. A row of one line is 36, not 52; a row with a checkbox, and the row of
/// the columns' names, 44. The words and the columns stay where they were.
///
/// Drawn without a window by `DrawnPixels`; a divider under each row is 1.
final class KozmosTableDensityTests: XCTestCase {
    private struct Row: Identifiable {
        let id: Int
        let place: String
    }

    private static let rows = [Row(id: 0, place: "Pharmacy"), Row(id: 1, place: "Lift 4"), Row(id: 2, place: "Gate A12")]

    private typealias Words = KozmosTableRow<KozmosTableCell>

    private func words(_ row: Row) -> Words { KozmosTableRow { KozmosTableCell(row.place) } }
    private func names() -> some View { KozmosTableRow { KozmosTableHeaderCell("Place") } }

    @MainActor private func draw<V: View>(_ table: V) throws -> DrawnPixels {
        try DrawnPixels.draw(table.frame(width: 300).environment(\.colorScheme, .light), scale: 2)
    }

    @MainActor private func height<V: View>(_ table: V) throws -> CGFloat { try draw(table).size.height }

    @MainActor func testACompactRowIs36AndTheRestKeep44() throws {
        for (density, row, selectable, header) in [(KozmosTableDensity.default, 52.0, 52.0, 48.0), (.compact, 36, 44, 44)] {
            let plain = try height(KozmosTable(Self.rows, density: density) { self.words($0) })
            XCTAssertEqual(plain, 3 * (row + 1), accuracy: 0.5, "\(density): rows of words")
            let named = try height(KozmosTable(Self.rows, density: density) { self.words($0) } header: { self.names() })
            XCTAssertEqual(named, 3 * (row + 1) + header + 1, accuracy: 0.5, "\(density): under names")
            let picked = try height(KozmosTable(Self.rows, selection: .constant([1]), density: density) { self.words($0) })
            XCTAssertEqual(picked, 3 * (selectable + 1) + 44 + 1, accuracy: 0.5, "\(density): rows with a checkbox")
            let both = try height(KozmosTable(Self.rows, selection: .constant([1]), density: density) { self.words($0) } header: { self.names() })
            XCTAssertEqual(both, 3 * (selectable + 1) + header + 1, accuracy: 0.5, "\(density): rows with a checkbox under names")
        }
    }

    /// The columns keep their 16 at each side, and the words their size, in
    /// the middle of the row.
    @MainActor func testTheWordsKeepTheirSizeAndTheirSide() throws {
        let ink = DrawnPixels.matches(try DrawnPixels.resolved(KozmosInk.default, in: .light), tolerance: 60)
        func first(_ density: KozmosTableDensity) throws -> CGRect {
            let drawn = try draw(KozmosTable(Self.rows, density: density) { self.words($0) })
            return try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 2, y: 2, width: 296, height: 33), where: ink), "no words")
        }
        let roomy = try first(.default), compact = try first(.compact)
        XCTAssertEqual(compact.minX, roomy.minX, accuracy: 0.5)
        XCTAssertEqual(compact.minX, 16, accuracy: 2)
        XCTAssertEqual(compact.minY, roomy.minY - 8, accuracy: 0.5, "8 above the words, not 16")
        let whole = try draw(KozmosTable([Self.rows[0]], density: .compact) { self.words($0) })
        let place = try XCTUnwrap(whole.boundingBox(in: CGRect(x: 2, y: 2, width: 296, height: 32), where: ink))
        let wide = try draw(KozmosTable([Self.rows[0]]) { self.words($0) })
        let was = try XCTUnwrap(wide.boundingBox(in: CGRect(x: 2, y: 2, width: 296, height: 48), where: ink))
        XCTAssertEqual(place.size, was.size, "the words changed size")
    }

    /// A call written before the option draws what it did, with and without
    /// names or a selection, and a lone trailing block still builds the row.
    @MainActor func testAnOldCallIsUnchanged() throws {
        func same<A: View, B: View>(_ old: A, _ new: B, _ name: String) throws {
            XCTAssertLessThanOrEqual(try XCTUnwrap(try draw(old).largestDifference(from: draw(new)), "\(name): another size"), 1, name)
        }
        try same(KozmosTable(Self.rows) { self.words($0) }, KozmosTable(Self.rows, density: .default) { self.words($0) }, "words")
        try same(KozmosTable(Self.rows, selection: .constant([0])) { self.words($0) },
                 KozmosTable(Self.rows, selection: .constant([0]), density: .default) { self.words($0) }, "selection")
        let tall: CGFloat = try height(KozmosTable(Self.rows) { self.words($0) })
        XCTAssertEqual(tall, 3 * 53, accuracy: 0.5)
        // A row outside a table is a roomy one.
        XCTAssertEqual(try height(words(Self.rows[0])), 52, accuracy: 0.5)
    }

    /// A table in a compact table's cell keeps its own density.
    @MainActor func testATableInACellKeepsItsOwn() throws {
        let inner = KozmosTable(Self.rows) { self.words($0) }
        let outer = KozmosTable([Self.rows[0]], density: .compact) { _ in KozmosTableRow { inner } }
        let tall: CGFloat = try height(outer), rows: CGFloat = 3 * 53
        XCTAssertEqual(tall, rows + 2 * 8 + 1, accuracy: 0.5)
    }
}
