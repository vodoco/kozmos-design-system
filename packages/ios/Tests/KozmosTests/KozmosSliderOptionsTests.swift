import SwiftUI
import XCTest
@testable import Kozmos

/// The slider's own options (GAP-454, GAP-397, GAP-568): a step, several
/// thumbs, a bubble, the other way round and being told once at the end.
///
/// The arithmetic and the finger are asked here without a screen; what a
/// finger, a scroll and a keyboard really do is in the interaction suite
/// (UITestHost).
final class KozmosSliderOptionsTests: XCTestCase {
    // MARK: The step

    /// A step is counted from the range's lower end, keeps its decimals clean,
    /// and leaves both ends within reach.
    func testAStepIsCountedFromTheLowerEndAndReachesTheUpper() {
        let fives = KozmosSliderScale(range: 0...100, step: 5)
        XCTAssertEqual([0.02, 0.61, 0.63, 0.99, 1].map(fives.value(at:)), [0, 60, 65, 100, 100])
        let odd = KozmosSliderScale(range: 1...10, step: 4)
        XCTAssertEqual([0, 0.3, 0.5, 0.8, 1].map(odd.value(at:)), [1, 5, 5, 9, 9], "not counted from 1")
        XCTAssertEqual(odd.snapped(11), 10, "the upper end is out of reach")
        XCTAssertEqual(KozmosSliderScale(range: 0...1, step: 0.1).snapped(0.29), 0.3, "0.30000000000000004")
        XCTAssertEqual(KozmosSliderScale(range: -1...1, step: 0.25).snapped(-0.4), -0.5)
    }

    /// None given, or one that is no step: it moves freely.
    func testWithNoStepItMovesFreely() {
        for step in [nil, 0, -5, .nan, .infinity] as [Double?] {
            let scale = KozmosSliderScale(range: 0...200, step: step)
            XCTAssertNil(scale.step, "\(String(describing: step))")
            XCTAssertEqual(scale.value(at: 0.337), 67.4, accuracy: 1e-9)
            XCTAssertEqual(scale.keyStep, 2, "an arrow is not a hundredth of the range")
            XCTAssertEqual(scale.spokenStep, 20, "VoiceOver's is not a tenth of the range")
        }
        XCTAssertEqual(KozmosSliderScale(range: 0...200, step: 5).keyStep, 5)
        XCTAssertEqual(KozmosSliderScale(range: 0...200, step: 5).spokenStep, 5)
    }

    /// An app's value past an end is drawn at that end; a range of nothing and
    /// a value that is no number are drawn at the start.
    func testAValueOutsideTheRangeIsDrawnAtItsEnd() {
        let scale = KozmosSliderScale(range: 0...100)
        XCTAssertEqual([-20, 0, 40, 100, 300, .infinity, -.infinity, .nan].map(scale.fraction), [0, 0, 0.4, 1, 1, 1, 0, 0])
        XCTAssertEqual(KozmosSliderScale(range: 5...5).fraction(5), 0)
    }

    // MARK: Several

    /// A thumb stops at its neighbour, or that many steps short of it, and a
    /// move leaves the others as they were given.
    func testAThumbStopsAtItsNeighbour() {
        let free = KozmosSliderScale(range: 0...100)
        XCTAssertEqual(free.moving([20, 80], at: 0, to: 95), [80, 80])
        XCTAssertEqual(free.moving([20, 80], at: 1, to: 5), [20, 20])
        XCTAssertEqual(free.moving([20, 50, 80], at: 1, to: 95), [20, 80, 80])
        let apart = KozmosSliderScale(range: 0...100, step: 5, minStepsBetweenThumbs: 2)
        XCTAssertEqual(apart.moving([20, 80], at: 0, to: 95), [70, 80])
        XCTAssertEqual(apart.moving([20, 80], at: 1, to: 5), [20, 30])
        XCTAssertEqual(apart.moving([20, 80], at: 1, to: 200), [20, 100])
        // With no step, hundredths of the range.
        XCTAssertEqual(KozmosSliderScale(range: 0...200, minStepsBetweenThumbs: 10).moving([20, 80], at: 0, to: 199), [60, 80])
        // A neighbour between two steps: the last step short of it.
        XCTAssertEqual(KozmosSliderScale(range: 0...100, step: 10).moving([20, 57], at: 0, to: 100), [50, 57])
        XCTAssertEqual(KozmosSliderScale(range: 0...100, step: 10).moving([23, 57], at: 1, to: 0), [23, 30])
        // Nowhere to go: they already stand nearer than they may.
        XCTAssertEqual(apart.moving([50, 55], at: 0, to: 0), [0, 55])
        XCTAssertEqual(KozmosSliderScale(range: 0...10, step: 5, minStepsBetweenThumbs: 9).moving([5, 5], at: 0, to: 0), [5, 5])
    }

