#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// How the route parts draw, held to the web's and Figma's: sizes, edges and
/// colours read from what is drawn.
final class KozmosRoutesLookTests: XCTestCase {
    private typealias Match = (UInt8, UInt8, UInt8) -> Bool
    private let whole = CGRect(x: 0, y: 0, width: 370, height: 300)

    @MainActor private func near(_ colour: Color, _ tolerance: Int = 3, in scheme: ColorScheme = .light) throws -> Match {
        let want = try DrawnPixels.resolved(colour, in: scheme)
        return { r, g, b in
            abs(Int(r) - Int(want.r)) <= tolerance && abs(Int(g) - Int(want.g)) <= tolerance && abs(Int(b) - Int(want.b)) <= tolerance
        }
    }

    @MainActor private func draw(_ view: some View, _ scheme: ColorScheme = .light) async throws -> RenderedPixels {
        try await RenderedPixels.render(
            view.frame(width: 370, height: 300, alignment: .topLeading).background(KozmosColors.primitivesColorsBackground0).ignoresSafeArea()
                .environment(\.colorScheme, scheme), size: whole.size)
    }

    @MainActor private func height(_ view: some View) -> CGFloat {
        UIHostingController(rootView: view).sizeThatFits(in: CGSize(width: 370, height: 2000)).height
    }

    /// 96 is the card's, its padding with it.
    @MainActor func testARouteOptionIsNinetySixTall() {
        for selected in [false, true] {
            let option = KozmosRouteOptionPresentation(id: "a", label: "Fastest", durationSeconds: 240, durationLabel: "4 min", distanceMetres: 300,
                                                       distanceLabel: "300 m", preference: KozmosRoutePreference.allCases[0], selected: selected)
            XCTAssertEqual(height(KozmosRouteOptionCard(option: option, onSelect: { _ in })), 96, accuracy: 0.5)
        }
    }

    /// The notice is one line and 8 above and below it, 12 in.
    @MainActor func testTheRoutePreviewsNoticeIsEightByTwelve() async throws {
        let words = Text("Lift out of order").font(KozmosTypography.subheadline)
        let slot = KozmosRoutePreviewAlertSlot(content: Text("Lift out of order"))
        XCTAssertEqual(height(slot), height(words) + 16, accuracy: 0.5)
        let drawn = try await draw(slot)
        let ink = try XCTUnwrap(drawn.boundingBox(in: whole, where: near(KozmosColors.semanticsEmotionAlertOnsurface, 30)), "no words")
        XCTAssertEqual(ink.minX, 12, accuracy: 2)
    }

    /// The arrow in the traveller's disc is 16, as its glyph alone at 16 is.
    @MainActor func testTheRailsArrowIsSixteen() async throws {
        let page = try near(KozmosColors.primitivesColorsBackground0, 60)
        let theme = KozmosColors.primitivesColorsTheme600
        let glyph = try await draw(KozmosDirectionGlyph(type: .straight, size: 16).foregroundColor(KozmosColors.primitivesColorsBackground0).padding(40).background(theme))
        let want = try XCTUnwrap(glyph.boundingBox(in: CGRect(x: 30, y: 30, width: 36, height: 36), where: page), "no glyph")
        let rail = try await draw(KozmosRouteProgressRail(progress: 0.5, type: .straight, label: "Route"))
        let middle = CGRect(x: KozmosRouteProgressRail.discLeading(progress: 0.5, width: 370) + 6, y: 6, width: 22, height: 22)
        let arrow = try XCTUnwrap(rail.boundingBox(in: middle, where: page), "no arrow")
        XCTAssertEqual(arrow.height, want.height, accuracy: 0.4)
        XCTAssertGreaterThan(want.height, 9, "the glyph was measured")
    }

    /// The edge is all that shows of the card on a dark page.
    @MainActor func testAWayfindingCardHasAnEdge() async throws {
        for scheme in [ColorScheme.light, .dark] {
            let drawn = try await draw(KozmosWayfindingCard { Color.clear.frame(height: 40) }.padding(20), scheme)
            let edge = try XCTUnwrap(drawn.boundingBox(in: whole, where: near(KozmosColors.semanticsBorderSubtle, 4, in: scheme)), "\(scheme): no edge")
            XCTAssertEqual(edge.minX, 20, accuracy: 0.5, "\(scheme)")
            XCTAssertEqual(edge.width, 330, accuracy: 0.7, "\(scheme)")
        }
    }

    /// Off, the disc and the sparkle are the disabled colours, as an icon
    /// button's are, and the ring is only round them: each layer was drawn at
    /// half, and the ring's colours showed through the disc.
    @MainActor func testADisabledAISearchButtonIsNotARainbow() async throws {
        for scheme in [ColorScheme.light, .dark] {
            let drawn = try await draw(KozmosAISearchButton(action: {}).disabled(true).padding(20), scheme)
            // Its footprint starts at 20: 8 in from the disc's edge at the
            // four sides is clear of the sparkle and of the ring.
            let middle = CGPoint(x: 20 + KozmosAISearchButton.footprint / 2, y: 20 + KozmosAISearchButton.footprint / 2)
            let away = KozmosAISearchButton.disc / 2 - 6
            for (dx, dy) in [(away, 0.0), (-away, 0.0), (0.0, away), (0.0, -away)] {
                let c = drawn.color(at: CGPoint(x: middle.x + dx, y: middle.y + dy))
                XCTAssertTrue(try near(KozmosColors.semanticsDisabledFill, 2, in: scheme)(c.r, c.g, c.b), "\(scheme): the disc is \(c)")
            }
            let mark = CGRect(x: middle.x - 9, y: middle.y - 9, width: 18, height: 18)
            XCTAssertNotNil(drawn.boundingBox(in: mark, where: try near(KozmosColors.semanticsDisabledForeground, 6, in: scheme)), "\(scheme): the sparkle keeps its colour")
        }
    }
}
#endif
