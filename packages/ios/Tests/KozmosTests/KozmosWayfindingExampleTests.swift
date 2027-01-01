#if os(iOS)
import SwiftUI
import XCTest
@testable import Kozmos

/// The living example, `Examples/Wayfinding.swift`, on each screen the phones
/// have, every state of it attached as a picture. What its buttons do is in
/// the UI test host: `testWithNoPositionTheRouteIsAskedForAndWalkedByHand`.
final class KozmosWayfindingExampleTests: XCTestCase {
    private typealias Screen = (name: String, size: CGSize, safeArea: UIEdgeInsets)
    private static let screens: [Screen] = [
        ("phone", CGSize(width: 390, height: 844), UIEdgeInsets(top: 47, left: 0, bottom: 34, right: 0)),
        ("phone on its side", CGSize(width: 844, height: 390), UIEdgeInsets(top: 0, left: 47, bottom: 21, right: 47)),
        ("tablet", CGSize(width: 834, height: 1194), UIEdgeInsets(top: 24, left: 0, bottom: 20, right: 0)),
        ("tablet on its side", CGSize(width: 1194, height: 834), UIEdgeInsets(top: 24, left: 0, bottom: 20, right: 0)),
    ]

    /// What the example draws and what VoiceOver finds outside its sheet,
    /// whose scrolled content a hosted window does not tell of.
    @MainActor private func run(
        _ name: String, _ example: Wayfinding, on screen: Screen, rightToLeft: Bool = false,
        check: (_ drawn: [String], _ elements: [NSObject]) throws -> Void
    ) async throws {
        try await inspectAccessibility(Color.clear) { _ in
            // The screen's own size, its safe areas inside it: no frame, which
            // would stand in the middle of what they leave.
            let window = UIWindow(frame: CGRect(origin: .zero, size: screen.size))
            let host = UIHostingController(rootView: example
                .environment(\.layoutDirection, rightToLeft ? .rightToLeft : .leftToRight).environment(\.colorScheme, .light))
            window.rootViewController = host
            window.makeKeyAndVisible()
            // Less what the simulator, upright, gives any window.
            let own = window.safeAreaInsets, safe = screen.safeArea
            host.additionalSafeAreaInsets = UIEdgeInsets(top: safe.top - own.top, left: safe.left - own.left,
                                                         bottom: safe.bottom - own.bottom, right: safe.right - own.right)
            defer { window.isHidden = true }
            try await Task.sleep(nanoseconds: 700_000_000)
            let picture = XCTAttachment(image: UIGraphicsImageRenderer(bounds: window.bounds).image { window.layer.render(in: $0.cgContext) })
            picture.name = "\(screen.name), \(name)\(rightToLeft ? ", right to left" : "")"
            picture.lifetime = .keepAlways
            add(picture)
            XCTAssertEqual(host.view.safeAreaInsets, screen.safeArea, screen.name)
            try check(DrawnTexts.read(layersOf: window).map(\.words), self.accessibilityElements(window))
        }
    }

    /// With no live position From is asked for, then the route stands still
    /// with Previous and Next; no screen offers a choice of ways (decision 357).
    @MainActor func testWithNoPositionEachStepSaysWhatItNeeds() async throws {
        for screen in Self.screens {
            for rightToLeft in [false, true] {
                try await run("From asked first", Wayfinding(start: .init(page: .ends, to: "dining", editing: "from", level: 1)), on: screen, rightToLeft: rightToLeft) { drawn, _ in
                    XCTAssertTrue(drawn.contains { $0.hasPrefix("Your position isn’t available here") }, "\(screen.name): \(drawn)")
                    XCTAssertFalse(drawn.contains("Show route"), "\(screen.name): \(drawn)")
                }
                try await run("From and To", Wayfinding(start: .init(page: .ends, from: "door-1", to: "dining", level: 1)), on: screen, rightToLeft: rightToLeft) { drawn, _ in
                    XCTAssertTrue(drawn.contains("Show route") && drawn.contains("Door 1") && drawn.contains("Dining Hall"), "\(screen.name): \(drawn)")
                }
                try await run("route", Wayfinding(start: .init(page: .route, from: "door-1", to: "dining")), on: screen, rightToLeft: rightToLeft) { drawn, elements in
                    XCTAssertTrue(drawn.contains("Previous") && drawn.contains("Next") && drawn.contains("End"), "\(screen.name): \(drawn)")
                    XCTAssertTrue(elements.contains { $0.accessibilityLabel?.contains("follow the corridor to the stairs") ?? false }, "\(screen.name): no turn")
                }
            }
        }
    }

    /// With one, nothing is stepped through.
    @MainActor func testWithAPositionTheRouteFollowsIt() async throws {
        for screen in Self.screens {
            try await run("live route", Wayfinding(blueDot: true, start: .init(page: .route, to: "dining")), on: screen) { drawn, elements in
                XCTAssertTrue(drawn.contains("End"), "\(screen.name): \(drawn)")
                XCTAssertFalse(drawn.contains("Next") || drawn.contains("Previous"), "\(screen.name): \(drawn)")
                XCTAssertTrue(elements.contains { $0.accessibilityLabel?.contains("Follow the corridor to the stairs") ?? false }, "\(screen.name): no turn")
            }
        }
    }

    /// Step-free stands where the location button did, at the bottom start, and
    /// the language and the zoom are a tablet's alone.
    @MainActor func testStepFreeTakesTheLocationButtonsPlace() async throws {
        for screen in Self.screens {
            var place: CGRect?
            try await run("place", Wayfinding(blueDot: true, start: .init(page: .place, to: "dining", level: 1)), on: screen) { drawn, elements in
                let words = elements.compactMap(\.accessibilityLabel)
                let button = try XCTUnwrap(elements.first { $0.accessibilityLabel?.hasPrefix("Locate me") ?? false }, "\(screen.name): \(words)")
                place = button.accessibilityFrame
                let tablet = screen.name.hasPrefix("tablet")
                XCTAssertEqual(words.contains("Zoom in"), tablet, "\(screen.name): \(words)")
                XCTAssertEqual(drawn.contains("English"), tablet, "\(screen.name): \(drawn)")
                XCTAssertFalse(words.contains { $0.hasPrefix("Step-free") }, "\(screen.name): \(words)")
            }
            try await run("live route", Wayfinding(blueDot: true, start: .init(page: .route, to: "dining")), on: screen) { _, elements in
                let words = elements.compactMap(\.accessibilityLabel)
                XCTAssertFalse(words.contains { $0.hasPrefix("Locate me") }, "\(screen.name): \(words)")
                let button = try XCTUnwrap(elements.first { $0.accessibilityLabel?.hasPrefix("Step-free") ?? false }, "\(screen.name): \(words)")
                XCTAssertEqual(button.accessibilityFrame.minX, try XCTUnwrap(place).minX, accuracy: 1, screen.name)
            }
        }
    }

    /// The map's information is over its end and its credits are in it.
    @MainActor func testTheInformationHoldsTheCredits() async throws {
        for screen in Self.screens where screen.name != "phone" {
            try await run("information", Wayfinding(start: .init(page: .place, to: "dining", level: 1), informed: true), on: screen) { drawn, _ in
                XCTAssertTrue(drawn.contains("Map data © Northfield Campus 2027"), "\(screen.name): \(drawn)")
            }
        }
    }
}
#endif
