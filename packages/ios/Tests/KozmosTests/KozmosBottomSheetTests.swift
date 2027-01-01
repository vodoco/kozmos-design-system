#if os(iOS)
import SwiftUI
import XCTest

@testable import Kozmos

/// Decision 335: the bottom sheet is Kozmos's own. How tall it stands, how it
/// follows a finger, what it looks like and what VoiceOver is told. Real
/// touches are in the UI test host.
final class KozmosBottomSheetTests: XCTestCase {
    private let phone = KozmosBottomSheetRoom(height: 874, top: 62, bottom: 34, covered: 34)

    func testEachHeightIsCountedFromTheScreensFoot() {
        XCTAssertEqual(phone.height(of: .medium, contents: nil), 437)
        XCTAssertEqual(phone.height(of: .large, contents: nil), 796, "16 under the status bar, as the web's")
        XCTAssertEqual(phone.height(of: .fraction(0.25), contents: nil), 218.5)
        XCTAssertEqual(phone.height(of: .height(300), contents: nil), 334, "over the home indicator")
        XCTAssertEqual(phone.height(of: .content, contents: 180), 214)
        XCTAssertEqual(phone.contents(of: 334), 300)
        for tall in [KozmosBottomSheetDetent.fraction(1), .height(2000)] { XCTAssertEqual(phone.height(of: tall, contents: nil), 796) }
        XCTAssertEqual(phone.height(of: .content, contents: 2000), 796)
        XCTAssertEqual(phone.height(of: .fraction(-1), contents: nil), 34)
    }

    /// Over the keyboard it is as tall as it was while there is room for that.
    func testTheKeyboardTakesNoMoreOfItThanItMust() {
        let typing = KozmosBottomSheetRoom(height: 874, top: 62, bottom: 34, covered: 336)
        XCTAssertEqual(typing.height(of: .medium, contents: nil), 437)
        XCTAssertEqual(typing.height(of: .large, contents: nil), 494)
        XCTAssertEqual(typing.contents(of: 494) + 336 + 16 + 62, 874, "it ends 16 under the status bar")
    }

    func testItFollowsTheFingerAndGivesALittlePastItsEnds() {
        func pull(_ distance: CGFloat, mayClose: Bool = true) -> KozmosBottomSheetPull {
            KozmosBottomSheetPull(from: 437, pull: distance, smallest: 437, largest: 796, mayClose: mayClose)
        }
        XCTAssertEqual(pull(-200).height, 637)
        XCTAssertEqual(pull(-200).stretch + pull(-200).drop, 0)
        XCTAssertEqual(pull(-500).height, 796)
        XCTAssertGreaterThan(pull(-500).stretch, 8)
        XCTAssertLessThan(pull(-3000).stretch, 16, "it reaches the status bar")
        XCTAssertGreaterThan(pull(-600).stretch, pull(-500).stretch)
        XCTAssertEqual(pull(120).height, 437)
        XCTAssertEqual(pull(120).drop, 120, "it goes down with the finger")
        XCTAssertGreaterThan(pull(120, mayClose: false).drop, 10)
        XCTAssertLessThan(pull(3000, mayClose: false).drop, 48, "one that may not close gives no more than this")
    }

    /// The system's heights can be compared and not read: what an app wrote is
    /// kept where it can be told.
    func testTheSystemsHeightsAreReadAsOurs() {
        struct Tall: CustomPresentationDetent { static func height(in context: Context) -> CGFloat? { 300 } }
        XCTAssertEqual(KozmosBottomSheetDetent.reading([.medium, .large]), [.medium, .large])
        XCTAssertEqual(KozmosBottomSheetDetent.reading([.fraction(0.35), .height(320)]), [.fraction(0.35), .height(320)])
        XCTAssertEqual(KozmosBottomSheetDetent.reading([.custom(Tall.self), .large]), [.medium, .large])
    }

    func testAPressOnTheGripGoesRoundAndVoiceOverStopsAtTheEnds() {
        let stops = KozmosSheetStops([KozmosBottomSheetDetent.large, .medium, .fraction(0.5), .height(100)]) { phone.height(of: $0, contents: nil) }
        XCTAssertEqual(stops.detents.count, 3, "half and medium are one")
        XCTAssertEqual(stops.cycled(from: .large, height: 796), .height(100))
        XCTAssertEqual(stops.stepped(from: .large, height: 796, by: 1), .large)
        XCTAssertEqual(stops.stepped(from: .height(100), height: 134, by: -1), .height(100))
        XCTAssertEqual(stops.nearest(to: 700), .large)
    }

    // MARK: As drawn

    private static let screen = CGSize(width: 402, height: 874)

