import SwiftUI
import XCTest
@testable import Kozmos

/// TourStep's rules, as React's recipe (`recipes/tour-step.ts`) and
/// TourStep.test.tsx hold them: its words and defaults, the count and the
/// position, where the card goes and where its arrow points, Backdrop's
/// cut-out, and what is read out.
final class KozmosTourStepTests: XCTestCase {
    private let screen = CGRect(x: 0, y: 0, width: 390, height: 844)
    private let card = CGSize(width: 358, height: 240)

    func testDefaultsAreReacts() {
        let step = KozmosTourStep(title: "Layers")
        XCTAssertEqual(step.step, 1)
        XCTAssertNil(step.stepCount)
        XCTAssertEqual(step.instructionTone, .info)
        XCTAssertFalse(step.nextDisabled)
        XCTAssertEqual(step.backLabel, "Back")
        XCTAssertEqual(step.nextLabel, "Next")
        XCTAssertEqual(step.secondaryLabel, "Not now")
        XCTAssertEqual(step.dismissLabel, "Don't show again")
        XCTAssertEqual(step.closeLabel, "Close")
        XCTAssertEqual(step.progressLabel, "Tour progress")
        XCTAssertEqual(step.positionLabel(2, 5), "2 of 5")
        XCTAssertNil(step.content, "no content is drawn as none")
        XCTAssertEqual(KozmosTourStepSide.allCases.map(\.rawValue), ["top", "right", "bottom", "left"])
        XCTAssertEqual(KozmosTourStepAlign.allCases.map(\.rawValue), ["start", "center", "end"])
        XCTAssertEqual(KozmosTourStepInstructionTone.allCases.map(\.rawValue), ["info", "warning"])
    }

    func testTheCountAndTheStepShownAreReacts() {
        XCTAssertEqual(KozmosTourStepCount(stepCount: nil, step: 1), KozmosTourStepCount(stepCount: 0, step: 1))
        XCTAssertEqual(KozmosTourStepCount(stepCount: nil, step: 3).count, 0, "no count, no position")
        XCTAssertEqual(KozmosTourStepCount(stepCount: -2, step: 1).count, 0)
        XCTAssertEqual(KozmosTourStepCount(stepCount: 5, step: 2).shown, 2)
        XCTAssertEqual(KozmosTourStepCount(stepCount: 5, step: 9).shown, 5, "past the count reads as the last")
        XCTAssertEqual(KozmosTourStepCount(stepCount: 5, step: 0).shown, 1, "before the first reads as the first")
    }

    func testThePositionIsReadWithTheTourAndACoachmarkHasNone() {
        let step = KozmosTourStep(title: "Layers", tourLabel: "Map tour", step: 2, stepCount: 5)
        XCTAssertEqual(step.position, "2 of 5")
        XCTAssertEqual(step.eyebrowLabel, "Map tour, 2 of 5")
        XCTAssertEqual(step.firstFocus, .eyebrow, "VoiceOver starts at the top of the card")

        let words = KozmosTourStep(title: "Layers", step: 2, stepCount: 5, positionLabel: { "Schritt \($0) von \($1)" })
        XCTAssertEqual(words.position, "Schritt 2 von 5")
        XCTAssertEqual(words.eyebrowLabel, "Schritt 2 von 5")

        let coachmark = KozmosTourStep(title: "New: map layers", body: "Turn the heat map on here.", onClose: {})
        XCTAssertNil(coachmark.position, "no stepCount draws no position and no progress")
        XCTAssertNil(coachmark.eyebrowLabel)
        XCTAssertFalse(coachmark.hasActions, "no Back and no Next: a coachmark (GAP-157)")
        XCTAssertEqual(coachmark.firstFocus, .title)

        XCTAssertTrue(KozmosTourStep(title: "Welcome", onDismiss: {}).isWide, "the dismiss link widens the card")
        XCTAssertFalse(KozmosTourStep(title: "Welcome", onNext: {}).isWide)
        XCTAssertNil(KozmosTourStep(title: "Layers", tourLabel: "", body: "", instruction: "").instruction,
                     "empty words draw nothing")
    }

