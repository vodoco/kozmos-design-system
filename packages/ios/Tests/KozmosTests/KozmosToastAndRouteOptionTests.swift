#if os(iOS)
import SwiftUI
import UIKit
import XCTest
@testable import Kozmos

/// Toast and RouteOptionCard, placed as the web places them, read from what
/// is drawn.
final class KozmosToastAndRouteOptionTests: XCTestCase {
    /// The pinned iPhone's width.
    private static let phone = CGSize(width: 402, height: 400)

    private final class TestWindow: UIWindow {
        override var safeAreaInsets: UIEdgeInsets { .zero }
    }

    private func toast(description: String? = "Find it in your saved places.", action: String? = "Undo", closes: Bool = true) -> KozmosToast {
        KozmosToast(isPresented: .constant(true), title: "Location saved", description: description, actionTitle: action,
                    showsCloseButton: closes, autoDismissAfter: nil, onAction: action == nil ? nil : {})
    }

    private func middle(_ text: DrawnText) -> CGFloat {
        let font = UIFont.systemFont(ofSize: text.size)
        return text.baselines[0] - (font.ascender + font.descender) / 2
    }

    @MainActor private func draw(_ view: some View, _ size: CGSize = phone) async throws -> RenderedPixels {
        try await RenderedPixels.render(
            view.frame(width: size.width, height: size.height, alignment: .topLeading).background(Color.white).ignoresSafeArea()
                .environment(\.colorScheme, .light), size: size)
    }

    /// The pale edge of the toast and of its action.
    @MainActor private func edge() throws -> (UInt8, UInt8, UInt8) -> Bool {
        let want = try DrawnPixels.resolved(KozmosColors.semanticsBorderSubtle, in: .light)
        return { r, g, b in abs(Int(r) - Int(want.r)) < 4 && abs(Int(g) - Int(want.g)) < 4 && abs(Int(b) - Int(want.b)) < 4 }
    }

    // MARK: - Toast

    /// "Find it in your saved places." with Undo and a close is one line on a
    /// phone, its title semibold and its action the ink's words at medium.
    @MainActor func testAToastsWordsAreOneLineEach() throws {
        let texts = DrawnTexts.read(toast(), width: Self.phone.width, height: Self.phone.height)
        XCTAssertEqual(Set(texts.map(\.words)), ["Location saved", "Find it in your saved places.", "Undo"])
        for text in texts { XCTAssertEqual(text.baselines.count, 1, "\(text)") }
        XCTAssertEqual(texts.first { $0.words == "Location saved" }?.weight, 600)
        XCTAssertEqual(texts.first { $0.words == "Undo" }?.weight, 500)
    }

    /// A toast whose place is read once more as it goes does not hold a place
    /// for ever: the next one would stand over nothing.
    @MainActor func testAToastThatHasGoneKeepsNoPlace() {
        let shown = KozmosShownToasts(), window = NSObject(), gone = UUID(), next = UUID()
        func place(_ height: CGFloat) -> CGRect { CGRect(x: 0, y: 700 - height, width: 390, height: height) }
        shown.join(next); shown.stand(next, at: place(80), in: window)
        shown.join(gone); shown.stand(gone, at: place(60), in: window)
        XCTAssertEqual(shown.lift(of: next), 68, "60 of the newer one, and 8")
        XCTAssertEqual(shown.lift(of: gone), 0)
        shown.leave(gone); shown.stand(gone, at: place(60), in: window)
        XCTAssertEqual(shown.lift(of: next), 0)
        // One in another window, or beside it, is not in its way.
        shown.join(gone); shown.stand(gone, at: place(60), in: NSObject())
        XCTAssertEqual(shown.lift(of: next), 0)
        shown.stand(gone, at: place(60).offsetBy(dx: 390, dy: 0), in: window)
        XCTAssertEqual(shown.lift(of: next), 0)
    }

    /// 16 from the screen's sides, 24 over and under its words, and no taller
    /// for its action or its close.
    @MainActor func testAToastStandsAsTheWebs() async throws {
        for (name, view, lines) in [("whole", toast(), CGFloat(44)), ("title and close", toast(description: nil, action: nil), 20),
                                    ("title alone", toast(description: nil, action: nil, closes: false), 20)] {
            let drawn = try await draw(view)
            let box = try XCTUnwrap(drawn.shapes(in: CGRect(origin: .zero, size: Self.phone), where: edge()).max { $0.width < $1.width }, "\(name): no edge")
            XCTAssertEqual(box.minX, 16, accuracy: 0.7, name)
            XCTAssertEqual(box.width, 370, accuracy: 0.7, name)
            XCTAssertEqual(box.height, 24 + lines + 24, accuracy: 0.7, name)
        }
    }

