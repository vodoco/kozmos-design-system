#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// A card's main button fills its row, as the web's `w-full` does. Three
/// gave the button a full-width frame round it, which centres a button as
/// wide as its words and leaves the rest of the row dead to a tap.
final class KozmosMainButtonWidthTests: XCTestCase {
    private static let width: CGFloat = 370

    @MainActor func testTheMainButtonFillsItsRow() async throws {
        let option = KozmosRouteOptionPresentation(id: "fast", label: "Fastest", durationSeconds: 120, durationLabel: "2 min", distanceMetres: 200, distanceLabel: "200 m", preference: .quickest, selected: true)
        let themed = KozmosColors.componentsPrimaryButtonsThemedButtonBackgroundIdle
        let parts: [(name: String, room: CGFloat, fill: Color, view: AnyView)] = [
            // 24 a side, inside the card's 1 edge. Off until a rating is given.
            ("FeedbackCard", Self.width - 50, KozmosColors.semanticsDisabledFill, AnyView(KozmosFeedbackCard())),
            // 16 a side, and the back button, 44, 12 before it.
            ("RoutePreviewPanel", Self.width - 32 - 44 - 12, themed, AnyView(
                KozmosRoutePreviewPanel(destinationName: "Gate 12", options: [option], status: .ready, backLabel: "Back", continueLabel: "Start",
                                        onOptionSelect: { _ in }, onBack: {}, onContinue: { _ in }))),
            // 16 a side, inside the card's 1 edge.
            ("RouteSummary", Self.width - 34, themed, AnyView(
                KozmosRouteSummary(etaText: "4 min", distanceText: "201 m", state: .preview, onEndRoute: {}, onStartNavigation: {}))),
        ]
        var problems: [String] = []
        for part in parts {
            let size = CGSize(width: Self.width, height: 460)
            let drawn = try await RenderedPixels.render(
                part.view.frame(width: Self.width).frame(height: size.height, alignment: .top)
                    .background(Color.white).ignoresSafeArea().environment(\.colorScheme, .light), size: size)
            // Its own fill alone: a pixel half covered by Back's pale edge is
            // the disabled fill's grey.
            let fill = try DrawnPixels.resolved(part.fill, in: .light)
            let step = 1 / drawn.scale
            var widest: CGFloat = 0
            for y in stride(from: step / 2, to: size.height, by: 2) {
                // From the first of the fill to the last, as its words lie
                // between, and clear of the card's own edge.
                let filled = stride(from: 12 + step / 2, to: size.width - 12, by: step).filter { x in
                    let c = drawn.color(at: CGPoint(x: x, y: y))
                    return abs(Int(c.r) - Int(fill.r)) <= 2 && abs(Int(c.g) - Int(fill.g)) <= 2 && abs(Int(c.b) - Int(fill.b)) <= 2
                }
                // A row of the button is mostly fill; a letter's edge or a
                // shadow can match it by a pixel.
                guard let first = filled.first, let last = filled.last, CGFloat(filled.count) * step > (last - first) / 2 else { continue }
                widest = max(widest, last - first + step)
            }
            if abs(widest - part.room) > 1 { problems.append("\(part.name): the button is \(widest) wide, not \(part.room)") }
        }
        XCTAssertEqual(problems, [], "\n" + problems.joined(separator: "\n"))
    }
}
#endif