    func testTheCardSitsBelowItsTargetAndMovesAboveWithoutRoom() {
        let near = CGRect(x: 173, y: 100, width: 44, height: 44)
        let below = KozmosTourStepPlacement.place(
            card: card, anchor: near, in: screen, side: .bottom, align: .center, rightToLeft: false)
        XCTAssertEqual(below.side, .bottom)
        XCTAssertEqual(below.origin.y, near.maxY + 24, "12 to the arrow's tip side, and the arrow's 12")
        XCTAssertEqual(below.origin.x, 16, "slid to keep 16 from the edge")
        XCTAssertEqual(below.arrow, near.midX - 16, accuracy: 0.001, "the arrow points at the target's middle")

        let low = CGRect(x: 173, y: 700, width: 44, height: 44)
        let above = KozmosTourStepPlacement.place(
            card: card, anchor: low, in: screen, side: .bottom, align: .center, rightToLeft: false)
        XCTAssertEqual(above.side, .top, "no room below: above")
        XCTAssertEqual(above.origin.y, low.minY - 24 - card.height)

        let top = KozmosTourStepPlacement.place(
            card: card, anchor: near, in: screen, side: .top, align: .center, rightToLeft: false)
        XCTAssertEqual(top.side, .bottom, "no room above: below")
    }

    func testStartAndEndFollowTheReadersDirection() {
        let wide = CGRect(x: 0, y: 0, width: 1024, height: 768)
        let target = CGRect(x: 400, y: 100, width: 200, height: 44)
        let size = CGSize(width: 372, height: 200)
        let start = KozmosTourStepPlacement.place(
            card: size, anchor: target, in: wide, side: .bottom, align: .start, rightToLeft: false)
        XCTAssertEqual(start.origin.x, target.minX, "start is the target's left, left to right")
        let startRTL = KozmosTourStepPlacement.place(
            card: size, anchor: target, in: wide, side: .bottom, align: .start, rightToLeft: true)
        XCTAssertEqual(startRTL.origin.x + size.width, target.maxX, "and its right, right to left")
        let end = KozmosTourStepPlacement.place(
            card: size, anchor: target, in: wide, side: .bottom, align: .end, rightToLeft: false)
        XCTAssertEqual(end.origin.x + size.width, target.maxX)
        let beside = KozmosTourStepPlacement.place(
            card: size, anchor: target, in: wide, side: .right, align: .start, rightToLeft: false)
        XCTAssertEqual(beside.side, .right)
        XCTAssertEqual(beside.origin, CGPoint(x: target.maxX + 24, y: target.minY))
    }

    func testBesideATargetWithNoRoomEitherSideTheCardGoesBelow() {
        let target = CGRect(x: 150, y: 100, width: 90, height: 44)
        let placed = KozmosTourStepPlacement.place(
            card: card, anchor: target, in: screen, side: .right, align: .center, rightToLeft: false)
        XCTAssertEqual(placed.side, .bottom, "a phone has no room beside: below, a native choice")
    }

    func testWithNothingToPointAtTheCardIsCentredWithNoArrow() {
        let placed = KozmosTourStepPlacement.place(
            card: CGSize(width: 358, height: 300), anchor: nil, in: screen, side: .bottom, align: .start, rightToLeft: true)
        XCTAssertNil(placed.side)
        XCTAssertEqual(placed.origin, CGPoint(x: 16, y: (844 - 300) / 2))
    }

    func testTheArrowStaysOffTheCardsCorners() {
        let corner = CGRect(x: 0, y: 100, width: 20, height: 20)
        let placed = KozmosTourStepPlacement.place(
            card: card, anchor: corner, in: screen, side: .bottom, align: .center, rightToLeft: false)
        XCTAssertEqual(placed.arrow, 16 + 12, "the corner's 16 and half the arrow")
    }

