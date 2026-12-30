import SwiftUI
import XCTest
@testable import Kozmos

/// GAP-440: a place's card that is pressed to choose its place, the press's
/// name, and badges under the names. Where the web has them: 12 under the
/// names, 8 apart both ways, and 12 over what follows.
final class KozmosPOICardPressTests: XCTestCase {
    private static let red = Color(red: 1, green: 0, blue: 0)
    private static func isRed(_ r: UInt8, _ g: UInt8, _ b: UInt8, _ a: UInt8) -> Bool { a > 200 && r > 200 && g < 60 && b < 60 }

    /// The pixels of a view, to compare whole pictures.
    @MainActor private func bytes<V: View>(_ view: V) throws -> Data {
        let renderer = ImageRenderer(content: view)
        renderer.scale = 2
        let image = try XCTUnwrap(renderer.cgImage)
        return try XCTUnwrap(image.dataProvider?.data as Data?)
    }

    /// A press changes nothing in how a card is drawn, whatever it holds.
    @MainActor func testACardThatIsPressedIsDrawnAsOneThatIsNot() throws {
        for held in 0..<32 {
            for (scheme, direction) in [(ColorScheme.light, LayoutDirection.leftToRight), (.dark, .rightToLeft)] {
                func card(_ press: (() -> Void)?) -> some View {
                    KozmosPOICard(
                        title: "Atrium Café", category: "Ground floor", onClick: press,
                        imageContent: { held & 1 > 0 ? KozmosColors.primitivesColorsTheme600 : nil },
                        badgesContent: { held & 2 > 0 ? KozmosBadge("Open") : nil },
                        descriptionContent: { held & 4 > 0 ? Text("Coffee and refreshments by the main entrance.") : nil },
                        actionsContent: { held & 8 > 0 ? KozmosButton("Share", variant: .outline, emotion: .neutral) {} : nil },
                        onClose: held & 16 > 0 ? {} : nil)
                        .frame(width: 300).padding(20)
                        .environment(\.colorScheme, scheme).environment(\.layoutDirection, direction)
                }
                assertDrawnAlike(try bytes(card(nil)), try bytes(card({})), "holding \(held), \(scheme)")
            }
        }
    }

    /// Under the names and across the card's width, the close's room included.
    @MainActor func testBadgesStandUnderTheNamesAndWrap() throws {
        for close in [false, true] {
            func card(_ badges: Int) -> some View {
                KozmosPOICard(title: "Atrium", category: "Café",
                              badgesContent: { if badges > 0 { ForEach(0..<badges, id: \.self) { _ in Self.red.frame(width: 80, height: 20) } } },
                              actionsContent: { Color(red: 0, green: 0, blue: 1).frame(height: 10) },
                              onClose: close ? {} : nil)
                    .frame(width: 300)
            }
            // Where what follows is with none, 12 under the names.
            let isBlue = { (r: UInt8, g: UInt8, b: UInt8, a: UInt8) in a > 200 && b > 200 && r < 60 && g < 60 }
            let top = try XCTUnwrap(DrawnPixels.draw(card(0)).boundingBox(where: isBlue)).minY
            let one = try DrawnPixels.draw(card(1))
            XCTAssertEqual(one.boundingBox(where: Self.isRed), CGRect(x: 17, y: top, width: 80, height: 20), "close \(close)")
            // 266 wide, inside the card's line: three of 80 and their gaps are 256, and the fourth wraps.
            let four = try DrawnPixels.draw(card(4))
            XCTAssertEqual(four.boundingBox(where: Self.isRed), CGRect(x: 17, y: top, width: 256, height: 48), "close \(close)")
            XCTAssertEqual(try XCTUnwrap(four.boundingBox(where: isBlue)).minY, top + 48 + 12, "close \(close): what follows them")
        }
    }

    /// A Tag's 24 beside a Badge's 32: each its own height, on one middle line.
    @MainActor func testAShorterBadgeStandsOnTheRowsMiddle() throws {
        let drawn = try DrawnPixels.draw(KozmosPOICard(title: "Atrium", badgesContent: {
            Color(red: 0, green: 0, blue: 1).frame(width: 40, height: 32)
            Self.red.frame(width: 40, height: 24)
        }).frame(width: 300))
        let tall = try XCTUnwrap(drawn.boundingBox { r, g, b, a in a > 200 && b > 200 && r < 60 && g < 60 })
        let short = try XCTUnwrap(drawn.boundingBox(where: Self.isRed))
        XCTAssertEqual(tall.height, 32)
        XCTAssertEqual(short, CGRect(x: tall.maxX + 8, y: tall.minY + 4, width: 40, height: 24))
    }

