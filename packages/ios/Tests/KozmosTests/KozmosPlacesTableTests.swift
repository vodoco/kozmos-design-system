#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// How places and the map look, held to the one table the web, iPhone and
/// Android share: `scripts/component-looks/places.json`.
///
/// `KozmosLooksTableTestCase` draws each part and reads its colours, its type
/// and its mark. The table's `measures`, how far one thing stands from another,
/// are read here from the drawing; the map shell's, and a card's and a route's
/// in its panel, by `KozmosPlacesInPanelTests`. A new row or a new measure
/// fails until it is read or named.
final class KozmosPlacesTableTests: KozmosLooksTableTestCase {
    override class var file: String { "places.json" }
    override class var notDrawn: [String: String] { reasons }
    private static let reasons: [String: String] = {
        var why: [String: String] = [:]
        func name(_ rows: [String], _ reason: String) { for row in rows { why[row] = reason } }

        name(["width", "height", "corner"].map { "FloorSelector level / rest / \($0)" }, "a level at rest has no fill: testAFloorListIsTheTables reads it")
        name(["FloorSelector count / chosen"], "its white runs into the list's at the level's corner: testALevelsCountStandsInItsCorner reads it")
        name(["rest", "chosen", "disabled"].map { "FloorSelector column level / \($0)" }, "it opens in a window only: KozmosPlacesInPanelTests.testALevelColumnIsTheTables")
        name(["BrowseCategoriesPanel header / rest"], "it has no ground of its own: testTheBrowseHeaderIsTheTables reads it")
        name(["MapInfoPanel question / open / edge"], "one line under the answer: testMapInformationStandsAsTheTableSays reads it")
        name(["width", "height", "corner"].map { "MapInfoPanel close / rest / \($0)" }, "a ghost has nothing behind its cross: testMapInformationStandsAsTheTableSays reads where the cross is")
        name(["POIResultCard / older look, chosen / edge"], "its second line, inside, is the same colour: testAResultsPartsStandAsTheTableSays reads both")
        name(["width", "height", "corner"].map { "SaveLocationCard disc / rest / \($0)" }, "it is its card's own white: testASavedPlaceStandsAsTheTableSays reads its ring")
        name(["POIResultList empty / rest / corner"], "its dashed line has a gap there: testAListOfResultsIsTheTables reads its fill's")
        name(["MapOverlay / rest"], "it draws nothing: testAnOverlayIsSixteenFromTheMap reads it")
        name(["MapControlsGroup / rest", "MapControlsGroup / with a labelled control"], "testEveryMapControlEndsAtTheGroupsEnd reads them")
        name(["LocationPin place / rest"], "testAPlacesMarkIsTheTables reads it")
        name(["POIDetailPanel summary / rest", "POIDetailPanel summary / last"], "it is on its card's ground: testAPlacesFactsAreTheTables reads them")
        name(["under a message", "under a restriction", "under pictures"].map { "POIDetailPanel foot / \($0)" }, "it is the room under them: testACardLeavesSixteenUnderWhateverIsLast reads it")
        name(["MapInfoPanel credit / rest"], "testMapCreditsStandEightApart reads it")
        name(["height", "corner"].map { "POIDetailPanel message / error / \($0)" }, "words alone: testAPlaceCardsPartsStandAsTheTableSays reads where they are")
        name(["POIDetailPanel Read more / rest / height"], "a link has no fill: testReadMoreStartsWithItsText reads its target")
        name(["POIResultList / rest"], "testAListOfResultsIsTheTables reads it")
        name(["MapStatusPill / progress / markSize"], "a spinner turns: its colour is read, not its size")
        name(["UserLocationMarker / on another level"], "SwiftUI's marker has no look for another level (GAP-468)")
        name(["AdaptiveMapShell sheet / rest", "AdaptiveMapShell sheet / at its tallest", "AdaptiveMapShell sheet / with a place", "AdaptiveMapShell side panel / rest", "AdaptiveMapShell top bar / rest",
              "POIDetailPanel quick action / in a sheet", "POIDetailPanel quick action / in a side panel",
              "RouteSetupPanel close / in a sheet", "RouteSetupPanel close / in a side panel", "RouteSummary End / in a sheet", "RouteSummary End / in a side panel"],
             "KozmosPlacesInPanelTests draws the shell")
        return why
    }()

    @MainActor func testTilesFieldsAndFloorsAreTheTables() async throws { try await check(Self.browse) }
    @MainActor func testPinsAndMapPartsAreTheTables() async throws { try await check(Self.map) }
    @MainActor func testPlaceCardsAreTheTables() async throws { try await check(Self.cards) }
    @MainActor func testResultsAreTheTables() async throws { try await check(Self.results) }

    @MainActor static var all: [Drawing] { browse + map + cards + results }

    @MainActor func testEveryRowIsDrawnOrNamed() throws {
        try accountForEveryRow(Self.all, atLeast: 110)
        let named = try Set(Self.table().values.flatMap { $0.values.flatMap { ($0.measures ?? [:]).keys } })
        XCTAssertEqual(named.subtracting(Self.readHere).subtracting(["overLogo", "taller"]).sorted(), [], "distances nothing here reads")
    }

    /// The words' size and weight are read above; their lines are read where
    /// they wrap, by `KozmosTextTableTests`, from the text table.
    @MainActor func testTheTypesAreTheTextTables() throws {
        let text = try KozmosTextTableTests.table()
        let rows = [("CategoryTile", "CategoryTile", "label"), ("CategoryField", "CategoryField", "label"), ("ClientAppBanner", "ClientAppBanner", "name"),
                    ("FloorSelector level", "FloorSelector", "level"), ("FloorSelector tile", "FloorSelector", "marker"), ("FloorSelector count", "FloorSelector", "count"), ("LanguageSwitcher", "LanguageSwitcher", "language"),
                    ("LocationPin", "LocationPin", "number"), ("LocationPin name", "LocationPin", "name"), ("MapAttribution credit", "MapAttribution", "credit"),
                    ("MapAttribution linked credit", "MapAttribution", "linked credit"), ("MapInfoPanel", "MapInfoPanel", "title"), ("MapInfoPanel heading", "MapInfoPanel", "heading"),
                    ("MapInfoPanel link", "MapInfoPanel", "link"), ("MapStatusPill", "MapStatusPill", "words"), ("MetaStrip", "MetaStrip", "value"),
                    ("POICard", "POICard", "title"), ("POICard subtitle", "POICard", "location"), ("POIDetailPanel", "POIDetailPanel", "name"),
                    ("POIDetailPanel level", "POIDetailPanel", "location"), ("POIDetailPanel availability", "POIDetailPanel", "status"), ("POIDetailPanel Go", "POIDetailPanel", "main action"),
                    ("POIDetailPanel action", "POIDetailPanel", "action"), ("POIDetailPanel section", "POIDetailPanel", "heading"), ("POIDetailPanel chip", "POIDetailPanel", "chip"),
                    ("POIResultCard", "POIResultCard", "name"), ("POIResultCard category", "POIResultCard", "category"), ("POIResultCard place", "POIResultCard", "location"),
                    ("POIResultCard status", "POIResultCard", "status"), ("SaveLocationCard", "SaveLocationCard", "title")]
        for (part, of, piece) in rows {
            for (state, row) in try XCTUnwrap(Self.table()[part], part) {
                guard let type = row.type, case .points(let size) = type.size, case .points(let line)? = type.line else { continue }
                let want = try XCTUnwrap(text[of]?[piece], "\(of) / \(piece)")
                XCTAssertEqual(size, want.size, "\(part) / \(state): size")
                XCTAssertEqual(line, want.line, "\(part) / \(state): line")
                XCTAssertEqual(type.weight, want.weight, "\(part) / \(state): weight")
            }
        }
    }

    // MARK: Reading

    private static let readHere: Set = [
        "across", "apart", "between", "bottom", "edgeInside", "end", "gap", "icon", "iconToWords", "image", "inset", "label", "level", "lines", "markToWords",
        "moved", "offEnd", "outline", "over", "parts", "past", "ring", "rows", "side", "start", "toActions", "toName", "top", "under",
    ]

    /// What the table says of a part, in points.
    private func measure(_ name: String, _ part: String, _ state: String = "rest") throws -> CGFloat {
        XCTAssertTrue(Self.readHere.contains(name), "\(name) is not in the list above")
        return try XCTUnwrap(Self.table()[part]?[state]?.measures?[name], "\(part) / \(state) says no \(name)")
    }

    private typealias Match = (UInt8, UInt8, UInt8, UInt8) -> Bool
    private static let subtle = "semantics-border-subtle", ground = "primitives-colors-background-0"

    @MainActor private func scene(_ view: some View, width: CGFloat, height: CGFloat, scheme: ColorScheme = .light,
                                  direction: LayoutDirection = .leftToRight, page: Color = KozmosColors.primitivesColorsBackground0) async throws -> PlaceScene {
        try await PlaceScene.draw(view, width: width, height: height, scheme: scheme, direction: direction, page: page)
    }

    // MARK: Browsing

    private static let floors = ["2", "1", "0"].map { KozmosFloorPresentation(id: $0, label: "Level \($0)", shortLabel: $0) }
    /// The same levels, with four results on the second.
    private static let counted = floors.map { KozmosFloorPresentation(id: $0.id, label: $0.label, shortLabel: $0.shortLabel, resultCount: $0.id == "1" ? 4 : nil) }
    private static let someClosed = [
        KozmosFloorPresentation(id: "2", label: "Level 2", shortLabel: "2"), KozmosFloorPresentation(id: "1", label: "Level 1", shortLabel: "1", disabled: true),
        KozmosFloorPresentation(id: "0", label: "Level 0", shortLabel: "0", disabled: true),
    ]
    private static let onTheme = "components-primary-buttons-themed-button-foreground-content-idle"
    private static let theme500 = "primitives-colors-theme-500", theme600 = "primitives-colors-theme-600"
    private static let ink = "primitives-colors-foreground-0", muted = "primitives-colors-foreground-400"
    private static let grey = "semantics-disabled-foreground", greyFill = "semantics-disabled-fill"

    private static func tile(_ chosen: Bool, count: Int? = nil) -> some View {
        KozmosCategoryTile(category: .init(id: "a", label: "Cafes", iconName: nil, selected: chosen, disabled: false, resultCount: count), onSelect: { _ in }) {
            KozmosPartMark("home-line", size: 24)
        }
    }