    @MainActor func testEachThumbHasAName() {
        func names(_ values: [Double], _ labels: [String]) -> [String?] {
            let slider = KozmosSlider(values: .constant(values), range: 0...100, label: "Price", thumbLabels: labels)
            return values.indices.map(slider.thumbName)
        }
        XCTAssertEqual(names([20, 80], []), ["Minimum value", "Maximum value"])
        XCTAssertEqual(names([20, 50, 80], []), ["Minimum value", "Value 2", "Maximum value"])
        XCTAssertEqual(names([20, 80], ["Minimum price", ""]), ["Minimum price", "Maximum value"])
        XCTAssertEqual(names([20, 80], ["Least", "Most"]), ["Least", "Most"])
        XCTAssertEqual(names([20], []), ["Price"])
        XCTAssertEqual(KozmosSlider(value: .constant(20), label: "Volume").thumbName(0), "Volume")
    }

    /// The readout writes each, and each thumb says its own: the number, or
    /// the app's words. One alone says how far along it is, as it did.
    @MainActor func testTheReadoutWritesEachValue() {
        let price = KozmosSlider(values: .constant([20, 80]), range: 0...100, showValue: true)
        XCTAssertEqual(price.readout, "20 – 80")
        XCTAssertEqual([0, 1].map(price.thumbValue), ["20", "80"])
        let worded = KozmosSlider(value: .constant(20...80), range: 0...100, formatValue: { "\(Int($0)) m" })
        XCTAssertEqual(worded.readout, "20 m – 80 m")
        XCTAssertEqual([0, 1].map(worded.thumbValue), ["20 m", "80 m"])
        XCTAssertEqual(KozmosSlider(value: .constant(50), range: 0...200, label: "Volume").thumbValue(0), 0.25.formatted(.percent))
    }

    // MARK: Which way it lies

    /// The least value is at the left, at the right once it is turned, and at
    /// the left again when it is turned in a language read from the right.
    func testItLiesTheWayItIsRead() {
        let left = KozmosSliderLane(width: 220, fromLeft: true), right = KozmosSliderLane(width: 220, fromLeft: false)
        XCTAssertEqual([0, 0.25, 1].map(left.middle), [10, 60, 210])
        XCTAssertEqual([0, 0.25, 1].map(right.middle), [210, 160, 10])
        for x in [10, 60, 133, 210] as [CGFloat] {
            XCTAssertEqual(left.middle(left.fraction(at: x)), x, accuracy: 0.001)
            XCTAssertEqual(right.middle(right.fraction(at: x)), x, accuracy: 0.001)
        }
        let filled = right.filled(from: 0, to: 0.25)
        XCTAssertEqual(filled.x, 1 + 218 * 0.75, accuracy: 0.001)
        XCTAssertEqual(filled.width, 218 * 0.25, accuracy: 0.001)
    }

    // MARK: A finger

    /// What a slider 220 wide, 0 to 100, has: its thumb's middle is at
    /// 10 + 2 × the value.
    @MainActor private final class Held {
        var values: [Double]
        var told: [[Double]] = []
        var lifts = 0
        let hand = KozmosSliderHand()
        let scale: KozmosSliderScale
        let fromLeft: Bool
        init(_ values: [Double], step: Double? = nil, apart: Int = 0, fromLeft: Bool = true) {
            self.values = values
            scale = KozmosSliderScale(range: 0...100, step: step, minStepsBetweenThumbs: apart)
            self.fromLeft = fromLeft
        }
        var grip: KozmosSliderGrip {
            KozmosSliderGrip(lane: KozmosSliderLane(width: 220, fromLeft: fromLeft), scale: scale,
                             values: Binding(get: { self.values }, set: { self.values = $0 }), commit: { self.told.append($0) }, lifted: { self.lifts += 1 })
        }
        func drag(_ places: CGFloat...) {
            hand.touch(at: places[0], grip)
            for x in places.dropFirst() { hand.drag(to: x, grip) }
        }
        func press(_ x: CGFloat) {
            hand.touch(at: x, grip)
            hand.press(at: x, grip)
        }
    }