    /// The sheet on a page of plain blue, at rest.
    @MainActor private func drawn<V: View>(_ page: V, _ scheme: ColorScheme = .light, direction: LayoutDirection = .leftToRight,
                                           size: CGSize = KozmosBottomSheetTests.screen,
                                           check: (UIWindow, RenderedPixels) async throws -> Void) async throws {
        try await inspectAccessibility(page.environment(\.colorScheme, scheme).environment(\.layoutDirection, direction), size: size) { window in
            window.overrideUserInterfaceStyle = scheme == .dark ? .dark : .light
            try await KozmosPresentedSheet.show(in: window)
            let image = UIGraphicsImageRenderer(bounds: window.bounds).image { window.layer.render(in: $0.cgContext) }
            try await check(window, RenderedPixels(image, pointWidth: size.width))
        }
    }

    private static let blue = Color(.sRGB, red: 0, green: 0, blue: 1, opacity: 1)

    private func close(_ a: (r: UInt8, g: UInt8, b: UInt8), _ b: (r: UInt8, g: UInt8, b: UInt8), _ by: Int = 3) -> Bool {
        abs(Int(a.r) - Int(b.r)) <= by && abs(Int(a.g) - Int(b.g)) <= by && abs(Int(a.b) - Int(b.b)) <= by
    }

    /// Edge to edge and down to the screen's foot, square there; its top corners
    /// 24; the page behind it half dark; a line along its top; its grip 48 by 5,
    /// 8 under the line.
    @MainActor func testItStandsFromEdgeToEdgeAsTheWebs() async throws {
        for scheme in [ColorScheme.light, .dark] {
            try await drawn(Self.blue.ignoresSafeArea().kozmosBottomSheet(isPresented: .constant(true)) { Color.clear.frame(height: 10) }, scheme) { _, pixels in
                func at(_ x: CGFloat, _ y: CGFloat) -> (r: UInt8, g: UInt8, b: UInt8) {
                    let c = pixels.color(at: CGPoint(x: x, y: y)); return (c.r, c.g, c.b)
                }
                let want = try DrawnPixels.resolved(KozmosColors.primitivesColorsBackground0, in: scheme)
                let surface = (r: want.r, g: want.g, b: want.b), top = Self.screen.height / 2
                for x in [CGFloat(1), 201, 401] {
                    XCTAssertTrue(self.close(at(x, top + 40), surface), "\(scheme) \(x), under its corner: \(at(x, top + 40))")
                    XCTAssertTrue(self.close(at(x, Self.screen.height - 1), surface), "\(scheme) \(x), at the foot: \(at(x, Self.screen.height - 1))")
                }
                // The page, under black at half.
                let behind = at(201, 100)
                XCTAssertTrue(self.close(behind, (0, 0, 127), 4), "\(scheme): \(behind)")
                // 24 round: outside the corner at 5, 5 and inside it at 9, 9.
                for x in [CGFloat(0), Self.screen.width] {
                    func inward(_ by: CGFloat) -> CGFloat { x == 0 ? by : x - by }
                    XCTAssertFalse(self.close(at(inward(4), top + 4), surface, 30), "\(scheme): its corner is square")
                    XCTAssertTrue(self.close(at(inward(12), top + 12), surface), "\(scheme): its corner is rounder than 24")
                }
                let line = at(100, top + 0.5)
                XCTAssertFalse(self.close(line, surface, 2), "\(scheme): no line along its top")
                let grip = try XCTUnwrap(pixels.boundingBox(in: CGRect(x: 130, y: top + 3, width: 130, height: 24)) { r, g, b in
                    !self.close((r, g, b), surface, 8)
                }, "\(scheme): no grip")
                XCTAssertEqual(grip.width, 48, accuracy: 1)
                XCTAssertEqual(grip.height, 5, accuracy: 1)
                XCTAssertEqual(grip.midX, 201, accuracy: 0.6)
                XCTAssertEqual(grip.minY - top, 9, accuracy: 0.6)
            }
        }
    }

    /// One that hugs is as tall as what it holds, its title with it.
    @MainActor func testContentStandsItAsTallAsWhatItHolds() async throws {
        let page = Self.blue.ignoresSafeArea().kozmosBottomSheet(isPresented: .constant(true), detents: [.content], title: "Reception") {
            Color(.sRGB, red: 0, green: 1, blue: 0, opacity: 1).frame(height: 120)
        }
        try await drawn(page) { window, pixels in
            let block = try XCTUnwrap(pixels.boundingBox(in: CGRect(origin: .zero, size: Self.screen)) { r, g, b in r < 20 && g > 235 && b < 20 }, "no contents")
            XCTAssertEqual(block.height, 120, accuracy: 1)
            XCTAssertEqual(block.maxY, Self.screen.height - window.safeAreaInsets.bottom, accuracy: 1, "it does not end over the home indicator")
            XCTAssertEqual(try self.accessibilityElement(named: "Reception", in: window).accessibilityFrame.midY, block.minY - 12, accuracy: 1)
        }
    }

