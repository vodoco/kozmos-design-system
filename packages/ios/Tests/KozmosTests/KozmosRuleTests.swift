#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// A rule between two things is 1 pt of the subtle border, as the web's
/// `border-b` is.
///
/// Each part drew SwiftUI's `Divider` with the colour laid over it: a third
/// of a point of the system's own translucent grey, tinted, which in dark was
/// all but gone. And the lines of Navbar, BottomNavigation and Table were
/// background/300, a step darker than every other edge.
final class KozmosRuleTests: XCTestCase {
    private static let size = CGSize(width: 340, height: 420)

    private struct Part {
        let name: String
        /// The rules and edges a line down the part crosses.
        let lines: Int
        /// Where that line is, from the leading edge: clear of words, and of
        /// a corner, whose curve starts half as far in again as its radius.
        let x: CGFloat
        let view: AnyView

        init<V: View>(_ name: String, lines: Int, x: CGFloat = 16, @ViewBuilder _ view: () -> V) {
            self.name = name; self.lines = lines; self.x = x; self.view = AnyView(view())
        }
    }

    private struct Row: Identifiable { let id: String }

    private static func item(_ id: String, _ index: Int) -> KozmosPOIResultListItem {
        KozmosPOIResultListItem(poi: KozmosPOIPresentation(id: id, name: "Gate 12", floorLabel: "Level 1"),
                                result: KozmosPOIResultPresentation(poiId: id, resultIndex: index, available: index == 0 ? nil : false,
                                                                    unavailableReason: index == 0 ? nil : "Closed today"))
    }

    @MainActor private static var parts: [Part] {
        let first = item("a", 0), closed = item("b", 1)
        return [
            Part("Separator", lines: 1) { KozmosSeparator() },
            // Its two edges, and the rule over why it cannot be chosen.
            Part("POIResultCard", lines: 3, x: 312) { KozmosPOIResultCard(poi: closed.poi, result: closed.result, onSelect: { _ in }) },
            // Its two edges, and the rule over the foot.
            Part("POIResultGroup", lines: 3, x: 312) { KozmosPOIResultGroup(items: [first, item("c", 2)], onSelect: { _ in }) },
            Part("a place's summary", lines: 2, x: 2) {
                POIDetailSummary(items: [KozmosPOIDetailSummary(id: "walk", label: "Walk", value: "2 min")])
            },
            Part("BrowseCategoriesPanel", lines: 1) {
                KozmosBrowseCategoriesPanel(categories: [], onSelect: { _ in }, renderIcon: { _ in Color.clear },
                                            search: { Color.clear.frame(height: 44) }, actions: { EmptyView() }, emptyState: { EmptyView() })
            },
            Part("Accordion", lines: 1) { KozmosAccordionTrigger(value: "hours", title: "", selection: .constant(nil)) },
            // Its two edges and the rule between its rows; the last row's is
            // under the bottom edge.
            Part("Table", lines: 3, x: 60) { KozmosTable([Row(id: "a"), Row(id: "b")]) { _ in Color.clear.frame(height: 40) } },
            Part("RoutePreviewPanel", lines: 2, x: 4) {
                KozmosRoutePreviewPanel(destinationName: "Gate 12", options: [], status: .idle, backLabel: "Back", continueLabel: "Start",
                                        onOptionSelect: { _ in }, onBack: {}, onContinue: { _ in })
            },
            Part("Navbar", lines: 1, x: 4) { KozmosNavbar(title: "Venue") },
            Part("BottomNavigation", lines: 1, x: 2) { KozmosBottomNavigation(selection: .constant(0), items: [(icon: "home-line", title: "Home")]) },
        ]
    }

    @MainActor func testEveryRuleIsOnePointOfTheSubtleBorder() async throws {
        var problems: [String] = []
        for part in Self.parts {
            for scheme in [ColorScheme.light, .dark] {
                let drawn = try await RenderedPixels.render(
                    part.view.padding(.vertical, 20).frame(width: Self.size.width, height: Self.size.height, alignment: .top)
                        .background(KozmosColors.primitivesColorsBackground0).ignoresSafeArea().environment(\.colorScheme, scheme),
                    size: Self.size)
                let want = try DrawnPixels.resolved(KozmosColors.semanticsBorderSubtle, in: scheme)
                let step = 1 / drawn.scale
                var runs: [CGFloat] = [], run: CGFloat = 0
                for y in stride(from: step / 2, to: Self.size.height, by: step) {
                    let c = drawn.color(at: CGPoint(x: part.x + step / 2, y: y))
                    if abs(Int(c.r) - Int(want.r)) <= 3 && abs(Int(c.g) - Int(want.g)) <= 3 && abs(Int(c.b) - Int(want.b)) <= 3 {
                        run += step
                    } else if run > 0 {
                        runs.append(run); run = 0
                    }
                }
                if runs.count != part.lines || runs.contains(where: { abs($0 - 1) > 0.1 }) {
                    problems.append("\(part.name), \(scheme): lines \(runs.map { String(format: "%.2f", $0) }) thick, not \(part.lines) of 1")
                }
            }
        }
        XCTAssertEqual(problems, [], "\n" + problems.joined(separator: "\n"))
    }

    /// Down as well as across.
    @MainActor func testAVerticalSeparatorIsOnePointWide() async throws {
        let size = CGSize(width: 60, height: 60)
        let drawn = try await RenderedPixels.render(
            HStack { KozmosSeparator(orientation: .vertical) }.frame(width: 60, height: 60).background(Color.white).ignoresSafeArea()
                .environment(\.colorScheme, .light), size: size)
        let want = try DrawnPixels.resolved(KozmosColors.semanticsBorderSubtle, in: .light)
        let line = try XCTUnwrap(drawn.boundingBox(in: CGRect(origin: .zero, size: size)) { r, g, b in
            abs(Int(r) - Int(want.r)) <= 3 && abs(Int(g) - Int(want.g)) <= 3 && abs(Int(b) - Int(want.b)) <= 3
        }, "no line in the subtle border")
        XCTAssertEqual(line.width, 1, accuracy: 0.1)
        XCTAssertEqual(line.height, 60, accuracy: 0.1)
    }
}
#endif