    @MainActor private static var browse: [Drawing] {
        let house = AnyView(KozmosPartMark("home-line", size: 24))
        var all: [Drawing] = []
        for (state, chosen) in [("rest", false), ("chosen", true)] {
            all.append(draw("CategoryTile", state, width: 72, height: 140, within: CGRect(x: 0, y: 0, width: 72, height: 72), on: chosen ? ground : nil, words: .below,
                            said: "Cafes", glyph: house, markIn: CGRect(x: 16, y: 16, width: 40, height: 40)) { tile(chosen) })
        }
        all.append(draw("CategoryTile count", "rest", width: 80, height: 100, within: CGRect(x: 50, y: 0, width: 30, height: 26), said: "3") { tile(false, count: 3).padding(.top, 4).frame(width: 72) })
        let field = { (count: Int?) in KozmosCategoryField(label: "Cafes", count: count, onClear: {}) { KozmosPartMark("home-line", size: 28) } }
        all.append(draw("CategoryField", "rest", width: 300, height: 80, on: ground, also: [muted, theme600], said: "Cafes", glyph: AnyView(KozmosPartMark("home-line", size: 28)),
                        markIn: CGRect(x: 6, y: 6, width: 38, height: 36)) { field(nil) })
        all.append(draw("CategoryField count", "rest", width: 300, height: 80, within: CGRect(x: 60, y: 6, width: 180, height: 36), on: ground, said: "12") { field(12) })
        all.append(draw("ClientAppBanner", "rest", width: 340, height: 200, also: [muted, subtle, theme500, onTheme, "primitives-colors-background-100", theme600],
                        skip: CGRect(x: 16, y: 16, width: 50, height: 50), said: "Northfield") {
            KozmosClientAppBanner(appName: "Northfield", actionLabel: "Open", onAction: {})
        })

        for (state, variant) in [("vertical", KozmosFloorSelectorVariant.verticalList), ("horizontal", .horizontalList)] {
            all.append(draw("FloorSelector list", state, width: 180, height: 200, also: [ink, theme500, onTheme]) {
                KozmosFloorSelector(floors: floors, selectedFloor: .constant("1"), variant: variant)
            })
        }
        // The second and the third level of a list: 44 each, 4 apart, 5 in.
        func level(_ index: Int) -> CGRect { CGRect(x: 3, y: 3 + CGFloat(index) * 48, width: 48, height: 48) }
        all.append(draw("FloorSelector level", "rest", width: 54, height: 200, within: level(2).insetBy(dx: 2, dy: 2), on: ground, said: "0") {
            KozmosFloorSelector(floors: floors, selectedFloor: .constant("1"))
        })
        all.append(draw("FloorSelector level", "chosen", width: 54, height: 200, within: level(1), on: ground, said: "1") {
            KozmosFloorSelector(floors: floors, selectedFloor: .constant("1"))
        })
        all.append(draw("FloorSelector level", "disabled", width: 54, height: 200, within: level(1), on: ground, said: "1") {
            KozmosFloorSelector(floors: someClosed, selectedFloor: .constant("0"))
        })
        all.append(draw("FloorSelector level", "disabled and chosen", width: 54, height: 200, within: level(1), on: ground, said: "1") {
            KozmosFloorSelector(floors: someClosed, selectedFloor: .constant("1"))
        })
        // The trailing half of the second level, above its middle.
        all.append(draw("FloorSelector count", "rest", width: 54, height: 200, within: CGRect(x: 29, y: 52, width: 21, height: 20), on: ground, said: "4") {
            KozmosFloorSelector(floors: counted, selectedFloor: .constant("2"), showResultCounts: true)
        })
        for (state, floor) in [("rest", "1"), ("at the top level", "2")] {
            all.append(draw("FloorSelector tile", state, width: 48, height: 90, also: [muted], said: floor) {
                KozmosFloorSelector(floors: floors, selectedFloor: .constant(floor), variant: .collapsible)
            })
        }
        let languages = [KozmosLanguageOption(id: "en", label: "English"), KozmosLanguageOption(id: "de", label: "Deutsch")]
        for (state, chosen, said) in [("rest", "en", "English"), ("nothing chosen", "", "Choose language")] {
            all.append(draw("LanguageSwitcher", state, width: 240, height: 90, within: CGRect(x: 10, y: 8, width: 130, height: 32), on: ground, also: [muted], said: said) {
                KozmosLanguageSwitcher(languages: languages, selectedLocale: chosen, onLocaleRequest: { _ in })
            })
        }
        return all
    }