    /// GAP-568: a press beside the thumb brings it, and one on it does not.
    @MainActor func testAPressBesideTheThumbBringsItAndOneOnItDoesNot() {
        for (x, value) in [(110 + 21, 60.5), (110 - 21, 39.5), (110 + 9, 50), (110 - 9, 50), (300, 100), (-40, 0)] as [(CGFloat, Double)] {
            let slider = Held([50])
            slider.press(x)
            XCTAssertEqual(slider.values[0], value, accuracy: 1e-9, "a press at \(x)")
            XCTAssertEqual(slider.told.count, value == 50 ? 0 : 1, "a press at \(x)")
        }
    }

    /// A drag that begins beside the thumb, within its 44, keeps its distance;
    /// one further off has the thumb come to it.
    @MainActor func testADragKeepsItsDistanceFromTheThumb() {
        let near = Held([50])
        near.drag(110 + 15, 110 + 15 + 20)
        XCTAssertEqual(near.values[0], 60, accuracy: 1e-9)
        let far = Held([50])
        far.drag(170, 180)
        XCTAssertEqual(far.values[0], 85, accuracy: 1e-9)
        let past = Held([50])
        past.drag(110, 500, 210)
        XCTAssertEqual(past.values[0], 100, "a finger past the end does not come back by where it is")
    }

    /// `onValueCommit` is told once, as the drag ends, and not when the thumb
    /// is back where it was.
    @MainActor func testTheAppIsToldOnceAsADragEnds() {
        let slider = Held([50])
        slider.drag(110, 120, 130, 140)
        XCTAssertEqual(slider.told, [], "told while it moves")
        XCTAssertEqual(slider.hand.thumb, 0, "the thumb a finger is on is not known")
        slider.hand.lift(slider.grip)
        XCTAssertEqual(slider.told, [[65]])
        XCTAssertNil(slider.hand.thumb)
        slider.drag(140, 160, 140)
        slider.hand.lift(slider.grip)
        XCTAssertEqual(slider.told, [[65]], "told of a drag that changed nothing")
        XCTAssertEqual(slider.lifts, 2, "the colour picker hears of the end of either")
        // A scroll that began on it: nothing moves and nothing is told.
        slider.drag(140)
        slider.hand.release()
        XCTAssertEqual(slider.values, [65])
        XCTAssertEqual(slider.told, [[65]])
    }

    /// The nearest thumb comes, and of two on one point the one that can go
    /// the way the finger goes.
    @MainActor func testTwoThumbsThatMeetComeApartEitherWay() {
        let price = Held([20, 80])
        price.press(80)
        XCTAssertEqual(price.values, [35, 80])
        price.press(150)
        XCTAssertEqual(price.values, [35, 70])
        price.drag(80, 210)
        price.hand.lift(price.grip)
        XCTAssertEqual(price.values, [70, 70], "it went past its neighbour")
        XCTAssertEqual(price.told.last, [70, 70])
        let up = Held([70, 70])
        up.drag(150, 160, 190)
        XCTAssertEqual(up.values, [70, 90])
        let down = Held([70, 70])
        down.drag(150, 140, 50)
        XCTAssertEqual(down.values, [20, 70])
        let turned = Held([70, 70], fromLeft: false)
        turned.drag(70, 60, 50)
        XCTAssertEqual(turned.values, [70, 80], "the wrong thumb where it runs from the right")
        // Beside the pair, within its 44: the way it goes, not the side it is on.
        let beside = Held([70, 70])
        beside.drag(150 + 12, 150 - 8)
        XCTAssertEqual(beside.values, [60, 70])
    }

    @MainActor func testADragGoesByTheStep() {
        let slider = Held([60], step: 5)
        slider.drag(130, 134)
        XCTAssertEqual(slider.values, [60])
        slider.hand.drag(to: 136, slider.grip)
        XCTAssertEqual(slider.values, [65])
        slider.hand.lift(slider.grip)
        XCTAssertEqual(slider.told, [[65]])
    }

