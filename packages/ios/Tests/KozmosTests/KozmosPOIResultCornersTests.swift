#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// Decision 359: a place card keeps what it says to its four corners. The name
/// is 4 under the corner's tab, or 12 from the top with no tab; the logo is 16
/// from the top and from the end, whatever the tab; every line after the name
/// ends 12 from the foot, and so does the time, at the end. The press is 80
/// tall at least, its tab included. React's PlaceCardCorners.spec.tsx and
/// Compose's KozmosPOIResultCornersTest hold the same cases to the same
/// numbers.
final class KozmosPOIResultCornersTests: XCTestCase {
    private struct Case {
        var named: String
        var name = "Coffee House"
        var category: String?
        var hours: String?
        var logo = true
        var number = true
        var featured = false
        var badge: String?
        var services: [KozmosPOIServicePresentation]?
        var summary: String?
        var live: KozmosLiveStatusPresentation?
        var time: String? = "7 min"
        var band: KozmosTravelTimeBand?
        var includes: String?
        var style = KozmosPOIResultPresentationStyle.sdk

        /// Its last line's words, and how tall that line is.
        var last: (String, CGFloat) { live != nil ? ("Busy", 16) : hours.map { ($0, 16) } ?? ("Ground floor", 20) }
        /// The first after the name.
        var first: String { category ?? "Ground floor" }
        var says: String? { band == .moreThanTenMinutes ? "More than 10 min" : time }
        var tabbed: Bool { number || featured || badge != nil }
    }

    /// An app is told one or two words; more than that wraps all the same.
    private static let tooLong = "Far longer than the words in a corner should ever be"
    private static let cases: [Case] = [
        Case(named: "a number and a logo"),
        Case(named: "a number, its category and a logo", category: "Café"),
        Case(named: "a number, four lines and a logo", category: "Café", hours: "Open until 20:00"),
        Case(named: "Featured and a logo", featured: true),
        Case(named: "a logo", number: false),
        Case(named: "a name on two lines and a logo", name: "Northfield Artisan Bakery and Coffee Roastery", number: false),
        Case(named: "a number", logo: false),
        Case(named: "a summary, a live status and a logo", summary: "The calmest of the three lounges, before security.",
             live: .init(state: .busy, label: "Busy")),
        Case(named: "a logo and what its time includes", includes: "Includes security (about 8 min)"),
        Case(named: "a long time", logo: false, band: .moreThanTenMinutes),
        Case(named: "two lines", logo: false, number: false),
        Case(named: "a label and a logo", badge: "Barrierefrei"),
        Case(named: "a long label and a logo", badge: tooLong),
        Case(named: "a long label and a time", logo: false, badge: tooLong),
        Case(named: "a long label alone", logo: false, badge: tooLong, time: nil),
    ]

    private static func item(_ given: Case) -> KozmosPOIResultListItem {
        .init(
            poi: .init(id: "coffee", name: given.name, categoryLabel: given.category, floorId: "0", floorLabel: "Ground floor",
                       logo: given.logo ? .init(src: "file:///none.png", alt: "Coffee House") : nil, availability: .open,
                       availabilityLabel: given.hours, services: given.services, actions: []),
            result: .init(poiId: "coffee", resultIndex: 7, featured: given.featured,
                          travelEstimate: given.time.map {
                              .init(durationSeconds: 420, durationLabel: $0, band: given.band,
                                    breakdown: given.includes.map { [.init(kind: .securityQueue, durationSeconds: 480, label: $0)] } ?? [])
                          },
                          badge: given.badge.map { .init(label: $0) }, summary: given.summary, liveStatus: given.live))
    }

    /// The result as a card, or as the only row of a group: both have 1 of
    /// line round the press.
    @MainActor private static func view(_ given: Case, row: Bool) -> AnyView {
        let item = item(given)
        return row
            ? AnyView(KozmosPOIResultGroup(items: [item], label: "Coffee", numbered: given.number, presentationStyle: given.style, onSelect: { _ in }))
            : AnyView(KozmosPOIResultCard(poi: item.poi, result: item.result, numbered: given.number, onSelect: { _ in }, presentationStyle: given.style))
    }