    @MainActor func testATilesPartsStandAsTheTableSays() async throws {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            for (state, chosen) in [("rest", false), ("chosen", true)] {
                let name = "\(state), \(direction)"
                let drawn = try await scene(Self.tile(chosen, count: 3).padding(.top, 8).padding(.horizontal, 10).frame(width: 92), width: 92, height: 130, direction: direction)
                // Down the middle, clear of the count: the square's own lines.
                let role = chosen ? Self.theme600 : Self.subtle
                let edges = try drawn.bands(of: role, in: CGRect(x: 31, y: 0, width: 2, height: 76))
                let top = try XCTUnwrap(edges.first, name).minY, bottom = try XCTUnwrap(edges.last, name).maxY
                XCTAssertEqual(bottom - top, 64, accuracy: 0.4, name)
                let square = CGRect(x: 14, y: top, width: 64, height: 64)
                XCTAssertEqual(try drawn.words("Cafes", line: 14).top - square.maxY, try measure("label", "CategoryTile", state), accuracy: 0.5, "\(name): to the words")
                // The ring is a tint of the edge's, right outside it.
                let page = drawn.pixels.pixel(at: CGPoint(x: 2, y: 128)), outside = drawn.pixels.pixel(at: CGPoint(x: 40, y: square.maxY + 0.5))
                let ring = Int(page.r) - Int(outside.r) > 12
                XCTAssertEqual(ring ? 1 : 0, try measure("ring", "CategoryTile", state), "\(name): \(outside) round it")
                let count = try XCTUnwrap(drawn.box(of: Self.theme500, tolerance: 4, in: CGRect(x: 0, y: 0, width: 92, height: 26)), "\(name): no count")
                XCTAssertEqual(square.minY - count.minY, try measure("over", "CategoryTile count"), accuracy: 0.6, "\(name): the count over it")
                XCTAssertEqual(direction == .leftToRight ? count.maxX - square.maxX : square.minX - count.minX, try measure("past", "CategoryTile count"), accuracy: 0.6, "\(name): and past its end")
            }
        }
    }

    @MainActor func testAFieldsPartsStandAsTheTableSays() async throws {
        let drawn = try await scene(KozmosCategoryField(label: "Cafes", onClear: {}) { Rectangle().fill(Color.red).frame(width: 28, height: 28) }, width: 300, height: 60)
        let icon = try XCTUnwrap(drawn.pixels.boundingBox { r, g, b, _ in r > 200 && g < 80 && b < 80 })
        XCTAssertEqual(icon.minX, try measure("start", "CategoryField"), accuracy: 1, "from its edge")
        XCTAssertEqual(try drawn.words("Cafes", line: 22.5).text.x - icon.maxX, try measure("markToWords", "CategoryField"), accuracy: 0.6)
    }

    /// GAP-539: one is one place.
    @MainActor func testOnePlaceIsSaidAsOne() async throws {
        for (count, want) in [(1, "1 place"), (12, "12 places")] {
            let field = KozmosCategoryField(label: "Cafes", count: count, onClear: {}) { EmptyView() }
            try await inspectAccessibility(field, size: CGSize(width: 300, height: 100)) { window in
                let labels = accessibilityElements(window).compactMap(\.accessibilityLabel)
                XCTAssertTrue(labels.contains(want), "\(count): \(labels)")
            }
        }
    }

    @MainActor func testTheBrowseHeaderIsTheTables() async throws {
        let row = try XCTUnwrap(Self.table()["BrowseCategoriesPanel header"]?["rest"])
        for scheme in [ColorScheme.light, .dark] {
            let panel = KozmosBrowseCategoriesPanel(
                categories: [], onSelect: { _ in }, renderIcon: { _ in EmptyView() },
                search: { Rectangle().fill(Color.red).frame(maxWidth: .infinity).frame(height: 44) }, actions: { EmptyView() }, emptyState: { EmptyView() })
            let drawn = try await scene(panel, width: 360, height: 300, scheme: scheme)
            let search = try XCTUnwrap(drawn.pixels.boundingBox { r, g, b, _ in r > 200 && g < 80 && b < 80 }, "no search")
            let line = try XCTUnwrap(drawn.bands(of: Self.subtle, in: CGRect(x: 100, y: 0, width: 100, height: 200)).first, "no line under it")
            XCTAssertEqual(line.height, row.edge?.width ?? 0, accuracy: 0.3)
            XCTAssertEqual(line.maxY, row.height?.points ?? 0, accuracy: 0.4)
            XCTAssertEqual(search.minY, try measure("top", "BrowseCategoriesPanel header"), accuracy: 0.4)
            XCTAssertEqual(search.minX, try measure("start", "BrowseCategoriesPanel header"), accuracy: 0.4)
            XCTAssertEqual(360 - search.maxX, try measure("end", "BrowseCategoriesPanel header"), accuracy: 0.4)
            XCTAssertEqual(line.minY - search.maxY, try measure("bottom", "BrowseCategoriesPanel header"), accuracy: 0.4)
        }
    }

    @MainActor func testABannersPartsStandAsTheTableSays() async throws {
        let banner = KozmosClientAppBanner(appName: "Northfield", actionLabel: "Open", promotionText: "Get the app", description: "Live gates", onAction: {})
        let drawn = try await scene(banner, width: 340, height: 200)
        let part = "ClientAppBanner"
        let name = try drawn.words("Northfield", line: 24)
        let start = try measure("start", part), icon = try measure("icon", part)
        XCTAssertEqual(name.text.x - 1, start + icon + (try measure("iconToWords", part)), accuracy: 0.8, "the icon and the words")
        XCTAssertEqual(try drawn.words("Live gates", line: 20).top - name.bottom, try measure("between", part), accuracy: 0.5)
        XCTAssertEqual(try drawn.words("Get the app", line: 16).top - 1, try measure("top", part), accuracy: 0.6)
    }

    @MainActor func testAFloorListIsTheTables() async throws {
        let level = try XCTUnwrap(Self.table()["FloorSelector level"]?["rest"]?.height?.points)
        for (state, variant) in [("vertical", KozmosFloorSelectorVariant.verticalList), ("horizontal", .horizontalList)] {
            var chosen: [CGRect] = []
            for floor in Self.floors {
                let drawn = try await scene(KozmosFloorSelector(floors: Self.floors, selectedFloor: .constant(floor.id), variant: variant), width: 180, height: 180)
                chosen.append(try XCTUnwrap(drawn.box(of: Self.theme500, tolerance: 4, in: CGRect(x: 0, y: 0, width: 180, height: 180))))
            }
            for (one, next) in zip(chosen, chosen.dropFirst()) {
                XCTAssertEqual(state == "vertical" ? next.minY - one.maxY : next.minX - one.maxX, try measure("apart", "FloorSelector list", state), accuracy: 0.4, "\(state): apart")
                XCTAssertEqual(next.width, level, accuracy: 0.4, state)
            }
            XCTAssertEqual(chosen[0].minY - 1, try measure("inset", "FloorSelector list", state), accuracy: 0.4, "\(state): inside its line")
        }
    }

    /// A level's count is inside its square, the same way in from both sides.
    @MainActor func testALevelsCountStandsInItsCorner() async throws {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            for (state, selected) in [("rest", "2"), ("chosen", "1")] {
                let name = "\(state), \(direction)"
                let drawn = try await scene(KozmosFloorSelector(floors: Self.counted, selectedFloor: .constant(selected), showResultCounts: true), width: 54, height: 200, direction: direction)
                let level = CGRect(x: 5, y: 53, width: 44, height: 44)
                let row = try XCTUnwrap(Self.table()["FloorSelector count"]?[state], name)
                let role = try XCTUnwrap(row.fill), number = try XCTUnwrap(row.words)
                // Through its middle, both ways, clear of the level's word. A chosen level's
                // count is the list's own white, so also clear of the level's corner.
                let clear: CGFloat = state == "chosen" ? 1.5 : 0
                func strip(_ near: CGFloat, _ far: CGFloat, _ top: CGFloat, _ bottom: CGFloat) throws -> CGRect {
                    let x = direction == .leftToRight ? level.maxX - far : level.minX + near
                    return try XCTUnwrap(drawn.box(of: role, tolerance: 4, in: CGRect(x: x, y: level.minY + top, width: far - near, height: bottom - top)), "\(name): no count")
                }
                let across = try strip(clear, 22, 10.5, 12), down = try strip(10, 12, clear, 21)
                XCTAssertEqual(down.minY - level.minY, try measure("top", "FloorSelector count", state), accuracy: 0.6, name)
                XCTAssertEqual(down.height, try XCTUnwrap(row.height?.points), accuracy: 0.7, name)
                XCTAssertNotNil(try drawn.box(of: number, tolerance: 4, in: across.insetBy(dx: 4, dy: 0)), "\(name): its number is not \(number)")
                XCTAssertEqual(direction == .leftToRight ? level.maxX - across.maxX : across.minX - level.minX, try measure("end", "FloorSelector count", state), accuracy: 0.6, name)
            }
        }
    }

    /// Whichever level it shows, the tile's word stands still.
    @MainActor func testATilesLevelStandsStill() async throws {
        let middle = try await scene(KozmosFloorSelector(floors: Self.floors, selectedFloor: .constant("1"), variant: .collapsible), width: 100, height: 60)
        let top = try await scene(KozmosFloorSelector(floors: Self.floors, selectedFloor: .constant("2"), variant: .collapsible), width: 100, height: 60)
        for state in ["rest", "at the top level"] {
            XCTAssertEqual(try top.words("2", line: 16).middle - middle.words("1", line: 16).middle, try measure("moved", "FloorSelector tile", state), accuracy: 0.1, state)
        }
    }

    // MARK: The map

    private static func info(_ content: KozmosMapInfoContent, open: String? = nil) -> KozmosMapInfoPanel {
        KozmosMapInfoPanel(content: content, faqLabel: "Questions", copyrightLabel: "Copyright", expandedFAQ: .constant(open), onClose: {})
    }
    private static let question = KozmosMapInfoContent(title: "About this map", faqs: [.init(id: "a", question: "Is it step-free?", answer: "The north entrance is."), .init(id: "b", question: "When is it open?", answer: "All day.")])

    @MainActor private static var map: [Drawing] {
        var all: [Drawing] = []
        for (state, on) in [("rest", false), ("chosen", true)] {
            all.append(draw("LocationPin", state, width: 80, height: 100, across: true, said: "4") { KozmosLocationPin(number: 4, selected: on, onSelect: {}) .padding(.leading, 0) })
            all.append(draw("LocationPin featured", state, width: 80, height: 120, within: CGRect(x: -4, y: -4, width: 66, height: on ? 60 : 52), also: [subtle, theme600]) {
                KozmosLocationPin(label: "A", selected: on, featured: true, onSelect: {}, markerContent: AnyView(Color.clear)).padding(.leading, 6)
            })
        }
        func pin(_ on: Bool = false, featured: Bool = false, place: Bool = false, off: Bool = false, at placement: KozmosLocationPinLabelPlacement = .bottom) -> some View {
            KozmosLocationPin(number: featured || place ? nil : 4, externalLabel: "Harbour Coffee", labelPlacement: placement, selected: on, featured: featured, place: place, isDisabled: off, onSelect: {},
                              markerContent: featured ? AnyView(Color.clear) : nil)
                .frame(width: 200, height: 130)
        }
        // Under the marker, and its dot or its tip, in the middle of 130.
        let below = CGRect(x: 40, y: 74, width: 120, height: 40)
        for (state, view, area) in [
            ("rest", AnyView(pin()), below), ("chosen", AnyView(pin(true)), below),
            ("featured", AnyView(pin(featured: true)), below), ("featured and chosen", AnyView(pin(true, featured: true)), below),
            ("place", AnyView(pin(place: true)), below), ("at the side", AnyView(pin(at: .right)), CGRect(x: 121, y: 30, width: 90, height: 60)),
            ("disabled", AnyView(pin(off: true)), below), ("disabled and chosen", AnyView(pin(true, off: true)), below),
        ] {
            all.append(draw("LocationPin name", state, width: 200, height: 170, within: area, on: ground, said: "Harbour Coffee") { view })
        }

        for (part, href) in [("MapAttribution credit", nil), ("MapAttribution linked credit", "https://www.openstreetmap.org/copyright")] {
            let credit = [KozmosMapAttributionCredit(id: "o", label: "OpenStreetMap", href: href)]
            all.append(draw(part, "on a surface", width: 200, height: 70, within: CGRect(x: 4, y: 4, width: 190, height: 26), on: ground, said: "OpenStreetMap") {
                KozmosMapAttribution(credits: credit, showBrand: false, showCredits: true, appearance: .surface)
            })
            all.append(draw(part, "over the map", width: 200, height: 70, within: CGRect(x: 0, y: 100, width: 1, height: 1), said: "OpenStreetMap") {
                KozmosMapAttribution(credits: credit, showBrand: false, showCredits: true)
            })
        }

        let bookmark = AnyView(KozmosPartMark("bookmark", size: 24))
        let controls: [(String, Bool?, KozmosMapControlButtonEmphasis, Bool)] = [
            ("rest", nil, .tinted, false), ("off", false, .tinted, false), ("on", true, .tinted, false), ("filled and on", true, .filled, false),
            ("disabled", nil, .tinted, true), ("disabled and on", true, .tinted, true),
        ]
        for (state, pressed, emphasis, off) in controls {
            all.append(draw("MapControlButton", state, width: 48, height: 90, glyph: bookmark) {
                KozmosMapControlButton(label: "Save", emphasis: emphasis, pressed: pressed, isDisabled: off, action: {}) { KozmosPartMark("bookmark", size: 24) }
            })
        }
        let pills: [(String, KozmosMapStatusPillTone)] = [("rest", .neutral), ("progress", .progress), ("success", .success), ("danger", .danger), ("warning", .warning), ("info", .info)]
        for (state, tone) in pills {
            all.append(draw("MapStatusPill", state, width: 260, height: 90, also: tone == .progress ? [theme600, theme500, subtle] : [], skip: tone == .progress ? CGRect(x: 10, y: 10, width: 30, height: 30) : nil, said: "On your way",
                            glyph: tone.glyphHere ?? AnyView(KozmosPartMark("check", size: 20)), markIn: CGRect(x: 10, y: 10, width: 25, height: 28)) {
                KozmosMapStatusPill("On your way", tone: tone)
            })
        }

        all.append(draw("MapInfoPanel", "rest", width: 360, height: 120, within: CGRect(x: 0, y: 0, width: 360, height: 60), skip: CGRect(x: 310, y: 16, width: 40, height: 44), said: "About this map") { info(.init(title: "About this map")) })
        all.append(draw("MapInfoPanel close", "rest", width: 360, height: 120, within: CGRect(x: 300, y: 16, width: 44, height: 44), on: ground, skip: CGRect(x: 300, y: 16, width: 44, height: 44)) { info(.init(title: "About this map")) })
        all.append(draw("MapInfoPanel heading", "rest", width: 360, height: 300, within: CGRect(x: 20, y: 66, width: 200, height: 24), on: ground, said: "Questions") { info(question) })
        all.append(draw("MapInfoPanel question", "rest", width: 360, height: 300, within: CGRect(x: 20, y: 110, width: 200, height: 36), on: ground, said: "Is it step-free?") { info(question) })
        all.append(draw("MapInfoPanel question", "open", width: 360, height: 300, within: CGRect(x: 20, y: 154, width: 200, height: 24), on: ground, said: "The north entrance is.") { info(question, open: "a") })
        all.append(draw("MapInfoPanel link", "rest", width: 360, height: 220, within: CGRect(x: 20, y: 100, width: 320, height: 50), on: ground, said: "Contact support") {
            info(.init(title: "About this map", links: [.init(id: "a", label: "Contact support", href: "https://example.com/a")]))
        })
        all.append(draw("MapView", "rest", width: 240, height: 460) { KozmosMapView(variant: .framed) { Color.clear } })
        for (state, labels) in [("rest", false), ("with labels", true)] {
            all.append(draw("MetaStrip", state, width: 240, height: 110, also: [muted, subtle], said: "210 m") {
                KozmosMetaStrip("About", items: [.init(label: "Far", value: "210 m", showLabel: labels), .init(label: "Time", value: "3 min", showLabel: labels)])
            })
        }

        let you: [(String, Bool, Bool)] = [("rest", false, false), ("small", true, false)]
        for (state, compact, _) in you {
            all.append(draw("UserLocationMarker", state, width: 60, height: 90, within: CGRect(x: 20, y: 20, width: 20, height: 20), on: compact ? nil : ground, also: [ground]) {
                KozmosUserLocationMarker(showHeading: false, compact: compact).frame(width: 60, height: 60)
            })
        }
        return all
    }

    /// The name beside a marker is words with an outline of the ground's own
    /// colour at 80 %, and no box: over a map of any colour.
    @MainActor func testAPinsNameIsWordsWithAnOutline() async throws {
        let map = Color(.sRGB, red: 0.2, green: 0.6, blue: 0.3, opacity: 1)
        for scheme in [ColorScheme.light, .dark] {
            for (state, on, off) in [("rest", false, false), ("chosen", true, false), ("disabled", false, true), ("disabled and chosen", true, true)] {
                let name = "\(state), \(scheme)"
                let pin = KozmosLocationPin(number: 4, externalLabel: "IIIII", selected: on, isDisabled: off, onSelect: {}).frame(width: 120, height: 80)
                let drawn = try await scene(pin, width: 120, height: 130, scheme: scheme, page: map)
                let words = try drawn.words("IIIII", line: 16)
                // Across the middle of the letters: the map, the outline, a
                // stem, the outline and a gap. A box would leave no map.
                let ground = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground0, in: scheme), page = try DrawnPixels.resolved(map, in: scheme)
                func strength(_ x: CGFloat) -> Double {
                    let at = drawn.pixels.pixel(at: CGPoint(x: x, y: words.middle))
                    return (Double(at.r) - Double(page.r)) / (Double(ground.r) - Double(page.r))
                }
                let stem = try XCTUnwrap(stride(from: words.text.x - 1, to: words.text.x + 5, by: 1 / drawn.pixels.scale).first { x in
                    let ink = drawn.pixels.pixel(at: CGPoint(x: x, y: words.middle)), want = try? DrawnPixels.resolved(off ? KozmosColors.semanticsDisabledForeground : KozmosColors.primitivesColorsForeground0, in: scheme)
                    return want.map { DrawnPixels.matches($0, tolerance: 24)(ink.r, ink.g, ink.b, ink.a) } ?? false
                }, "\(name): no letter")
                let line = 1 / drawn.pixels.scale
                XCTAssertEqual(strength(stem - 2 * line), 0.8, accuracy: 0.08, "\(name): the outline's strength")
                let outline = try measure("outline", "LocationPin name", state)
                XCTAssertEqual(strength(stem - outline - 3 * line), 0, accuracy: 0.05, "\(name): the map, past an outline of \(outline)")
                // Under the pin's shadow and all: as it is with no name.
                let bare = try await scene(KozmosLocationPin(number: 4, selected: on, isDisabled: off, onSelect: {}).frame(width: 120, height: 80), width: 120, height: 130, scheme: scheme, page: map)
                for (x, y) in [(words.text.x - 3, words.middle), (words.text.x + 6, words.top - 1), (words.text.x + 6, words.bottom + 1)] {
                    let at = drawn.pixels.pixel(at: CGPoint(x: x, y: y)), without = bare.pixels.pixel(at: CGPoint(x: x, y: y))
                    XCTAssertTrue(DrawnPixels.matches(without, tolerance: 3)(at.r, at.g, at.b, at.a), "\(name): something behind the words, \(at)")
                }
            }
        }
    }

    /// 4 from what is drawn, under it and at its side.
    @MainActor func testAPinsNameStandsFourAway() async throws {
        let states: [(String, Bool, Bool, Bool, KozmosLocationPinLabelPlacement)] = [
            ("rest", false, false, false, .bottom), ("chosen", true, false, false, .bottom), ("featured", false, true, false, .bottom), ("featured and chosen", true, true, false, .bottom),
            ("place", false, false, true, .bottom), ("at the side", false, false, false, .right),
        ]
        for (state, on, featured, place, side) in states {
            func pin(_ name: String?) -> some View {
                KozmosLocationPin(number: featured || place ? nil : 4, externalLabel: name, labelPlacement: side, selected: on, featured: featured, place: place, onSelect: {}, markerContent: featured ? AnyView(Color.clear) : nil)
                    .frame(width: 120, height: 120)
            }
            let page = Color(.sRGB, red: 1, green: 0, blue: 1, opacity: 1)
            let named = try await scene(pin("Cafe"), width: 260, height: 170, page: page), alone = try await scene(pin(nil), width: 260, height: 170, page: page)
            let shadowless: Match = { r, g, b, _ in !(r > 120 && g < 60 && b > 120) }
            let marker = try XCTUnwrap(alone.pixels.boundingBox(where: shadowless), state)
            let words = try named.words("Cafe", line: 16), gap = try measure("gap", "LocationPin name", state)
            XCTAssertEqual(side == .right ? words.text.x - marker.maxX : words.top - marker.maxY, gap, accuracy: 1.2, state)
        }
    }

    @MainActor func testAPlacesMarkIsTheTables() async throws {
        for scheme in [ColorScheme.light, .dark] {
            let drawn = try await scene(KozmosLocationPin(place: true, onSelect: {}).frame(width: 80, height: 80), width: 80, height: 80, scheme: scheme)
            let mark = try XCTUnwrap(drawn.box(of: "primitives-colors-emotional-success-800", tolerance: 4, in: CGRect(x: 0, y: 0, width: 80, height: 80)), "\(scheme): no mark")
            XCTAssertEqual(mark.width, try measure("across", "LocationPin place"), accuracy: 3, "\(scheme): \(mark)")
        }
    }

    @MainActor func testMapInformationStandsAsTheTableSays() async throws {
        let drawn = try await scene(Self.info(Self.question, open: "a"), width: 360, height: 320)
        XCTAssertEqual(try drawn.words("About this map", line: 28).text.x, try measure("start", "MapInfoPanel"), accuracy: 1.2)
        XCTAssertEqual(try drawn.words("Is it step-free?", line: 20).text.x, try measure("start", "MapInfoPanel question"), accuracy: 1.2)
        let answer = try drawn.words("The north entrance is.", line: 20)
        XCTAssertEqual(answer.text.x, try measure("start", "MapInfoPanel question", "open"), accuracy: 1.2)
        XCTAssertEqual(try drawn.bands(of: Self.subtle, in: CGRect(x: 100, y: answer.bottom, width: 100, height: 40)).first?.height ?? 0, 1, accuracy: 0.3, "a line under the answer")
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            // The cross is in the middle of its 44.
            let open = try await scene(Self.info(.init(title: "")), width: 360, height: 90, direction: direction)
            let cross = try XCTUnwrap(open.pixels.boundingBox { r, g, b, _ in Int(r) + Int(g) + Int(b) < 600 }, "no close")
            XCTAssertEqual(cross.midY - 22, try measure("top", "MapInfoPanel close"), accuracy: 0.6, "\(direction)")
            XCTAssertEqual((direction == .leftToRight ? 360 - cross.midX : cross.midX) - 22, try measure("end", "MapInfoPanel close"), accuracy: 0.6, "\(direction)")
        }
        let links = KozmosMapInfoContent(title: "A", links: [.init(id: "a", label: "Support", href: "https://example.com/a"), .init(id: "b", label: "Privacy", href: "https://example.com/b")])
        let row = try await scene(Self.info(links), width: 360, height: 200)
        let first = try row.words("Support", line: 20), next = try row.words("Privacy", line: 20)
        let wide = ("Support" as NSString).size(withAttributes: [.font: UIFont.systemFont(ofSize: 14, weight: .medium)]).width
        XCTAssertEqual(next.text.x - first.text.x - wide, try measure("apart", "MapInfoPanel link"), accuracy: 1, "side by side")
        XCTAssertEqual(first.middle == next.middle ? 1 : 2, try measure("rows", "MapInfoPanel link"))
    }

    /// The questions close under their heading, and the foot's lines apart, as the web's.
    @MainActor func testMapInformationsPartsStandAsFarApartAsTheWebs() async throws {
        let whole = KozmosMapInfoContent(title: "A", faqs: [.init(id: "a", question: "Is it step-free?", answer: "Yes.")], credits: [.init(id: "a", label: "Map data")],
                                         links: [.init(id: "a", label: "Support", href: "https://example.com/a")], versions: [.init(id: "a", label: "App", value: "10"), .init(id: "b", label: "Map", value: "12")])
        let drawn = try await scene(Self.info(whole).fixedSize(horizontal: false, vertical: true), width: 360, height: 420)
        let heading = try drawn.words("Questions", line: 20), question = try drawn.words("Is it step-free?", line: 20)
        XCTAssertEqual(question.top - heading.bottom, 8 + 16, accuracy: 0.6, "8, and the question's own 16")
        let line = try XCTUnwrap(drawn.bands(of: Self.subtle, in: CGRect(x: 100, y: question.bottom, width: 100, height: 40)).first, "no line under the question")
        let foot = try drawn.words("Copyright", line: 20), credit = try drawn.words("Map data", line: 20), link = try drawn.words("Support", line: 20)
        let app = try drawn.words("App: 10", line: 16), map = try drawn.words("Map: 12", line: 16)
        XCTAssertEqual(foot.top - line.maxY, 48, accuracy: 0.6, "the least room over the foot")
        XCTAssertEqual(credit.top - foot.bottom, 8, accuracy: 0.6)
        for (over, under, name) in [(credit, link, "links"), (link, app, "the app"), (app, map, "the map")] {
            XCTAssertEqual(under.top - over.bottom, 12, accuracy: 0.6, name)
        }
    }

    /// A brand takes its own height, so words over the title start where the panel's do.
    @MainActor func testABrandOfWordsIsAsTallAsItsWords() async throws {
        let panel = KozmosMapInfoPanel(content: .init(title: "About this map"), brand: AnyView(KozmosText("Example venue")), onClose: {})
        let drawn = try await scene(panel, width: 360, height: 160)
        let brand = try drawn.words("Example venue", line: 24), title = try drawn.words("About this map", line: 28)
        XCTAssertEqual(brand.top, 24, accuracy: 0.6, "from the panel's top")
        XCTAssertEqual(title.top - brand.bottom, 16, accuracy: 0.6, "and the title under it")
        // A picture still has the 48 it may have, and 160 across.
        let logo = KozmosMapInfoPanel(content: .init(title: "About this map"), brand: AnyView(Image(uiImage: Self.wide).resizable().scaledToFit()), onClose: {})
        let pictured = try await scene(logo, width: 360, height: 160)
        let red = try XCTUnwrap(pictured.pixels.boundingBox { r, g, b, _ in r > 200 && g < 80 && b < 80 }, "no logo")
        XCTAssertEqual(red, CGRect(x: 24, y: 24, width: 96, height: 48))
    }
    private static let wide = UIGraphicsImageRenderer(size: CGSize(width: 400, height: 200)).image { UIColor.red.setFill(); $0.fill(CGRect(x: 0, y: 0, width: 400, height: 200)) }

    /// Each credit may be a link, so they stand apart.
    @MainActor func testMapCreditsStandEightApart() async throws {
        let credits = KozmosMapInfoContent(title: "A", credits: [.init(id: "a", label: "Map data"), .init(id: "b", label: "Tiles", href: "https://example.com"), .init(id: "c", label: "Photos")])
        let drawn = try await scene(Self.info(credits), width: 360, height: 260)
        let lines = try ["Map data", "Tiles", "Photos"].map { try drawn.words($0, line: 20) }
        XCTAssertEqual(lines[1].top - lines[0].bottom, try measure("apart", "MapInfoPanel credit"), accuracy: 0.6)
        XCTAssertEqual(lines[2].top - lines[1].bottom, try measure("apart", "MapInfoPanel credit"), accuracy: 0.6)
    }

    @MainActor func testAnOverlayIsSixteenFromTheMap() async throws {
        let corners: [(KozmosOverlayPosition, Bool, Bool)] = [(.topStart, true, true), (.topEnd, true, false), (.bottomStart, false, true), (.bottomEnd, false, false)]
        for (position, top, start) in corners {
            let overlay = KozmosMapOverlay(position: position) { Color.red.frame(width: 60, height: 40) }
            let drawn = try await scene(overlay, width: 300, height: 300)
            let box = try XCTUnwrap(drawn.pixels.boundingBox { r, g, b, _ in r > 200 && g < 80 && b < 80 }, "\(position)")
            XCTAssertEqual(top ? box.minY : 300 - box.maxY, try measure(top ? "top" : "bottom", "MapOverlay"), accuracy: 0.4, "\(position)")
            XCTAssertEqual(start ? box.minX : 300 - box.maxX, try measure(start ? "start" : "end", "MapOverlay"), accuracy: 0.4, "\(position)")
        }
    }

    @MainActor func testEveryMapControlEndsAtTheGroupsEnd() async throws {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            for (state, labelled) in [("rest", false), ("with a labelled control", true)] {
                let group = KozmosMapControlsGroup(onCompassReset: {}, onMyLocation: {}, locationPresentation: labelled ? .labelled : .iconOnly, locationLabel: "Where am I")
                let drawn = try await scene(group, width: 240, height: 130, direction: direction, page: Color(.sRGB, red: 1, green: 0, blue: 1, opacity: 1))
                let compass = try XCTUnwrap(drawn.box(of: Self.ground, tolerance: 14, in: CGRect(x: 0, y: 0, width: 240, height: 52)), state)
                let location = try XCTUnwrap(drawn.box(of: Self.ground, tolerance: 14, in: CGRect(x: 0, y: 52, width: 240, height: 78)), state)
                let name = "\(state), \(direction)"
                XCTAssertEqual(location.minY - compass.maxY, try measure("apart", "MapControlsGroup", state), accuracy: 0.6, name)
                XCTAssertEqual(direction == .leftToRight ? location.maxX - compass.maxX : compass.minX - location.minX, try measure("offEnd", "MapControlsGroup", state), accuracy: 0.6, name)
                if labelled { XCTAssertGreaterThan(location.width, 80, name) }
            }
        }
    }

    // MARK: Place cards

    private static let logo = KozmosPOILogoPresentation(src: "file:///logo.png", alt: "Harbour Coffee")
    private static func poi(open: KozmosPOIAvailability? = .open, description: String? = nil, actions: [KozmosPOIAction] = [], logo: Bool = false, restriction: String? = nil,
                            services: [KozmosPOIServicePresentation]? = nil) -> KozmosPOIPresentation {
        .init(id: "coffee", name: "Harbour", categoryLabel: "Food & drink", floorId: "1", floorLabel: "Level 1", buildingLabel: "Main Mall", logo: logo ? Self.logo : nil,
              availability: open, availabilityLabel: open == nil ? nil : open == .open ? "Open" : "Closed", description: description,
              accessRestrictions: restriction == nil ? nil : .present, accessRestrictionsLabel: restriction, services: services, actions: actions)
    }

    @MainActor private static func card(_ poi: KozmosPOIPresentation, states: [KozmosPOIAction: KozmosPOIActionState] = [:], details: KozmosPOIDetailsPresentation = .init(), closes: Bool = false) -> some View {
        KozmosPOIDetailPanel(poi: poi, actionLabels: [.navigate: "Go", .share: "Share", .favourite: "Favourite", .bookmark: "Save"], onAction: { _, _ in }, actionStates: states,
                             onClose: closes ? {} : nil, presentation: .inline, details: details, onSupplementaryAction: { _, _ in }, readMoreLabel: "Read more", onHostAction: { _, _ in })
    }

    private static let hours = KozmosPOIOpeningHours(label: "Opening hours", summary: "Open until 21:00", rows: [.init(id: "m", day: "Monday", hours: "08:00 to 21:00"), .init(id: "t", day: "Tuesday", hours: "Closed")])
    private static let facts: [KozmosPOIDetailSummary] = [.init(id: "r", kind: .rating, label: "Rating", value: "4.7"), .init(id: "c", kind: .crowd, label: "Crowd", value: "Busy")]

    @MainActor private static var cards: [Drawing] {
        var all: [Drawing] = []
        let every = [muted, "semantics-emotion-success-text"]
        all.append(draw("POIDetailPanel", "rest", width: 340, height: 140, also: every, said: "Harbour") { card(poi()) })

        let heart = AnyView(KozmosPartMark("heart", size: 20)), corner = CGRect(x: 287, y: 9, width: 44, height: 44)
        let quick: [(String, Bool, Bool)] = [("rest", false, false), ("pressed", true, false), ("disabled", false, true), ("disabled and pressed", true, true)]
        for (state, on, off) in quick {
            all.append(draw("POIDetailPanel quick action", state, width: 340, height: 140, within: corner.insetBy(dx: -1, dy: -1), on: ground, glyph: heart, markIn: corner.insetBy(dx: 9, dy: 9)) {
                card(poi(actions: [.favourite]), states: [.favourite: .init(disabled: off, pressed: on)])
            })
        }
        all.append(draw("POIDetailPanel level", "rest", width: 340, height: 140, within: CGRect(x: 14, y: 54, width: 200, height: 24), on: ground, said: "Level 1 · Main Mall") { card(poi()) })
        for (state, open) in [("open", KozmosPOIAvailability.open), ("closed", .closed)] {
            all.append(draw("POIDetailPanel availability", state, width: 340, height: 140, within: CGRect(x: 250, y: 54, width: 80, height: 24), on: ground, said: state == "open" ? "Open" : "Closed") { card(poi(open: open)) })
        }
        all.append(draw("POIDetailPanel description", "rest", width: 340, height: 160, within: CGRect(x: 14, y: 87, width: 300, height: 24), on: ground, said: "Coffee and pastries.") { card(poi(description: "Coffee and pastries.")) })

        let strip = CGRect(x: 14, y: 88, width: 312, height: 62)
        let arrow = AnyView(KozmosPartMark("navigation-pointer-01", size: 24))
        for (state, off) in [("rest", false), ("disabled", true)] {
            all.append(draw("POIDetailPanel Go", state, width: 340, height: 200, within: strip, on: ground, said: "Go", glyph: arrow, markIn: CGRect(x: 24, y: 100, width: 40, height: 40)) {
                card(poi(actions: [.navigate]), states: [.navigate: .init(disabled: off)])
            })
            all.append(draw("POIDetailPanel action", state, width: 340, height: 200, within: strip, on: ground, said: "Share") {
                card(poi(actions: [.share]), states: [.share: .init(disabled: off)])
            })
        }
        for (state, tone) in [("status", KozmosPOIActionState.MessageTone.status), ("error", .error)] {
            all.append(draw("POIDetailPanel message", state, width: 340, height: 280, within: CGRect(x: 14, y: 155, width: 312, height: 60), on: ground, said: "No route from here.") {
                card(poi(actions: [.share]), states: [.share: .init(message: "No route from here.", messageTone: tone)])
            })
        }
        all.append(draw("POIDetailPanel restriction", "rest", width: 340, height: 220, within: CGRect(x: 14, y: 88, width: 312, height: 60), on: ground, said: "Staff only.") { card(poi(restriction: "Staff only.")) })
        all.append(draw("POIDetailPanel logo", "rest", width: 340, height: 170, within: CGRect(x: 15, y: 15, width: 52, height: 52), on: ground, also: [ink, "primitives-colors-background-100"]) { card(poi(logo: true)) })
        let chips: [KozmosPOIServicePresentation] = [.init(id: "a", label: "Vegan", kind: .dietary), .init(id: "b", label: "Halal", kind: .dietary)]
        all.append(draw("POIDetailPanel section", "rest", width: 340, height: 220, within: CGRect(x: 14, y: 90, width: 200, height: 26), on: ground, said: "Service options") { card(poi(services: chips)) })
        all.append(draw("POIDetailPanel chip", "rest", width: 340, height: 220, within: CGRect(x: 15, y: 120, width: 62, height: 40), on: ground, said: "Vegan") { card(poi(services: chips)) })
        let chevron = AnyView(KozmosPartMark("chevron-down", size: 16)), half = AnyView(KozmosPartMark("chevron-down", size: 16).rotationEffect(.degrees(180)))
        for (state, open) in [("rest", false), ("open", true)] {
            all.append(draw("POIDetailPanel hours", state, width: 300, height: 200, on: ground, said: "Open until 21:00", glyph: open ? half : chevron, markIn: CGRect(x: 264, y: 10, width: 32, height: 26)) {
                POIDetailHours(hours: hours, isOpen: open)
            })
        }
        all.append(draw("POIDetailPanel Read more", "rest", width: 300, height: 120, within: CGRect(x: 0, y: 26, width: 120, height: 44), on: ground, said: "Read more") {
            POIDetailExtendedContent(details: .init(description: .init(preview: "Family-run.", full: "Family-run since 1998.")), readMoreLabel: "Read more", readLessLabel: "Read less", tagsLabel: "Tags")
        })

        let media: [KozmosPOIMediaPresentation] = [.init(id: "1", src: "file:///a.png", alt: "A"), .init(id: "2", src: "file:///b.png", alt: "B")]
        let back = AnyView(KozmosPartMark("chevron-left", size: 20)), on = AnyView(KozmosPartMark("chevron-right", size: 20))
        for state in ["rest", "disabled"] {
            let first = state == "disabled"
            all.append(draw("POIMediaGallery arrow", state, width: 340, height: 320, within: CGRect(x: first ? 242 : 294, y: -2, width: 48, height: 48), on: ground, glyph: first ? back : on,
                            markIn: CGRect(x: first ? 254 : 306, y: 8, width: 24, height: 28)) {
                KozmosPOIMediaGallery(media: media, label: "Photos", positionLabel: { "\($0) of \($1)" }, unavailableLabel: "None")
            })
        }

        all.append(draw("POICard", "rest", width: 300, height: 300, fillAt: 8, also: [muted, ink], skip: CGRect(x: 0, y: 0, width: 300, height: 142), said: "Harbour") {
            KozmosPOICard(title: "Harbour", category: "Level 1", imageContent: { AnyView(KozmosColors.primitivesColorsBackground0) }, actionsContent: { AnyView(EmptyView()) })
        })
        all.append(draw("POICard", "words alone", width: 300, height: 160, also: [muted], said: "Harbour") { KozmosPOICard(title: "Harbour", category: "Level 1") })
        all.append(draw("POICard subtitle", "rest", width: 300, height: 160, within: CGRect(x: 14, y: 47, width: 200, height: 24), on: ground, said: "Level 1") { KozmosPOICard(title: "Harbour", category: "Level 1") })
        all.append(draw("POICard description", "rest", width: 300, height: 180, within: CGRect(x: 14, y: 80, width: 270, height: 34), on: ground, said: "Bread and pastries.") {
            KozmosPOICard(title: "Harbour", category: "Level 1", descriptionContent: { Text("Bread and pastries.") })
        })
        for (state, off) in [("rest", false), ("disabled", true)] {
            all.append(draw("POICard action", state, width: 300, height: 220, within: CGRect(x: 14, y: 70, width: 270, height: 62), on: ground, said: "Share") {
                KozmosPOICard(title: "Harbour", category: "Level 1", actionsContent: { AnyView(KozmosButton("Share", variant: .outline, emotion: .neutral, isDisabled: off) {}) })
            })
        }
        for (state, saved) in [("rest", false), ("saved", true)] {
            all.append(draw("SaveLocationCard", state, width: 340, height: 200, also: [muted], skip: saved ? CGRect(x: 0, y: 14, width: 66, height: 140) : CGRect(x: 0, y: 76, width: 340, height: 80), said: "My car") {
                KozmosSaveLocationCard(title: "My car", description: "Level 2", isSaved: saved)
            })
            all.append(draw("SaveLocationCard disc", state, width: 340, height: 200, within: CGRect(x: 17, y: 17, width: 48, height: 48), on: ground, also: [subtle],
                            glyph: AnyView(KozmosPartMark(part: "Car01", size: 24)), markIn: CGRect(x: 25, y: 25, width: 32, height: 32)) {
                KozmosSaveLocationCard(title: "My car", description: "Level 2", isSaved: saved)
            })
        }
        return all
    }

    /// The header, the actions, the messages and the sections of a card.
    @MainActor func testAPlaceCardsPartsStandAsTheTableSays() async throws {
        let part = "POIDetailPanel"
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            func fromStart(_ box: CGRect) -> CGFloat { direction == .leftToRight ? box.minX - 1 : 339 - box.maxX }
            func fromEnd(_ box: CGRect) -> CGFloat { direction == .leftToRight ? 339 - box.maxX : box.minX - 1 }
            let quick = try await scene(Self.card(Self.poi(actions: [.favourite, .bookmark]), states: [.favourite: .init(pressed: true), .bookmark: .init(pressed: true)]), width: 340, height: 140, direction: direction)
            let between: CGFloat = direction == .leftToRight ? 284 : 56
            let both = try [(0, between), (between, 340 - between)].map { x, width in
                try XCTUnwrap(quick.box(of: Self.theme500, tolerance: 4, in: CGRect(x: x, y: 0, width: width, height: 60)), "\(direction): no button from \(x)")
            }
            let last = direction == .leftToRight ? both[1] : both[0]
            XCTAssertEqual(last.minY - 1, try measure("top", "\(part) quick action"), accuracy: 0.4, "\(direction)")
            XCTAssertEqual(fromEnd(last), try measure("end", "\(part) quick action"), accuracy: 0.4, "\(direction)")
            XCTAssertEqual(both[1].minX - both[0].maxX, try measure("apart", "\(part) quick action"), accuracy: 0.4, "\(direction)")
            let open = try XCTUnwrap(quick.box(of: "semantics-emotion-success-text", in: CGRect(x: 0, y: 50, width: 340, height: 40)))
            XCTAssertEqual(fromEnd(open), try measure("end", "\(part) availability", "open"), accuracy: 1.6, "\(direction)")

            // The strip's shares, by their edges.
            let strip = try await scene(Self.card(Self.poi(actions: [.share]), states: [.share: .init(message: "None.")], details: .init(supplementaryActions: [.init(action: "call", label: "Call")])), width: 340, height: 260, direction: direction)
            let middle = CGRect(x: 6, y: 109, width: 328, height: 11)
            let lines = try strip.columns(of: Self.subtle, in: middle)
            XCTAssertEqual(lines.count, 4, "\(direction): two outlined actions, \(lines)")
            guard lines.count == 4 else { continue }
            XCTAssertEqual(lines[2].minX - lines[1].maxX, try measure("apart", "\(part) action"), accuracy: 0.4, "\(direction)")
            let share = try strip.words("Share", line: 20)
            if direction == .leftToRight { XCTAssertEqual(share.text.x - lines[0].maxX, try measure("side", "\(part) action"), accuracy: 0.8) }
            let message = try XCTUnwrap(strip.box(of: "primitives-colors-background-100", tolerance: 2, in: CGRect(x: 10, y: 155, width: 320, height: 50)))
            XCTAssertEqual(fromStart(message), try measure("start", "\(part) message", "status"), accuracy: 0.5, "\(direction)")
        }

        let plain = try await scene(Self.card(Self.poi(description: "Coffee and pastries.")), width: 340, height: 160)
        let name = try plain.words("Harbour", line: 28), level = try plain.words("Level 1 · Main Mall", line: 20), text = try plain.words("Coffee and pastries.", line: 20)
        XCTAssertEqual(name.text.x - 1, try measure("start", part), accuracy: 1.5)
        XCTAssertEqual(name.top - 1, try measure("top", part), accuracy: 0.5)
        XCTAssertEqual(text.text.x - 1, try measure("start", "\(part) description"), accuracy: 1.5)
        XCTAssertEqual(text.top - level.bottom, try measure("under", "\(part) description"), accuracy: 0.5)

        let error = try await scene(Self.card(Self.poi(actions: [.share]), states: [.share: .init(message: "No route.", messageTone: .error)]), width: 340, height: 260)
        XCTAssertEqual(try error.words("No route.", line: 20).text.x - 1 - 12, try measure("start", "\(part) message", "error"), accuracy: 1.5, "its room is a status's")
        let restricted = try await scene(Self.card(Self.poi(restriction: "Staff only.")), width: 340, height: 220)
        XCTAssertEqual(try XCTUnwrap(restricted.columns(of: Self.subtle, tolerance: 12, in: CGRect(x: 6, y: 108, width: 328, height: 6)).first).minX - 1, try measure("start", "\(part) restriction"), accuracy: 0.5)
        let logo = try await scene(Self.card(Self.poi(logo: true)), width: 340, height: 160)
        XCTAssertEqual(try logo.words("Harbour", line: 28).text.x - 65, try measure("toName", "\(part) logo"), accuracy: 1.5)

        let chips: [KozmosPOIServicePresentation] = [.init(id: "a", label: "Vegan", kind: .dietary), .init(id: "b", label: "Halal", kind: .dietary)]
        let sections = try await scene(Self.card(Self.poi(actions: [.share], services: chips)), width: 340, height: 300)
        let share = try XCTUnwrap(sections.bands(of: Self.subtle, in: CGRect(x: 26, y: 80, width: 4, height: 80)).last)
        let heading = try sections.words("Service options", line: 20)
        XCTAssertEqual(heading.text.x - 1, try measure("start", "\(part) section"), accuracy: 1.5)
        XCTAssertEqual(heading.top - share.maxY, try measure("over", "\(part) section"), accuracy: 0.6)
        let first = try XCTUnwrap(sections.bands(of: Self.subtle, in: CGRect(x: 30, y: heading.bottom, width: 10, height: 60)).first)
        XCTAssertEqual(first.minY - heading.bottom, try measure("under", "\(part) section"), accuracy: 0.6)
        let sides = try sections.columns(of: Self.subtle, in: CGRect(x: 6, y: first.minY + 13, width: 200, height: 6))
        XCTAssertGreaterThan(sides.count, 2, "\(sides)")
        if sides.count > 2 { XCTAssertEqual(sides[2].minX - sides[1].maxX, try measure("apart", "\(part) chip"), accuracy: 0.4) }
    }

    /// The card's own 16 is all there is under what it ends with.
    @MainActor func testACardLeavesSixteenUnderWhateverIsLast() async throws {
        let chips: [KozmosPOIServicePresentation] = [.init(id: "a", label: "Vegan", kind: .dietary)]
        let pictures = KozmosPOIPresentation(id: "coffee", name: "Harbour", floorId: "1", floorLabel: "Level 1", buildingLabel: "Main Mall",
                                             media: [.init(id: "1", src: "file:///none.png", alt: "The counter")])
        let grey = "primitives-colors-background-100"
        let ends: [(String, String, AnyView)] = [
            ("a message", grey, AnyView(Self.card(Self.poi(actions: [.share]), states: [.share: .init(message: "Link copied")]))),
            ("a restriction", Self.subtle, AnyView(Self.card(Self.poi(restriction: "Boarding pass needed")))),
            ("pictures", grey, AnyView(Self.card(pictures))),
            ("services", Self.subtle, AnyView(Self.card(Self.poi(services: chips)))),
            ("actions", Self.subtle, AnyView(Self.card(Self.poi(actions: [.share])))),
            ("hours", Self.subtle, AnyView(Self.card(Self.poi(), details: .init(openingHours: Self.hours)))),
            ("tags", Self.subtle, AnyView(Self.card(Self.poi(), details: .init(tags: [.init(id: "a", label: "Free Wi-Fi")])))),
        ]
        for (last, role, view) in ends {
            let tall = UIHostingController(rootView: view.frame(width: 340)).sizeThatFits(in: CGSize(width: 340, height: 1200)).height
            let drawn = try await scene(view, width: 340, height: tall)
            let end = try XCTUnwrap(drawn.bands(of: role, tolerance: 12, in: CGRect(x: 36, y: tall - 60, width: 4, height: 58)).last, "\(last): nothing drawn").maxY
            // The table has three of them; the card has one room for all.
            let state = try Self.table()["POIDetailPanel foot"]?["under \(last)"] == nil ? "under a message" : "under \(last)"
            XCTAssertEqual(tall - 1 - end, try measure("under", "POIDetailPanel foot", state), accuracy: 0.6, last)
        }
    }

    @MainActor func testAPlacesFactsAreTheTables() async throws {
        let part = "POIDetailPanel summary"
        for (state, actions) in [("rest", [KozmosPOIAction.share]), ("last", [])] {
            for scheme in [ColorScheme.light, .dark] {
                let drawn = try await scene(Self.card(Self.poi(actions: actions), details: .init(summary: Self.facts)), width: 340, height: 260, scheme: scheme)
                let row = try XCTUnwrap(Self.table()[part]?[state])
                let value = try drawn.words("4.7", line: 20)
                let lines = try drawn.bands(of: Self.subtle, in: CGRect(x: 30, y: value.middle - 40, width: 4, height: 80))
                XCTAssertEqual(lines.count, state == "last" ? 2 : 2, "\(state), \(scheme): \(lines)")
                guard lines.count >= 2 else { continue }
                XCTAssertEqual(lines[1].maxY - lines[0].minY, row.height?.points ?? 0, accuracy: 0.4, "\(state), \(scheme)")
                XCTAssertEqual(value.middle, (lines[0].minY + lines[1].maxY) / 2, accuracy: 0.8, "\(state), \(scheme)")
                if state == "last" {
                    let end = UIHostingController(rootView: Self.card(Self.poi(), details: .init(summary: Self.facts)).frame(width: 340)).sizeThatFits(in: CGSize(width: 340, height: 900)).height
                    XCTAssertEqual(end - 1 - lines[1].maxY, try measure("under", part, state), accuracy: 0.5)
                } else {
                    let star = try XCTUnwrap(drawn.box(of: XCTUnwrap(row.mark), in: CGRect(x: 20, y: value.top, width: value.text.x - 20, height: 20)), "\(scheme): no mark")
                    // The star is in its box of 20, about 1 clear of its side.
                    XCTAssertEqual(value.text.x - star.maxX, try measure("markToWords", part), accuracy: 2.5, "\(scheme)")
                    XCTAssertEqual(value.text.size, 14)
                }
            }
        }
    }

    @MainActor func testTheHoursStandAsTheTableSays() async throws {
        for (state, open) in [("rest", false), ("open", true)] {
            let drawn = try await scene(POIDetailHours(hours: Self.hours, isOpen: open), width: 300, height: 200)
            let words = try drawn.words("Open until 21:00", line: 20)
            XCTAssertEqual(words.text.x - 1, try measure("start", "POIDetailPanel hours", state), accuracy: 1, state)
            let chevron = try XCTUnwrap(drawn.box(of: Self.muted, in: CGRect(x: 250, y: 8, width: 46, height: 30)), "\(state): no chevron")
            // It is 8 wide in its box of 16.
            XCTAssertEqual(299 - (chevron.midX + 8), try measure("end", "POIDetailPanel hours", state), accuracy: 0.8, state)
            XCTAssertEqual(chevron.midY - words.middle, try measure("level", "POIDetailPanel hours", state), accuracy: 0.8, state)
        }
    }

    @MainActor func testReadMoreStartsWithItsText() async throws {
        let more = POIDetailExtendedContent(details: .init(description: .init(preview: "Read it.", full: "Read it all.")), readMoreLabel: "Read more", readLessLabel: "Read less", tagsLabel: "Tags")
        let drawn = try await scene(more, width: 300, height: 120)
        XCTAssertEqual(try drawn.words("Read more", line: 20).text.x - (try drawn.words("Read it.", line: 20).text.x), try measure("start", "POIDetailPanel Read more"), accuracy: 0.6)
        // The text and the link.
        let whole = UIHostingController(rootView: more.frame(width: 300)).sizeThatFits(in: CGSize(width: 300, height: 900)).height
        XCTAssertEqual(whole - 20, try XCTUnwrap(Self.table()["POIDetailPanel Read more"]?["rest"]?.height?.points), accuracy: 0.4)
    }

    @MainActor func testAGallerysArrowsAreEightApart() async throws {
        let media: [KozmosPOIMediaPresentation] = [.init(id: "1", src: "file:///a.png", alt: "A"), .init(id: "2", src: "file:///b.png", alt: "B")]
        let gallery = KozmosPOIMediaGallery(media: media, label: "Photos", positionLabel: { "\($0) of \($1)" }, unavailableLabel: "None")
        let drawn = try await scene(gallery, width: 340, height: 320)
        let lines = try drawn.columns(of: Self.subtle, in: CGRect(x: 200, y: 17, width: 140, height: 10))
        XCTAssertGreaterThanOrEqual(lines.count, 4, "\(lines)")
        if lines.count >= 4 { XCTAssertEqual(lines[lines.count - 2].minX - lines[lines.count - 3].maxX, try measure("apart", "POIMediaGallery arrow"), accuracy: 0.4) }
    }

    @MainActor func testAPOICardStandsAsTheTableSays() async throws {
        for (state, picture) in [("rest", true), ("words alone", false)] {
            let card = KozmosPOICard(title: "Harbour", category: "Level 1", imageContent: { picture ? AnyView(Color.red) : nil }, actionsContent: { picture ? AnyView(KozmosButton("Share", variant: .outline, emotion: .neutral) {}) : nil })
            let drawn = try await scene(card, width: 300, height: 320)
            let title = try drawn.words("Harbour", line: 28), level = try drawn.words("Level 1", line: 20)
            var top: CGFloat = 1
            if picture {
                let image = try XCTUnwrap(drawn.pixels.boundingBox { r, g, b, _ in r > 200 && g < 80 && b < 80 })
                XCTAssertEqual(image.height, try measure("image", "POICard", state), accuracy: 0.4)
                XCTAssertEqual(image.minY, 1, accuracy: 0.4, "inside the card's line")
                top = image.maxY
            }
            XCTAssertEqual(title.text.x - 1, try measure("start", "POICard", state), accuracy: 1.5, state)
            XCTAssertEqual(title.top - top, try measure("top", "POICard", state), accuracy: 0.5, state)
            XCTAssertEqual(level.top - title.bottom, try measure("between", "POICard", state), accuracy: 0.5, state)
            let end = UIHostingController(rootView: card.frame(width: 300)).sizeThatFits(in: CGSize(width: 300, height: 900)).height
            var last = level.bottom
            if picture {
                let button = try drawn.bands(of: Self.subtle, in: CGRect(x: 40, y: level.bottom, width: 4, height: 90)).dropLast()
                XCTAssertEqual(try XCTUnwrap(button.first).minY - level.bottom, try measure("under", "POICard", state), accuracy: 0.5, "its buttons")
                last = try XCTUnwrap(button.last).maxY
            }
            XCTAssertEqual(end - 1 - last, try measure("bottom", "POICard", state), accuracy: 0.5, state)
        }
        let two = KozmosPOICard(title: "H", actionsContent: { AnyView(HStack(spacing: 8) { KozmosButton("Share", variant: .outline, emotion: .neutral) {}; KozmosButton("Call", variant: .outline, emotion: .neutral) {} }) })
        let drawn = try await scene(two, width: 300, height: 160)
        let lines = try drawn.columns(of: Self.subtle, in: CGRect(x: 6, y: 74, width: 280, height: 10))
        XCTAssertEqual(lines.count, 4, "\(lines)")
        if lines.count == 4 { XCTAssertEqual(lines[2].minX - lines[1].maxX, try measure("apart", "POICard"), accuracy: 0.7, "the example's own row") }
    }

    /// 12 from the description's line to the link's own: its target is what lies between.
    @MainActor func testReadMoreStandsUnderItsDescription() async throws {
        let details = KozmosPOIDetailsPresentation(description: .init(preview: "Family-run.", full: "Family-run since 1998."))
        let drawn = try await scene(POIDetailExtendedContent(details: details, readMoreLabel: "Read more", readLessLabel: "Read less", tagsLabel: "Tags"), width: 300, height: 120)
        let words = try drawn.words("Family-run.", line: 20), more = try drawn.words("Read more", line: 20)
        XCTAssertEqual(more.top - words.bottom, try measure("under", "POIDetailPanel Read more"), accuracy: 0.6)
    }

    @MainActor func testASavedPlaceStandsAsTheTableSays() async throws {
        for (state, saved) in [("rest", false), ("saved", true)] {
            let card = KozmosSaveLocationCard(title: "My car", description: "Level 2", isSaved: saved, onRouteToLocation: saved ? {} : nil)
            let drawn = try await scene(card, width: 340, height: 200)
            let edges = try drawn.bands(of: Self.subtle, in: CGRect(x: 40, y: 0, width: 2, height: 80))
            // The disc's ring is round it: its top and its bottom.
            let disc = CGRect(x: 17, y: edges[1].maxY, width: 48, height: edges[2].minY - edges[1].maxY)
            XCTAssertEqual(disc.height, 48, accuracy: 0.4, state)
            let sides = try drawn.columns(of: Self.subtle, in: CGRect(x: 6, y: disc.midY - 1, width: 70, height: 2))
            XCTAssertEqual(sides.count, 2, "\(state): \(sides)")
            if sides.count == 2 { XCTAssertEqual(sides[1].minX - sides[0].maxX, 48, accuracy: 0.4, "\(state): round") }
            XCTAssertEqual(edges[1].height, try measure("ring", "SaveLocationCard disc", state), accuracy: 0.4, state)
            XCTAssertEqual(disc.minY - 1, try measure("start", "SaveLocationCard", state), accuracy: 0.6, state)
            let end = UIHostingController(rootView: card.frame(width: 340)).sizeThatFits(in: CGSize(width: 340, height: 900)).height
            // One row of buttons of 44.
            let bottom = try measure("bottom", "SaveLocationCard", state), rows = try measure("rows", "SaveLocationCard", state)
            XCTAssertEqual(end - 1 - bottom - 44 * rows - disc.maxY, try measure("toActions", "SaveLocationCard", state), accuracy: 0.6, state)
        }
    }

    // MARK: Results

    private static func result(chosen: Bool = false, featured: Bool = false, available: Bool = true, off: Bool = false) -> KozmosPOIResultPresentation {
        .init(poiId: "coffee", resultIndex: 1, selected: chosen, featured: featured, available: available, unitLabel: "Unit 4", actions: chosen ? [.init(action: .share, label: "Share", disabled: off), .init(action: .details, label: "Details", disabled: off)] : [])
    }
    @MainActor private static func row(_ result: KozmosPOIResultPresentation, open: KozmosPOIAvailability? = nil, logo: Bool = false, services: [KozmosPOIServicePresentation]? = nil, style: KozmosPOIResultPresentationStyle = .sdk) -> some View {
        KozmosPOIResultCard(poi: poi(open: open, logo: logo, services: services), result: result, onSelect: { _ in }, onAction: { _, _ in }, presentationStyle: style)
    }

    @MainActor private static var results: [Drawing] {
        var all: [Drawing] = []
        let plain = { (chosen: Bool, featured: Bool) in KozmosPOIResultPresentation(poiId: "coffee", resultIndex: 1, selected: chosen, featured: featured, unitLabel: "Unit 4") }
        for (state, chosen, featured) in [("rest", false, false), ("chosen", true, false), ("featured", false, true), ("featured and chosen", true, true)] {
            all.append(draw("POIResultCard", state, width: 320, height: 150, also: [muted, ink], skip: featured ? CGRect(x: 0, y: 0, width: 320, height: 24) : nil, said: "Harbour") { row(plain(chosen, featured)) })
        }
        all.append(draw("POIResultCard", "unavailable", width: 320, height: 150, also: [muted, subtle], said: "Harbour") { row(result(available: false)) })
        all.append(draw("POIResultCard", "older look, chosen", width: 320, height: 150, also: [muted, ink, theme600]) { row(plain(true, false), style: .legacy) })
        for (state, available) in [("rest", true), ("unavailable", false)] {
            all.append(draw("POIResultCard category", state, width: 320, height: 150, within: CGRect(x: 15, y: 38, width: 200, height: 20), on: ground, said: "Food & drink") { row(result(available: available)) })
            all.append(draw("POIResultCard place", state, width: 320, height: 150, within: CGRect(x: 15, y: 60, width: 250, height: 20), on: ground, said: "Unit 4 · Level 1 · Main Mall") { row(result(available: available)) })
            all.append(draw("POIResultCard chip", state, width: 320, height: 170, within: CGRect(x: 15, y: 82, width: 58, height: 30), on: ground, said: "Vegan") {
                row(result(available: available), services: [.init(id: "a", label: "Vegan", kind: .dietary), .init(id: "b", label: "Halal", kind: .dietary)])
            })
            all.append(draw("POIResultCard status", available ? "open" : "unavailable", width: 320, height: 170, within: CGRect(x: 15, y: 82, width: 100, height: 22), on: ground, said: "Open") { row(result(available: available), open: .open) })
        }
        all.append(draw("POIResultCard logo", "rest", width: 320, height: 150, within: CGRect(x: 252, y: 14, width: 54, height: 64), on: ground, also: ["primitives-colors-background-100"]) { row(result(), logo: true) })
        for (state, off) in [("rest", false), ("disabled", true)] {
            all.append(draw("POIResultCard action", state, width: 320, height: 220, within: CGRect(x: 15, y: 98, width: 78, height: 52), on: "semantics-result-selected-surface", said: "Share") { row(result(chosen: true, off: off)) })
        }

        let items = (1...3).map { index in
            KozmosPOIResultListItem(poi: .init(id: "\(index)", name: "Place \(index)", categoryLabel: "Shops", floorId: "1", floorLabel: "Level 1", buildingLabel: "Mall", media: [], actions: []), result: .init(poiId: "\(index)", resultIndex: index))
        }
        all.append(draw("POIResultGroup", "rest", width: 320, height: 200, also: [muted, ink, "semantics-result-selected-surface"]) {
            KozmosPOIResultGroup(items: items, label: "3 results", showMoreLabel: { "Show \($0) more" }, onSelect: { _ in })
        })
        for (state, open) in [("rest", false), ("open", true)] {
            all.append(draw("POIResultGroup more", state, width: 320, height: open ? 440 : 200, within: CGRect(x: 1, y: open ? 268 : 88, width: 318, height: 60), said: open ? "Hide" : "Show 2 more",
                            glyph: AnyView(KozmosPartMark(open ? "chevron-up" : "chevron-down", size: 16)), markIn: CGRect(x: open ? 172 : 196, y: open ? 286 : 104, width: 24, height: 26)) {
                KozmosPOIResultGroup(items: items, label: "3 results", expanded: open, showMoreLabel: { "Show \($0) more" }, hideLabel: "Hide", onSelect: { _ in })
            })
        }
        all.append(draw("POIResultList empty", "rest", width: 320, height: 130, on: ground, skip: CGRect(x: 8, y: 8, width: 304, height: 64)) {
            KozmosPOIResultList(items: [], resultCountLabel: "", onSelect: { _ in }) { KozmosEmptyState(title: "No places found", description: "Try another word.") }
        })
        return all
    }

    @MainActor func testAResultsPartsStandAsTheTableSays() async throws {
        let part = "POIResultCard"
        let card = try await scene(Self.row(Self.result(chosen: true), open: .open, services: [.init(id: "a", label: "Vegan", kind: .dietary), .init(id: "b", label: "Halal", kind: .dietary)]), width: 320, height: 260)
        let name = try card.words("Harbour", line: 22.5), place = try card.words("Unit 4 · Level 1 · Main Mall", line: 20)
        XCTAssertEqual(name.text.x - 1, try measure("start", part), accuracy: 1.5)
        XCTAssertEqual(name.top - 1, try measure("top", part), accuracy: 0.5)
        XCTAssertEqual(CGFloat(place.text.words.components(separatedBy: " · ").count), try measure("parts", "\(part) place"))
        let chip = try XCTUnwrap(card.bands(of: Self.subtle, in: CGRect(x: 32, y: place.bottom, width: 4, height: 40)).first)
        let sides = try card.columns(of: Self.subtle, tolerance: 12, in: CGRect(x: 6, y: chip.minY + 10, width: 200, height: 2)).filter { $0.width > 0.9 }
        XCTAssertGreaterThan(sides.count, 2, "\(sides)")
        if sides.count > 2 { XCTAssertEqual(sides[2].minX - sides[1].maxX, try measure("apart", "\(part) chip"), accuracy: 0.7, "\(sides)") }

        let plain = try await scene(Self.row(Self.result(chosen: true), open: .open), width: 320, height: 260)
        let open = try plain.words("Open", line: 16)
        XCTAssertEqual(open.top - (try plain.words("Unit 4 · Level 1 · Main Mall", line: 20).bottom), try measure("over", "\(part) status", "open"), accuracy: 0.6)
        // The rule, then the buttons' edges, and the card's own.
        let lines = try plain.bands(of: Self.subtle, in: CGRect(x: 40, y: open.bottom, width: 4, height: 120))
        XCTAssertEqual(lines.count, 4, "\(lines)")
        guard lines.count == 4 else { return }
        XCTAssertEqual(lines[1].minY - lines[0].maxY, try measure("over", "\(part) action"), accuracy: 0.4)
        XCTAssertEqual(lines[3].minY - lines[2].maxY, try measure("under", "\(part) action"), accuracy: 0.4)
        let across = try plain.columns(of: Self.subtle, in: CGRect(x: 6, y: lines[1].minY + 15, width: 300, height: 14))
        XCTAssertEqual(across.count, 4, "\(across)")
        if across.count == 4 { XCTAssertEqual(across[2].minX - across[1].maxX, try measure("apart", "\(part) action"), accuracy: 0.4) }

        let older = try await scene(Self.row(.init(poiId: "coffee", resultIndex: 1, selected: true), style: .legacy), width: 320, height: 150)
        let edge = try XCTUnwrap(older.columns(of: Self.theme600, in: CGRect(x: 0, y: 44, width: 20, height: 2)).first)
        XCTAssertEqual(edge.width - 1, try measure("edgeInside", part, "older look, chosen"), accuracy: 0.4)
    }

    @MainActor func testAListOfResultsIsTheTables() async throws {
        let items = (1...2).map { index in
            KozmosPOIResultListItem(poi: .init(id: "\(index)", name: "Place \(index)", categoryLabel: "Shops", floorId: "1", floorLabel: "Level 1", media: [], actions: []), result: .init(poiId: "\(index)", resultIndex: index))
        }
        let list = KozmosPOIResultList(items: items, resultCountLabel: "", onSelect: { _ in })
        let drawn = try await scene(list, width: 320, height: 320, page: Color(.sRGB, red: 1, green: 0, blue: 1, opacity: 1))
        let cards = drawn.pixels.cropped(to: CGRect(x: 100, y: 0, width: 4, height: 320)).bands { r, g, b, _ in !(r > 180 && g < 60 && b > 180) }.filter { $0.height > 60 }
        XCTAssertEqual(cards.count, 2, "\(cards)")
        guard cards.count == 2 else { return }
        XCTAssertEqual(cards[0].minY, try measure("over", "POIResultList"), accuracy: 0.6)
        XCTAssertEqual(cards[1].minY - cards[0].maxY, try measure("apart", "POIResultList"), accuracy: 1)
        XCTAssertEqual(try measure("over", "POIResultList empty"), 0)
        let empty = KozmosPOIResultList(items: [], resultCountLabel: "", onSelect: { _ in }) { KozmosEmptyState(title: "No places found") }
        let box = try await scene(empty, width: 320, height: 120, page: Color(.sRGB, red: 0, green: 0, blue: 0, opacity: 1))
        var gone: CGFloat = 0
        while gone < 20, box.pixels.pixel(at: CGPoint(x: gone + 0.2, y: gone + 0.2)).r < 40 { gone += 1 / box.pixels.scale }
        guard case .points(let corner)? = try XCTUnwrap(Self.table()["POIResultList empty"]?["rest"]).corner else { return XCTFail("no corner") }
        XCTAssertEqual(gone / 0.293, corner, accuracy: 2, "the empty list's corner")
        // One line of an edge between two rows of a group.
        let group = try await scene(KozmosPOIResultGroup(items: items, label: "2 results", expanded: true, showMoreLabel: { "\($0) more" }, hideLabel: "Hide", onSelect: { _ in }), width: 320, height: 320)
        for line in try group.bands(of: Self.subtle, in: CGRect(x: 290, y: 0, width: 4, height: 320)) { XCTAssertEqual(line.height, try measure("lines", "POIResultGroup"), accuracy: 0.4, "\(line)") }
    }
}

