import SwiftUI
import XCTest
@testable import Kozmos

/// GAP-324: the dot on the corner of the control to press. How large and how
/// strong a ripple is at set times is the web's owned-hotspot.css, worked out
/// from its keyframes: from 8 to 32 across a cycle of 1.6 s, and from 0.35 to
/// nothing by 1.2 s, both on `cubic-bezier(0.42, 0, 0.58, 1)`.
final class KozmosHotspotTests: XCTestCase {
    func testARippleGrowsAndFadesAsTheWebs() {
        // The curve is 0.129 a quarter of the way, a half half way, 0.871 at three quarters.
        for (seconds, across, opacity) in [(0, 8, 0.35), (0.3, 9.7, 0.305), (0.4, 11.1, 0.268), (0.6, 15.0, 0.175), (0.8, 20, 0.082),
                                           (1.2, 28.9, 0), (1.4, 31.2, 0), (1.6, 8, 0.35), (2.2, 15.0, 0.175), (4.0, 20, 0.082)] as [(Double, CGFloat, CGFloat)] {
            XCTAssertEqual(KozmosHotspotLook.across(seconds), across, accuracy: 0.15, "\(seconds) s")
            XCTAssertEqual(KozmosHotspotLook.opacity(seconds), opacity, accuracy: 0.005, "\(seconds) s")
        }
        XCTAssertEqual(KozmosHotspotLook.left(0), 1)
        XCTAssertEqual(KozmosHotspotLook.left(0.15), 0)
        XCTAssertLessThan(KozmosHotspotLook.left(0.075), 0.25, "it goes as CSS's `ease` does, most of it at first")
    }

    /// The picture of a screen that has one is the screen's.
    @MainActor func testAControlsPictureIsAsItWas() throws {
        #if os(iOS)
        assertDrawnAlike(try DrawnPixels.draw(KozmosButton("Draw a room") {}.padding(20)),
                         try DrawnPixels.draw(KozmosButton("Draw a room") {}.kozmosHotspot().padding(20)))
        #endif
    }

    #if os(iOS)
    // MARK: On a screen

    @MainActor private final class Screen {
        let window: UIWindow
        init(_ window: UIWindow) { self.window = window }

        private func find<V: UIView>(_ view: UIView) -> [V] { (view as? V).map { [$0] } ?? view.subviews.flatMap { find($0) } }
        var dots: [KozmosHotspotDotView] { find(window) }

        func dot(file: StaticString = #filePath, line: UInt = #line) throws -> KozmosHotspotDotView {
            let dots = dots
            XCTAssertEqual(dots.count, 1, "dots on the screen", file: file, line: line)
            return try XCTUnwrap(dots.first, file: file, line: line)
        }

        /// Draws the dot as it is so long into its ripples, or after now.
        func draw(_ dot: KozmosHotspotDotView, at seconds: Double) throws {
            let start = try XCTUnwrap(dot.ripples).start
            dot.clock = { start + seconds }
            again(dot)
        }

        func again(_ dot: KozmosHotspotDotView) {
            dot.setNeedsLayout()
            dot.layoutIfNeeded()
        }
    }

    /// What a hotspot draws: each mark's width and how much of its colour it has.
    private struct Marks: Equatable {
        var dot: CGFloat, still: Float, ripple: CGFloat, opacity: Float

        @MainActor init(_ view: KozmosHotspotDotView) {
            dot = view.dot.frame.width
            still = view.still.opacity
            ripple = view.ripple.frame.width
            opacity = view.ripple.opacity
        }
    }

    @MainActor private func show(_ view: some View, size: CGSize = CGSize(width: 390, height: 600), check: (Screen) async throws -> Void) async throws {
        try await inspectAccessibility(view, size: size) { try await check(Screen($0)) }
    }

    @MainActor private func settle(_ seconds: Double = 0.2) async throws { try await Task.sleep(nanoseconds: UInt64(seconds * 1_000_000_000)) }

    private struct Control: View {
        var visible = true
        var body: some View { Color.gray.frame(width: 120, height: 44).kozmosHotspot(visible: visible) }
    }

