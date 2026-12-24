import XCTest
import SwiftUI
@testable import Kozmos

/// Every icon Kozmos draws is Kozmos's own artwork, the glyph the web draws in
/// the same place (decision 299): the names, held to the paths
/// `@kozmos-ds/icons` draws them with, and the marks parts draw themselves,
/// turned round right to left where the web turns them and not elsewhere,
/// growing with the text they stand beside, and taking no control's name.
/// `pnpm icons:names:check` refuses a system icon in a part's source.
///
/// Drawn without a window by `DrawnPixels`, so most run in `swift test` on a
/// Mac as well as on a simulator.
final class KozmosOwnIconsTests: XCTestCase {
    /// The export the web draws each registry name with, `kozmosIconRegistry`
    /// in packages/icons/src/registry.ts, read from its source as text.
    private static func webExports() throws -> [String: String] {
        let source = try KozmosIconNamesTests.repositoryFile("packages/icons/src/registry.ts")
        let unquoted = CharacterSet(charactersIn: "\" ,")
        let entries = try KozmosIconNamesTests.lines(of: source, from: "export const kozmosIconRegistry", to: "};")
            .compactMap { line -> (String, String)? in
                let parts = line.split(separator: ":", maxSplits: 1)
                guard parts.count == 2 else { return nil }
                let name = parts[0].trimmingCharacters(in: unquoted), exportName = parts[1].trimmingCharacters(in: unquoted)
                guard !name.isEmpty, !exportName.isEmpty, exportName.allSatisfy({ $0.isLetter || $0.isNumber }) else { return nil }
                return (name, exportName)
            }
        return Dictionary(entries, uniquingKeysWith: { first, _ in first })
    }

    private func alike(_ drawn: DrawnPixels, _ other: DrawnPixels) -> Bool {
        (drawn.largestDifference(from: other) ?? .max) <= 1
    }

    /// An outline as the web strokes it: 2 on its 24 grid, round caps and joins.
    @MainActor private func webOutline(_ exportName: String, side: CGFloat) throws -> some View {
        let data = try KozmosIconNamesTests.pointrPathData(exportName)
        let outline = try XCTUnwrap(KozmosPointrGlyph.outline(data.joined(separator: " ")), "\(exportName)'s path data does not parse")
        return outline.stroke(style: StrokeStyle(lineWidth: 2 * side / 24, lineCap: .round, lineJoin: .round))
            .foregroundColor(KozmosInk.default)
            .frame(width: side, height: side)
    }

    /// Every name the web's registry knows is drawn from the web's own paths,
    /// at 16 and at 32, and the same right to left: check, plus, home-line and
    /// the 35 others that were an SF Symbol. The two that are this package's
    /// own artwork, written in relative commands `outline` does not read, are
    /// measured in KozmosIconNamesTests, and the names beyond the registry are
    /// held to their artwork there.
    @MainActor func testEveryRegistryNameIsDrawnFromTheWebsPaths() throws {
        let owned: Set = ["utensils", "accessibility"]
        let names = try KozmosIconNamesTests.webRegistryNames()
        let exports = try Self.webExports()
        XCTAssertGreaterThanOrEqual(names.count, 73, "\(names.count) names were read")
        XCTAssertEqual(Set(names), Set(exports.keys), "the lookup draws other names than the list")
        XCTAssertTrue(owned.isSubset(of: names))
        var wrong: [String] = []
        for name in names where !owned.contains(name) {
            for size in [KozmosIconSize.sm, .xl] {
                let expected = try DrawnPixels.draw(webOutline(XCTUnwrap(exports[name]), side: size.pointSize), scale: 3)
                for direction in [LayoutDirection.leftToRight, .rightToLeft] {
                    let drawn = try DrawnPixels.draw(KozmosIcon(name, size: size).environment(\.layoutDirection, direction), scale: 3)
                    if !alike(drawn, expected) {
                        wrong.append("\(name) at \(Int(size.pointSize))\(direction == .rightToLeft ? ", right to left" : "")")
                    }
                }
            }
        }
        XCTAssertEqual(wrong, [], "\(wrong.count) drawings are not the web's")
    }

    /// A part drawn in a box no wider than its mark needs, so what its mark
    /// drew can be cut out of it: `edge` is where the mark stands.
    @MainActor private func mark(_ part: some View, side: CGFloat, atStart: Bool, _ direction: LayoutDirection) throws -> DrawnPixels {
        let drawn = try DrawnPixels.draw(part.fixedSize().environment(\.layoutDirection, direction), scale: 3)
        let isDrawn: (UInt8, UInt8, UInt8, UInt8) -> Bool = { _, _, _, a in a > 128 }
        let ink = try XCTUnwrap(drawn.boundingBox(where: isDrawn), "nothing was drawn")
        let atLeft = atStart == (direction == .leftToRight)
        // The chevron's line is 6 of 24 wide and starts 9 or so in: everything
        // within a mark's width of the ink's end is the mark.
        let x = atLeft ? ink.minX : ink.maxX - side * 0.4
        return drawn.cropped(to: CGRect(x: x, y: 0, width: side * 0.4, height: drawn.size.height))
    }

    /// Which way a chevron points: the side its point is on, where it is one
    /// dot tall at the middle of its height.
    private func pointsRight(_ chevron: DrawnPixels) throws -> Bool {
        let isDrawn: (UInt8, UInt8, UInt8, UInt8) -> Bool = { _, _, _, a in a > 96 }
        let ink = try XCTUnwrap(chevron.boundingBox(where: isDrawn))
        let middle = CGRect(x: 0, y: ink.midY - 1, width: chevron.size.width, height: 2)
        let point = try XCTUnwrap(chevron.boundingBox(in: middle, where: isDrawn))
        return point.midX > ink.midX
    }

    /// Previous and next point the way the pages run, a breadcrumb the way the
    /// trail does and a closed branch into its row, so each is turned round
    /// right to left, as the web's is.
    @MainActor func testAChevronThatPointsOnIsTurnedRoundRightToLeft() throws {
        let previous = KozmosPaginationPrevious(action: {}), next = KozmosPaginationNext(action: {})
        XCTAssertFalse(try pointsRight(mark(previous, side: 16, atStart: true, .leftToRight)), "previous, left to right")
        XCTAssertTrue(try pointsRight(mark(previous, side: 16, atStart: true, .rightToLeft)), "previous, right to left")
        XCTAssertTrue(try pointsRight(mark(next, side: 16, atStart: false, .leftToRight)), "next, left to right")
        XCTAssertFalse(try pointsRight(mark(next, side: 16, atStart: false, .rightToLeft)), "next, right to left")
    }

    /// A route's wheelchair is a sign, not a direction: the same right to left.
    @MainActor func testTheStepFreeMarkIsNotTurnedRound() throws {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let drawn = try DrawnPixels.draw(KozmosIcon("accessibility", size: .lg).environment(\.layoutDirection, direction), scale: 3)
            let sign = try DrawnPixels.draw(KozmosIcon("accessibility", size: .lg), scale: 3)
            XCTAssertEqual(drawn.largestDifference(from: sign), 0, "\(direction)")
        }
    }
}
