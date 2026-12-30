#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// How the place parts draw, held to the web's and Figma's: sizes, edges and
/// colours read from what is drawn.
final class KozmosPlacesLookTests: XCTestCase {
    private typealias Match = (UInt8, UInt8, UInt8) -> Bool
    private let isRed: Match = { r, g, b in r > 240 && g < 20 && b < 20 }
    private let isBlack: Match = { r, g, b in r < 40 && g < 40 && b < 40 }
    private let red = Color(.sRGB, red: 1, green: 0, blue: 0, opacity: 1)

    @MainActor private func near(_ colour: Color, _ tolerance: Int = 3, in scheme: ColorScheme = .light) throws -> Match {
        let want = try DrawnPixels.resolved(colour, in: scheme)
        return { r, g, b in
            abs(Int(r) - Int(want.r)) <= tolerance && abs(Int(g) - Int(want.g)) <= tolerance && abs(Int(b) - Int(want.b)) <= tolerance
        }
    }

    /// Drawn at the top of a red page, where a part's own box is what is not
    /// red.
    @MainActor private func draw(_ view: some View, width: CGFloat = 370, height: CGFloat = 400, _ scheme: ColorScheme = .light) async throws -> RenderedPixels {
        try await RenderedPixels.render(
            view.frame(width: width, height: height, alignment: .topLeading).background(red).ignoresSafeArea().environment(\.colorScheme, scheme),
            size: CGSize(width: width, height: height))
    }

    @MainActor private func box(_ drawn: RenderedPixels, in region: CGRect = CGRect(x: 0, y: 0, width: 370, height: 400)) throws -> CGRect {
        try XCTUnwrap(drawn.boundingBox(in: region, where: { !self.isRed($0, $1, $2) }), "nothing drawn")
    }

    @MainActor private func height(_ view: some View, width: CGFloat = 370) -> CGFloat {
        UIHostingController(rootView: view).sizeThatFits(in: CGSize(width: width, height: 2000)).height
    }