    func testTheCutoutIsTheTargetGrownBy8WithCornersNoRounderThanItsSide() {
        let lit = KozmosBackdrop.hole(for: CGRect(x: 100, y: 100, width: 44, height: 44), padding: 8, radius: 16)
        XCTAssertEqual(lit.rect, CGRect(x: 92, y: 92, width: 60, height: 60))
        XCTAssertEqual(lit.radius, 16)
        let point = KozmosBackdrop.hole(for: CGRect(x: 100, y: 100, width: 0, height: 0), padding: 4, radius: 16)
        XCTAssertEqual(point.radius, 4, "a point is lit as a circle")
        let defaults = KozmosBackdrop(target: .zero)
        XCTAssertEqual(defaults.targetPadding, 8)
        XCTAssertEqual(defaults.targetRadius, 16)
        XCTAssertNil(KozmosBackdrop().target, "no target: the one scrim it always was")
    }

    func testAnInstructionIsReadWhenItArrivesOrChangesAfterWhatIsSaid() {
        XCTAssertEqual(KozmosTourStep<EmptyView>.announcement(from: nil, to: "Tap Layers."),
                       KozmosNoticeAnnouncement(message: "Tap Layers.", queued: true))
        XCTAssertEqual(KozmosTourStep<EmptyView>.announcement(from: "Tap Layers.", to: "Now pick Heat."),
                       KozmosNoticeAnnouncement(message: "Now pick Heat.", queued: true))
        XCTAssertNil(KozmosTourStep<EmptyView>.announcement(from: "Tap Layers.", to: "Tap Layers."))
        XCTAssertNil(KozmosTourStep<EmptyView>.announcement(from: "Tap Layers.", to: nil), "a cleared one says nothing")
    }

    // MARK: - Clicked for real, in a window on a Mac

    #if os(macOS)
    /// An iPad's width, so the card (372) lines up by its start, not by the
    /// region's edges.
    private static let window = CGSize(width: 1024, height: 600)
    /// The target, a 44 square, its top left 300 in from the region's
    /// leading edge and 60 down: away from the edges, so the card is placed by
    /// the target, not slid by an edge.
    private static let targetInset = CGPoint(x: 300, y: 60)

    private struct Region: View {
        var direction: LayoutDirection
        var tapped: () -> Void
        var outside: () -> Void
        var closed: () -> Void
        var next: () -> Void
        /// A bar over the region, in the safe area's inset, as a navigation
        /// bar is: the region starts under it and the dim grows over it.
        var bar: CGFloat = 0

        var body: some View {
            VStack(alignment: .leading, spacing: 0) {
                Button(action: tapped) {
                    Color.green.frame(width: 44, height: 44)
                }
                .buttonStyle(.plain)
                .kozmosTourTarget("layers")
                Spacer(minLength: 0)
            }
            .padding(.leading, KozmosTourStepTests.targetInset.x)
            .padding(.top, KozmosTourStepTests.targetInset.y)
            .frame(width: KozmosTourStepTests.window.width, height: KozmosTourStepTests.window.height - bar, alignment: .topLeading)
            .background(Color.white)
            .kozmosTourStep(target: "layers", side: .bottom, align: .start, onInteractOutside: outside) {
                KozmosTourStep(title: "Layers", tourLabel: "Map tour", step: 2, stepCount: 5,
                               body: "Turn the map's layers on and off.", onNext: next, onClose: closed)
            }
            .environment(\.layoutDirection, direction)
            .environment(\.colorScheme, .light)
            .safeAreaInset(edge: .top, spacing: 0) { Color.clear.frame(height: bar) }
        }
    }

    @MainActor private func host(_ direction: LayoutDirection, bar: CGFloat = 0) async throws -> (NSWindow, () -> [String]) {
        var events: [String] = []
        let view = Region(direction: direction,
                          tapped: { events.append("target") }, outside: { events.append("outside") },
                          closed: { events.append("close") }, next: { events.append("next") }, bar: bar)
        let hosting = NSHostingView(rootView: view)
        let window = NSWindow(contentRect: CGRect(origin: .zero, size: Self.window),
                              styleMask: [.borderless], backing: .buffered, defer: false)
        window.isReleasedWhenClosed = false
        window.contentView = hosting
        window.orderFront(nil)
        for _ in 0..<6 {
            hosting.layoutSubtreeIfNeeded()
            try await Task.sleep(nanoseconds: 50_000_000)
        }
        return (window, { defer { events = [] }; return events })
    }

