#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// GAP-529: the assistant's own place, in its six colours: the icon an app
/// gives, and the bar of a selected item in a rail.
final class KozmosNavigationItemAITests: XCTestCase {
    private typealias Colours = KozmosAIColorsTests

    /// An app's own icons, each a square that fills its box, so what is drawn
    /// near two corners is the gradient itself.
    private enum Mark: String, CaseIterable {
        case shape, template, symbol, kozmos
    }

    @MainActor private static let square: UIImage = UIGraphicsImageRenderer(size: CGSize(width: 24, height: 24)).image { context in
        UIColor(red: 0x12 / 255, green: 0x34 / 255, blue: 0x56 / 255, alpha: 1).setFill()
        context.fill(CGRect(x: 0, y: 0, width: 24, height: 24))
    }

    @MainActor @ViewBuilder private static func icon(_ mark: Mark, _ placement: KozmosNavigationItemPlacement) -> some View {
        switch mark {
        case .shape: Rectangle()
        case .template: Image(uiImage: square).renderingMode(.template).resizable()
        case .symbol: Image(systemName: "square.fill").resizable()
        case .kozmos: KozmosIcon("stars-01", size: placement == .rail ? .lg : .md)
        }
    }

    @MainActor private func item<Icon: View>(
        _ placement: KozmosNavigationItemPlacement, _ variant: KozmosNavigationItemVariant, state: KozmosNavigationItemState = .default,
        selected: Bool = false, disabled: Bool = false, @ViewBuilder icon: () -> Icon
    ) -> some View {
        KozmosNavigationItem(label: "Assistant", placement: placement, content: .iconLabel, state: state, selected: selected,
                             disabled: disabled, variant: variant, action: {}, icon: icon)
            .frame(width: placement == .rail ? 96 : placement == .side ? 240 : nil)
    }

    /// Where the icon stands: 24 in the middle of a rail's 96, 16 down; 20 at
    /// the reading side of a row, 12 in.
    private func box(_ placement: KozmosNavigationItemPlacement, _ width: CGFloat, _ direction: LayoutDirection) -> CGRect {
        if placement == .rail { return CGRect(x: 36, y: 16, width: 24, height: 24) }
        return CGRect(x: direction == .leftToRight ? 12 : width - 32, y: 12, width: 20, height: 20)
    }

    private let placements: [KozmosNavigationItemPlacement] = [.top, .side, .rail]

    /// Whatever draws in the foreground style takes them, red at its bottom
    /// left and purple at its top right, in every language: a shape, a template
    /// image, an SF Symbol and one of Kozmos's icons.
    @MainActor func testAnyIconAnAppGivesTakesTheColours() throws {
        for placement in placements {
            for direction in Colours.directions {
                for mark in Mark.allCases {
                    let say = "\(placement), \(direction), \(mark)"
                    let drawn = try Colours.draw(item(placement, .ai) { Self.icon(mark, placement) }, .light, direction)
                    let box = box(placement, drawn.size.width, direction), half = box.width / 2
                    let start = CGRect(x: box.minX, y: box.midY, width: half, height: half)
                    let end = CGRect(x: box.midX, y: box.minY, width: half, height: half)
                    XCTAssertGreaterThan(drawn.count(in: start, where: Colours.isRed), 2, "\(say): no red")
                    XCTAssertGreaterThan(drawn.count(in: end, where: Colours.isBlueToPurple), 2, "\(say): no blue or purple")
                    if mark == .shape {
                        let first = drawn.pixel(at: CGPoint(x: box.minX + 2, y: box.maxY - 2)), last = drawn.pixel(at: CGPoint(x: box.maxX - 2, y: box.minY + 2))
                        XCTAssertLessThan(Colours.apart(first, try DrawnPixels.resolved(KozmosColors.semanticsDataRed, in: .light)), 30, say)
                        XCTAssertLessThan(Colours.apart(last, try DrawnPixels.resolved(KozmosColors.semanticsDataPurple, in: .light)), 30, say)
                    }
                }
            }
        }
    }

    /// An image with colours of its own, and a shape an app has filled, keep
    /// them.
    @MainActor func testAnIconWithColoursOfItsOwnKeepsThem() throws {
        for placement in placements {
            let image = try Colours.draw(item(placement, .ai) { Image(uiImage: Self.square).resizable() })
            let filled = try Colours.draw(item(placement, .ai) { Rectangle().fill(Color(red: 0x12 / 255, green: 0x34 / 255, blue: 0x56 / 255)) })
            for drawn in [image, filled] {
                let box = box(placement, drawn.size.width, .leftToRight)
                for point in [CGPoint(x: box.minX + 3, y: box.maxY - 3), CGPoint(x: box.maxX - 3, y: box.minY + 3)] {
                    XCTAssertLessThan(Colours.apart(drawn.pixel(at: point), (0x12, 0x34, 0x56, 255)), 8, "\(placement)")
                }
            }
        }
    }

