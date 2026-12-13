import XCTest
import SwiftUI
@testable import Kozmos

/// The names `KozmosIcon` draws, held to the web's registry, as Compose's
/// `IconNamesTest` holds Compose's. Until 2026-10-17 SwiftUI drew the
/// question-mark stand-in an unknown name gets for 18 of the 80 names on the
/// Icons page, and nothing for compass-01, whose SF Symbol, `compass`, no iOS
/// has: a chip with `iconName: "phone"` drew a phone on the web and on Android
/// and a question mark on iOS.
///
/// Drawn without a window by `DrawnPixels`, so these run in `swift test` on a
/// Mac as well as on a simulator.
final class KozmosIconNamesTests: XCTestCase {
    /// A file of the repository, found by walking up from this file, as the
    /// wayfinding test finds navigation-glyphs.json.
    static func repositoryFile(_ relative: String) throws -> String {
        var directory = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
        var found: URL?
        while directory.path != "/" {
            let candidate = directory.appendingPathComponent(relative)
            if FileManager.default.fileExists(atPath: candidate.path) {
                found = candidate
                break
            }
            directory.deleteLastPathComponent()
        }
        let file = try XCTUnwrap(found, "no \(relative) above \(#filePath)")
        return try String(contentsOf: file, encoding: .utf8)
    }

    /// The lines of a TypeScript source between two markers, each without
    /// its line comment.
    static func lines(of source: String, from start: String, to end: String) throws -> [String] {
        let after = try XCTUnwrap(source.range(of: start), "no \(start) in the source")
        let before = try XCTUnwrap(source.range(of: end, range: after.upperBound..<source.endIndex),
                                   "no \(end) after \(start)")
        return source[after.upperBound..<before.lowerBound]
            .split(separator: "\n")
            .map { $0.components(separatedBy: "//")[0] }
    }

    /// The names the web's registry knows: `kozmosIconNames` in
    /// packages/icons/src/registry.ts, read from its source as text.
    static func webRegistryNames() throws -> [String] {
        let source = try repositoryFile("packages/icons/src/registry.ts")
        return try lines(of: source, from: "export const kozmosIconNames = [", to: "] as const;")
            // Between the quotes: every other piece, from the second.
            .flatMap { $0.components(separatedBy: "\"").enumerated().filter { $0.offset % 2 == 1 }.map(\.element) }
    }

    /// The aliases the web's registry accepts, `kozmosIconAliases`, each with
    /// the name it stands for.
    static func webRegistryAliases() throws -> [(alias: String, name: String)] {
        let source = try repositoryFile("packages/icons/src/registry.ts")
        let unquoted = CharacterSet(charactersIn: "\" ,")
        return try lines(of: source, from: "export const kozmosIconAliases = {", to: "} as const")
            .compactMap { line in
                let parts = line.split(separator: ":", maxSplits: 1)
                guard parts.count == 2 else { return nil }
                return (parts[0].trimmingCharacters(in: unquoted), parts[1].trimmingCharacters(in: unquoted))
            }
    }

    /// Two drawings alike to within a level, as two renders of one view are.
    private func alike(_ drawn: DrawnPixels, _ other: DrawnPixels) -> Bool {
        (drawn.largestDifference(from: other) ?? .max) <= 1
    }

    /// Every name the web's registry knows draws, and every wayfinding
    /// glyph's: the Icons page's 80 `Icon / *` components, none of them the
    /// stand-in and none blank (an SF Symbol name the system does not have
    /// draws nothing). A name added to the web registry without SwiftUI
    /// artwork fails here, as it fails Compose's IconNamesTest.
    @MainActor func testEveryNameTheWebRegistryKnowsSwiftUIDraws() throws {
        let names = try Self.webRegistryNames()
        XCTAssertEqual(names.count, Set(names).count, "the web registry's names are not unique")
        XCTAssertGreaterThanOrEqual(names.count, 57, "the web registry lists \(names.count) names; the list was not read")
        let wayfinding = try KozmosIconTests.wayfindingGlyphs().map { KozmosIconTests.iconName($0.name) }
        let all = names + wayfinding
        XCTAssertEqual(all.count, Set(all).count, "a wayfinding glyph has a registry name")
        XCTAssertGreaterThanOrEqual(all.count, 80, "the Icons page draws 80 names; \(all.count) were read")

        let standIn = try DrawnPixels.draw(KozmosIcon("no-such-kozmos-name", size: .xl), scale: 3)
        XCTAssertNotNil(standIn.boundingBox(where: { _, _, _, a in a > 128 }), "the stand-in draws nothing to tell a name from")
        var standIns: [String] = []
        var blanks: [String] = []
        for name in all {
            let drawn = try DrawnPixels.draw(KozmosIcon(name, size: .xl), scale: 3)
            if alike(drawn, standIn) {
                standIns.append(name)
            } else if drawn.boundingBox(where: { _, _, _, a in a > 128 }) == nil {
                blanks.append(name)
            }
        }
        XCTAssertTrue(standIns.isEmpty, "SwiftUI draws the stand-in for \(standIns.count) of the \(all.count) names: \(standIns)")
        XCTAssertTrue(blanks.isEmpty, "SwiftUI draws nothing for \(blanks.count) of the \(all.count) names: \(blanks)")
    }