    @MainActor func testACategorysIconFillsItsTwentyEight() async throws {
        let ink = try near(KozmosColors.primitivesColorsTheme600, 40)
        let icon = KozmosIcon("home-line", size: .md)
        let drawn = try await draw(KozmosCategoryField(label: "", onClear: {}) { icon })
        let mark = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 6, y: 6, width: 46, height: 36), where: ink), "no icon")
        XCTAssertGreaterThan(mark.height, 22, "drawn at its own 20, not the field's 28: \(mark)")
    }

    /// The lists' box and levels: a 1 edge that shows on the dark page too, 4
    /// in, and levels 44 square at the control corner.
    @MainActor func testAFloorListsBoxHasAnEdgeAndItsLevelsAreFortyFour() async throws {
        let floors = ["3", "2", "1"].map { KozmosFloorPresentation(id: $0, label: "Level \($0)", shortLabel: $0) }
        for variant in [KozmosFloorSelectorVariant.verticalList, .horizontalList] {
            for scheme in [ColorScheme.light, .dark] {
                let name = "\(variant), \(scheme)"
                let drawn = try await draw(KozmosFloorSelector(floors: floors, selectedFloor: .constant("3"), variant: variant).padding(20), scheme)
                let level = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 0, y: 0, width: 370, height: 400), where:
                    near(KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle, in: scheme)), "\(name): no level")
                XCTAssertEqual(level.width, 44, accuracy: 0.7, name)
                XCTAssertEqual(level.height, 44, accuracy: 0.7, name)
                XCTAssertEqual(level.minX, 25, accuracy: 0.7, "\(name): 4 inside the box's 1 edge, at 20")
                // 6 in from both sides is inside a corner of 16 and outside a circle's.
                let corner = drawn.color(at: CGPoint(x: level.minX + 6, y: level.maxY - 6))
                XCTAssertTrue(try near(KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle, in: scheme)(corner.r, corner.g, corner.b), "\(name): a circle")
                let edge = drawn.color(at: CGPoint(x: 20.5, y: level.midY))
                XCTAssertTrue(try near(KozmosColors.semanticsBorderSubtle, 6, in: scheme)(edge.r, edge.g, edge.b), "\(name): no edge, \(edge)")
            }
        }
    }

    /// Nothing chosen reads as nothing chosen.
    @MainActor func testALanguagePlaceholderIsMuted() async throws {
        let languages = [KozmosLanguageOption(id: "en", label: "English"), KozmosLanguageOption(id: "de", label: "Deutsch")]
        func ink(_ locale: String) async throws -> Int {
            let state = KozmosLanguageSwitcherState(languages: languages, selectedLocale: locale, disabled: false, pending: false, error: nil, label: "Language", placeholder: "English", pendingLabel: "")
            let drawn = try await draw(KozmosLanguageSwitcherTrigger(state: state))
            return drawn.count(in: CGRect(x: 0, y: 0, width: 90, height: 48), where: isBlack)
        }
        let chosen = try await ink("en"), none = try await ink("")
        XCTAssertGreaterThan(chosen, 20, "a language chosen is in the ink")
        XCTAssertEqual(none, 0, "the placeholder reads as a choice made")
    }

    /// A linked credit is medium, as every link is; one with nowhere to go is not.
    @MainActor func testALinkedCreditIsMedium() async throws {
        let words = "OpenStreetMap contributors and everyone"
        func ink(_ weight: Font.Weight) async throws -> CGFloat {
            let drawn = try await draw(Text(verbatim: words).kozmosFont(.tiny, weight: weight).foregroundColor(.black).background(Color.white).padding(10))
            return try box(drawn).width
        }
        let regular = try await ink(.regular), medium = try await ink(.medium)
        XCTAssertGreaterThan(medium - regular, 1, "the two weights cannot be told apart here")
        for (href, want) in [("https://www.openstreetmap.org/copyright", medium), (nil, regular)] {
            let part = KozmosMapAttribution(credits: [.init(id: "o", label: words, href: href)], showBrand: false, showCredits: true, appearance: .surface)
            let drawn = try await draw(part)
            let text = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 0, y: 0, width: 370, height: 60), where: near(KozmosColors.primitivesColorsForeground0, 150)), "no credit")
            XCTAssertEqual(text.width, want, accuracy: 2, href == nil ? "plain" : "linked")
        }
    }

    /// A control with nothing to call is not drawn.
    @MainActor func testZoomIsDrawnOnlyWhereItIsGiven() {
        XCTAssertEqual(height(KozmosMapControlsGroup(onMyLocation: {})), 48, accuracy: 0.5, "the location alone")
        XCTAssertEqual(height(KozmosMapControlsGroup(onZoomIn: {})), 48, accuracy: 0.5, "one of the pair alone")
        XCTAssertEqual(height(KozmosMapControlsGroup(onZoomIn: {}, onZoomOut: {})), 97, accuracy: 0.5, "the pair and its line")
        XCTAssertEqual(height(KozmosMapControlsGroup(onZoomIn: {}, onZoomOut: {}, onMyLocation: {})), 153, accuracy: 0.5, "the pair and the location")
    }

    /// Links in the theme's text colour, side by side; an answer muted.
    @MainActor func testTheInformationPanelsLinksAndAnswers() async throws {
        let theme = try near(KozmosColors.primitivesColorsTheme600, 12), muted = try near(KozmosColors.primitivesColorsForeground400, 12)
        let below = CGRect(x: 0, y: 90, width: 370, height: 310)
        let links = KozmosMapInfoContent(title: "H", links: [.init(id: "a", label: "Contact support", href: "https://example.com/a"), .init(id: "b", label: "Privacy policy", href: "https://example.com/b")])
        let drawn = try await draw(KozmosMapInfoPanel(content: links, onClose: {}))
        let row = try XCTUnwrap(drawn.boundingBox(in: below, where: theme), "the links are not in the theme's colour")
        XCTAssertLessThan(row.height, 24, "stacked, not side by side: \(row)")
        XCTAssertGreaterThan(row.width, 180, "\(row)")

        let faq = KozmosMapInfoContent(title: "H", faqs: [.init(id: "a", question: "", answer: "Open the floor selector and choose a level, then look for the lift.")])
        let open = try await draw(KozmosMapInfoPanel(content: faq, faqLabel: "", expandedFAQ: .constant("a"), onClose: {}))
        let answer = try XCTUnwrap(open.boundingBox(in: CGRect(x: 0, y: 150, width: 370, height: 250), where: muted), "the answer is not muted")
        XCTAssertGreaterThan(answer.height, 26, "one line, cut: \(answer)")
        XCTAssertEqual(answer.minX, 24, accuracy: 2, "level with the panel's other words")
    }

    /// The card is as wide as its room, edged, at a container's corner.
    @MainActor func testAPlaceCardFillsItsRoomAndHasAnEdge() async throws {
        for scheme in [ColorScheme.light, .dark] {
            let drawn = try await draw(KozmosPOICard(title: "H").padding(20), scheme)
            let edge = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 0, y: 0, width: 370, height: 400), where: near(KozmosColors.semanticsBorderSubtle, 6, in: scheme)), "\(scheme): no edge")
            XCTAssertEqual(edge.minX, 20, accuracy: 0.5, "\(scheme)")
            XCTAssertEqual(edge.width, 330, accuracy: 0.7, "\(scheme)")
        }
    }

    /// A fact's icon is its kind's, in the theme's text colour, as a tone's
    /// words are in the tone's. The contract's JSON carries the kind.
    @MainActor func testASummaryFactDrawsItsKindsIcon() async throws {
        let theme = try near(KozmosColors.primitivesColorsTheme600, 12)
        func fact(_ kind: String) throws -> KozmosPOIDetailSummary {
            try JSONDecoder().decode(KozmosPOIDetailSummary.self, from: Data(#"{"id":"a","kind":"\#(kind)","label":"Fact","value":"HH"}"#.utf8))
        }
        for kind in ["rating", "accessibility", "dietary", "crowd"] {
            let drawn = try await draw(POIDetailSummary(items: [fact(kind)]).background(Color.white))
            let icon = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 0, y: 0, width: 370, height: 80), where: theme), "\(kind): no icon")
            XCTAssertEqual(max(icon.width, icon.height), 18, accuracy: 3, "\(kind): 20 square")
        }
        for kind in ["price", "property", "a kind made later"] {
            let drawn = try await draw(POIDetailSummary(items: [fact(kind)]).background(Color.white))
            XCTAssertNil(drawn.boundingBox(in: CGRect(x: 0, y: 0, width: 370, height: 80), where: theme), "\(kind): an icon that says nothing")
        }
    }

    /// An address that is not HTTPS is no icon. It crashed the panel: the
    /// layout of an icon and its words was given the words alone.
    @MainActor func testASummaryFactWithAnUnsafeIconDrawsItsWords() async throws {
        let drawn = try await draw(POIDetailSummary(items: [KozmosPOIDetailSummary(id: "a", label: "Fact", value: "HH", iconUrl: "http://example.com/a.png")]).background(Color.white))
        XCTAssertNotNil(drawn.boundingBox(in: CGRect(x: 0, y: 0, width: 370, height: 80), where: isBlack), "no words")
    }

    private func result(unit: String? = nil, services: [KozmosPOIServicePresentation]? = nil, restriction: String? = nil) -> KozmosPOIResultCard {
        KozmosPOIResultCard(
            poi: KozmosPOIPresentation(id: "a", name: "Harbour Coffee", floorLabel: "Level 1", buildingLabel: "Main Mall",
                                       accessRestrictions: restriction == nil ? nil : .present, accessRestrictionsLabel: restriction, services: services),
            result: KozmosPOIResultPresentation(poiId: "a", resultIndex: 1, unitLabel: unit), onSelect: { _ in })
    }

    /// A unit is narrower than a floor, and a visitor is told both.
    @MainActor func testAResultNamesItsUnit() async throws {
        XCTAssertTrue(result(unit: "Unit 114").accessibilityDescription.contains("Unit 114 · Level 1 · Main Mall"), result(unit: "Unit 114").accessibilityDescription)
        XCTAssertFalse(result().accessibilityDescription.contains("·  ·"))
        let muted = try near(KozmosColors.primitivesColorsForeground400, 60)
        func line(_ card: KozmosPOIResultCard) async throws -> CGFloat {
            let drawn = try await draw(card.background(Color.white))
            return try XCTUnwrap(drawn.boundingBox(in: CGRect(x: 8, y: 8, width: 354, height: 70), where: muted)).width
        }
        let with = try await line(result(unit: "Unit 114")), without = try await line(result())
        XCTAssertGreaterThan(with, without + 40, "said, not drawn")
    }

    /// The restriction first, in the alert's text colour, then the services;
    /// drawn as pills and said with the row.
    @MainActor func testAResultShowsItsRestrictionAndServices() async throws {
        let card = result(services: [.init(id: "s", label: "Step-free", kind: .accessibility), .init(id: "v", label: "Vegan options", kind: .dietary)], restriction: "Boarding pass needed")
        XCTAssertTrue(card.accessibilityDescription.contains("Boarding pass needed, Step-free, Vegan options"), card.accessibilityDescription)
        for scheme in [ColorScheme.light, .dark] {
            let drawn = try await draw(card, scheme)
            let whole = CGRect(x: 4, y: 4, width: 362, height: 200)
            let words = try XCTUnwrap(drawn.boundingBox(in: whole, where: near(KozmosColors.semanticsEmotionAlertText, 12, in: scheme)), "\(scheme): no restriction")
            XCTAssertGreaterThan(words.minY, 58, "\(scheme): over the location line")
            let row = CGRect(x: words.maxX + 12, y: words.minY, width: 100, height: words.height)
            let pill = try XCTUnwrap(drawn.boundingBox(in: row, where: near(KozmosColors.primitivesColorsBackground100, 2, in: scheme)), "\(scheme): no service beside it")
            XCTAssertLessThan(words.minX, 32, "\(scheme): the restriction leads")
            XCTAssertGreaterThan(pill.width, 50, "\(scheme)")
        }
        // 12, the name's 22.5 and the place's 20 with 2 between, 6, a pill's
        // 16 with 3 above and below, 12, all inside the card's line.
        XCTAssertEqual(height(card, width: 500), 98.5, accuracy: 1.5, "one row of pills")
        XCTAssertFalse(result(restriction: nil).accessibilityDescription.contains(", ,"))
    }

    /// The count said before the list takes no room above it.
    @MainActor func testAResultListStartsWithItsFirstResult() async throws {
        let item = KozmosPOIResultListItem(poi: KozmosPOIPresentation(id: "a", name: "H"), result: KozmosPOIResultPresentation(poiId: "a", resultIndex: 1))
        let drawn = try await draw(KozmosPOIResultList(items: [item], resultCountLabel: "1 result", onSelect: { _ in }))
        XCTAssertEqual(try box(drawn).minY, 0, accuracy: 0.5)
    }

    /// An empty state pads itself, and is compact in the list's box; words
    /// alone are given the room.
    @MainActor func testAnEmptyResultListIsAsTallAsItsMessage() {
        func empty(@ViewBuilder _ content: () -> some View) -> CGFloat {
            height(KozmosPOIResultList(items: [], resultCountLabel: "No results", onSelect: { _ in }, emptyState: content))
        }
        let message = KozmosEmptyState(title: "No places match", description: "Try another word.")
        let compact = KozmosEmptyState(title: "No places match", description: "Try another word.", size: .compact)
        XCTAssertEqual(empty { message }, height(compact), accuracy: 0.5)
        XCTAssertEqual(empty { compact }, height(compact), accuracy: 0.5)
        XCTAssertEqual(empty { Text("No places match") }, height(Text("No places match")) + 48, accuracy: 0.5)
    }

    /// Each button is as wide as its words need, on one line, and they share
    /// what is left; where both do not fit they stack, full width.
    @MainActor func testASavedPlacesButtonsKeepTheirWordsOnOneLine() async throws {
        let card = KozmosSaveLocationCard(isSaved: true, onSaveToggle: {}, onRouteToLocation: {})
        let green = try near(KozmosColors.componentsPrimaryButtonsSuccessButtonBackgroundIdle)
        let wide = try await draw(card), tight = try await draw(card, width: 240)
        let guide = try XCTUnwrap(wide.boundingBox(in: CGRect(x: 0, y: 0, width: 370, height: 300), where: green), "no button")
        XCTAssertEqual(guide.maxX, 370 - 17, accuracy: 0.7, "the row is filled")
        XCTAssertLessThan(guide.width, 150, "half the row, whatever its words are")
        XCTAssertEqual(height(card), height(KozmosSaveLocationCard(isSaved: true, onSaveToggle: {})), accuracy: 0.5, "a button of two lines")
        let narrow = try XCTUnwrap(tight.boundingBox(in: CGRect(x: 0, y: 0, width: 240, height: 300), where: green), "no button")
        XCTAssertEqual(narrow.width, 240 - 34, accuracy: 0.7, "stacked, full width")
        XCTAssertEqual(narrow.height, 44, accuracy: 0.7)
    }
}
#endif