    @MainActor func testItStandsOnTheControlsTopCornerAtTheLinesEnd() async throws {
        for (direction, scheme) in [(LayoutDirection.leftToRight, ColorScheme.light), (.rightToLeft, .dark)] {
            let page = Control().frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading).padding(40)
                .environment(\.layoutDirection, direction).environment(\.colorScheme, scheme)
            try await show(page) { screen in
                let dot = try screen.dot(), box = dot.convert(dot.dot.frame, to: screen.window)
                XCTAssertEqual(box.midX, direction == .leftToRight ? 160 : 390 - 160, accuracy: 0.5, "\(direction)")
                XCTAssertEqual(box.width, 8, accuracy: 0.1)
                let top = try XCTUnwrap(dot.superview).convert(dot.center, to: screen.window).y
                XCTAssertEqual(box.midY, top, accuracy: 0.1)
                let drawn = UIColor(cgColor: try XCTUnwrap(dot.dot.backgroundColor)), theme = try DrawnPixels.resolved(KozmosColors.primitivesColorsTheme500, in: scheme)
                var (r, g, b, a) = (CGFloat(0), CGFloat(0), CGFloat(0), CGFloat(0))
                XCTAssertTrue(drawn.getRed(&r, green: &g, blue: &b, alpha: &a))
                XCTAssertEqual([r, g, b].map { Int(($0 * 255).rounded()) }, [theme.r, theme.g, theme.b].map(Int.init), "\(scheme)")
            }
        }
    }

    @MainActor func testItRipplesThreeTimesAsItArrivesAndThenItsCircleStays() async throws {
        try await show(Control()) { screen in
            let dot = try screen.dot()
            XCTAssertEqual(dot.ripples?.count, 3)
            for cycle in 0..<3 {
                try screen.draw(dot, at: 1.6 * Double(cycle) + 0.6)
                let marks = Marks(dot)
                XCTAssertEqual(marks.dot, 8, accuracy: 0.01)
                XCTAssertEqual(marks.still, 0, "the circle is held back while it arrives")
                XCTAssertEqual(marks.ripple, 15.0, accuracy: 0.2, "ripple \(cycle)")
                XCTAssertEqual(marks.opacity, 0.175, accuracy: 0.005, "ripple \(cycle)")
                try screen.draw(dot, at: 1.6 * Double(cycle) + 1.3)
                XCTAssertEqual(Marks(dot).opacity, 0, "it rests between two")
            }
            try screen.draw(dot, at: 4.81)
            XCTAssertNil(dot.ripples)
            XCTAssertEqual(Marks(dot).still, 0.25)
            XCTAssertEqual(dot.still.frame.width, 24, accuracy: 0.01)
            XCTAssertEqual(Marks(dot).opacity, 0)
        }
    }

    /// A pointer's or a keyboard's: neither is counted while others are drawn.
    @MainActor func testOneMoreOnceThoseItDrawsAreDone() async throws {
        try await show(Control()) { screen in
            let dot = try screen.dot(), first = dot.ripples
            dot.again()
            XCTAssertEqual(dot.ripples, first, "the arrival was cut short")
            try screen.draw(dot, at: 5)
            dot.again()
            XCTAssertEqual(dot.ripples?.count, 1)
            try screen.draw(dot, at: 0.8)
            XCTAssertEqual(Marks(dot).ripple, 20, accuracy: 0.2)
            XCTAssertEqual(Marks(dot).still, 0.25, "the circle stays under one more")
            try screen.draw(dot, at: 1.61)
            XCTAssertNil(dot.ripples, "it ripples on")
        }
    }

    private struct FocusedField: View {
        @State private var text = ""
        @FocusState var isFocused: Bool
        let focus: PassthroughFocus
        var body: some View {
            TextField("Room", text: $text).frame(width: 200, height: 44).focused($isFocused).kozmosHotspot()
                .onReceive(focus.$isOn) { isFocused = $0 }
        }
    }
    private final class PassthroughFocus: ObservableObject { @Published var isOn = false }

    @MainActor func testTheControlsFocusRipplesIt() async throws {
        let focus = PassthroughFocus()
        try await show(FocusedField(focus: focus)) { screen in
            let dot = try screen.dot()
            try screen.draw(dot, at: 5)
            XCTAssertNil(dot.ripples)
            focus.isOn = true
            try await settle(0.4)
            XCTAssertEqual(dot.ripples?.count, 1, "the field took the focus and it is still")
        }
    }

    @MainActor func testUnderReduceMotionItIsTheDotAndItsCircleFromTheStart() async throws {
        var config = KozmosDesignConfig()
        config.reduceMotion = true
        for page in [AnyView(Control().environment(\._accessibilityReduceMotion, true)), AnyView(Control().environment(\.kozmosDesignConfig, config))] {
            try await show(page) { screen in
                let dot = try screen.dot()
                XCTAssertNil(dot.ripples)
                XCTAssertEqual(Marks(dot).still, 0.25)
                dot.again()
                XCTAssertNil(dot.ripples)
            }
        }
    }

    private final class Shown: ObservableObject { @Published var on = true; @Published var there = true }
    private struct Switched: View {
        @ObservedObject var shown: Shown
        var body: some View { if shown.there { Control(visible: shown.on) } }
    }

    @MainActor func testItFadesAwayAndArrivesAgain() async throws {
        let shown = Shown()
        try await show(Switched(shown: shown)) { screen in
            let dot = try screen.dot(), start = try XCTUnwrap(dot.ripples).start
            dot.clock = { start + 5 }
            screen.again(dot)
            shown.on = false
            try await settle(0.1)
            dot.clock = { start + 5.075 }
            screen.again(dot)
            XCTAssertEqual(dot.alpha, KozmosHotspotLook.left(0.075), accuracy: 0.01)
            XCTAssertEqual(screen.dots.count, 1)
            dot.clock = { start + 5.16 }
            screen.again(dot)
            XCTAssertEqual(screen.dots.count, 0, "it stayed")
            shown.on = true
            try await settle()
            XCTAssertEqual(try screen.dot().ripples?.count, 3)
            shown.there = false
            try await settle()
            XCTAssertEqual(screen.dots.count, 0, "its control has gone")
        }
    }

    @MainActor func testUnderReduceMotionItGoesAtOnce() async throws {
        let shown = Shown()
        try await show(Switched(shown: shown).environment(\._accessibilityReduceMotion, true)) { screen in
            let dot = try screen.dot()
            dot.clock = { 0 }
            shown.on = false
            try await settle(0.1)
            screen.again(dot)
            XCTAssertEqual(screen.dots.count, 0)
        }
    }

    /// It goes where its control goes as the list scrolls, and is not drawn
    /// once its corner is more than its own half past the list's edge.
    @MainActor func testItFollowsAControlThatScrollsAndLeavesWithIt() async throws {
        let list = ScrollView {
            VStack(spacing: 0) { Color.clear.frame(height: 100); Control(); Color.clear.frame(height: 900) }.frame(maxWidth: .infinity)
        }
        .frame(height: 300)
        try await show(list) { screen in
            let dot = try screen.dot()
            @MainActor func scroller(_ view: UIView) -> UIScrollView? { view as? UIScrollView ?? view.subviews.lazy.compactMap { scroller($0) }.first }
            let scroll = try XCTUnwrap(scroller(screen.window)), top = scroll.convert(scroll.bounds.origin, to: screen.window).y
            @MainActor func y() -> CGFloat { dot.superview!.convert(dot.center, to: screen.window).y - top }
            for offset in [0, 40, 96, 104] as [CGFloat] {
                scroll.contentOffset.y = offset
                screen.again(dot)
                XCTAssertEqual(y(), 100 - offset, accuracy: 0.5, "scrolled \(offset)")
                XCTAssertFalse(dot.dot.isHidden, "scrolled \(offset)")
            }
            scroll.contentOffset.y = 105
            screen.again(dot)
            XCTAssertTrue(dot.dot.isHidden && dot.still.isHidden && dot.ripple.isHidden, "it is drawn past the list's edge")
            scroll.contentOffset.y = 20
            screen.again(dot)
            XCTAssertFalse(dot.dot.isHidden)
        }
    }

    /// A card that cuts what is in it does not cut the dot on its corner.
    @MainActor func testACardThatCutsWhatIsInItDoesNotCutIt() async throws {
        let card = Control().clipShape(RoundedRectangle(cornerRadius: 16)).clipped()
        try await show(card) { screen in
            let dot = try screen.dot()
            XCTAssertFalse(dot.dot.isHidden)
            var view: UIView? = dot.superview
            while let here = view, here !== screen.window {
                XCTAssertFalse(here.clipsToBounds || here.layer.mask != nil, "\(type(of: here)) cuts it")
                view = here.superview
            }
        }
        // Past the card's edge by less than its own half it is drawn, and by more it is not.
        for (past, seen) in [(3, true), (6, false)] as [(CGFloat, Bool)] {
            for corner in [0, 16] as [CGFloat] {
                let card = Color.clear.frame(width: 100, height: 80).overlay(alignment: .trailing) { Control().offset(x: past) }
                    .background(Color.white).clipShape(RoundedRectangle(cornerRadius: corner))
                try await show(card) { screen in
                    let dot = try screen.dot()
                    XCTAssertEqual(!dot.dot.isHidden, seen, "\(past) past a card's edge, its corner \(corner)")
                }
            }
        }
    }

    @MainActor func testItTakesNoTouchAndVoiceOverHearsNothingOfIt() async throws {
        try await show(KozmosButton("Draw a room") {}.kozmosHotspot()) { screen in
            let dot = try screen.dot(), corner = dot.superview!.convert(dot.center, to: screen.window)
            let hit = try XCTUnwrap(screen.window.hitTest(corner.applying(.init(translationX: -2, y: 2)), with: nil))
            XCTAssertFalse(hit === dot || hit is KozmosHotspotAnchorView, "\(hit) takes the touch")
            XCTAssertEqual(accessibilityElements(screen.window).map(\.accessibilityLabel), ["Draw a room"], describeAccessibility(screen.window))
        }
    }

    // MARK: Over and under

    /// Whether the dot is drawn at its middle: something over it may have cut it.
    @MainActor private func isSeen(_ dot: KozmosHotspotDotView) -> Bool {
        guard !dot.dot.isHidden else { return false }
        return ((dot.layer.mask as? CAShapeLayer)?.path?.contains(CGPoint(x: 16, y: 16))) ?? true
    }

    @MainActor func testItIsOverAToursDimAndUnderItsCard() async throws {
        // Wide, so that the card, under it, reaches past its corner; then in a
        // room so low that the card is in the middle, over the corner.
        for (height, seen) in [(600, true), (190, false)] as [(CGFloat, Bool)] {
            let page = VStack { Control().kozmosTourTarget("room"); Spacer() }.padding(.top, 40).frame(width: 390, height: height)
                .kozmosTourStep(target: "room") { KozmosTourStep(title: "Draw a room", body: "Press each corner.", onNext: {}) }
            try await show(page, size: CGSize(width: 390, height: height)) { screen in
                try await self.settle(0.4)
                let dot = try screen.dot()
                screen.again(dot)
                XCTAssertEqual(self.isSeen(dot), seen, "\(height)")
                // Over the dim, which is the screen's own drawing.
                let siblings = try XCTUnwrap(dot.superview).subviews
                XCTAssertTrue(siblings.last === dot, "\(siblings)")
            }
        }
    }

    @MainActor func testADialogAndADrawerCoverItAndNotOneOfTheirOwn() async throws {
        let over: [(String, AnyView, AnyView)] = [
            ("Dialog", AnyView(ZStack { Control(); KozmosDialog(isPresented: .constant(true)) { Text("It is gone for good.") } }),
             AnyView(ZStack { Color.white; KozmosDialog(isPresented: .constant(true)) { Control() } })),
            ("Drawer", AnyView(ZStack { Control(); KozmosDrawer(isPresented: .constant(true), title: "Filters") { Text("Level 1") } }),
             AnyView(ZStack { Color.white; KozmosDrawer(isPresented: .constant(true), title: "Filters") { Control() } })),
        ]
        for (name, under, inside) in over {
            for (page, seen) in [(under, false), (inside, true)] {
                try await show(page) { screen in
                    try await self.settle(0.4)
                    let dot = try screen.dot()
                    screen.again(dot)
                    XCTAssertEqual(self.isSeen(dot), seen, "\(name), \(seen ? "in it" : "under it")")
                }
            }
        }
    }
    #endif
}