    /// Every alias the web's registry accepts draws the name it stands for,
    /// close as x-close and notifications as bell-01, and stands for a name
    /// the registry knows.
    @MainActor func testEveryAliasTheWebRegistryAcceptsDrawsItsName() throws {
        let names = Set(try Self.webRegistryNames() + Self.webNamesBeyondTheLibrary())
        let aliases = try Self.webRegistryAliases()
        // 55 since the aliases x and delete went (decision 253).
        XCTAssertGreaterThanOrEqual(aliases.count, 55, "the web registry lists \(aliases.count) aliases; the list was not read")
        for (alias, name) in aliases {
            XCTAssertTrue(names.contains(name), "\(alias) stands for \(name), which the registry does not know")
            let drawn = try DrawnPixels.draw(KozmosIcon(alias, size: .xl), scale: 3)
            let expected = try DrawnPixels.draw(KozmosIcon(name, size: .xl), scale: 3)
            XCTAssertTrue(alike(drawn, expected), "\(alias) does not draw \(name)")
        }
    }

    /// The names the web draws beyond its curated library:
    /// `kozmosIconNamesBeyondTheLibrary` in packages/icons/src/registry.ts,
    /// read from its source as text.
    static func webNamesBeyondTheLibrary() throws -> [String] {
        let source = try repositoryFile("packages/icons/src/registry.ts")
        return try lines(of: source, from: "export const kozmosIconNamesBeyondTheLibrary = [", to: "] as const;")
            .flatMap { $0.components(separatedBy: "\"").enumerated().filter { $0.offset % 2 == 1 }.map(\.element) }
    }

    /// The export the web draws each of those names with,
    /// `kozmosIconsBeyondTheLibrary`, read the same way.
    static func webExportsBeyondTheLibrary() throws -> [String: String] {
        let source = try repositoryFile("packages/icons/src/registry.ts")
        let unquoted = CharacterSet(charactersIn: "\" ,")
        let entries = try lines(of: source, from: "const kozmosIconsBeyondTheLibrary", to: "};")
            .compactMap { line -> (String, String)? in
                let parts = line.split(separator: ":", maxSplits: 1)
                guard parts.count == 2 else { return nil }
                let name = parts[0].trimmingCharacters(in: unquoted)
                let exportName = parts[1].trimmingCharacters(in: unquoted)
                guard !name.isEmpty, exportName.allSatisfy({ $0.isLetter || $0.isNumber }) else { return nil }
                return (name, exportName)
            }
        return Dictionary(entries, uniquingKeysWith: { first, _ in first })
    }