    /// `KozmosPOICard(title:) { }` closes, as it did: the press takes no
    /// trailing closure.
    @MainActor func testALoneTrailingClosureStillCloses() {
        let card = KozmosPOICard(title: "Atrium", actionsContent: { Text("Go") }) {}
        XCTAssertNotNil(card.onClose)
        XCTAssertNil(card.onClick)
    }

    #if os(iOS)
    /// VoiceOver stops once for the press, then on the close, then on each
    /// action; the press runs from the card's top edge to 12 over its actions.
    @MainActor func testVoiceOverReachesThePressTheCloseAndEachAction() async throws {
        var heard: [String] = []
        let size = CGSize(width: 320, height: 500)
        for name in [nil, "Choose Atrium"] as [String?] {
            heard = []
            let view = KozmosPOICard(
                title: "Atrium", category: "Café", onClick: { heard.append("press") }, selectionLabel: name,
                imageContent: { Color.gray }, badgesContent: { KozmosBadge("Open") }, descriptionContent: { Text("Coffee.") },
                actionsContent: { HStack { Button("Go") { heard.append("go") }; Button("Share") { heard.append("share") } } },
                closeLabel: "Close", onClose: { heard.append("close") })
                .frame(maxHeight: .infinity, alignment: .top)
            try await inspectAccessibility(view, size: size) { window in
                let found = self.accessibilityElements(window)
                XCTAssertEqual(found.map { $0.accessibilityLabel ?? "" }, [name ?? "Atrium, Café, Open, Coffee.", "Close", "Go", "Share"],
                               self.describeAccessibility(window))
                XCTAssertTrue(found.allSatisfy { $0.accessibilityTraits.contains(.button) })
                for node in found { XCTAssertTrue(node.accessibilityActivate()) }
                XCTAssertEqual(heard, ["press", "close", "go", "share"])
                let press = try XCTUnwrap(found.first).accessibilityFrame, close = found[1].accessibilityFrame, go = found[2].accessibilityFrame
                XCTAssertEqual(press.width, 320, accuracy: 0.5, "from edge to edge")
                // Under the picture, 1 and 140 tall, and 16.
                XCTAssertEqual(close.minY - press.minY, 157, accuracy: 0.5, "from the card's top")
                XCTAssertTrue(press.contains(close), "\(press) \(close)")
                XCTAssertGreaterThanOrEqual(go.minY, press.maxY - 0.5, "the actions are in the press")
            }
        }
    }

    /// With no press there is no button of it, and its name is not read.
    @MainActor func testWithNoPressItsNameIsNotRead() async throws {
        try await inspectAccessibility(KozmosPOICard(title: "Atrium", category: "Café", selectionLabel: "Choose Atrium")) { window in
            let found = self.accessibilityElements(window)
            XCTAssertEqual(found.map { $0.accessibilityLabel ?? "" }, ["Atrium", "Café"])
            XCTAssertFalse(found.contains { $0.accessibilityTraits.contains(.button) })
        }
    }

    /// As the web's: `poi_selected`, with the title and what is under it.
    @MainActor func testAPressIsToldToAnalytics() async throws {
        for category in ["Café", nil] as [String?] {
            var events: [KozmosAnalyticsEvent] = []
            let view = KozmosPOICard(title: "Atrium", category: category, onClick: {}).environment(\.kozmosAnalytics) { events.append($0) }
            try await inspectAccessibility(view) { window in
                XCTAssertTrue(try XCTUnwrap(self.accessibilityElements(window).first).accessibilityActivate())
            }
            XCTAssertEqual(events.map { "\($0.component) \($0.eventName)" }, ["POICard poi_selected"])
            let told = (events.first?.properties ?? [:]).compactMapValues { value -> String? in
                if case .string(let word) = value { return word } else { return nil }
            }
            XCTAssertEqual(told, category.map { ["title": "Atrium", "subtitle": $0] } ?? ["title": "Atrium"])
        }
    }
    #endif
}