    /// Before it has come it is under the screen; under Reduce Motion it is where
    /// it will stand, to be faded in there.
    @MainActor func testUnderReduceMotionItDoesNotTravel() async throws {
        func top(isPresented: Bool, reduced: Bool) async throws -> CGFloat {
            var top: CGFloat?
            let options = KozmosBottomSheetOptions(detents: [.medium], dragIndicator: .visible, dismissible: true, header: .init(),
                                                   handleLabel: "", handleHint: "")
            let page = KozmosBottomSheetPage(isPresented: .constant(isPresented), options: options, gone: {}, content: GeometryReader { place in
                let now = place.frame(in: .global).minY
                Color.clear.onAppear { top = now }.onChange(of: now) { top = $0 }
            })
            try await inspectAccessibility(page.environment(\.kozmosDesignConfig, KozmosDesignConfig(reduceMotion: reduced)), size: Self.screen) { _ in }
            return try XCTUnwrap(top)
        }
        let rest = try await top(isPresented: true, reduced: true)
        let faded = try await top(isPresented: false, reduced: true)
        XCTAssertEqual(faded, rest, accuracy: 0.5)
        let under = try await top(isPresented: false, reduced: false)
        XCTAssertGreaterThan(under, Self.screen.height)
    }

    // MARK: To VoiceOver

    /// The grip says the height and changes it; one height has nothing to say.
    @MainActor func testTheGripIsAnAdjustableControl() async throws {
        try await drawn(Self.blue.kozmosBottomSheet(isPresented: .constant(true)) { Text("Open until six") }) { window, _ in
            let grip = try self.accessibilityElement(named: "Sheet height", in: window)
            XCTAssertTrue(grip.accessibilityTraits.contains(.adjustable))
            XCTAssertEqual(grip.accessibilityValue, "Half height")
            XCTAssertEqual(grip.accessibilityHint, "Swipe up or down to resize the sheet")
            grip.accessibilityIncrement()
            try await Task.sleep(nanoseconds: 200_000_000)
            XCTAssertEqual(try self.accessibilityElement(named: "Sheet height", in: window).accessibilityValue, "Expanded")
        }
        let words = Self.blue.kozmosBottomSheet(isPresented: .constant(true), detents: [.fraction(0.3), .large], handleLabel: "Höhe", handleHint: "Wischen",
                                                detentLabel: { $0 == .large ? "Ganz" : "Klein" }) { Text("Open") }
        try await drawn(words) { window, _ in
            let grip = try self.accessibilityElement(named: "Höhe", in: window)
            XCTAssertEqual(grip.accessibilityValue, "Klein")
            XCTAssertEqual(grip.accessibilityHint, "Wischen")
        }
        try await drawn(Self.blue.kozmosBottomSheet(isPresented: .constant(true), detents: [.medium]) { Text("Open") }) { window, _ in
            XCTAssertEqual(self.accessibilityElements(window).filter { $0.accessibilityLabel == "Sheet height" }.count, 0)
        }
    }

    private final class App: ObservableObject { @Published var shown = false }

    private struct Page: View {
        @ObservedObject var app: App
        var dismissible = true
        var body: some View {
            VStack {
                Button("Open the sheet") { app.shown = true }
                    .kozmosBottomSheet(isPresented: $app.shown, dismissible: dismissible) { Text("Open until six") }
            }
        }
    }

    /// VoiceOver is taken into the sheet as it opens, what is behind it is out
    /// of reach, and its escape closes one that may be closed.
    @MainActor func testVoiceOverGoesInAndItsEscapeClosesTheSheet() async throws {
        let go = KozmosVoiceOver.go
        defer { KozmosVoiceOver.go = go }
        for dismissible in [true, false] {
            let app = App()
            var went: [NSObject?] = []
            KozmosVoiceOver.go = { went.append($0 as? NSObject) }
            try await inspectAccessibility(Page(app: app, dismissible: dismissible), size: Self.screen) { window in
                app.shown = true
                let sheet = try await KozmosPresentedSheet.show(in: window)
                XCTAssertEqual(went, [nil], "it was not taken into the sheet")
                var top: UIView = sheet.view
                while let above = top.superview, above !== window { top = above }
                XCTAssertTrue(top.accessibilityViewIsModal, "what is behind is still reached")
                var escaped = false
                for node in self.accessibilityNodes(sheet.view) where !escaped { escaped = node.accessibilityPerformEscape() }
                try await Task.sleep(nanoseconds: 100_000_000)
                XCTAssertEqual(app.shown, !dismissible)
            }
        }
    }

    /// And goes back to what it was on, once: a window with no scene never
    /// finishes a dismissal, so what the sheet does then is asked for here.
    @MainActor func testVoiceOverGoesBackToWhatOpenedTheSheet() {
        let (go, focused) = (KozmosVoiceOver.go, KozmosVoiceOver.focused)
        defer { (KozmosVoiceOver.go, KozmosVoiceOver.focused) = (go, focused) }
        let button = NSObject(), opener = KozmosBottomSheetOpener()
        var went: [NSObject?] = []
        KozmosVoiceOver.focused = { button }
        KozmosVoiceOver.go = { went.append($0 as? NSObject) }
        opener.remember()
        opener.goBack()
        opener.goBack()
        XCTAssertEqual(went, [button])
    }
}
#endif
