import XCTest
import SwiftUI
@testable import Kozmos

/// A tooltip's tip points at its view from the side `side` names, and its
/// words keep the reading direction, in both reading directions.
/// `KozmosTooltipPlacementTests` puts the bubble on that side.
///
/// `top`, `right`, `bottom` and `left` are the view's own sides in every
/// language, as React's Radix `side` and Figma's Side are: right to left,
/// `.right` is still the view's right. `leading` and `trailing` follow the
/// reading direction. Until 2026-10-21 `.left` and `.right` did, so right to
/// left a `.right` tooltip opened on the view's left.
///
/// Drawn without a window, on black, so the white bubble is what is found.
/// Runs in `swift test` on a Mac too.
final class KozmosTooltipSideTests: XCTestCase {
    private static let directions: [LayoutDirection] = [.leftToRight, .rightToLeft]
    private static func name(_ direction: LayoutDirection) -> String { direction == .leftToRight ? "LTR" : "RTL" }

    /// The side of the view a tooltip should be drawn on, as drawn.
    private static func expected(_ side: KozmosTooltipSide, _ direction: LayoutDirection) -> String {
        switch side {
        case .top: return "top"
        case .bottom: return "bottom"
        case .right: return "right"
        case .left: return "left"
        case .leading: return direction == .leftToRight ? "left" : "right"
        case .trailing: return direction == .leftToRight ? "right" : "left"
        }
    }

    @MainActor private func draw<V: View>(_ view: V, _ direction: LayoutDirection) throws -> DrawnPixels {
        try DrawnPixels.draw(view.environment(\.layoutDirection, direction).environment(\.colorScheme, .light), scale: 3)
    }

    private let white = DrawnPixels.matches((255, 255, 255, 255), tolerance: 25)

    /// The edges of the bubble where its tip is, pointing out: just inside the
    /// edge the tip is its point, in the bubble's line, and 4.5pt in, in the
    /// middle of the bubble's own line, which the tip lies over, its surface
    /// is 4 wide. The bubble's own ends are wider there.
    @MainActor private func tips(_ side: KozmosTooltipSide, _ direction: LayoutDirection) throws -> [String] {
        let drawn = try draw(KozmosTooltipBubble(text: "Hours", side: side).fixedSize().background(Color.black), direction)
        let w = drawn.size.width, h = drawn.size.height, px = 1 / drawn.scale
        // The middle of the three pixels of the line, a hair before it so a
        // third of a point that rounds up still names it.
        let root = 4 + px - 0.001
        let edges: [(String, CGRect, CGRect)] = [
            ("left", CGRect(x: 0, y: 0, width: px, height: h), CGRect(x: root, y: 0, width: px, height: h)),
            ("right", CGRect(x: w - px, y: 0, width: px, height: h), CGRect(x: w - root - px, y: 0, width: px, height: h)),
            ("top", CGRect(x: 0, y: 0, width: w, height: px), CGRect(x: 0, y: root, width: w, height: px)),
            ("bottom", CGRect(x: 0, y: h - px, width: w, height: px), CGRect(x: 0, y: h - root - px, width: w, height: px)),
        ]
        return edges.compactMap { name, point, base in
            let atPoint = drawn.count(in: point, where: white), atBase = drawn.count(in: base, where: white)
            return atPoint < atBase && (10...16).contains(atBase) ? name : nil
        }
    }

    /// The tip is on the bubble's side facing the view: a bubble on the view's
    /// right has its tip on its left.
    private static func facing(_ side: String) -> String {
        ["right": "left", "left": "right", "top": "bottom", "bottom": "top"][side] ?? side
    }

    @MainActor private func faults(_ sides: [KozmosTooltipSide]) throws -> [String] {
        var wrong: [String] = []
        for side in sides {
            for direction in Self.directions {
                let want = Self.expected(side, direction)
                let pointed = try tips(side, direction)
                if pointed != [Self.facing(want)] {
                    wrong.append(".\(side) \(Self.name(direction)): its tip points out of its \(pointed), not its \(Self.facing(want))")
                }
            }
        }
        return wrong
    }

