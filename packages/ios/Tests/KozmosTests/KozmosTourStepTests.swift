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

    func testBesideATargetWithNoRoomEitherSideTheCardStaysBesideItNarrowed() {
        // React's flip and size: no side fits the 372, so the card stays on
        // the side with more room, the preferred one on a tie, as wide as
        // the room there.
        let target = CGRect(x: 150, y: 100, width: 90, height: 44)
        let fits = KozmosTourStepPlacement.fit(wants: 372, anchor: target, in: screen, preferring: .right)
        XCTAssertEqual(fits.width, 390 - 16 - 240 - 24, "the room right of it")
        XCTAssertEqual(fits.height, 844 - 32, "beside it, the region's height inside its edges")
        let placed = KozmosTourStepPlacement.place(
            card: CGSize(width: fits.width, height: 200), anchor: target, in: screen, side: .right, align: .center,
            rightToLeft: false)
        XCTAssertEqual(placed.side, .right, "beside it, never below")
        XCTAssertEqual(placed.origin.x, 240 + 24)

        let roomierLeft = CGRect(x: 200, y: 100, width: 90, height: 44)
        let left = KozmosTourStepPlacement.fit(wants: 372, anchor: roomierLeft, in: screen, preferring: .right)
        XCTAssertEqual(left.width, 200 - 16 - 24, "more room on the left: there")
        XCTAssertEqual(KozmosTourStepPlacement.place(
            card: CGSize(width: left.width, height: 200), anchor: roomierLeft, in: screen, side: .right,
            align: .center, rightToLeft: false).side, .left)
    }

    func testAboveOrBelowTheCardIsAsTallAsTheRoomierSideWithNoFloor() {
        // React's max-block-size is the room on its side: no 120 floor.
        let short = CGRect(x: 0, y: 0, width: 390, height: 200)
        let target = CGRect(x: 173, y: 70, width: 44, height: 40)
        let fits = KozmosTourStepPlacement.fit(wants: 372, anchor: target, in: short, preferring: .bottom)
        XCTAssertEqual(fits.height, 200 - 16 - 110 - 24, "below, the roomier side, 50")
        XCTAssertEqual(fits.width, 358, "the region's width inside its edges")
        let placed = KozmosTourStepPlacement.place(
            card: fits, anchor: target, in: short, side: .bottom, align: .center, rightToLeft: false)
        XCTAssertEqual(placed.side, .bottom)
        XCTAssertEqual(placed.origin.y, 110 + 24)
        XCTAssertEqual(KozmosTourStepPlacement.fit(wants: 420, anchor: nil, in: screen, preferring: .bottom),
                       CGSize(width: 358, height: 812), "in the middle, the region inside its edges")
    }

    func testTheCardSlidesAlongItsSideButNeverOffItsAnchor() {
        // floating-ui's limitShift: kept 16 from the edge, but never so far
        // that it leaves its anchor's span.
        let wide = CGRect(x: 0, y: 0, width: 1024, height: 768)
        let atTheEdge = CGRect(x: -100, y: 100, width: 60, height: 44)
        let placed = KozmosTourStepPlacement.place(
            card: CGSize(width: 372, height: 200), anchor: atTheEdge, in: wide, side: .bottom, align: .center,
            rightToLeft: false)
        XCTAssertEqual(placed.origin.x, -40, "the edge's 16 would leave the anchor: it stops at its end")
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

    func testAListOfTargetsIsLitAsOneBoxRoundThemAll() {
        // React's list: the one box round every rect, a 0 by 0 one a point.
        XCTAssertEqual(KozmosBackdrop.union([CGRect(x: 10, y: 20, width: 40, height: 40), CGRect(x: 300, y: 400, width: 0, height: 0)]),
                       CGRect(x: 10, y: 20, width: 290, height: 380))
        XCTAssertNil(KozmosBackdrop.union([]))
        XCTAssertEqual(KozmosBackdrop(target: CGRect(x: 0, y: 0, width: 10, height: 10),
                                      targets: [CGRect(x: 50, y: 50, width: 10, height: 10)]).lit,
                       CGRect(x: 0, y: 0, width: 60, height: 60), "the target and the list, as one")
        XCTAssertEqual(KozmosBackdrop(targets: [CGRect(x: 5, y: 5, width: 1, height: 1)]).lit, CGRect(x: 5, y: 5, width: 1, height: 1))
        XCTAssertNil(KozmosBackdrop().lit)
    }

    func testTheCardArrivesAndTheCutoutGlidesAsReactsUnlessMotionIsReduced() {
        typealias Modifier = KozmosTourStepMotionRules
        XCTAssertEqual(Modifier.arrival(reduceMotion: false, motion: true),
                       .timingCurve(0.25, 0.1, 0.25, 1, duration: 0.150), "the popover's enter: quick, on CSS's ease")
        XCTAssertEqual(Modifier.glide(reduceMotion: false, motion: true), KozmosMotion.standard)
        XCTAssertNil(Modifier.arrival(reduceMotion: true, motion: true), "less motion: in place at once")
        XCTAssertNil(Modifier.glide(reduceMotion: true, motion: true))
        XCTAssertNil(Modifier.arrival(reduceMotion: false, motion: false))
        // 8 from its anchor's side, at 95 %.
        let at = CGPoint(x: 100, y: 200)
        XCTAssertEqual(KozmosTourStepLayout.arriving(at, side: .bottom, arrival: 0), CGPoint(x: 100, y: 192))
        XCTAssertEqual(KozmosTourStepLayout.arriving(at, side: .top, arrival: 0), CGPoint(x: 100, y: 208))
        XCTAssertEqual(KozmosTourStepLayout.arriving(at, side: .right, arrival: 0.5), CGPoint(x: 96, y: 200))
        XCTAssertEqual(KozmosTourStepLayout.arriving(at, side: .left, arrival: 0), CGPoint(x: 108, y: 200))
        XCTAssertEqual(KozmosTourStepLayout.arriving(at, side: nil, arrival: 0), CGPoint(x: 100, y: 192), "the middle's, from above")
        XCTAssertEqual(KozmosTourStepLayout.arriving(at, side: .bottom, arrival: 1), at)
        XCTAssertEqual(KozmosTourStepLayout.scale(0), 0.95)
        XCTAssertEqual(KozmosTourStepLayout.scale(1), 1)
    }

    func testAKeyboardsFocusGoesToNextElseTheCard() {
        typealias Step = KozmosTourStep<EmptyView>
        XCTAssertEqual(Step.keyboardFocus(keyboard: true, nextTakesFocus: true), .next, "as React's: Next")
        XCTAssertEqual(Step.keyboardFocus(keyboard: true, nextTakesFocus: false), .card, "a disabled or no Next: the card")
        XCTAssertNil(Step.keyboardFocus(keyboard: false, nextTakesFocus: true), "a finger's focus is VoiceOver's alone")
    }

    func testOnlyAnInstructionThatArrivesOrChangesWithinAStepIsAnnounced() {
        typealias Step = KozmosTourStep<EmptyView>
        let first = KozmosTourStepSaid(step: 1, instruction: "Tap Layers.")
        XCTAssertEqual(Step.announcement(from: first, to: KozmosTourStepSaid(step: 1, instruction: "Now pick Heat.")),
                       KozmosNoticeAnnouncement(message: "Now pick Heat.", queued: true))
        XCTAssertEqual(Step.announcement(from: KozmosTourStepSaid(step: 1, instruction: nil), to: first),
                       KozmosNoticeAnnouncement(message: "Tap Layers.", queued: true), "one that arrives")
        XCTAssertNil(Step.announcement(from: first, to: first))
        XCTAssertNil(Step.announcement(from: first, to: KozmosTourStepSaid(step: 1, instruction: nil)), "a cleared one says nothing")
        XCTAssertNil(Step.announcement(from: first, to: KozmosTourStepSaid(step: 2, instruction: "Tap Search.")),
                     "a new step's is read with the step")
    }

    /// Close draws its mark, Pointr's x-close at 16 in a 44 ghost button in
    /// the card's top end corner (decision 253): not an empty circle.
    @MainActor func testCloseDrawsItsMarkInTheTopEndCorner() throws {
        let drawn = try DrawnPixels.draw(
            KozmosTourStep(title: "Draw a room", onClose: {})
                .frame(width: 372)
                .environment(\.colorScheme, .light))
        // Close's 44 is past the title's end (318) and 2 inside the card's
        // end; read it from its button's own fill, clear of the card's
        // rounded corner. (A Mac draws the ghost button's fill and place a
        // little apart from a phone, so where the mark sits is not read.)
        let close = CGRect(x: 320, y: 8, width: 44, height: 40)
        let fill = drawn.pixel(at: CGPoint(x: close.minX + 12, y: close.minY + 4))
        let mark = drawn.boundingBox(in: close) { r, g, b, a in
            a > 200 && abs(Int(r) - Int(fill.r)) + abs(Int(g) - Int(fill.g)) + abs(Int(b) - Int(fill.b)) > 120
        }
        let box = try XCTUnwrap(mark, "nothing is drawn where Close's mark goes")
        XCTAssertGreaterThanOrEqual(min(box.width, box.height), 6, "a mark, not a speck")
        XCTAssertLessThanOrEqual(max(box.width, box.height), 17, "a 16 mark")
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

    @MainActor func testATapOnTheLitTargetReachesItAndIsOutsideAsATapOnTheDimIs() async throws {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let (window, events) = try await host(direction)
            defer { window.close() }
            let middle = targetMiddle(direction)
            click(window, middle)
            XCTAssertEqual(events().sorted(), ["outside", "target"],
                           "\(direction): the lit target takes the tap, and it is outside the card, as React's")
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

    private struct TwoMarks: View {
        var tapped: (String) -> Void
        var outside: () -> Void

        var body: some View {
            HStack(spacing: 200) {
                ForEach(["first", "second"], id: \.self) { name in
                    Button { tapped(name) } label: { Color.green.frame(width: 44, height: 44) }
                        .buttonStyle(.plain)
                        .kozmosTourTarget("layers")
                }
            }
            .padding(.leading, KozmosTourStepTests.targetInset.x)
            .padding(.top, KozmosTourStepTests.targetInset.y)
            .frame(width: KozmosTourStepTests.window.width, height: KozmosTourStepTests.window.height, alignment: .topLeading)
            .background(Color.white)
            .kozmosTourStep(target: "layers", side: .bottom, align: .start, onInteractOutside: outside) {
                KozmosTourStep(title: "Layers", onClose: {})
            }
            .environment(\.colorScheme, .light)
        }
    }

    @MainActor func testAViewMarkedTwiceIsLitAsOneBoxRoundBoth() async throws {
        var events: [String] = []
        let hosting = NSHostingView(rootView: TwoMarks(tapped: { events.append($0) }, outside: { events.append("outside") }))
        let window = NSWindow(contentRect: CGRect(origin: .zero, size: Self.window),
                              styleMask: [.borderless], backing: .buffered, defer: false)
        window.isReleasedWhenClosed = false
        window.contentView = hosting
        window.orderFront(nil)
        defer { window.close() }
        for _ in 0..<6 {
            hosting.layoutSubtreeIfNeeded()
            try await Task.sleep(nanoseconds: 50_000_000)
        }
        let y = Self.targetInset.y + 22
        for (x, expected) in [(Self.targetInset.x + 22, ["first", "outside"]), (Self.targetInset.x + 266, ["outside", "second"])] {
            click(window, CGPoint(x: x, y: y))
            XCTAssertEqual(events.sorted(), expected, "each marked view is lit and takes its tap")
            events = []
        }
        // Between the two, inside the one box round both: lit, so not dim.
        click(window, CGPoint(x: Self.targetInset.x + 144, y: y))
        XCTAssertEqual(events, [], "between the two is lit: no outside")
    }

    private final class Seen: @unchecked Sendable {
        var arrivals: [CGFloat] = []
        var holes: [CGRect] = []
    }

    private final class Lit: ObservableObject {
        @Published var target = "layers"
    }

    private struct Gliding: View {
        @ObservedObject var lit: Lit
        let seen: Seen
        var motion = true

        var body: some View {
            HStack(spacing: 400) {
                Color.green.frame(width: 44, height: 44).kozmosTourTarget("layers")
                Color.green.frame(width: 44, height: 44).kozmosTourTarget("search")
            }
            .padding(.leading, KozmosTourStepTests.targetInset.x)
            .padding(.top, KozmosTourStepTests.targetInset.y)
            .frame(width: KozmosTourStepTests.window.width, height: KozmosTourStepTests.window.height, alignment: .topLeading)
            .background(Color.white)
            .kozmosTourStep(target: lit.target, side: .bottom, align: .start) {
                KozmosTourStep(title: "Tools", step: lit.target == "layers" ? 1 : 2, onClose: {})
            }
            .environment(\.kozmosTourMotion, motion)
            .environment(\.kozmosTourArrivalProbe) { seen.arrivals.append($0) }
            .environment(\.kozmosTourCutoutProbe) { seen.holes.append($0) }
            .environment(\.colorScheme, .light)
        }
    }

    /// The cut-out's middles as the step moves from Layers to Search, and
    /// how far the card had arrived each time it was placed.
    @MainActor private func glide(motion: Bool) async throws -> Seen {
        let seen = Seen()
        let lit = Lit()
        let hosting = NSHostingView(rootView: Gliding(lit: lit, seen: seen, motion: motion))
        let window = NSWindow(contentRect: CGRect(origin: .zero, size: Self.window),
                              styleMask: [.borderless], backing: .buffered, defer: false)
        window.isReleasedWhenClosed = false
        window.contentView = hosting
        window.orderFront(nil)
        defer { window.close() }
        for _ in 0..<8 {
            hosting.layoutSubtreeIfNeeded()
            try await Task.sleep(nanoseconds: 50_000_000)
        }
        seen.arrivals = []
        seen.holes = []
        lit.target = "search"
        for _ in 0..<12 {
            hosting.layoutSubtreeIfNeeded()
            hosting.display()
            try await Task.sleep(nanoseconds: 40_000_000)
        }
        return seen
    }

    @MainActor func testTheCutoutGlidesToANewTargetAndTheNewStepsCardArrives() async throws {
        let seen = try await glide(motion: true)
        let from = Self.targetInset.x + 22
        let to = Self.targetInset.x + 444 + 22
        let middles = seen.holes.map(\.midX)
        XCTAssertTrue(middles.contains { $0 > from + 2 && $0 < to - 2 }, "the cut-out jumped: \(middles)")
        XCTAssertEqual(middles.last ?? 0, to, accuracy: 0.5, "it ends on the new target")
        XCTAssertTrue(seen.arrivals.contains { $0 > 0 && $0 < 1 }, "the new step's card did not arrive: \(seen.arrivals)")
        XCTAssertEqual(seen.arrivals.last, 1)
    }

    @MainActor func testWithMotionOffTheCutoutMovesAndTheCardIsInPlaceAtOnce() async throws {
        let seen = try await glide(motion: false)
        let from = Self.targetInset.x + 22
        let to = Self.targetInset.x + 444 + 22
        XCTAssertFalse(seen.holes.contains { $0.midX > from + 2 && $0.midX < to - 2 }, "it glided: \(seen.holes.map(\.midX))")
        XCTAssertEqual(Set(seen.arrivals), [1], "the card moved")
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
            XCTAssertEqual(events().sorted(), ["outside", "target"], "\(direction): the lit target takes the tap")
            click(window, CGPoint(x: Self.window.width / 2, y: bar / 2))
            XCTAssertEqual(events(), ["outside"], "\(direction): the dim covers the bar")
            let start = direction == .rightToLeft ? Self.window.width - Self.targetInset.x : Self.targetInset.x
            let into: CGFloat = direction == .rightToLeft ? -1 : 1
            click(window, CGPoint(x: start + into * 352, y: bar + Self.targetInset.y + 44 + 24 + 4))
            XCTAssertEqual(events(), ["close"], "\(direction): Close is in the card's top end corner")
        }
    }

    private final class Steps: ObservableObject {
        @Published var step = 1
        @Published var instruction: String? = "Tap Layers."
    }

    private final class Heard {
        var said: [String] = []
    }

    private struct Told: View {
        @ObservedObject var steps: Steps
        let heard: Heard

        var body: some View {
            KozmosTourStep(title: "Layers", step: steps.step, stepCount: 5, instruction: steps.instruction, onNext: {})
                .frame(width: 372)
                .environment(\.kozmosTourAnnounce) { heard.said.append($0.message) }
        }
    }

    /// React draws the card anew with each step: a new step's instruction is
    /// read with the step, and only one that arrives or changes within a
    /// step is announced, after what VoiceOver is saying.
    @MainActor func testANewStepsInstructionIsReadWithItAndAChangeWithinAStepIsAnnounced() async throws {
        let steps = Steps()
        let heard = Heard()
        let hosting = NSHostingView(rootView: Told(steps: steps, heard: heard))
        let window = NSWindow(contentRect: CGRect(origin: .zero, size: Self.window),
                              styleMask: [.borderless], backing: .buffered, defer: false)
        window.isReleasedWhenClosed = false
        window.contentView = hosting
        window.orderFront(nil)
        defer { window.close() }
        func settle() async throws {
            for _ in 0..<4 {
                hosting.layoutSubtreeIfNeeded()
                try await Task.sleep(nanoseconds: 30_000_000)
            }
        }
        try await settle()
        XCTAssertEqual(heard.said, [], "the first step's instruction is read with the step")
        steps.instruction = "Now pick Heat."
        try await settle()
        XCTAssertEqual(heard.said, ["Now pick Heat."], "a change within a step is announced")
        steps.step = 2
        steps.instruction = "Tap Search."
        try await settle()
        XCTAssertEqual(heard.said, ["Now pick Heat."], "a new step's instruction is read with the step")
        steps.instruction = nil
        try await settle()
        steps.instruction = "Tap Search to open it."
        try await settle()
        XCTAssertEqual(heard.said, ["Now pick Heat.", "Tap Search to open it."], "one that arrives within a step is announced")
    }
    #endif
}