    /// GAP-179: every name the web draws beyond its curated library, SwiftUI
    /// draws with the artwork the web draws it with, held to one list,
    /// `kozmosIconNamesBeyondTheLibrary`: a wayfinding glyph as the artwork
    /// navigation-glyphs.json gives the web's export, filled; a solid mark
    /// (GAP-181's walking figure) as owned/icons.ts draws it, fitted to the
    /// grid and filled; and a Pointr outline as the export's own path, stroked
    /// 2 on the grid. A name renamed or dropped on either side fails here, as
    /// it fails Compose's IconNamesTest.
    @MainActor func testEveryNameTheWebDrawsBeyondItsLibrarySwiftUIDraws() throws {
        let names = try Self.webNamesBeyondTheLibrary()
        let exports = try Self.webExportsBeyondTheLibrary()
        XCTAssertGreaterThanOrEqual(names.count, 29, "the web lists \(names.count) names beyond its library; the list was not read")
        XCTAssertEqual(names.count, Set(names).count, "the web's names beyond its library are not unique")
        XCTAssertEqual(Set(names), Set(exports.keys), "the web draws other names than it lists")
        let registry = Set(try Self.webRegistryNames())
        XCTAssertEqual(names.filter(registry.contains), [], "a name beyond the library is in kozmosIconNames")

        let kinds = Dictionary(uniqueKeysWithValues: try KozmosIconTests.wayfindingGlyphs().map { ($0.name, $0.kind) })
        let standIn = try DrawnPixels.draw(KozmosIcon("no-such-kozmos-name", size: .xl), scale: 3)
        let side = KozmosIconSize.xl.pointSize
        var wrong: [String] = []
        for name in names {
            let exportName = try XCTUnwrap(exports[name], "the web draws \(name) with nothing")
            let artwork: AnyView
            if let kind = kinds[exportName] {
                let path = try XCTUnwrap(KozmosNavigationGlyphPaths.path(kind), "no artwork for \(kind)")
                artwork = AnyView(ExpressArtwork(path: path).fill())
            } else if let solid = try Self.ownedSolidGlyph(exportName) {
                artwork = AnyView(solid.painted(size: side))
            } else {
                let data = try Self.pointrPathData(exportName)
                let outline = try XCTUnwrap(KozmosPointrGlyph.outline(data.joined(separator: " ")),
                                            "\(exportName)'s path data does not parse")
                artwork = AnyView(outline.stroke(style: StrokeStyle(lineWidth: 2 * side / 24, lineCap: .round, lineJoin: .round)))
            }
            let expected = try DrawnPixels.draw(
                artwork.foregroundColor(KozmosColors.primitivesColorsForeground100).frame(width: side, height: side), scale: 3)
            let drawn = try DrawnPixels.draw(KozmosIcon(name, size: .xl), scale: 3)
            if alike(drawn, standIn) || !alike(drawn, expected) {
                wrong.append("\(name) (not \(exportName))")
            }
        }
        XCTAssertTrue(wrong.isEmpty,
                      "SwiftUI does not draw \(wrong.count) of the web's \(names.count) names beyond its library as the web does: \(wrong)")
    }

    /// A solid mark `@kozmos-ds/icons` declares in
    /// packages/icons/src/owned/icons.ts (`createTaxonomyIcon`), read from its
    /// source as text: its one path, on its own squared viewBox fitted to the
    /// 24 grid, filled. Nil when the export is not declared there.
    static func ownedSolidGlyph(_ exportName: String) throws -> KozmosPointrGlyph? {
        let source = try repositoryFile("packages/icons/src/owned/icons.ts")
        guard let declaration = source.range(of: "export const \(exportName) = ") else { return nil }
        let end = source.range(of: "\nexport const ", range: declaration.upperBound..<source.endIndex)?.lowerBound
            ?? source.endIndex
        let block = String(source[declaration.upperBound..<end])
        XCTAssertTrue(block.hasPrefix("/* @__PURE__ */ createTaxonomyIcon("), "\(exportName) is not a solid mark")
        XCTAssertEqual(block.components(separatedBy: "d: \"").count - 1, 1, "\(exportName) is not one path")
        // The export's name, then the viewBox, then its path's d.
        let quoted = block.components(separatedBy: "\"")
        guard quoted.count > 5 else { return nil }
        let viewBox = quoted[3].split(separator: " ").compactMap { Double($0) }
        XCTAssertEqual(viewBox.count, 4, "\(exportName)'s viewBox does not parse")
        guard viewBox.count == 4, viewBox[2] > 0, viewBox[2] == viewBox[3] else { return nil }
        let path = try XCTUnwrap(KozmosPointrGlyph.outline(quoted[5])?.canonicalPath,
                                 "\(exportName)'s path data does not parse")
        let fitted = path.applying(CGAffineTransform(translationX: -viewBox[0], y: -viewBox[1])
            .concatenating(CGAffineTransform(scaleX: 24 / viewBox[2], y: 24 / viewBox[3])))
        return KozmosPointrGlyph(runs: [], canonicalPath: fitted, isFilled: true)
    }

    /// The path data `@kozmos-ds/icons` draws an export with, read from
    /// packages/icons/src/pointr/icons.generated.ts as text: each `d`.
    static func pointrPathData(_ exportName: String) throws -> [String] {
        let source = try repositoryFile("packages/icons/src/pointr/icons.generated.ts")
        let start = try XCTUnwrap(source.range(of: "export const \(exportName) = "),
                                  "no \(exportName) in icons.generated.ts")
        let end = source.range(of: "\nexport const ", range: start.upperBound..<source.endIndex)?.lowerBound
            ?? source.endIndex
        let block = source[start.upperBound..<end]
        XCTAssertTrue(block.contains("createPointrIcon("), "\(exportName) is not a Pointr outline")
        return block.components(separatedBy: "d: \"").dropFirst().map { String($0.prefix { $0 != "\"" }) }
    }