    /// The action is the web's small outlined button: 32 tall in a pale edge,
    /// its words in the ink, its target 44; the close is level with it.
    @MainActor func testAToastsActionIsASmallOutlinedButton() async throws {
        let drawn = try await draw(toast())
        let all = CGRect(origin: .zero, size: Self.phone)
        let shapes = try drawn.shapes(in: all, where: edge())
        let box = try XCTUnwrap(shapes.max { $0.width < $1.width }, "no toast")
        let button = try XCTUnwrap(shapes.first { box.insetBy(dx: 4, dy: 4).contains($0) && $0.width > 40 }, "no outlined button in \(shapes)")
        XCTAssertEqual(button.height, 32, accuracy: 0.7)
        XCTAssertEqual(button.midY, box.midY, accuracy: 0.7)
        XCTAssertGreaterThan(drawn.count(in: button.insetBy(dx: 6, dy: 6), where: RenderedPixels.isDarkText), 20, "its words are the ink's")
        let cross = try XCTUnwrap(drawn.boundingBox(in: CGRect(x: button.maxX + 4, y: box.minY + 10, width: box.maxX - button.maxX - 14, height: box.height - 20)) {
            r, g, b in r < 160 && g < 160 && b < 200 }, "no cross")
        XCTAssertEqual(cross.midY, box.midY, accuracy: 0.7)
        XCTAssertEqual(box.maxX - cross.midX, 24 + 8, accuracy: 0.7, "the cross's 16, 24 from the end as the words are from the start")

        let old = try XCTUnwrap(setAutomation(1))
        defer { _ = setAutomation(old) }
        let window = TestWindow(frame: all)
        window.rootViewController = UIHostingController(rootView: toast())
        window.makeKeyAndVisible()
        defer { window.isHidden = true }
        try await Task.sleep(nanoseconds: 350_000_000)
        for name in ["Undo", "Dismiss notification"] {
            let frame = try XCTUnwrap(elements(in: window).first { $0.accessibilityLabel == name }, "no \(name)").accessibilityFrame
            XCTAssertGreaterThanOrEqual(frame.width, 44, name)
            XCTAssertGreaterThanOrEqual(frame.height, 44, name)
        }
    }

    /// At the accessibility text sizes the action is under the words, so that
    /// neither is broken mid-word.
    @MainActor func testAToastsWordsAreWholeAtTheLargestTextSize() {
        let words = DrawnTexts.read(toast(), width: Self.phone.width, height: 900, at: .accessibility5)
        let undo = words.first { $0.words == "Undo" }
        XCTAssertNotNil(undo, "\(words)")
        XCTAssertEqual(undo?.baselines.count, 1)
        XCTAssertFalse(words.contains { $0.words.contains("…") || $0.words.contains("--") }, "\(words)")
    }

    // MARK: - RouteOptionCard

    private func option(warning: String? = nil, label: String = "Fastest") -> KozmosRouteOptionPresentation {
        KozmosRouteOptionPresentation(id: "a", label: label, durationSeconds: 240, durationLabel: "4 min", distanceMetres: 300, distanceLabel: "300 m",
                                      preference: KozmosRoutePreference.allCases[0], selected: true, warning: warning)
    }

    @MainActor private func height(_ view: some View, width: CGFloat = 208) -> CGFloat {
        UIHostingController(rootView: view).sizeThatFits(in: CGSize(width: width, height: 2000)).height
    }

    /// The name's line is 12 inside the card's line at its top, and the
    /// time's as far from its foot, however tall a parent offers to make it.
    @MainActor func testAnOptionsNameIsAtItsTopAndItsTimeAtItsFoot() throws {
        for offered in [CGFloat(96), 300] {
            let card = KozmosRouteOptionCard(option: option(), onSelect: { _ in })
            let texts = DrawnTexts.read(card.frame(width: 208).frame(height: offered, alignment: .top), width: 208, height: 400)
            let name = try XCTUnwrap(texts.first { $0.words == "Fastest" }), time = try XCTUnwrap(texts.first { $0.words == "4 min" })
            XCTAssertEqual(middle(name), 13 + 10, accuracy: 0.7, "offered \(offered)")
            XCTAssertEqual(middle(time), 96 - 13 - 10, accuracy: 0.7, "offered \(offered)")
        }
    }

    /// The warning is 8 under the time and makes the card taller: 13, the
    /// name's 20, 12, the time's 20, 8, the warning's 16 and 13.
    @MainActor func testAnOptionsWarningIsUnderItsTime() throws {
        let card = KozmosRouteOptionCard(option: option(warning: "Uses stairs"), onSelect: { _ in })
        XCTAssertEqual(height(card), 102, accuracy: 0.7)
        let texts = DrawnTexts.read(card.frame(width: 208), width: 208, height: 400)
        let name = try XCTUnwrap(texts.first { $0.words == "Fastest" }), time = try XCTUnwrap(texts.first { $0.words == "4 min" })
        let warning = try XCTUnwrap(texts.first { $0.words == "Uses stairs" })
        XCTAssertEqual(middle(name), 23, accuracy: 0.7)
        XCTAssertEqual(middle(time), 55, accuracy: 0.7)
        XCTAssertEqual(middle(warning), 81, accuracy: 0.7)
    }

    /// Large text grows the card, and cuts none of its words.
    @MainActor func testAnOptionGrowsWithItsText() {
        let card = KozmosRouteOptionCard(option: option(warning: "Uses stairs", label: "Quietest route"), onSelect: { _ in })
        let texts = DrawnTexts.read(card.frame(width: 340), width: 340, height: 1200, at: .accessibility5)
        XCTAssertFalse(texts.contains { $0.words.contains("…") }, "\(texts)")
        XCTAssertGreaterThan(height(card.dynamicTypeSize(.accessibility5), width: 340), 200)
    }

    // MARK: -

    @MainActor private func elements(in node: NSObject) -> [NSObject] {
        if node.isAccessibilityElement { return [node] }
        var children: [NSObject] = (node.accessibilityElements as? [NSObject]) ?? []
        if children.isEmpty, let view = node as? UIView { children = view.subviews }
        return children.flatMap { elements(in: $0) }
    }

    private func setAutomation(_ value: Int32) -> Int32? {
        guard let library = dlopen("/usr/lib/libAccessibility.dylib", RTLD_NOW),
              let get = dlsym(library, "_AXSAutomationEnabled"), let set = dlsym(library, "_AXSSetAutomationEnabled") else { return nil }
        let old = unsafeBitCast(get, to: (@convention(c) () -> Int32).self)()
        unsafeBitCast(set, to: (@convention(c) (Int32) -> Void).self)(value)
        return old
    }
}
#endif