    @MainActor private func click(_ window: NSWindow, _ point: CGPoint) {
        for type in [NSEvent.EventType.leftMouseDown, .leftMouseUp] {
            // AppKit's window coordinates start at the bottom.
            if let event = NSEvent.mouseEvent(
                with: type, location: CGPoint(x: point.x, y: Self.window.height - point.y), modifierFlags: [],
                timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: window.windowNumber,
                context: nil, eventNumber: 0, clickCount: 1, pressure: 1) {
                window.sendEvent(event)
            }
        }
    }

    /// The target's middle on the screen, left to right or mirrored.
    private func targetMiddle(_ direction: LayoutDirection) -> CGPoint {
        let x = Self.targetInset.x + 22
        return CGPoint(x: direction == .rightToLeft ? Self.window.width - x : x, y: Self.targetInset.y + 22)
    }

    @MainActor func testTheCutoutLetsATapReachTheTargetAndTheDimOnlyReportsIt() async throws {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let (window, events) = try await host(direction)
            defer { window.close() }
            let middle = targetMiddle(direction)
            click(window, middle)
            XCTAssertEqual(events(), ["target"], "\(direction): the lit target takes the tap")
            // Mirrored across: dim, not the target.
            click(window, CGPoint(x: Self.window.width - middle.x, y: middle.y))
            XCTAssertEqual(events(), ["outside"], "\(direction): a tap on the dim calls onInteractOutside, not onClose")
            click(window, CGPoint(x: Self.window.width / 2, y: Self.window.height - 20))
            XCTAssertEqual(events(), ["outside"], "\(direction): the dim covers the region")
        }
    }

    @MainActor func testTheCardLinesUpByItsStartUnderTheTargetInEitherDirection() async throws {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let (window, events) = try await host(direction)
            defer { window.close() }
            // The card starts 24 under the target's 44 and runs 372 from the
            // target's start: from its left left to right, from its right right
            // to left. Just inside its top, 20 in from its start and in its
            // middle, is the card, which calls nothing; 20 in from its end is
            // Close, in the top end corner; 20 past either end, the dim.
            let cardTop = Self.targetInset.y + 44 + 24
            let into: CGFloat = direction == .rightToLeft ? -1 : 1
            let start = direction == .rightToLeft ? Self.window.width - Self.targetInset.x : Self.targetInset.x
            for (along, expected) in [
                (20.0, [String]()), (186, []), (352, ["close"]), (392, ["outside"]), (-20, ["outside"]),
            ] {
                click(window, CGPoint(x: start + into * along, y: cardTop + 4))
                XCTAssertEqual(events(), expected, "\(direction): \(along) along the card from its start")
            }
            click(window, CGPoint(x: start + into * 186, y: cardTop - 14))
            XCTAssertEqual(events(), ["outside"], "\(direction): above the card is dim")
        }
    }

    @MainActor func testUnderABarTheCutoutAndTheCardStillSitOnTheTarget() async throws {
        // The region starts 40 down, under a bar in the safe area's inset. The
        // dim grows over the bar, and the cut-out and the card move down with
        // the target, not with the dim.
        let bar: CGFloat = 40
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let (window, events) = try await host(direction, bar: bar)
            defer { window.close() }
            let middle = targetMiddle(direction)
            click(window, CGPoint(x: middle.x, y: middle.y + bar))
            XCTAssertEqual(events(), ["target"], "\(direction): the lit target takes the tap")
            click(window, CGPoint(x: Self.window.width / 2, y: bar / 2))
            XCTAssertEqual(events(), ["outside"], "\(direction): the dim covers the bar")
            let start = direction == .rightToLeft ? Self.window.width - Self.targetInset.x : Self.targetInset.x
            let into: CGFloat = direction == .rightToLeft ? -1 : 1
            click(window, CGPoint(x: start + into * 352, y: bar + Self.targetInset.y + 44 + 24 + 4))
            XCTAssertEqual(events(), ["close"], "\(direction): Close is in the card's top end corner")
        }
    }
    #endif
}