    /// A key and VoiceOver's adjust each tell it at once, unless it is at its
    /// end already.
    @MainActor func testAKeyTellsItAtOnce() {
        let slider = Held([60], step: 5)
        slider.grip.step(0, by: 1, of: 5)
        slider.grip.step(0, by: -10, of: 5)
        slider.grip.step(0, by: 1e9, of: 5)
        slider.grip.step(0, by: 1, of: 5)
        XCTAssertEqual(slider.told, [[65], [15], [100]])
        let off = Held([52], step: 5)
        off.grip.step(0, by: 1, of: 5)
        XCTAssertEqual(off.values, [55], "a value between two steps does not come onto one")
    }

    /// Left and right go the way they point, up is always more.
    func testAKeyGoesTheWayItPoints() throws {
        guard #available(iOS 17.0, macOS 14.0, *) else { throw XCTSkip("no key presses before iOS 17") }
        func steps(_ keys: [KeyEquivalent], shift: Bool = false, _ fromLeft: Bool) -> [Double?] {
            keys.map { KozmosSliderKey.steps($0, shift: shift, fromLeft: fromLeft) }
        }
        let arrows: [KeyEquivalent] = [.leftArrow, .rightArrow, .downArrow, .upArrow]
        XCTAssertEqual(steps(arrows, true), [-1, 1, -1, 1])
        XCTAssertEqual(steps(arrows, false), [1, -1, -1, 1])
        XCTAssertEqual(steps(arrows, shift: true, true), [-10, 10, -10, 10])
        XCTAssertEqual(steps([.pageDown, .pageUp], false), [-10, 10])
        XCTAssertEqual(steps([.home, .end], false).map { ($0 ?? 0) > 0 }, [false, true])
        XCTAssertEqual(steps([.space], true), [nil])
    }

    #if os(iOS)
    // MARK: What it draws

    private typealias Ink = (r: UInt8, g: UInt8, b: UInt8)
    private static func near(_ a: Ink, _ b: Ink, _ most: Int = 12) -> Bool {
        abs(Int(a.r) - Int(b.r)) <= most && abs(Int(a.g) - Int(b.g)) <= most && abs(Int(a.b) - Int(b.b)) <= most
    }

    /// `view`, 220 wide, 40 in from the corner of a page of the ground.
    @MainActor private func draw(_ view: some View, _ scheme: ColorScheme = .light, rightToLeft: Bool = false) async throws -> RenderedPixels {
        try await RenderedPixels.render(
            view.frame(width: 220).fixedSize(horizontal: false, vertical: true).padding(40)
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                .background(KozmosColors.primitivesColorsBackground0)
                .environment(\.layoutDirection, rightToLeft ? .rightToLeft : .leftToRight)
                .environment(\.colorScheme, scheme),
            size: CGSize(width: 300, height: 120))
    }

    /// Where the drawing is in `colour`, from the slider's own corner.
    @MainActor private func box(_ colour: Color, in drawn: RenderedPixels, _ scheme: ColorScheme = .light,
                                within: CGRect = CGRect(x: -30, y: -40, width: 280, height: 100)) throws -> CGRect? {
        let ink = try DrawnPixels.resolved(colour, in: scheme)
        return drawn.boundingBox(in: within.offsetBy(dx: 40, dy: 40)) { Self.near(($0, $1, $2), (ink.r, ink.g, ink.b)) }?.offsetBy(dx: -40, dy: -40)
    }

    private static let theme = KozmosColors.primitivesColorsTheme600
    private static let danger = KozmosColors.primitivesColorsEmotionalDanger600

    /// An old call draws what the same call with every new option at its
    /// default does, as tall as its thumb.
    @MainActor func testAnOldCallDrawsWithNoneOfThem() async throws {
        let old = try await draw(KozmosSlider(value: .constant(0.6), showValue: true, formatValue: { "\($0)" }))
        let new = try await draw(KozmosSlider(value: .constant(0.6), showValue: true, formatValue: { "\($0)" }, step: nil,
                                              showValueTooltip: false, inverted: false))
        XCTAssertEqual(old.differingPixels(from: new), 0)
        let size = UIHostingController(rootView: KozmosSlider(value: .constant(0.6))).sizeThatFits(in: CGSize(width: 220, height: 200))
        XCTAssertEqual(size, CGSize(width: 220, height: 20))
        let thumb = try XCTUnwrap(try box(Self.theme, in: old))
        XCTAssertEqual(thumb.height, 20, accuracy: 0.34)
        XCTAssertNil(try box(Self.theme, in: old, within: CGRect(x: -30, y: -40, width: 280, height: 39)), "something over the thumb")
    }

