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

    private func fit(_ target: CGRect?, _ side: KozmosTourStepSide, in bounds: CGRect? = nil) -> KozmosTourStepFit {
        KozmosTourStepPlacement.fit(wants: 372, centred: 420, anchor: target, in: bounds ?? screen, preferring: side)
    }

    func testBesideATargetTheCardNarrowsToTheRoomOnItsSideDownToTheFloor() {
        // React's flip and size: no side fits the 372, so the card goes to
        // the side with more room, as wide as the room there, while that is
        // 240 or more.
        let target = CGRect(x: 30, y: 100, width: 50, height: 44)
        let fits = fit(target, .right)
        XCTAssertEqual(fits.side, .right)
        XCTAssertEqual(fits.size.width, 390 - 16 - 80 - 24, "the room right of it, 270")
        XCTAssertEqual(fits.size.height, 844 - 32, "beside it, the region's height inside its edges")
        let placed = KozmosTourStepPlacement.place(
            card: CGSize(width: fits.size.width, height: 200), anchor: target, in: screen, side: .right, align: .center,
            rightToLeft: false)
        XCTAssertEqual(placed.side, .right, "beside it")
        XCTAssertEqual(placed.origin.x, 80 + 24)

        let roomierLeft = CGRect(x: 310, y: 100, width: 50, height: 44)
        let left = fit(roomierLeft, .right)
        XCTAssertEqual(left.side, .left, "more room on the left: there")
        XCTAssertEqual(left.size.width, 310 - 16 - 24)
    }

    func testASideWithLessThanTheFloorSendsTheCardToTheRoomierSideOfTheOtherAxis() {
        // GAP-382: 110 either side of it is less than 240, so the card goes
        // below it, the roomier of above and below, where React narrows it
        // to 110.
        XCTAssertEqual(KozmosTourStepPlacement.cardFloor, CGSize(width: 240, height: 120))
        let target = CGRect(x: 150, y: 100, width: 90, height: 44)
        XCTAssertEqual(fit(target, .right), KozmosTourStepFit(side: .bottom, size: CGSize(width: 358, height: 844 - 16 - 144 - 24)))
        // And from above or below: a target in a band 200 tall has 50 below
        // it and 30 above, so the card goes beside it, to the roomier side.
        let band = CGRect(x: 0, y: 0, width: 390, height: 200)
        let beside = fit(CGRect(x: 40, y: 70, width: 50, height: 40), .bottom, in: band)
        XCTAssertEqual(beside, KozmosTourStepFit(side: .right, size: CGSize(width: 390 - 16 - 90 - 24, height: 168)))
    }

    func testAFullWidthFieldOnAPhoneWithItsCardOnTheRightPutsTheCardBelowIt() {
        // The review's first case: on a 390 phone a field 16 from each edge
        // leaves no room either side. React draws the card 0 wide at 398,
        // off the screen; here it goes below the field, 358 wide.
        let field = CGRect(x: 16, y: 300, width: 358, height: 48)
        let fits = fit(field, .right)
        XCTAssertEqual(fits, KozmosTourStepFit(side: .bottom, size: CGSize(width: 358, height: 844 - 16 - 348 - 24)))
        let placed = KozmosTourStepPlacement.place(
            card: CGSize(width: 358, height: 220), anchor: field, in: screen, side: .bottom, align: .center,
            rightToLeft: false)
        XCTAssertEqual(placed.side, .bottom)
        XCTAssertEqual(placed.origin, CGPoint(x: 16, y: 348 + 24))
    }

    func testATargetFillingTheScreenCentresTheCard() {
        // The review's second case: a full-screen map with the card below it
        // has no room on any side, so the card is in the middle, as with
        // nothing to point at, where React draws it 0 tall below the screen.
        XCTAssertEqual(fit(screen, .bottom), KozmosTourStepFit(side: nil, size: CGSize(width: 358, height: 812)))
        let wide = CGRect(x: 0, y: 0, width: 800, height: 600)
        XCTAssertEqual(fit(wide, .bottom, in: wide).size.width, 420, "its 420 centred width")
        XCTAssertEqual(fit(nil, .bottom), KozmosTourStepFit(side: nil, size: CGSize(width: 358, height: 812)),
                       "with nothing to point at, the region inside its edges")
    }

    func testATargetOutsideTheRegionCentresTheCard() {
        // The review's third case: a target below the fold of a scroll that
        // is not lazy. Wholly outside the region on any side, the card is in
        // the middle; touching its edge counts as outside too.
        for away in [
            CGRect(x: 16, y: 1000, width: 358, height: 48),
            CGRect(x: 16, y: -100, width: 358, height: 48),
            CGRect(x: -200, y: 300, width: 190, height: 48),
            CGRect(x: 400, y: 300, width: 100, height: 48),
            CGRect(x: 16, y: 844, width: 358, height: 56),
        ] {
            XCTAssertEqual(fit(away, .bottom), KozmosTourStepFit(side: nil, size: CGSize(width: 358, height: 812)), "\(away)")
        }
        // Partly in it, it is pointed at, from above where there is room.
        let partly = CGRect(x: 16, y: 800, width: 358, height: 100)
        let fits = fit(partly, .bottom)
        XCTAssertEqual(fits.side, .bottom, "its preferred axis")
        XCTAssertEqual(KozmosTourStepPlacement.place(
            card: CGSize(width: fits.size.width, height: 200), anchor: partly, in: screen, side: .bottom,
            align: .center, rightToLeft: false).side, .top)
    }

    func testAboveOrBelowTheCardIsAsTallAsTheRoomierSideDownToTheFloor() {
        // React's max-block-size is the room on its side, here 150 below.
        let short = CGRect(x: 0, y: 0, width: 390, height: 300)
        let target = CGRect(x: 173, y: 70, width: 44, height: 40)
        let fits = fit(target, .bottom, in: short)
        XCTAssertEqual(fits, KozmosTourStepFit(side: .bottom, size: CGSize(width: 358, height: 300 - 16 - 110 - 24)))
        let placed = KozmosTourStepPlacement.place(
            card: fits.size, anchor: target, in: short, side: .bottom, align: .center, rightToLeft: false)
        XCTAssertEqual(placed.side, .bottom)
        XCTAssertEqual(placed.origin.y, 110 + 24)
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
        XCTAssertEqual(placed.arrow, 24 + 12, "the corner's 24 and half the arrow")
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

    /// The dim takes a tap through four bands round the cut-out, as
    /// Compose's: they cover the box but the hole, and a tap in the hole's
    /// box reaches what it lights. Not the even-odd outline, which macOS 26
    /// hit-tests without its hole (CI, 15 Dec 2026).
    func testTheDimTakesATapEverywhereButInTheCutout() {
        let box = CGSize(width: 400, height: 300)
        let hole = CGRect(x: 92, y: 92, width: 60, height: 60)
        let bands = KozmosBackdrop.bands(around: hole, in: box)
        let inABand = { (p: CGPoint) in bands.contains { $0.contains(p) } }
        for p in [CGPoint(x: 1, y: 1), CGPoint(x: 120, y: 91), CGPoint(x: 120, y: 152), CGPoint(x: 91, y: 120),
                  CGPoint(x: 152, y: 120), CGPoint(x: 399, y: 299), CGPoint(x: 300, y: 120)] {
            XCTAssertTrue(inABand(p), "the dim at \(p)")
        }
        for p in [CGPoint(x: 92, y: 92), CGPoint(x: 122, y: 122), CGPoint(x: 151, y: 151)] {
            XCTAssertFalse(inABand(p), "the cut-out at \(p) reaches what it lights")
        }
        // A hole partly off the box: the bands still cover the rest.
        let off = KozmosBackdrop.bands(around: CGRect(x: -20, y: -20, width: 60, height: 60), in: box)
        XCTAssertTrue(off.contains { $0.contains(CGPoint(x: 41, y: 10)) })
        XCTAssertFalse(off.contains { $0.contains(CGPoint(x: 10, y: 10)) })
        // A hole wholly off the box, each way (a target scrolled away): the
        // bands cover all the box and reach nowhere past it, where nothing
        // is dimmed.
        let whole = CGRect(origin: .zero, size: box)
        for (side, away) in [("above", CGRect(x: 100, y: -300, width: 60, height: 60)),
                             ("below", CGRect(x: 100, y: 500, width: 60, height: 60)),
                             ("left", CGRect(x: -300, y: 100, width: 60, height: 60)),
                             ("right", CGRect(x: 600, y: 100, width: 60, height: 60))] {
            let bands = KozmosBackdrop.bands(around: away, in: box)
            for band in bands where !band.isEmpty {
                XCTAssertTrue(whole.contains(band), "\(side): a band \(band) reaches past the box")
            }
            for p in [CGPoint(x: 1, y: 1), CGPoint(x: 130, y: 1), CGPoint(x: 130, y: 299), CGPoint(x: 1, y: 150),
                      CGPoint(x: 399, y: 150), CGPoint(x: 200, y: 150)] {
                XCTAssertTrue(bands.contains { $0.contains(p) }, "\(side): the dim at \(p) takes no tap")
            }
        }
    }

    /// GAP-383: and through a sliver in each corner of the hole's box, which
    /// is all the box has that the hole as drawn leaves dim, and no more.
    func testTheDimTakesATapInTheSliversTheHolesCornersLeave() {
        let box = CGSize(width: 400, height: 300)
        for (rect, radius) in [(CGRect(x: 92, y: 92, width: 60, height: 60), CGFloat(16)), (CGRect(x: 40, y: 40, width: 120, height: 24), 12),
                               (CGRect(x: -20, y: -20, width: 60, height: 60), 16)] {
            let slivers = KozmosBackdrop.slivers(around: (rect, radius), in: box)
            let drawn = Path(roundedRect: rect, cornerRadius: radius, style: .continuous)
            let whole = CGRect(origin: .zero, size: box)
            var inOne = 0
            for x in stride(from: rect.minX + 0.75, to: rect.maxX, by: 1) {
                for y in stride(from: rect.minY + 0.75, to: rect.maxY, by: 1) {
                    let p = CGPoint(x: x, y: y)
                    // Not on the curve itself, which each rounds its own way.
                    let beside = [(-0.5, -0.5), (0.5, -0.5), (-0.5, 0.5), (0.5, 0.5)].map { drawn.contains(CGPoint(x: x + $0.0, y: y + $0.1)) }
                    guard Set(beside).count == 1 else { continue }
                    let takes = slivers.filter { $0.contains(p) }.count
                    XCTAssertEqual(takes, whole.contains(p) && !drawn.contains(p) ? 1 : 0, "\(rect), at \(p)")
                    inOne += takes
                }
            }
            XCTAssertGreaterThan(inOne, 10, "\(rect) has slivers")
        }
        XCTAssertEqual(KozmosBackdrop.slivers(around: (CGRect(x: 92, y: 92, width: 60, height: 60), 0), in: box).count, 0, "a square hole has none")
        XCTAssertEqual(KozmosBackdrop.slivers(around: (CGRect(x: 600, y: 92, width: 60, height: 60), 16), in: box).count, 0, "one off the box has none")
    }

    /// The dim and its ring cover their box and no more: a target scrolled
    /// below the box leaves the white under it white. Even-odd, unclipped,
    /// the hole's rect below was filled dim and ringed.
    @MainActor func testTheDimAndItsRingStayInTheirBoxWhenTheTargetIsOffIt() throws {
        // The backdrop over the white, so whatever it draws past its box
        // shows, not under a view laid after it.
        let view = ZStack(alignment: .top) {
            Color.white.frame(width: 200, height: 300)
            KozmosBackdrop(target: CGRect(x: 40, y: 160, width: 60, height: 40))
                .frame(width: 200, height: 100)
        }
        .environment(\.colorScheme, .light)
        let drawn = try DrawnPixels.draw(view)
        let below = CGRect(x: 0, y: 100, width: 200, height: 200)
        let marked = drawn.count(in: below) { r, g, b, _ in r < 245 || g < 245 || b < 245 }
        XCTAssertEqual(marked, 0, "the dim or its ring drawn below its box, over \(marked) pixels")
        let dimmed = drawn.count(in: CGRect(x: 0, y: 0, width: 200, height: 100)) { r, g, b, _ in r < 200 && g < 200 && b < 200 }
        XCTAssertGreaterThan(dimmed, 200 * 100 * 4 * 9 / 10, "the box is dimmed all over")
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
        // React's card takes the focus it is given (tabindex -1) and is no
        // Tab stop: it takes a keyboard's focus only while it holds it.
        XCTAssertTrue(Step.cardKeepsTakingFocus(now: .card))
        XCTAssertFalse(Step.cardKeepsTakingFocus(now: .next), "focus moved on: Tab passes over it")
        XCTAssertFalse(Step.cardKeepsTakingFocus(now: nil))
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
    /// the card's top end corner (decision 253): not an empty circle. In the
    /// 44 square the card lays it in, 8 inside the card's line at the end and
    /// the top (decision 313), only the mark, centred, in the theme's blue on the card's
    /// surface. A Mac drew it inside AppKit's bordered bezel until 15 Dec
    /// 2026, a grey box 68 by 52 round the mark.
    @MainActor func testCloseDrawsItsMarkInTheTopEndCorner() async throws {
        let card = KozmosTourStep(title: "Draw a room", onClose: {})
            .frame(width: 372)
            .environment(\.kozmosTourMotion, false)
            .environment(\.colorScheme, .light)
        // Drawn in a window: ImageRenderer draws no label of a borderless
        // button on iOS 26 and macOS 26 (nothing in Close at all: the
        // simulator, and CI's Mac, 15 Dec 2026). The card at the top start.
        let placed = card.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        let size = CGSize(width: 372, height: 160)
        #if os(iOS)
        let rendered = try await RenderedPixels.render(placed, size: size)
        let drawn = try DrawnPixels(XCTUnwrap(rendered.image.cgImage), scale: rendered.scale)
        #else
        let drawn = try await Self.drawnInAWindow(placed, size: size)
        #endif
        // Where the card lays Close: its 44 square 8 inside the card's line,
        // 1 thick, centred on the title's first line. A Close drawn anywhere
        // else moves its mark off this square's middle.
        let close = CGRect(x: drawn.size.width - 9 - 44, y: 9, width: 44, height: 44)
        let mark = try XCTUnwrap(
            drawn.boundingBox(in: close) { r, g, b, a in a > 200 && Int(b) - Int(r) > 60 && Int(b) - Int(g) > 30 },
            "nothing in the theme's blue in Close")
        XCTAssertEqual(mark.midX, close.midX, accuracy: 1, "the mark is centred across Close")
        XCTAssertEqual(mark.midY, close.midY, accuracy: 1, "the mark is centred down Close")
        XCTAssertGreaterThanOrEqual(min(mark.width, mark.height), 6, "a mark, not a speck")
        XCTAssertLessThanOrEqual(max(mark.width, mark.height), 17, "a 16 mark, not a 44 circle")
        let surface = try DrawnPixels.resolved(KozmosColors.semanticsSurface0, in: .light)
        let ink = try DrawnPixels.resolved(KozmosColors.componentsSecondaryButtonsThemedButtonForegroundContentIdle, in: .light)
        // Read in Close's circle: the card's own rounded corner and its edge
        // reach into the square's top end corner.
        let strays = drawn.strays(in: close, ground: surface, inks: [ink])
            .filter { hypot($0.point.x - close.midX, $0.point.y - close.midY) < 22 }
        XCTAssertTrue(strays.isEmpty, "\(strays.count) pixels in Close are neither the card's surface nor its mark, as \(strays.prefix(3))")
    }

    /// Don't show again, Back, Not now and Next stand on one line in a card as
    /// wide as a 402 phone leaves it, 370, as on the web: 8 is the least
    /// between the link and the actions, not 8 on each side of the room there.
    @MainActor func testAllFourActionsFitOnOneLineOnAPhone() {
        let step = KozmosTourStep(title: "Open a site", step: 2, stepCount: 5, secondaryLabel: "Not now",
                                  onBack: {}, onNext: {}, onSecondary: {}, onDismiss: {}, onClose: {})
            .environment(\.kozmosTourMotion, false)
        func height(_ width: CGFloat) -> CGFloat {
            #if os(iOS)
            let host = UIHostingController(rootView: step)
            #else
            let host = NSHostingController(rootView: step)
            #endif
            return host.sizeThatFits(in: CGSize(width: width, height: 2000)).height
        }
        XCTAssertEqual(height(370), height(520), accuracy: 0.5, "the actions go under the link at 370")
        XCTAssertGreaterThan(height(280), height(520) + 20, "and at 280 they do")
    }

    // MARK: - Clicked for real, in a window on a Mac

    #if os(macOS)
    /// `view` drawn in a window `size` big, in the light appearance whatever
    /// the Mac's own, read back as pixels.
    @MainActor private static func drawnInAWindow<V: View>(_ view: V, size: CGSize) async throws -> DrawnPixels {
        let hosting = NSHostingView(rootView: view.frame(width: size.width, height: size.height))
        hosting.frame = CGRect(origin: .zero, size: size)
        let window = NSWindow(contentRect: hosting.frame, styleMask: [.borderless], backing: .buffered, defer: false)
        window.appearance = NSAppearance(named: .aqua)
        window.isReleasedWhenClosed = false
        window.contentView = hosting
        window.orderFront(nil)
        defer { window.close() }
        for _ in 0..<4 {
            hosting.layoutSubtreeIfNeeded()
            try await Task.sleep(nanoseconds: 50_000_000)
        }
        let rep = try XCTUnwrap(hosting.bitmapImageRepForCachingDisplay(in: hosting.bounds))
        hosting.cacheDisplay(in: hosting.bounds, to: rep)
        return try DrawnPixels(XCTUnwrap(rep.cgImage), scale: CGFloat(rep.pixelsWide) / hosting.bounds.width)
    }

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
            // The card in its place at once: in a window that is never shown
            // its arrival barely starts, and the card stays 8 short of its
            // place and all but clear, where a SwiftUI button takes no click.
            .environment(\.kozmosTourMotion, false)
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

    /// GAP-383: the dim takes a tap up to the hole's drawn edge, in the
    /// slivers between its rounded corners and its box too, and one just
    /// inside a corner is the target's.
    @MainActor func testATapInTheHolesCornersIsOutsideAndOneJustInsideIsNot() async throws {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            var events: [String] = []
            // A hole 116 square at 100 and 60, over one button.
            let hosting = NSHostingView(rootView: ZStack(alignment: .topLeading) {
                Button { events.append("under") } label: { Color.green.frame(width: 400, height: 300) }.buttonStyle(.plain)
                KozmosBackdrop(target: CGRect(x: 108, y: 68, width: 100, height: 100)) { events.append("dim") }
            }
            .frame(width: Self.window.width, height: Self.window.height, alignment: .topLeading)
            .environment(\.layoutDirection, direction).environment(\.colorScheme, .light))
            let window = NSWindow(contentRect: CGRect(origin: .zero, size: Self.window), styleMask: [.borderless], backing: .buffered, defer: false)
            window.isReleasedWhenClosed = false
            window.contentView = hosting
            window.orderFront(nil)
            defer { window.close() }
            for _ in 0..<6 {
                hosting.layoutSubtreeIfNeeded()
                try await Task.sleep(nanoseconds: 50_000_000)
            }
            // Right to left, the button is at the region's right: the hole,
            // which is where its rect says, is not over it.
            let under = direction == .leftToRight ? "under" : nil
            for corner in [CGPoint(x: 100, y: 60), CGPoint(x: 216, y: 60), CGPoint(x: 100, y: 176), CGPoint(x: 216, y: 176)] {
                let into = CGPoint(x: corner.x < 150 ? 1 : -1, y: corner.y < 100 ? 1 : -1)
                for (deep, expected) in [(CGFloat(3), "dim"), (10, under)] {
                    events = []
                    click(window, CGPoint(x: corner.x + deep * into.x, y: corner.y + deep * into.y))
                    XCTAssertEqual(events, expected.map { [$0] } ?? [], "\(direction): \(deep) in from \(corner)")
                }
            }
        }
    }

    @MainActor func testTheCardLinesUpByItsStartUnderTheTargetInEitherDirection() async throws {
        for direction in [LayoutDirection.leftToRight, .rightToLeft] {
            let (window, events) = try await host(direction)
            defer { window.close() }
            // The card starts 24 under the target's 44 and runs 372 from the
            // target's start: from its left left to right, from its right right
            // to left. Just inside its top, 20 in from its start and in its
            // middle, is the card, which calls nothing; 20 past either end, the
            // dim. Close is its own 44 in the top end corner, 8 inside the
            // card's 1 edge from the end and the top (decision 313): its middle
            // is 31 in and 31 down.
            // 60 in from the end, beside it, is the card, where a Mac's bezel
            // round Close took the click until 15 Dec 2026.
            let cardTop = Self.targetInset.y + 44 + 24
            let into: CGFloat = direction == .rightToLeft ? -1 : 1
            let start = direction == .rightToLeft ? Self.window.width - Self.targetInset.x : Self.targetInset.x
            for (along, expected) in [
                (20.0, [String]()), (186, []), (392, ["outside"]), (-20, ["outside"]),
            ] {
                click(window, CGPoint(x: start + into * along, y: cardTop + 4))
                XCTAssertEqual(events(), expected, "\(direction): \(along) along the card from its start")
            }
            click(window, CGPoint(x: start + into * 341, y: cardTop + 31))
            XCTAssertEqual(events(), ["close"], "\(direction): Close is in the card's top end corner")
            click(window, CGPoint(x: start + into * 312, y: cardTop + 31))
            XCTAssertEqual(events(), [], "\(direction): beside Close's own 44 is the card")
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
        /// The reader's Reduce Motion, pinned: GitHub's macOS runners turn
        /// it on (`configure-system.sh` in actions/runner-images), and the
        /// step then moves at once, as it should.
        var reduceMotion = false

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
            // The environment key the step reads is get-only, its storage not.
            .environment(\._accessibilityReduceMotion, reduceMotion)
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

    private struct ReducedMotion: View {
        @ObservedObject var lit: Lit
        let seen: Seen

        var body: some View {
            // The reader's Reduce Motion, as the system sets it.
            Gliding(lit: lit, seen: seen, reduceMotion: true)
        }
    }

    @MainActor func testWithReduceMotionTheCutoutMovesAndTheCardIsInPlaceAtOnce() async throws {
        let seen = Seen()
        let lit = Lit()
        let hosting = NSHostingView(rootView: ReducedMotion(lit: lit, seen: seen))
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
        let from = Self.targetInset.x + 22
        let to = Self.targetInset.x + 444 + 22
        XCTAssertFalse(seen.holes.isEmpty, "the cut-out was not drawn")
        XCTAssertFalse(seen.holes.contains { $0.midX > from + 2 && $0.midX < to - 2 }, "it glided: \(seen.holes.map(\.midX))")
        XCTAssertEqual(seen.holes.last?.midX ?? 0, to, accuracy: 0.5)
        XCTAssertEqual(Set(seen.arrivals), [1], "the card moved")
    }

    private final class Marks: ObservableObject {
        @Published var both = true
    }

    /// Two views marked "layers", 400 apart; the second can go.
    private struct MarkedTwice: View {
        @ObservedObject var marks: Marks
        let seen: Seen

        var body: some View {
            HStack(spacing: 400) {
                Color.green.frame(width: 44, height: 44).kozmosTourTarget("layers")
                if marks.both {
                    Color.green.frame(width: 44, height: 44).kozmosTourTarget("layers")
                }
            }
            .padding(.leading, KozmosTourStepTests.targetInset.x)
            .padding(.top, KozmosTourStepTests.targetInset.y)
            .frame(width: KozmosTourStepTests.window.width, height: KozmosTourStepTests.window.height, alignment: .topLeading)
            .background(Color.white)
            .kozmosTourStep(target: "layers", side: .bottom, align: .start) {
                KozmosTourStep(title: "Tools", onClose: {})
            }
            // Motion on, whatever the runner's Reduce Motion (see Gliding).
            .environment(\._accessibilityReduceMotion, false)
            .environment(\.kozmosTourCutoutProbe) { seen.holes.append($0) }
            .environment(\.colorScheme, .light)
        }
    }

    @MainActor func testTheCutoutGlidesWhenOneOfTwoMarkedViewsGoes() async throws {
        // As React's and Compose's: what is lit has changed, so the cut-out
        // glides from round both to round the one left.
        let seen = Seen()
        let marks = Marks()
        let hosting = NSHostingView(rootView: MarkedTwice(marks: marks, seen: seen))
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
        let both = try XCTUnwrap(seen.holes.last)
        XCTAssertEqual(both.width, 488 + 16, accuracy: 0.5, "round both, grown by 8")
        seen.holes = []
        marks.both = false
        for _ in 0..<12 {
            hosting.layoutSubtreeIfNeeded()
            hosting.display()
            try await Task.sleep(nanoseconds: 40_000_000)
        }
        let widths = seen.holes.map(\.width)
        XCTAssertTrue(widths.contains { $0 > 60 + 2 && $0 < 504 - 2 }, "the cut-out jumped: \(widths)")
        XCTAssertEqual(widths.last ?? 0, 60, accuracy: 0.5, "it ends round the one left")
    }

    private struct MarkedWithAPoint: View {
        let seen: Seen

        var body: some View {
            ZStack(alignment: .topLeading) {
                Color.green.frame(width: 44, height: 44).kozmosTourTarget("layers")
                    .padding(.leading, KozmosTourStepTests.targetInset.x)
                    .padding(.top, KozmosTourStepTests.targetInset.y)
                // A view marked with it, laid out with no size, far away.
                Color.clear.frame(width: 0, height: 0).kozmosTourTarget("layers")
                    .padding(.leading, 900)
                    .padding(.top, 500)
            }
            .frame(width: KozmosTourStepTests.window.width, height: KozmosTourStepTests.window.height, alignment: .topLeading)
            .background(Color.white)
            .kozmosTourStep(target: "layers", side: .bottom, align: .start) {
                KozmosTourStep(title: "Tools", onClose: {})
            }
            // Motion on, whatever the runner's Reduce Motion (see Gliding).
            .environment(\._accessibilityReduceMotion, false)
            .environment(\.kozmosTourCutoutProbe) { seen.holes.append($0) }
            .environment(\.colorScheme, .light)
        }
    }

    @MainActor func testAMarkedViewWithNoSizeIsNotLit() async throws {
        // As React drops an element's empty box and Compose a mark of no
        // size: the cut-out is round the one drawn view alone.
        let seen = Seen()
        let hosting = NSHostingView(rootView: MarkedWithAPoint(seen: seen))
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
        let hole = try XCTUnwrap(seen.holes.last)
        XCTAssertEqual(hole.minX, Self.targetInset.x - 8, accuracy: 0.5)
        XCTAssertEqual(hole.minY, Self.targetInset.y - 8, accuracy: 0.5)
        XCTAssertEqual(hole.size.width, 60, accuracy: 0.5, "the 44 grown by 8, not reaching the point: \(hole)")
        XCTAssertEqual(hole.size.height, 60, accuracy: 0.5)
        XCTAssertEqual(KozmosTourTargets.box([CGRect(x: 10, y: 10, width: 20, height: 20), CGRect(x: 300, y: 300, width: 0, height: 0)]),
                       CGRect(x: 10, y: 10, width: 20, height: 20))
        XCTAssertNil(KozmosTourTargets.box([CGRect(x: 300, y: 300, width: 0, height: 0)]), "none drawn: nothing to point at")
    }

    /// GAP-382's three cases, in a phone's 390 by 780: what the step points
    /// at, and from which side.
    private struct Roomless: View {
        enum Case { case fullWidthField, fillingTheRegion, belowTheFold }
        let what: Case
        let placed: (CGRect) -> Void
        let closed: () -> Void

        var body: some View {
            ground
                .frame(width: 390, height: 780, alignment: .topLeading)
                .background(Color.white)
                .kozmosTourStep(target: "field", side: what == .fullWidthField ? .right : .bottom) {
                    KozmosTourStep(title: "Search here", step: 1, stepCount: 3, onNext: {}, onClose: closed)
                }
                .environment(\.kozmosTourMotion, false)
                .environment(\.kozmosTourCardProbe, placed)
                .environment(\.colorScheme, .light)
        }

        @ViewBuilder private var ground: some View {
            switch what {
            case .fullWidthField:
                Color.green.frame(width: 358, height: 48).kozmosTourTarget("field")
                    .padding(.leading, 16).padding(.top, 300)
            case .fillingTheRegion:
                Color.green.frame(maxWidth: .infinity, maxHeight: .infinity).kozmosTourTarget("field")
            case .belowTheFold:
                // A scroll that is not lazy: the field is laid out 1200 down.
                ScrollView {
                    VStack(alignment: .leading, spacing: 0) {
                        Color.clear.frame(width: 390, height: 1200)
                        Color.green.frame(width: 358, height: 48).kozmosTourTarget("field").padding(.leading, 16)
                    }
                }
            }
        }
    }

    /// Where the card is placed, and whether a click on Close, in its top
    /// end corner, closes the step.
    @MainActor private func roomless(_ what: Roomless.Case) async throws -> (card: CGRect, closed: Bool) {
        var card = CGRect.zero
        var closed = false
        let region = CGSize(width: 390, height: 780)
        let hosting = NSHostingView(rootView: Roomless(what: what, placed: { card = $0 }, closed: { closed = true }))
        let window = NSWindow(contentRect: CGRect(origin: .zero, size: region),
                              styleMask: [.borderless], backing: .buffered, defer: false)
        window.isReleasedWhenClosed = false
        window.contentView = hosting
        window.orderFront(nil)
        defer { window.close() }
        for _ in 0..<8 {
            hosting.layoutSubtreeIfNeeded()
            try await Task.sleep(nanoseconds: 50_000_000)
        }
        let close = CGPoint(x: card.maxX - 31, y: card.minY + 31)
        for type in [NSEvent.EventType.leftMouseDown, .leftMouseUp] {
            if let event = NSEvent.mouseEvent(
                with: type, location: CGPoint(x: close.x, y: region.height - close.y), modifierFlags: [],
                timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: window.windowNumber,
                context: nil, eventNumber: 0, clickCount: 1, pressure: 1) {
                window.sendEvent(event)
            }
        }
        return (card, closed)
    }

    private func assertSeenAndClosable(_ drawn: (card: CGRect, closed: Bool), _ what: Roomless.Case,
                                       file: StaticString = #filePath, line: UInt = #line) {
        let region = CGRect(x: 0, y: 0, width: 390, height: 780)
        XCTAssertTrue(region.contains(drawn.card), "\(what): the card \(drawn.card) is in the region", file: file, line: line)
        XCTAssertGreaterThanOrEqual(drawn.card.width, 240, "\(what): \(drawn.card)", file: file, line: line)
        XCTAssertGreaterThanOrEqual(drawn.card.height, 120, "\(what): \(drawn.card)", file: file, line: line)
        XCTAssertTrue(drawn.closed, "\(what): its Close takes a click", file: file, line: line)
    }

    @MainActor func testAFullWidthFieldWithItsCardOnTheRightHasTheCardBelowIt() async throws {
        let drawn = try await roomless(.fullWidthField)
        assertSeenAndClosable(drawn, .fullWidthField)
        XCTAssertEqual(drawn.card.minY, 348 + 24, accuracy: 0.5, "below the field")
        XCTAssertEqual(drawn.card.minX, 16, accuracy: 0.5)
        XCTAssertEqual(drawn.card.width, 358, accuracy: 0.5)
    }

    @MainActor func testATargetFillingTheRegionHasTheCardInTheMiddle() async throws {
        let drawn = try await roomless(.fillingTheRegion)
        assertSeenAndClosable(drawn, .fillingTheRegion)
        XCTAssertEqual(drawn.card.midX, 195, accuracy: 0.5)
        XCTAssertEqual(drawn.card.midY, 390, accuracy: 0.5)
    }

    @MainActor func testATargetBelowTheFoldHasTheCardInTheMiddle() async throws {
        let drawn = try await roomless(.belowTheFold)
        assertSeenAndClosable(drawn, .belowTheFold)
        XCTAssertEqual(drawn.card.midX, 195, accuracy: 0.5)
        XCTAssertEqual(drawn.card.midY, 390, accuracy: 0.5)
    }

    /// 240 is the narrowest a card is drawn beside its target: its widest two
    /// actions, Back and Next, or a secondary action and Next, still sit on
    /// one line at the default text size.
    @MainActor func testAtTheFloorsWidthTheWidestFootersFitOnOneLine() {
        func height(_ step: KozmosTourStep<EmptyView>, width: CGFloat) -> CGFloat {
            NSHostingController(rootView: step.environment(\.colorScheme, .light))
                .sizeThatFits(in: CGSize(width: width, height: 2000)).height
        }
        let backAndNext = KozmosTourStep(title: "Search here", step: 2, stepCount: 3, onBack: {}, onNext: {})
        let secondaryAndNext = KozmosTourStep(
            title: "Search here", step: 2, stepCount: 3, secondaryLabel: "Close tour", onNext: {}, onSecondary: {})
        for (name, step) in [("Back and Next", backAndNext), ("Close tour and Next", secondaryAndNext)] {
            XCTAssertEqual(height(step, width: 240), height(step, width: 372), accuracy: 0.5,
                           "\(name): the footer wraps at 240")
        }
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
            // Close's middle: 31 in from the card's end and 31 down.
            click(window, CGPoint(x: start + into * 341, y: bar + Self.targetInset.y + 44 + 24 + 31))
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

    // MARK: - A keyboard's focus, hosted in a window

    /// What the card says of a keyboard's focus, as it changes.
    private final class KeyFocusLog: ObservableObject {
        var reports: [(focus: KozmosTourStepFocus?, cardTakesFocus: Bool)] = []
        /// The field beside the card, each time its focus changes.
        var field: [Bool] = []
        /// Set, the field beside the card takes the focus.
        @Published var away = false
    }

    /// A step with no Next, so a keyboard's focus goes to the card, as a
    /// keyboard is attached, and a field beside it that takes the focus
    /// when the log says `away`.
    @available(iOS 17.0, *)
    private struct KeyFocusHost: View {
        @ObservedObject var log: KeyFocusLog
        @FocusState private var elsewhere: Bool

        var body: some View {
            VStack {
                KozmosTourStep(title: "Draw a room", body: "Tap the plus.", onClose: {})
                    .environment(\.kozmosTourKeyboard, true)
                    .environment(\.kozmosTourKeyFocusProbe) { log.reports.append(($0, $1)) }
                // A field: on iOS a clear focusable view did not take the
                // focus in code (seen on the simulator, 15 Dec 2026); a
                // field always does.
                TextField("Elsewhere", text: .constant(""))
                    .focused($elsewhere)
            }
            .onChange(of: elsewhere) { log.field.append($0) }
            .onChange(of: log.away) { if $0 { elsewhere = true } }
        }
    }

    /// Waits for `done`, up to `timeout` seconds, and says whether it came:
    /// a fixed sleep tuned on this Mac was too short on CI's, where a step
    /// took over 2 s to open and its card to give up the focus (15 Dec 2026).
    @MainActor private func eventually(_ timeout: Double = 10, _ done: () -> Bool) async throws -> Bool {
        let end = Date().addingTimeInterval(timeout)
        while !done() {
            if Date() >= end { return false }
            try await Task.sleep(nanoseconds: 20_000_000)
        }
        return true
    }

    #if os(iOS)
    /// With a keyboard and no Next, the card is given a keyboard's focus, as
    /// React's card (`tabindex="-1"`) is, and once focus moves on it no
    /// longer takes it, so it is never a stop on the way with Tab. SwiftUI
    /// gives a focusable view the focus it asks for in code even where
    /// UIKit's focus system is off for the window (seen on the simulator,
    /// 15 Dec 2026: `UIFocusSystem.focusSystem(for:)` nil, the card focused),
    /// so this runs the same everywhere.
    @MainActor func testTheCardTakesAKeyboardsFocusWhenGivenItAndIsNoTabStopAfter() async throws {
        guard #available(iOS 17.0, *) else { throw XCTSkip("a view takes a keyboard's focus from iOS 17") }
        let log = KeyFocusLog()
        let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 844))
        let host = UIHostingController(rootView: KeyFocusHost(log: log))
        window.rootViewController = host
        window.makeKeyAndVisible()
        defer { window.isHidden = true }
        let given = try await eventually { log.reports.last?.focus == .card }
        XCTAssertTrue(given, "the card was not given the focus: \(log.reports)")
        XCTAssertTrue(log.reports.contains { $0.cardTakesFocus }, "the card was never made to take focus: \(log.reports)")
        // A while longer, past the card's own wait for the focus with room
        // for a slow runner: the card holds the focus it was given, not just
        // got it, and nothing in the step or the system takes it back.
        try await Task.sleep(nanoseconds: UInt64((KozmosTourStep<EmptyView>.focusWait * 2 + 1) * 1_000_000_000))
        XCTAssertEqual(log.reports.last?.focus, .card, "the card lost the focus it was given: \(log.reports)")
        XCTAssertEqual(log.reports.last?.cardTakesFocus, true, "the card holds the focus: \(log.reports)")
        log.away = true
        let movedOn = try await eventually { log.field.last == true && log.reports.last?.cardTakesFocus == false }
        XCTAssertTrue(movedOn, "the focus did not move on and leave the card: \(log.reports), field \(log.field)")
        XCTAssertEqual(log.field.last, true, "the field never took the focus: \(log.field)")
        XCTAssertNotEqual(log.reports.last?.focus, .card, "the focus did not move on: \(log.reports), field \(log.field)")
        XCTAssertEqual(log.reports.last?.cardTakesFocus, false,
                       "the card still takes focus once it moved on: a Tab stop. \(log.reports)")
    }
    #endif

    #if os(macOS)
    /// A Mac's card is never focusable (the focus modifiers are iOS's): asked
    /// to take a keyboard's focus, it waits for it, is not given it, and
    /// takes none. The same wait as iOS's, where the system gives none.
    @MainActor func testTheCardNotGivenAKeyboardsFocusTakesNone() async throws {
        let log = KeyFocusLog()
        let hosting = NSHostingView(rootView: KeyFocusHost(log: log).frame(width: 390, height: 600))
        hosting.frame = CGRect(x: 0, y: 0, width: 390, height: 600)
        let window = NSWindow(contentRect: hosting.frame, styleMask: [.borderless], backing: .buffered, defer: false)
        window.isReleasedWhenClosed = false
        window.contentView = hosting
        window.orderFront(nil)
        defer { window.close() }
        let gaveUp = try await eventually { log.reports.last?.cardTakesFocus == false }
        XCTAssertTrue(gaveUp, "not given the focus, the card still takes it: \(log.reports)")
        XCTAssertEqual(log.reports.first?.cardTakesFocus, true, "the card was never made to take focus: \(log.reports)")
        XCTAssertNotEqual(log.reports.last?.focus, .card, "\(log.reports)")
        XCTAssertEqual(log.reports.last?.cardTakesFocus, false, "not given the focus, the card still takes it: \(log.reports)")
    }
    #endif
}