    /// The names SwiftUI lacked until 2026-10-17, the 18 Compose lacked until
    /// 2026-10-07 and compass-01, are Pointr's own outlines, generated from
    /// packages/icons by scripts/generate-native-icons.mjs: the paths React
    /// draws, read here from their source, stroked 2 on the 24 grid with round
    /// caps and joins at any size, in the icon's colour, never mirrored, and
    /// never an SF Symbol near-miss.
    @MainActor func testTheNamesSwiftUILackedArePointrsOutlines() throws {
        let pointr = [
            "arrow-down": "ArrowDown", "arrow-up": "ArrowUp", "bookmark": "Bookmark",
            "calendar-check-01": "CalendarCheck01", "clock-plus": "ClockPlus", "eye": "Eye",
            "feather": "Feather", "flip-backward": "FlipBackward", "globe-02": "Globe02",
            "heart": "Heart", "layout-alt-02": "LayoutAlt02", "loading-01": "Loading01",
            "mail-01": "Mail01", "phone": "Phone", "share-01": "Share01",
            "shopping-bag-02": "ShoppingBag02", "stars-01": "Stars01", "switch-vertical-01": "SwitchVertical01",
            "compass-01": "Compass01",
        ]
        XCTAssertEqual(pointr.count, 19)
        for (name, exportName) in pointr.sorted(by: { $0.key < $1.key }) {
            XCTAssertNotNil(KozmosPointrGlyph.named(name), "\(name) is not drawn from Pointr's outline")
            let data = try Self.pointrPathData(exportName)
            XCTAssertFalse(data.isEmpty, "\(exportName) has no path")
            let outline = try XCTUnwrap(KozmosPointrGlyph.outline(data.joined(separator: " ")),
                                        "\(exportName)'s path data does not parse")
            for size in [KozmosIconSize.sm, .xl] {
                let side = size.pointSize
                let expected = try DrawnPixels.draw(
                    outline.stroke(style: StrokeStyle(lineWidth: 2 * side / 24, lineCap: .round, lineJoin: .round))
                        .foregroundColor(KozmosColors.primitivesColorsForeground100)
                        .frame(width: side, height: side), scale: 3)
                let drawn = try DrawnPixels.draw(KozmosIcon(name, size: size), scale: 3)
                XCTAssertTrue(alike(drawn, expected), "\(name) at \(side) is not Pointr's \(exportName), stroked 2 on the grid")
                let rtl = try DrawnPixels.draw(KozmosIcon(name, size: size).environment(\.layoutDirection, .rightToLeft), scale: 3)
                XCTAssertEqual(drawn.largestDifference(from: rtl), 0, "\(name) mirrors right to left")
            }
            let danger = try DrawnPixels.draw(KozmosIcon(name, size: .xl, color: .destructive), scale: 3)
            let red = try DrawnPixels.resolved(KozmosColors.primitivesColorsEmotionalDanger600, in: .light)
            XCTAssertNotNil(danger.boundingBox(where: DrawnPixels.matches(red, tolerance: 12)),
                            "\(name) is not drawn in the icon's colour")
        }
    }