    /// Past its icon it is any item, at rest, hovered, focused and selected,
    /// but for the bar of a selected one in a rail.
    @MainActor func testPastItsIconItIsAnyItem() throws {
        for scheme in Colours.schemes {
            for placement in placements {
                for state in [KozmosNavigationItemState.default, .hover, .focus, .selected] {
                    let say = "\(placement), \(state), \(scheme)"
                    let ai = try Colours.draw(item(placement, .ai, state: state) { Self.icon(.kozmos, placement) }, scheme)
                    let any = try Colours.draw(item(placement, .default, state: state) { Self.icon(.kozmos, placement) }, scheme)
                    XCTAssertEqual(ai.size, any.size, say)
                    let width = any.size.width, height = any.size.height
                    let icon = box(placement, width, .leftToRight)
                    let hasBar = placement == .rail && state == .selected
                    let around: [CGRect] = [
                        CGRect(x: 0, y: 0, width: icon.minX, height: height), CGRect(x: 0, y: icon.maxY, width: width - 2, height: height - icon.maxY),
                        CGRect(x: icon.maxX, y: 0, width: width - icon.maxX - (hasBar ? 2 : 0), height: height),
                    ]
                    for part in around {
                        XCTAssertEqual(ai.cropped(to: part).largestDifference(from: any.cropped(to: part)), 0, "\(say): \(part)")
                    }
                    XCTAssertGreaterThan(try XCTUnwrap(ai.cropped(to: icon).largestDifference(from: any.cropped(to: icon))), 40, "\(say): its icon is an item's")
                }
            }
        }
    }

    /// The bar of a selected item in a rail: 2 wide at the reading end, red at
    /// its foot and purple at its head. Nothing else has one.
    @MainActor func testASelectedRailItemsBarHasTheColoursToo() throws {
        for scheme in Colours.schemes {
            for direction in Colours.directions {
                let say = "\(scheme), \(direction)"
                let drawn = try Colours.draw(item(.rail, .ai, selected: true) { Self.icon(.kozmos, .rail) }, scheme, direction)
                let ground = try DrawnPixels.resolved(KozmosColors.primitivesColorsTheme0, in: scheme)
                func x(_ deep: CGFloat) -> CGFloat { direction == .leftToRight ? drawn.size.width - deep : deep }
                let foot = drawn.pixel(at: CGPoint(x: x(1), y: drawn.size.height - 1)), head = drawn.pixel(at: CGPoint(x: x(1), y: 1))
                XCTAssertLessThan(Colours.apart(foot, try DrawnPixels.resolved(KozmosColors.semanticsDataRed, in: scheme)), 40, say)
                XCTAssertLessThan(Colours.apart(head, try DrawnPixels.resolved(KozmosColors.semanticsDataPurple, in: scheme)), 40, say)
                let across: [Bool] = [0.75, 1.75, 2.75].map { Colours.apart(drawn.pixel(at: CGPoint(x: x($0), y: 6)), ground) > 60 }
                XCTAssertEqual(across, [true, true, false], say)
            }
        }
    }

    /// Disabled it is any disabled item, icon and all.
    @MainActor func testDisabledItIsTheGreyOfAnyItem() throws {
        for scheme in Colours.schemes {
            for placement in placements {
                for mark in Mark.allCases {
                    let ai = try Colours.draw(item(placement, .ai, selected: true, disabled: true) { Self.icon(mark, placement) }, scheme)
                    let any = try Colours.draw(item(placement, .default, selected: true, disabled: true) { Self.icon(mark, placement) }, scheme)
                    XCTAssertEqual(ai.largestDifference(from: any), 0, "\(placement), \(mark), \(scheme)")
                }
            }
        }
    }

    /// VoiceOver hears any item, and a press is a press; a badge keeps its own
    /// colours on the icon.
    @MainActor func testItIsHeardAndMarkedAsAnyItem() async throws {
        var heard: [[String]] = []
        for variant in KozmosNavigationItemVariant.allCases {
            try await inspectAccessibility(item(.rail, variant, selected: true) { Self.icon(.kozmos, .rail) }) { window in
                heard.append(self.accessibilityElements(window).map { "\($0.accessibilityLabel ?? "") \($0.accessibilityTraits.rawValue)" })
            }
        }
        XCTAssertEqual(heard.count, 2)
        XCTAssertEqual(heard[0], heard[1])
        func badged(_ variant: KozmosNavigationItemVariant) throws -> DrawnPixels {
            try Colours.draw(KozmosNavigationItem(label: "Assistant", placement: .rail, badgeVariant: .count, variant: variant,
                                                  icon: { Color.clear }, badge: { Text("3") }).frame(width: 96))
        }
        XCTAssertEqual(try badged(.ai).largestDifference(from: badged(.default)), 0, "the count took the assistant's colours")
    }

    @MainActor func testLeftOutItIsAsItWas() throws {
        let old = KozmosNavigationItem(label: "Assistant", placement: .rail, selected: true) { KozmosIcon("stars-01", size: .lg) }
        XCTAssertEqual(old.variant, .default)
        let was = try Colours.draw(old.frame(width: 96))
        XCTAssertEqual(was.largestDifference(from: try Colours.draw(item(.rail, .default, selected: true) { Self.icon(.kozmos, .rail) })), 0)
    }
}
#endif