    /// One is filled from the least value to the thumb; several between the
    /// outer two; and from the other side turned round, or right to left.
    @MainActor func testTheFillRunsBetweenItsThumbs() async throws {
        // A thumb's middle is at 10 + 200 of the way, and its ring reaches 10 further.
        let price = Binding<[Double]>.constant([20, 80])
        let cases: [(String, AnyView, Bool, CGFloat, CGFloat)] = [
            ("one", AnyView(KozmosSlider(value: .constant(30), range: 0...100)), false, 1, 80),
            ("one, turned", AnyView(KozmosSlider(value: .constant(30), range: 0...100, inverted: true)), false, 140, 219),
            ("one, right to left", AnyView(KozmosSlider(value: .constant(30), range: 0...100)), true, 140, 219),
            ("one, both", AnyView(KozmosSlider(value: .constant(30), range: 0...100, inverted: true)), true, 1, 80),
            ("two", AnyView(KozmosSlider(values: price, range: 0...100)), false, 40, 180),
            ("a range", AnyView(KozmosSlider(value: .constant(20...50), range: 0...100)), false, 40, 120),
            ("a range, turned", AnyView(KozmosSlider(value: .constant(20...50), range: 0...100, inverted: true)), false, 100, 180),
        ]
        for (name, view, rightToLeft, from, to) in cases {
            let drawn = try await draw(view, rightToLeft: rightToLeft)
            let fill = try XCTUnwrap(try box(Self.theme, in: drawn), name)
            XCTAssertEqual(fill.minX, from, accuracy: 0.6, name)
            XCTAssertEqual(fill.maxX, to, accuracy: 0.6, name)
        }
        // Between the two it is filled, and outside them it is not.
        let two = try await draw(KozmosSlider(values: price, range: 0...100))
        XCTAssertNil(try box(Self.theme, in: two, within: CGRect(x: 0, y: 0, width: 39, height: 20)))
        XCTAssertEqual(try box(Self.theme, in: two, within: CGRect(x: 65, y: -10, width: 90, height: 40))?.height ?? 0, 6, accuracy: 0.34)
    }

    /// GAP-397: in error the track is outlined and the thumb ringed in danger
    /// 600, and nothing is drawn round the slider; disabled they are grey.
    @MainActor func testInErrorTheTrackIsOutlinedAndNoBoxIsDrawn() async throws {
        for scheme in [ColorScheme.light, .dark] {
            let wrong = try await draw(KozmosSlider(value: .constant(0.5), error: true), scheme)
            let line = try XCTUnwrap(try box(Self.danger, in: wrong, scheme, within: CGRect(x: 130, y: -20, width: 110, height: 60)), "no line")
            XCTAssertEqual(line.height, 8, accuracy: 0.34, "\(scheme): the line is not the track's")
            XCTAssertEqual(line.maxX, 220, accuracy: 0.34, "\(scheme): the line is not round the track")
            XCTAssertEqual(try box(Self.danger, in: wrong, scheme)?.height ?? 0, 20, accuracy: 0.34, "\(scheme): the thumb's ring")
            XCTAssertNil(try box(Self.theme, in: wrong, scheme), "\(scheme): blue in error")
            let off = try await draw(KozmosSlider(value: .constant(0.5), error: true).disabled(true), scheme)
            XCTAssertNil(try box(Self.danger, in: off, scheme), "\(scheme): red in a disabled slider")
            XCTAssertNil(try box(Self.theme, in: off, scheme), "\(scheme): blue in a disabled slider")
        }
    }