private extension KozmosMapStatusPillTone {
    /// The pill's own glyph for its tone, where it draws one that stands still.
    @MainActor var glyphHere: AnyView? {
        switch self {
        case .success: return AnyView(KozmosPartMark("check", size: 20))
        case .danger: return AnyView(KozmosPartMark("alert-triangle", size: 20))
        case .warning: return AnyView(KozmosPartMark("turn-back", size: 20))
        case .info: return AnyView(KozmosPartMark("info-circle", size: 20))
        default: return nil
        }
    }
}

/// A drawing of places with its texts and its pixels in the same place.
struct PlaceScene {
    struct Words {
        let text: DrawnText
        let line: CGFloat
        private var lift: CGFloat {
            let font = UIFont.systemFont(ofSize: text.size)
            return (font.ascender + font.descender) / 2
        }
        /// The middle of the first line, up from its baseline by the font's own
        /// measures, and half its line over and under it.
        var middle: CGFloat { text.baselines[0] - lift }
        var top: CGFloat { middle - line / 2 }
        var bottom: CGFloat { text.baselines[text.baselines.count - 1] - lift + line / 2 }
    }

    let texts: [DrawnText]
    let pixels: DrawnPixels
    let scheme: ColorScheme

    @MainActor static func draw(_ view: some View, width: CGFloat, height: CGFloat, scheme: ColorScheme = .light, direction: LayoutDirection = .leftToRight,
                                page: Color = KozmosColors.primitivesColorsBackground0, textSize: DynamicTypeSize = .large) async throws -> PlaceScene {
        let whole = view.frame(width: width, height: height, alignment: .topLeading).background(page).ignoresSafeArea()
            .environment(\.colorScheme, scheme).environment(\.layoutDirection, direction).dynamicTypeSize(textSize)
        let drawn = try await RenderedPixels.render(whole, size: CGSize(width: width, height: height))
        return PlaceScene(texts: DrawnTexts.read(whole, width: width, height: height, at: textSize), pixels: try DrawnPixels(XCTUnwrap(drawn.image.cgImage), scale: drawn.scale), scheme: scheme)
    }