    /// GAP-105: the venue set's outlines are the paths React draws, generated
    /// from packages/icons by scripts/generate-native-icons.mjs, stroked 2 on
    /// the 24 grid, in the icon's colour, never mirrored, and never an SF
    /// Symbol near-miss. Each of the set's 15 names, 13 here and the two that
    /// are this package's own below, is drawn from the web's artwork.
    @MainActor func testTheVenueSetDrawsTheWebsOutlinesByName() throws {
        let pointr = [
            "battery-charging-01": "BatteryCharging01", "beaker-01": "Beaker01", "clapperboard": "Clapperboard",
            "credit-card-01": "CreditCard01", "droplets-01": "Droplets01", "graduation-hat-01": "GraduationHat01",
            "luggage-01": "Luggage01", "medical-cross": "MedicalCross", "package": "Package",
            "passport": "Passport", "plane": "Plane", "scissors-01": "Scissors01", "ticket-01": "Ticket01",
        ]
        XCTAssertEqual(pointr.count, 13)
        let registry = Set(try Self.webRegistryNames())
        for (name, exportName) in pointr.sorted(by: { $0.key < $1.key }) {
            XCTAssertTrue(registry.contains(name), "\(name) is not a name the web's registry knows")
            let data = try Self.pointrPathData(exportName)
            XCTAssertFalse(data.isEmpty, "\(exportName) has no path")
            let outline = try XCTUnwrap(KozmosPointrGlyph.outline(data.joined(separator: " ")),
                                        "\(exportName)'s path data does not parse")
            let side = KozmosIconSize.xl.pointSize
            let expected = try DrawnPixels.draw(
                outline.stroke(style: StrokeStyle(lineWidth: 2 * side / 24, lineCap: .round, lineJoin: .round))
                    .foregroundColor(KozmosColors.primitivesColorsForeground100)
                    .frame(width: side, height: side), scale: 3)
            let drawn = try DrawnPixels.draw(KozmosIcon(name, size: .xl), scale: 3)
            XCTAssertTrue(alike(drawn, expected), "\(name) is not Pointr's \(exportName), stroked 2 on the grid")
            let rtl = try DrawnPixels.draw(KozmosIcon(name, size: .xl).environment(\.layoutDirection, .rightToLeft), scale: 3)
            XCTAssertEqual(drawn.largestDifference(from: rtl), 0, "\(name) mirrors right to left")
        }
    }

    /// GAP-105: `utensils` and `accessibility` are this package's own artwork,
    /// which the Pointr library has no outline for. Written with relative
    /// commands and arcs on the web; the generator hands SwiftUI the same
    /// shapes in the absolute commands its reader takes, so each must parse
    /// and draw. `utensils` is an outline on the 24 grid, 2 to 22 tall as its
    /// paths are; `accessibility` is solid, its viewBox squaring the mark so
    /// that the longer side spans 20 of 24, as owned/icons.ts measures. Neither
    /// mirrors, and each takes the icon's colour.
    @MainActor func testTheVenueSetsOwnArtworkDrawsByName() throws {
        for name in ["utensils", "accessibility"] {
            XCTAssertTrue(try Self.webRegistryNames().contains(name), "\(name) is not a name the web's registry knows")
            XCTAssertNotNil(KozmosPointrGlyph.named(name), "\(name) is not drawn from the web's artwork")
            let drawn = try DrawnPixels.draw(KozmosIcon(name, size: .xl), scale: 3)
            let rtl = try DrawnPixels.draw(KozmosIcon(name, size: .xl).environment(\.layoutDirection, .rightToLeft), scale: 3)
            XCTAssertEqual(drawn.largestDifference(from: rtl), 0, "\(name) mirrors right to left")
            let danger = try DrawnPixels.draw(KozmosIcon(name, size: .xl, color: .destructive), scale: 3)
            let red = try DrawnPixels.resolved(KozmosColors.primitivesColorsEmotionalDanger600, in: .light)
            XCTAssertNotNil(danger.boundingBox(where: DrawnPixels.matches(red, tolerance: 12)), "\(name) is not drawn in the icon's colour")
        }
        XCTAssertEqual(KozmosPointrIconPaths.data("utensils")?.count, 3, "utensils is not the web's three paths")
        XCTAssertNil(KozmosPointrIconPaths.symbol("utensils"), "utensils is an outline, not a solid mark")
        let accessibility = try XCTUnwrap(KozmosPointrIconPaths.symbol("accessibility"))
        XCTAssertEqual(accessibility.paths.count, 3, "accessibility is not the web's three paths")
        XCTAssertEqual(accessibility.side, 776.13, accuracy: 0.001, "accessibility is not on the web's squared viewBox")

        let unit: CGFloat = 32.0 / 24.0
        let utensils = try XCTUnwrap(DrawnPixels.draw(KozmosIcon("utensils", size: .xl), scale: 3).boundingBox { _, _, _, a in a > 128 })
        // Its paths run 2 to 22 on the grid and a round cap adds 1 at each end.
        XCTAssertEqual(utensils.height, 22 * unit, accuracy: 1.5, "utensils spans \(utensils) of 32")
        let mark = try XCTUnwrap(DrawnPixels.draw(KozmosIcon("accessibility", size: .xl), scale: 3).boundingBox { _, _, _, a in a > 128 })
        XCTAssertEqual(max(mark.width, mark.height), 20 * unit, accuracy: 1.5, "accessibility spans \(mark) of 32")
    }