    /// The bubble stands 6 over the thumb it is of, in the app's words, and
    /// takes no room; without `showValueTooltip` there is none.
    @MainActor func testTheBubbleStandsSixOverItsThumb() async throws {
        func slider(_ bubble: Bool, on thumb: Int?) -> KozmosSlider {
            var slider = KozmosSlider(values: .constant([20, 80]), range: 0...100, formatValue: { "\(Int($0))%" }, showValueTooltip: bubble)
            slider.bubbleShownOn = thumb
            return slider
        }
        let over = CGRect(x: -40, y: -40, width: 300, height: 39)
        for (thumb, middle) in [(0, 50), (1, 170)] as [(Int, CGFloat)] {
            let drawn = try await draw(slider(true, on: thumb))
            // Its line of 1, round words of 16 with 4 over and under.
            let bubble = try XCTUnwrap(try box(KozmosColors.semanticsBorderSubtle, in: drawn, within: over), "no bubble on \(thumb)")
            XCTAssertEqual(bubble.maxY, -6, accuracy: 0.34)
            XCTAssertEqual(bubble.height, 26, accuracy: 0.34)
            XCTAssertEqual(bubble.midX, middle, accuracy: 0.5)
            let texts = DrawnTexts.read(slider(true, on: thumb), width: 220, height: 60)
            XCTAssertEqual(texts.map(\.words), [["20%", "80%"][thumb]])
            XCTAssertEqual(texts.first?.size ?? 0, 12, accuracy: 0.05)
        }
        let without: [(String, AnyView)] = [
            ("not asked for", AnyView(slider(false, on: 1))), ("with nothing on it", AnyView(slider(true, on: nil))),
            ("disabled", AnyView(slider(true, on: 1).disabled(true))),
        ]
        for (why, view) in without {
            let drawn = try await draw(view)
            XCTAssertNil(try box(KozmosColors.semanticsBorderSubtle, in: drawn, within: over), "a bubble \(why)")
        }
        XCTAssertEqual(UIHostingController(rootView: slider(true, on: 1)).sizeThatFits(in: CGSize(width: 220, height: 200)).height, 20)
    }

    // MARK: What VoiceOver has

    private struct Host: View {
        @State var values: [Double]
        var step: Double?
        var told: ([Double]) -> Void = { _ in }
        var event: (KozmosAnalyticsEvent) -> Void = { _ in }
        let slider: (Binding<[Double]>, Double?, @escaping ([Double]) -> Void) -> KozmosSlider
        var body: some View { slider($values, step, told).padding(20).environment(\.kozmosAnalytics, event) }
    }

    private static func said(_ event: KozmosAnalyticsEvent) -> String {
        switch event.properties?["value"] {
        case .double(let number)?: return "\(event.eventName) \(number)"
        case .string(let text)?: return "\(event.eventName) \(text)"
        default: return "\(event.eventName) ?"
        }
    }

    private struct Idle: View {
        @State var volume = 50.0
        @State var prices = [20.0, 80]
        @State var hours = 9.0...17
        var body: some View {
            VStack {
                KozmosSlider(value: $volume, range: 0...100)
                KozmosSlider(values: $prices, range: 0...100)
                KozmosSlider(value: $hours, range: 0...24)
            }
        }
    }

    /// The value is the app's: a thumb moves when it does, though the view
    /// that holds it reads it nowhere else and so is not drawn again by it.
    @MainActor func testItFollowsAStateItsParentNeverReads() async throws {
        try await inspectAccessibility(Idle()) { window in
            @MainActor func said() -> [String?] {
                accessibilityElements(window).filter { $0.accessibilityTraits.contains(.adjustable) }.map(\.accessibilityValue)
            }
            let before = said()
            XCTAssertEqual(before.count, 5, describeAccessibility(window))
            for i in before.indices {
                accessibilityElements(window).filter { $0.accessibilityTraits.contains(.adjustable) }[i].accessibilityIncrement()
                try await Task.sleep(nanoseconds: 100_000_000)
                XCTAssertNotEqual(said()[i], before[i], "thumb \(i)")
            }
        }
    }

