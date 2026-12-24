#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// A tour's card is placed in the region the step is drawn over. On a phone
/// that region is already clear of the clock and the home indicator, and the
/// step took both off it once more: a target near the top was then outside
/// the region, and its card was drawn in the middle with no arrow.
final class KozmosTourSafeAreaTests: XCTestCase {
    private static let screen = CGSize(width: 402, height: 874)

    /// The card, and the region it is in, on a screen with a clock and a
    /// home indicator.
    @MainActor private func place(target: AnyHashable?) async throws -> (card: CGRect, region: CGSize) {
        var card = CGRect.zero, region = CGRect.zero
        let view = Color.clear
            .overlay(alignment: .topLeading) {
                Color.green.frame(width: 160, height: 44).kozmosTourTarget("site").padding(16)
            }
            .kozmosTourStep(target: target) { KozmosTourStep(title: "Open a site", step: 1, stepCount: 3, body: "Each site is listed here.", onNext: {}, onClose: {}) }
            .background { GeometryReader { proxy in Color.clear.onAppear { region = proxy.frame(in: .global) } } }
            .environment(\.kozmosTourMotion, false)
            .environment(\.kozmosTourCardProbe) { card = $0 }
        let window = UIWindow(frame: CGRect(origin: .zero, size: Self.screen))
        window.rootViewController = UIHostingController(rootView: view)
        window.makeKeyAndVisible()
        defer { window.isHidden = true }
        try await Task.sleep(nanoseconds: 300_000_000)
        try XCTSkipIf(window.safeAreaInsets.top < 20, "this simulator has no safe area to test with")
        // Both are read on the screen: the card, in its region.
        return (card.offsetBy(dx: -region.minX, dy: -region.minY), region.size)
    }

    @MainActor func testACardIsUnderATargetNearTheTop() async throws {
        let (card, region) = try await place(target: "site")
        XCTAssertEqual(region.height, 778, accuracy: 60, "the region is the screen less its safe area")
        // The target ends 60 down; its cut-out, the gap and the arrow follow.
        XCTAssertGreaterThan(card.minY, 60)
        XCTAssertLessThan(card.minY, 60 + 40, "the card is not under its target: \(card)")
    }

    @MainActor func testACardWithNoTargetIsInTheMiddleOfTheRegion() async throws {
        let (card, region) = try await place(target: nil)
        XCTAssertEqual(card.midY, region.height / 2, accuracy: 1, "\(card) in \(region)")
        XCTAssertEqual(card.midX, region.width / 2, accuracy: 1)
    }
}
#endif