    @MainActor private static func tall(_ view: some View, width: CGFloat, at size: DynamicTypeSize = .large) -> CGFloat {
        UIHostingController(rootView: view.frame(width: width).dynamicTypeSize(size)).sizeThatFits(in: CGSize(width: width, height: 4000)).height
    }

    /// Where a card's parts are drawn, from the press's own top, foot and ends.
    private struct Places {
        let scene: PlaceScene
        let width: CGFloat
        /// The press's height.
        let height: CGFloat
        let tab: CGRect?
        let logo: CGRect?

        func top(_ said: String, line: CGFloat) throws -> CGFloat { try scene.words(said, line: line).top - 1 }
        func foot(_ said: String, line: CGFloat) throws -> CGFloat { height + 1 - (try scene.words(said, line: line).bottom) }
    }

    /// Left to right; a right-to-left drawing is read through a mirror.
    @MainActor private func places(_ given: Case, row: Bool = false, width: CGFloat = 360, size: DynamicTypeSize = .large,
                                   scheme: ColorScheme = .light, direction: LayoutDirection = .leftToRight) async throws -> Places {
        let view = Self.view(given, row: row)
        let height = Self.tall(view, width: width, at: size)
        let scene = try await PlaceScene.draw(view, width: width, height: height, scheme: scheme, direction: direction, textSize: size)
        let ground = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground0, in: scheme)
        func mirrored(_ box: CGRect) -> CGRect {
            direction == .leftToRight ? box : CGRect(x: width - box.maxX, y: box.minY, width: box.width, height: box.height)
        }
        /// What is drawn on the card's own ground in an area.
        func drawn(_ area: CGRect) -> CGRect? {
            scene.pixels.boundingBox(in: mirrored(area)) { r, g, b, _ in Self.differs((r, g, b), from: ground, by: 8) }.map(mirrored)
        }
        // Each area keeps clear of the card's round corners. The logo is over
        // the time, whose words start 8 under it at least.
        let logo = given.logo ? drawn(CGRect(x: width - 1 - 16 - 48 - 4, y: 10, width: 48 + 16, height: 65)) : nil
        // The tab's foot is read before its words and its end over them.
        let tab: CGRect? = given.tabbed ? try {
            let foot = try XCTUnwrap(drawn(CGRect(x: 4, y: 2, width: 5, height: height - 24)), "\(given.named): no tab").maxY
            let end = try XCTUnwrap(drawn(CGRect(x: 30, y: 2, width: width - 46, height: 1.5)) ?? drawn(CGRect(x: 12, y: 2, width: width - 28, height: 1.5)), "\(given.named): no tab").maxX
            return CGRect(x: 1, y: 1, width: end - 1, height: foot - 1)
        }() : nil
        return Places(scene: scene, width: width, height: height - 2, tab: tab, logo: logo)
    }

    private static func differs(_ drawn: (UInt8, UInt8, UInt8), from ground: (r: UInt8, g: UInt8, b: UInt8, a: UInt8), by: Int) -> Bool {
        abs(Int(drawn.0) - Int(ground.r)) + abs(Int(drawn.1) - Int(ground.g)) + abs(Int(drawn.2) - Int(ground.b)) > by
    }

    @MainActor private func holds(_ given: Case, _ at: Places, _ what: String, start: Bool) throws {
        let words = try at.scene.words(given.name, line: 22.5)
        if given.tabbed {
            let tab = try XCTUnwrap(at.tab, "\(what): no tab")
            XCTAssertEqual(words.top - tab.maxY, 4, accuracy: 0.8, "\(what): the name under the tab")
        } else {
            XCTAssertEqual(words.top - 1, 12, accuracy: 0.6, "\(what): the name's top")
        }
        if start { XCTAssertEqual(words.text.x - 1, 16, accuracy: 1.8, "\(what): the name's start") }

        if given.logo {
            let logo = try XCTUnwrap(at.logo, "\(what): no logo")
            XCTAssertEqual(logo.minY - 1, 16, accuracy: 0.6, "\(what): the logo's top")
            XCTAssertEqual(at.width - 1 - logo.maxX, 16, accuracy: 0.6, "\(what): the logo's end")
        }

        XCTAssertEqual(try at.foot(given.last.0, line: given.last.1), 12, accuracy: 0.8, "\(what): the last line's foot")
        XCTAssertGreaterThan(try at.top(given.first, line: 20) - (words.bottom - 1), 1.4, "\(what): the lines under the name")

        if let says = given.says {
            if let includes = given.includes {
                XCTAssertEqual(try at.foot(includes, line: 16), 12, accuracy: 0.8, "\(what): what the time includes, its foot")
                XCTAssertEqual(try at.top(includes, line: 16) - (at.scene.words(says, line: 20).bottom - 1), 2, accuracy: 0.8, "\(what): under the time")
            } else {
                XCTAssertEqual(try at.foot(says, line: 20), 12, accuracy: 0.8, "\(what): the time's foot")
            }
            if given.logo {
                XCTAssertGreaterThan(try at.top(says, line: 20) - (at.logo?.maxY ?? 0) + 1, 7.4, "\(what): the time under the logo")
            }
        }
        XCTAssertGreaterThan(at.height, 79.5, "\(what): 80 at least")
    }

    @MainActor func testEveryCardKeepsToItsFourCorners() async throws {
        for given in Self.cases {
            try holds(given, await places(given), given.named, start: true)
            try holds(given, await places(given, scheme: .dark, direction: .rightToLeft), "\(given.named), dark, right to left", start: false)
        }
    }

    @MainActor func testAGroupsRowKeepsToItsFourCorners() async throws {
        for given in Self.cases { try holds(given, await places(given, row: true), "a row with \(given.named)", start: true) }
    }

    /// 80 was the row under the tab, so a number made its card 100.
    @MainActor func testEightyIsTheWholePressItsTabIncluded() async throws {
        let wanted: [(String, CGFloat)] = [
            ("two lines", 80),
            // 20 of tab, 4, the name's 22.5, 2, the floor's 20 and 12.
            ("a number", 80.5),
            // 16, the logo's 48, 8, the time's 20 and 12, with a number or without.
            ("a logo", 104), ("a number and a logo", 104),
        ]
        for (named, height) in wanted {
            let given = try XCTUnwrap(Self.cases.first { $0.named == named })
            for row in [false, true] {
                XCTAssertEqual(Self.tall(Self.view(given, row: row), width: 360) - 2, height, accuracy: 0.6, "\(named), row \(row)")
            }
        }
    }

    /// A long label wraps in the words' column, 12 clear of the logo or the
    /// time; with neither, it has the whole width.
    @MainActor func testALongLabelWrapsClearOfTheLogoAndTheTime() async throws {
        var ends: [String: CGFloat] = [:]
        for named in ["a long label and a logo", "a long label and a time", "a long label alone"] {
            let given = try XCTUnwrap(Self.cases.first { $0.named == named })
            let at = try await places(given, width: 340)
            let tab = try XCTUnwrap(at.tab, named)
            if given.time == nil { XCTAssertLessThan(tab.height, 21, "\(named) has one line") } else { XCTAssertGreaterThan(tab.height, 30, "\(named) wraps") }
            if given.logo { XCTAssertGreaterThan(try XCTUnwrap(at.logo).minX - tab.maxX, 11, named) }
            if !given.logo, let says = given.says { XCTAssertGreaterThan(try at.scene.words(says, line: 20).text.x - tab.maxX, 11, named) }
            ends[named] = tab.maxX
        }
        XCTAssertGreaterThan(try XCTUnwrap(ends["a long label alone"]), try XCTUnwrap(ends["a long label and a time"]) + 20)
    }

    /// At the largest sizes of text, 320 wide, no column meets the other and
    /// no line the one over it.
    @MainActor func testNothingMeetsAtTheLargestTextIn320() async throws {
        for given in Self.cases {
            for size in [DynamicTypeSize.accessibility3, .accessibility5] {
                let what = "\(given.named), \(size)"
                let at = try await places(given, width: 320, size: size)
                let texts = at.scene.texts
                func text(_ said: String) throws -> DrawnText { try XCTUnwrap(texts.first { $0.words.replacingOccurrences(of: " ", with: "") == said.replacingOccurrences(of: " ", with: "") || $0.words.filter(\.isLetter) == said.filter(\.isLetter) }, "\(what): \"\(said)\" is not whole: \(texts)") }
                let name = try text(given.name), first = try text(given.first), last = try text(given.last.0)
                XCTAssertGreaterThan(first.baselines[0] - name.baselines[name.baselines.count - 1], first.size * 0.7, "\(what): the lines under the name")
                if let tab = at.tab { XCTAssertGreaterThan(name.baselines[0] - name.size * 0.72, tab.maxY, "\(what): the name under the tab") }
                XCTAssertLessThan(try XCTUnwrap(last.baselines.last), at.height + 1 - 12, "\(what): the last line is inside")
                guard let says = given.says else { continue }
                let time = try text(says), foot = try given.includes.map(text) ?? time
                // The same step's descent, so the same foot.
                if given.last.1 == 20, given.includes == nil {
                    XCTAssertEqual(try XCTUnwrap(foot.baselines.last), try XCTUnwrap(last.baselines.last), accuracy: 0.8, "\(what): one foot")
                }
                if let logo = at.logo {
                    XCTAssertEqual(logo.minY - 1, 16, accuracy: 0.6, "\(what): the logo's top")
                    XCTAssertGreaterThan(time.baselines[0] - time.size * 0.72, logo.maxY + 7.4, "\(what): the time under the logo")
                }
                // The gap between the columns, the card's own ground all the way down.
                let ground = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground0, in: .light)
                let end = min(at.logo?.minX ?? .infinity, time.x)
                let gap = stride(from: end - 8, to: 40, by: -1).first { x in
                    at.scene.pixels.boundingBox(in: CGRect(x: x, y: 3, width: 8, height: at.height - 4)) { r, g, b, _ in Self.differs((r, g, b), from: ground, by: 24) } == nil
                }
                XCTAssertNotNil(gap, "\(what): the columns meet")
            }
        }
    }

    /// 4 under the line over it, as on the web and Android: it was 2 here.
    @MainActor func testALiveStatusIsFourUnderTheLineOverIt() async throws {
        let at = try await places(Case(named: "a live status", live: .init(state: .busy, label: "Busy")))
        XCTAssertEqual(try at.top("Busy", line: 16) - (at.scene.words("Ground floor", line: 20).bottom - 1), 4, accuracy: 0.8)
    }

    /// The older look is as it was: 24 over what is in it and 12 under, the
    /// logo and its time together and the words in the middle.
    @MainActor func testTheOlderLookKeepsItsPlaces() async throws {
        var given = Self.cases[0]
        given.style = .legacy
        let at = try await places(given)
        let logo = try XCTUnwrap(at.logo)
        XCTAssertEqual(logo.minY - 1, 24, accuracy: 0.6)
        XCTAssertEqual(try at.top("7 min", line: 20) - (logo.maxY - 1), 8, accuracy: 0.8)
        XCTAssertEqual(try at.foot("7 min", line: 20), 12, accuracy: 0.8)
        XCTAssertEqual(try at.top(given.name, line: 22.5) - 24, try at.foot("Ground floor", line: 20) - 12, accuracy: 0.8)
    }
}
#endif