    /// React's Radix tooltip and Figma's Side: the view's own top, right,
    /// bottom and left, right to left as left to right, so a bubble on the
    /// view's right has its tip on its left.
    @MainActor func testTheTipFacesTheViewOnTheFourSidesInBothDirections() throws {
        XCTAssertEqual(try faults([.top, .right, .bottom, .left]), [])
    }

    /// The bubble is laid out left to right, but its words keep the reading
    /// direction: right to left, "Hours: 9–5" is laid out as a right-to-left
    /// line, its trailing figures and punctuation reordered, so the bubble's
    /// words are drawn differently from left to right's, as a `Text` alone is.
    @MainActor func testTheBubblesWordsKeepTheReadingDirection() throws {
        let bubble = KozmosTooltipBubble(text: "Hours: 9–5", side: .top).fixedSize().background(Color.white)
        let ltr = try draw(bubble, .leftToRight), rtl = try draw(bubble, .rightToLeft)
        let difference = try XCTUnwrap(rtl.largestDifference(from: ltr), "the two bubbles differ in size")
        XCTAssertGreaterThan(difference, 100, "right to left, the words are laid out as left to right")
    }

    /// The bubble's thin line goes on round its tip, as the web's does, and
    /// not across where the two meet (GAP-665): in the dark, on a page of the
    /// bubble's own black, a tip with no line was only a gap in it. The
    /// inverse bubble's line is its surface, so its tip is that alone.
    @MainActor func testTheBubblesLineGoesRoundItsTipAndNotAcrossIt() throws {
        var wrong: [String] = []
        for scheme in [ColorScheme.light, .dark] {
            for tone in [KozmosTooltipTone.default, .inverse] {
                let surface = try DrawnPixels.resolved(tone.surface, in: scheme), line = try DrawnPixels.resolved(tone.edge, in: scheme)
                for side in [KozmosTooltipSide.top, .right, .bottom, .left] {
                    let drawn = try DrawnPixels.draw(
                        KozmosTooltipBubble(text: "Hours", side: side, tone: tone).fixedSize().background(Color.red)
                            .environment(\.colorScheme, scheme), scale: 4)
                    let w = drawn.size.width, h = drawn.size.height
                    // `deep` in from the end the tip is at, `across` off its middle.
                    func at(_ deep: CGFloat, _ across: CGFloat) -> CGPoint {
                        switch side {
                        case .right: return CGPoint(x: deep, y: h / 2 + across)
                        case .left: return CGPoint(x: w - deep, y: h / 2 + across)
                        case .bottom: return CGPoint(x: w / 2 + across, y: deep)
                        default: return CGPoint(x: w / 2 + across, y: h - deep)
                        }
                    }
                    var points: [(String, CGPoint, (r: UInt8, g: UInt8, b: UInt8, a: UInt8))] = [
                        ("one side of the tip", at(3.5, -1.8), line), ("the other side", at(3.5, 1.8), line),
                        ("inside the tip", at(3.4, 0), surface), ("where it meets the bubble", at(4.5, 0), surface),
                    ]
                    // On its ends the bubble is round right beside the tip.
                    if side == .top || side == .bottom { points.append(("the bubble's edge beside it", at(4.5, 6), line)) }
                    for (name, point, expected) in points {
                        let p = drawn.pixel(at: point)
                        if !DrawnPixels.matches(expected, tolerance: 12)(p.r, p.g, p.b, p.a) {
                            wrong.append(".\(side) \(tone) \(scheme), \(name): \(p), not \(expected)")
                        }
                    }
                }
            }
        }
        XCTAssertEqual(wrong, [])
    }

    /// Leading and trailing follow the reading direction.
    @MainActor func testLeadingAndTrailingTipsFollowTheReadingDirection() throws {
        XCTAssertEqual(try faults([.leading, .trailing]), [])
    }
}