    /// VoiceOver moves one by its step, or by a tenth where it has none, says
    /// where it is, and each move is told and reported once.
    @MainActor func testVoiceOverMovesItByItsStep() async throws {
        for (step, up, down) in [(5, 65, 60), (nil, 70, 60)] as [(Double?, Double, Double)] {
            var told: [[Double]] = [], events: [String] = []
            let host = Host(values: [60], step: step, told: { told.append($0) }, event: { events.append(Self.said($0)) }) { values, step, told in
                KozmosSlider(value: values[0], range: 0...100, label: "Volume", errorMessage: "Too loud.", step: step) { told([$0]) }
            }
            try await inspectAccessibility(host) { window in
                @MainActor func slider() throws -> NSObject {
                    try XCTUnwrap(accessibilityElements(window).first { $0.accessibilityTraits.contains(.adjustable) }, describeAccessibility(window))
                }
                XCTAssertEqual(try slider().accessibilityLabel, "Volume")
                XCTAssertEqual(try slider().accessibilityValue, 0.6.formatted(.percent))
                XCTAssertEqual(accessibilityError(of: try slider()), "Too loud.")
                XCTAssertEqual(try slider().accessibilityHint ?? "", "", "the error is a hint, never heard with hints off")
                try slider().accessibilityIncrement()
                try await Task.sleep(nanoseconds: 100_000_000)
                XCTAssertEqual(try slider().accessibilityValue, (up / 100).formatted(.percent))
                try slider().accessibilityDecrement()
                try await Task.sleep(nanoseconds: 100_000_000)
                XCTAssertEqual(told, [[up], [down]])
                XCTAssertEqual(events, ["slider_value_changed \(up)", "slider_value_changed \(down)"])
                // It is pressed where its thumb is, and is as wide as it is drawn.
                let element = try slider(), frame = element.accessibilityFrame
                XCTAssertEqual(frame.width, 350, accuracy: 0.5)
                XCTAssertEqual(frame.height, 44, accuracy: 0.5)
                XCTAssertEqual(element.accessibilityActivationPoint.x, frame.minX + 10 + 0.6 * 330, accuracy: 0.5)
            }
        }
    }

    /// Each of several is an element of its own, named and in order, in a
    /// group with the label's name; a move of one is told with them all.
    @MainActor func testVoiceOverHasAnElementForEachThumb() async throws {
        var told: [[Double]] = [], events: [String] = []
        let host = Host(values: [20, 80], step: 5, told: { told.append($0) }, event: { events.append(Self.said($0)) }) { values, step, told in
            KozmosSlider(values: values, range: 0...100, label: "Price", step: step, thumbLabels: ["Minimum price", "Maximum price"], onValueCommit: told)
        }
        try await inspectAccessibility(host) { window in
            @MainActor func thumbs() -> [NSObject] { accessibilityElements(window).filter { $0.accessibilityTraits.contains(.adjustable) } }
            XCTAssertEqual(thumbs().map(\.accessibilityLabel), ["Minimum price", "Maximum price"])
            XCTAssertEqual(thumbs().map(\.accessibilityValue), ["20", "80"])
            XCTAssertEqual(thumbs().map(\.accessibilityFrame.size), [CGSize(width: 44, height: 44), CGSize(width: 44, height: 44)])
            let group = accessibilityNodes(window).filter { !$0.isAccessibilityElement && $0.accessibilityLabel == "Price" }
            XCTAssertEqual(group.count, 1, "no group named Price\n\(describeAccessibility(window))")
            try XCTUnwrap(thumbs().last).accessibilityDecrement()
            try await Task.sleep(nanoseconds: 100_000_000)
            XCTAssertEqual(thumbs().map(\.accessibilityValue), ["20", "75"])
            XCTAssertEqual(told, [[20, 75]])
            XCTAssertEqual(events, ["slider_value_changed 20.0,75.0"])
        }
    }

    /// Disabled it says so and does not move.
    @MainActor func testVoiceOverDoesNotMoveADisabledSlider() async throws {
        var told: [[Double]] = []
        let host = Host(values: [60], told: { told.append($0) }) { values, _, told in KozmosSlider(value: values[0], range: 0...100, label: "Volume") { told([$0]) } }
        try await inspectAccessibility(host.disabled(true)) { window in
            let slider = try XCTUnwrap(accessibilityElements(window).last)
            XCTAssertTrue(slider.accessibilityTraits.contains(.notEnabled), describeAccessibility(window))
            slider.accessibilityIncrement()
            try await Task.sleep(nanoseconds: 100_000_000)
            XCTAssertEqual(told, [])
        }
    }
    #endif
}
