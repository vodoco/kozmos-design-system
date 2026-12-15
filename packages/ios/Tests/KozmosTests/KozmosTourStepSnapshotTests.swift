// Snapshots render on a simulator, so they only build for iOS: on the host
// this file compiles to nothing and KozmosTourStepTests' rules and clicks
// still run. Recorded as KozmosButtonImageSnapshotTests' are, on the device
// scripts/check-ios-poi.mjs pins.
#if os(iOS)
import SnapshotTesting
import SwiftUI
import XCTest

@testable import Kozmos

/// React's TourStep stories, drawn by SwiftUI over a screen: a step under
/// its target with Back and Next, Next waiting on a warning, the welcome card
/// in the middle with the dismiss link, a coachmark, right to left, dark and
/// at the largest text. Each is the whole screen, so the dim, the cut-out, its
/// ring and the arrow are drawn with the card.
final class KozmosTourStepSnapshotTests: XCTestCase {
    private struct Screen: View {
        var body: some View {
            VStack(alignment: .leading, spacing: 24) {
                HStack {
                    KozmosIconButton(iconName: "layers-three-01", variant: .outline, action: {})
                        .accessibilityLabel("Layers")
                        .kozmosTourTarget("layers")
                    Spacer()
                    KozmosIconButton(iconName: "search-md", variant: .outline, action: {})
                        .accessibilityLabel("Search")
                        .kozmosTourTarget("search")
                }
                KozmosText("Floor plan", style: .headline)
                Spacer()
            }
            .padding(24)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(KozmosColors.primitivesColorsBackground0)
        }
    }

    private func step(onDismiss: (() -> Void)? = nil) -> KozmosTourStep<EmptyView> {
        KozmosTourStep(
            title: "Change what the map shows", tourLabel: "Map tour", step: 2, stepCount: 5,
            body: "Layers turns the map's labels, routes and heat on and off.",
            instruction: "Tap Layers to open it.", onBack: {}, onNext: {}, onDismiss: onDismiss, onClose: {})
    }

    @MainActor private func assertRendered(
        _ view: some View,
        named name: String,
        dark: Bool = false,
        file: StaticString = #file,
        testName: String = #function,
        line: UInt = #line
    ) {
        assertSnapshot(
            of: UIHostingController(rootView: view),
            // Dark through the host's traits, so the system background and
            // every dynamic colour resolve dark together.
            as: .image(on: .iPhone13, traits: UITraitCollection(userInterfaceStyle: dark ? .dark : .light)),
            named: name,
            file: file,
            testName: testName,
            line: line
        )
    }

    @MainActor func testStates() {
        assertRendered(
            Screen().kozmosTourStep(target: "layers", align: .start) { step() },
            named: "step"
        )
        assertRendered(
            Screen().kozmosTourStep(target: "search", align: .end) {
                KozmosTourStep(
                    title: "Find a place", tourLabel: "Map tour", step: 3, stepCount: 5,
                    instruction: "Search needs a connection.", instructionTone: .warning,
                    nextDisabled: true, onBack: {}, onNext: {}, onClose: {})
            },
            named: "next-waits-warning"
        )
        assertRendered(
            Screen().kozmosTourStep(target: nil) {
                KozmosTourStep(
                    title: "Welcome to the map", tourLabel: "Map tour", step: 1, stepCount: 5,
                    body: "A short tour of what the map can do.", onNext: {}, onSecondary: {},
                    onDismiss: {}, onClose: {})
            },
            named: "welcome-centred"
        )
        assertRendered(
            Screen().kozmosTourStep(target: "layers", align: .start) {
                KozmosTourStep(title: "New: map layers", body: "Turn the heat map on here.", onClose: {})
            },
            named: "coachmark"
        )
        assertRendered(
            Screen().kozmosTourStep(target: "layers", anchor: "search", align: .end) { step() },
            named: "anchor-apart-from-target"
        )
    }

    @MainActor func testRightToLeftDarkAndLargestText() {
        assertRendered(
            Screen().kozmosTourStep(target: "layers", align: .start) { step() }
                .environment(\.layoutDirection, .rightToLeft),
            named: "rtl"
        )
        assertRendered(
            Screen().kozmosTourStep(target: "layers", align: .start) { step() },
            named: "dark",
            dark: true
        )
        assertRendered(
            Screen().kozmosTourStep(target: "layers", align: .start) { step() }
                .environment(\.dynamicTypeSize, .accessibility3),
            named: "largest-text"
        )
    }
}
#endif