    /// GAP-181: the map control's layers glyph and the status pill's walking
    /// figure, which React draws with `LayersThree01` and `Walking` from
    /// @kozmos-ds/icons, are drawn by name. `layers-three-01` is Pointr's
    /// outline, stroked 2 on the 24 grid; `walking` is the SDK's figure, solid,
    /// its own squared viewBox fitted to the icon's box. Neither mirrors, and
    /// each takes the icon's colour. SwiftUI drew the stand-in for both.
    @MainActor func testTheLayersAndWalkingGlyphsAreDrawnByName() throws {
        let layersData = try Self.pointrPathData("LayersThree01")
        let layers = try XCTUnwrap(KozmosPointrGlyph.outline(layersData.joined(separator: " ")))
        let walkingSource = try Self.repositoryFile("packages/icons/src/owned/icons.ts")
        let walkingDeclaration = try XCTUnwrap(walkingSource.range(of: "export const Walking = "))
        let walkingRest = String(walkingSource[walkingDeclaration.upperBound...])
        let quoted = walkingRest.components(separatedBy: "\"")
        // "Walking", then the viewBox, then each path's d.
        let viewBox = quoted[3].split(separator: " ").compactMap { Double($0) }
        XCTAssertEqual(viewBox.count, 4)
        let walkingData = quoted[5]
        let walkingPath = try XCTUnwrap(KozmosPointrGlyph.outline(walkingData)?.canonicalPath)
        let fitted = walkingPath.applying(CGAffineTransform(translationX: -viewBox[0], y: -viewBox[1])
            .concatenating(CGAffineTransform(scaleX: 24 / viewBox[2], y: 24 / viewBox[3])))
        let walking = KozmosPointrGlyph(runs: [], canonicalPath: fitted, isFilled: true)

        // The figure's own viewBox squares its bounding box so that its longer
        // side spans 20 of 24, the live area (owned/icons.ts): measured, not
        // only drawn the way the test reads it.
        let figure = try XCTUnwrap(DrawnPixels.draw(KozmosIcon("walking", size: .xl), scale: 3).boundingBox { _, _, _, a in a > 128 })
        XCTAssertEqual(max(figure.width, figure.height), 20 * 32 / 24, accuracy: 1, "walking spans \(figure) of 32")

        for (name, glyph) in [("layers-three-01", layers), ("walking", walking)] {
            XCTAssertTrue(KozmosIcon.drawsArtwork(for: name), "\(name) draws the stand-in")
            for size in [KozmosIconSize.sm, .xl] {
                let side = size.pointSize
                let expected = try DrawnPixels.draw(
                    glyph.painted(size: side)
                        .foregroundColor(KozmosColors.primitivesColorsForeground100)
                        .frame(width: side, height: side), scale: 3)
                let drawn = try DrawnPixels.draw(KozmosIcon(name, size: size), scale: 3)
                XCTAssertTrue(alike(drawn, expected), "\(name) at \(side) is not the web's artwork")
                let rtl = try DrawnPixels.draw(KozmosIcon(name, size: size).environment(\.layoutDirection, .rightToLeft), scale: 3)
                XCTAssertEqual(drawn.largestDifference(from: rtl), 0, "\(name) mirrors right to left")
            }
            let danger = try DrawnPixels.draw(KozmosIcon(name, size: .xl, color: .destructive), scale: 3)
            let red = try DrawnPixels.resolved(KozmosColors.primitivesColorsEmotionalDanger600, in: .light)
            XCTAssertNotNil(danger.boundingBox(where: DrawnPixels.matches(red, tolerance: 12)), "\(name) is not drawn in the icon's colour")
        }
    }

    /// An outline's line is 2 × size / 24 across, measured: arrow-down's
    /// shaft, M12 5V19, at y = 8 on the grid, clear of its head.
    @MainActor func testArrowDownIsStrokedAtTwoOnTheGridAtAnySize() throws {
        for size in [KozmosIconSize.sm, .xl] {
            let side = size.pointSize
            let drawn = try DrawnPixels.draw(KozmosIcon("arrow-down", size: size), scale: 3)
            let row = CGRect(x: 10 * side / 24, y: 8 * side / 24, width: 4 * side / 24, height: 1 / drawn.scale)
            let shaft = try XCTUnwrap(drawn.boundingBox(in: row, where: { _, _, _, a in a > 128 }), "no shaft at \(side)")
            XCTAssertEqual(shaft.width, 2 * side / 24, accuracy: 0.5, "the shaft is \(shaft.width) across at \(side)")
            XCTAssertEqual(shaft.midX, 12 * side / 24, accuracy: 0.5, "the shaft is off x = 12 at \(side)")
        }
    }
}