    func words(_ said: String, line: CGFloat) throws -> Words {
        Words(text: try XCTUnwrap(texts.first { $0.words == said }, "\"\(said)\" is not drawn: \(texts)"), line: line)
    }

    /// More of the role's colour than of the page's, or within `tolerance`.
    @MainActor private func isInk(_ role: String, _ tolerance: Int?) throws -> (UInt8, UInt8, UInt8, UInt8) -> Bool {
        let ink = try KozmosLooksTableTestCase.resolve(role, on: "primitives-colors-background-0", in: scheme)
        if let tolerance { return DrawnPixels.matches(ink, tolerance: tolerance) }
        let page = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground0, in: scheme)
        let far = max(abs(Int(ink.r) - Int(page.r)), abs(Int(ink.g) - Int(page.g)), abs(Int(ink.b) - Int(page.b)))
        return DrawnPixels.matches(ink, tolerance: min(60, far / 2))
    }

    /// The runs of the role's colour down an area, as wide as the area: a
    /// letter in it is not one.
    @MainActor func bands(of role: String, tolerance: Int? = 30, in area: CGRect) throws -> [CGRect] {
        try pixels.cropped(to: area).bands(where: isInk(role, tolerance)).filter { $0.width > area.width - 0.4 }.map { $0.offsetBy(dx: area.minX, dy: area.minY) }
    }

    /// The runs of the role's colour across an area, as tall as the area: a
    /// letter in it is not one.
    @MainActor func columns(of role: String, tolerance: Int? = 30, in area: CGRect) throws -> [CGRect] {
        let isInk = try isInk(role, tolerance), step = 1 / pixels.scale
        var runs: [CGRect] = []
        var x = area.minX
        while x < area.maxX {
            let box = pixels.boundingBox(in: CGRect(x: x, y: area.minY, width: step, height: area.height), where: isInk)
            if let box, box.height > area.height - 0.4 {
                if let last = runs.last, box.minX - last.maxX < step / 2 { runs[runs.count - 1] = last.union(box) } else { runs.append(box) }
            }
            x += step
        }
        return runs
    }

    @MainActor func box(of role: String, tolerance: Int? = nil, in area: CGRect) throws -> CGRect? {
        try pixels.boundingBox(in: area, where: isInk(role, tolerance))
    }
}
#endif
